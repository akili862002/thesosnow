import { useEffect, useState, useCallback, useRef } from "react";
import { Source, Layer, Marker, useControl } from "react-map-gl/maplibre";
import { useToolbarContext } from "./toolbar/toolbar.context";
import { LatLng } from "../types";
import { api } from "@/trpc/react";
import { toastManager } from "@/components/ui/toast";
import { COLORS } from "../data";
import type {
  IControl,
  Map as MaplibreMap,
  MapMouseEvent,
  LineLayerSpecification,
  FillLayerSpecification,
} from "maplibre-gl";

const linePaint: LineLayerSpecification["paint"] = {
  "line-color": "#ef4444",
  "line-width": 2,
  "line-opacity": 0.8,
  "line-dasharray": [4, 4],
};

const fillPaint: FillLayerSpecification["paint"] = {
  "fill-color": "#ef4444",
  "fill-opacity": 0.1,
};

class DrawControl implements IControl {
  onAdd() {
    return document.createElement("div");
  }
  onRemove() {}
}

export function DrawPathLayer() {
  const { mode, cancelDrawing, setSelectedMarker } = useToolbarContext();
  const [points, setPoints] = useState<LatLng[]>([]);
  const [mousePosition, setMousePosition] = useState<LatLng | null>(null);
  const mapRef = useRef<MaplibreMap | null>(null);
  const isDrawingRef = useRef(false);
  const lastPixelRef = useRef<{ x: number; y: number } | null>(null);
  // Keep a ref in sync with points so mouseup handler always sees latest data
  const pointsRef = useRef<LatLng[]>([]);

  const stateRef = useRef({ mode, cancelDrawing });
  stateRef.current = { mode, cancelDrawing };

  const createMakerMutation = api.marker.create.useMutation({
    onSuccess: created => {
      toastManager.add({
        title: "Shape created successfully",
        type: "success",
      });
      setSelectedMarker(created);
    },
    onError: error => {
      toastManager.add({
        title: "Failed to create shape",
        description: error.message,
        type: "error",
      });
    },
  });

  useEffect(() => {
    if (mode !== "draw-path") {
      setPoints([]);
      pointsRef.current = [];
      setMousePosition(null);
      isDrawingRef.current = false;
      lastPixelRef.current = null;
    }
  }, [mode]);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") cancelDrawing();
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  const createMakerMutationRef = useRef(createMakerMutation);
  createMakerMutationRef.current = createMakerMutation;

  const handleMouseDown = useCallback((e: MapMouseEvent) => {
    const { mode } = stateRef.current;
    const m = mapRef.current;
    if (mode !== "draw-path" || !m) return;

    const pt: LatLng = { lat: e.lngLat.lat, lng: e.lngLat.lng };
    pointsRef.current = [pt];
    setPoints([pt]);
    isDrawingRef.current = true;
    lastPixelRef.current = m.project([e.lngLat.lng, e.lngLat.lat]);
  }, []);

  const handleMouseMove = useCallback((e: MapMouseEvent) => {
    const { mode } = stateRef.current;
    const m = mapRef.current;
    if (mode !== "draw-path" || !m) return;

    setMousePosition({ lat: e.lngLat.lat, lng: e.lngLat.lng });

    if (!isDrawingRef.current) return;

    const pixel = m.project([e.lngLat.lng, e.lngLat.lat]);
    const last = lastPixelRef.current;
    if (last) {
      const dist = Math.sqrt(
        (pixel.x - last.x) ** 2 + (pixel.y - last.y) ** 2,
      );
      if (dist > 8) {
        const pt: LatLng = { lat: e.lngLat.lat, lng: e.lngLat.lng };
        pointsRef.current = [...pointsRef.current, pt];
        setPoints(pointsRef.current);
        lastPixelRef.current = pixel;
      }
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPixelRef.current = null;

    const pts = pointsRef.current;
    if (pts.length < 3) {
      pointsRef.current = [];
      setPoints([]);
      return;
    }

    const closed = [...pts, pts[0]];
    createMakerMutationRef.current.mutate({
      lat: closed[0].lat,
      lng: closed[0].lng,
      type: "area",
      paths: closed.map(p => [p.lat, p.lng]),
      color: COLORS[0],
      fillOpacity: 0.1,
      isClosedPath: true,
    });

    stateRef.current.cancelDrawing();
    pointsRef.current = [];
    setPoints([]);
  }, []);

  const handleMouseOut = useCallback(() => {
    if (stateRef.current.mode === "draw-path") setMousePosition(null);
  }, []);

  useControl(
    () => new DrawControl(),
    ({ map }) => {
      const m = map.getMap();
      mapRef.current = m;
      m.on("mousedown", handleMouseDown);
      m.on("mousemove", handleMouseMove);
      m.on("mouseup", handleMouseUp);
      m.on("mouseout", handleMouseOut);
    },
    ({ map }) => {
      const m = map.getMap();
      m.off("mousedown", handleMouseDown);
      m.off("mousemove", handleMouseMove);
      m.off("mouseup", handleMouseUp);
      m.off("mouseout", handleMouseOut);
      mapRef.current = null;
    },
  );

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    if (mode === "draw-path") {
      m.dragPan.disable();
    } else {
      m.dragPan.enable();
    }
    return () => {
      m.dragPan.enable();
    };
  }, [mode]);

  if (mode !== "draw-path") return null;

  const lineCoords = points.map(p => [p.lng, p.lat]);
  const closedCoords =
    points.length >= 3 ? [...lineCoords, lineCoords[0]] : null;

  return (
    <>
      {closedCoords && (
        <Source
          id="drawing-fill"
          type="geojson"
          data={{
            type: "Feature",
            geometry: { type: "Polygon", coordinates: [closedCoords] },
            properties: {},
          }}
        >
          <Layer id="drawing-fill-layer" type="fill" paint={fillPaint} />
        </Source>
      )}

      {lineCoords.length >= 2 && (
        <Source
          id="drawing-line"
          type="geojson"
          data={{
            type: "Feature",
            geometry: { type: "LineString", coordinates: lineCoords },
            properties: {},
          }}
        >
          <Layer id="drawing-line-layer" type="line" paint={linePaint} />
        </Source>
      )}

      {mousePosition && !isDrawingRef.current && (
        <Marker
          longitude={mousePosition.lng}
          latitude={mousePosition.lat}
          anchor="center"
        >
          <div
            className="rounded-full cursor-crosshair"
            style={{
              width: 8,
              height: 8,
              backgroundColor: "rgba(239, 68, 68, 0.5)",
              border: "1px solid #ef4444",
            }}
          />
        </Marker>
      )}
    </>
  );
}
