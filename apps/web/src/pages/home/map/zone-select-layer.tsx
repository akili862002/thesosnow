import { useEffect, useState, useCallback, useRef } from "react";
import { Source, Layer, useControl } from "react-map-gl/maplibre";
import { useToolbarContext } from "./toolbar/toolbar.context";
import { useAppContext } from "../app.context";
import { openRescuePlanModal } from "@/modals/rescue-plan.modal";
import type {
  IControl,
  Map as MaplibreMap,
  MapMouseEvent,
  LineLayerSpecification,
  FillLayerSpecification,
} from "maplibre-gl";

const outlinePaint: LineLayerSpecification["paint"] = {
  "line-color": "#3b82f6",
  "line-width": 2,
  "line-opacity": 0.9,
  "line-dasharray": [4, 3],
};

const fillPaint: FillLayerSpecification["paint"] = {
  "fill-color": "#3b82f6",
  "fill-opacity": 0.12,
};

function pointInPolygon(
  point: [number, number],
  polygon: [number, number][],
): boolean {
  const [px, py] = point;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]!;
    const [xj, yj] = polygon[j]!;
    if (
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

class ZoneControl implements IControl {
  onAdd() {
    return document.createElement("div");
  }
  onRemove() {}
}

export function ZoneSelectLayer() {
  const { mode, setMode } = useToolbarContext();
  const { locations } = useAppContext();
  const [zonePoints, setZonePoints] = useState<[number, number][]>([]);
  const mapRef = useRef<MaplibreMap | null>(null);
  const isDrawingRef = useRef(false);
  const lastPixelRef = useRef<{ x: number; y: number } | null>(null);
  // Keep ref in sync so mouseup always sees latest points
  const zonePointsRef = useRef<[number, number][]>([]);

  const stateRef = useRef({ mode, locations });
  stateRef.current = { mode, locations };

  useEffect(() => {
    if (mode !== "zone-select") {
      setZonePoints([]);
      zonePointsRef.current = [];
      isDrawingRef.current = false;
      lastPixelRef.current = null;
    }
  }, [mode]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMode("idle");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setMode]);

  const handleMouseDown = useCallback((e: MapMouseEvent) => {
    const { mode } = stateRef.current;
    const m = mapRef.current;
    if (mode !== "zone-select" || !m) return;

    const pt: [number, number] = [e.lngLat.lng, e.lngLat.lat];
    zonePointsRef.current = [pt];
    setZonePoints([pt]);
    isDrawingRef.current = true;
    lastPixelRef.current = m.project([e.lngLat.lng, e.lngLat.lat]);
  }, []);

  const handleMouseMove = useCallback((e: MapMouseEvent) => {
    const { mode } = stateRef.current;
    const m = mapRef.current;
    if (mode !== "zone-select" || !m) return;

    if (!isDrawingRef.current) return;

    const pixel = m.project([e.lngLat.lng, e.lngLat.lat]);
    const last = lastPixelRef.current;
    if (last) {
      const dist = Math.sqrt(
        (pixel.x - last.x) ** 2 + (pixel.y - last.y) ** 2,
      );
      if (dist > 8) {
        const pt: [number, number] = [e.lngLat.lng, e.lngLat.lat];
        zonePointsRef.current = [...zonePointsRef.current, pt];
        setZonePoints(zonePointsRef.current);
        lastPixelRef.current = pixel;
      }
    }
  }, []);

  const handleMouseUp = useCallback(() => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPixelRef.current = null;

    const pts = zonePointsRef.current;
    const map = mapRef.current;
    const { locations } = stateRef.current;

    if (pts.length < 3 || !map) {
      zonePointsRef.current = [];
      setZonePoints([]);
      return;
    }

    const polygonPixels = pts.map(([lng, lat]) => {
      const p = map.project([lng, lat]);
      return [p.x, p.y] as [number, number];
    });

    const locationIds: string[] = [];
    for (const loc of locations) {
      const p = map.project([loc.lng, loc.lat]);
      if (pointInPolygon([p.x, p.y], polygonPixels)) {
        locationIds.push(loc.id);
      }
    }

    openRescuePlanModal({
      plan: { title: "", status: "draft", priority: "medium", locationIds },
    });
    setMode("idle");
    zonePointsRef.current = [];
    setZonePoints([]);
  }, [setMode]);

  useControl(
    () => new ZoneControl(),
    ({ map }) => {
      const m = map.getMap();
      mapRef.current = m;
      m.on("mousedown", handleMouseDown);
      m.on("mousemove", handleMouseMove);
      m.on("mouseup", handleMouseUp);
    },
    ({ map }) => {
      const m = map.getMap();
      m.off("mousedown", handleMouseDown);
      m.off("mousemove", handleMouseMove);
      m.off("mouseup", handleMouseUp);
      mapRef.current = null;
    },
  );

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    if (mode === "zone-select") m.dragPan.disable();
    else m.dragPan.enable();
    return () => {
      m.dragPan.enable();
    };
  }, [mode]);

  if (mode !== "zone-select" || zonePoints.length === 0) return null;

  const closedCoords =
    zonePoints.length >= 3 ? [...zonePoints, zonePoints[0]!] : null;

  return (
    <>
      {closedCoords && (
        <Source
          id="zone-fill"
          type="geojson"
          data={{
            type: "Feature",
            geometry: { type: "Polygon", coordinates: [closedCoords] },
            properties: {},
          }}
        >
          <Layer id="zone-fill-layer" type="fill" paint={fillPaint} />
        </Source>
      )}

      <Source
        id="zone-outline"
        type="geojson"
        data={{
          type: "Feature",
          geometry: { type: "LineString", coordinates: zonePoints },
          properties: {},
        }}
      >
        <Layer id="zone-outline-layer" type="line" paint={outlinePaint} />
      </Source>
    </>
  );
}
