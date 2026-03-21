import { useEffect, useState, useCallback, useRef } from "react";
import { Source, Layer, Marker, useControl } from "react-map-gl/maplibre";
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

const previewLinePaint: LineLayerSpecification["paint"] = {
  "line-color": "#3b82f6",
  "line-width": 2,
  "line-opacity": 0.4,
  "line-dasharray": [4, 3],
};

function pointInPolygon(point: [number, number], polygon: [number, number][]): boolean {
  const [px, py] = point;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]!;
    const [xj, yj] = polygon[j]!;
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

class ZoneControl implements IControl {
  onAdd() { return document.createElement("div"); }
  onRemove() { }
}

export function ZoneSelectLayer() {
  const { mode, setMode } = useToolbarContext();
  const { locations } = useAppContext();
  const [zonePoints, setZonePoints] = useState<[number, number][]>([]);
  const [mousePos, setMousePos] = useState<[number, number] | null>(null);
  const mapRef = useRef<MaplibreMap | null>(null);
  const finishingRef = useRef(false);

  const stateRef = useRef({ mode, zonePoints, locations, finishZone: () => { } });

  // Clear points when mode exits zone-select
  useEffect(() => {
    if (mode !== "zone-select") {
      setZonePoints([]);
      setMousePos(null);
    }
  }, [mode]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMode("idle");
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [setMode]);

  const finishZone = useCallback(() => {
    if (finishingRef.current) return;
    finishingRef.current = true;

    const { zonePoints, locations } = stateRef.current;
    const map = mapRef.current;

    if (zonePoints.length < 3 || !map) {
      finishingRef.current = false;
      return;
    }

    // Convert zone polygon to pixel space so PIP matches exactly what the user sees on screen
    const polygonPixels = zonePoints.map(([lng, lat]) => {
      const p = map.project([lng, lat]);
      return [p.x, p.y] as [number, number];
    });

    const seen = new Set<string>();
    const victimIds: string[] = [];
    for (const loc of locations) {
      const p = map.project([loc.lng, loc.lat]);
      if (pointInPolygon([p.x, p.y], polygonPixels)) {
        for (const victim of loc.victims) {
          if (!seen.has(victim.id)) {
            seen.add(victim.id);
            victimIds.push(victim.id);
          }
        }
      }
    }

    console.log('victem ids', victimIds)

    openRescuePlanModal({ plan: { title: "", status: "draft", priority: "medium", victimIds } });
    setMode("idle");
    setZonePoints([]);
    setTimeout(() => { finishingRef.current = false; }, 300);
  }, [setMode]);

  stateRef.current = { mode, zonePoints, locations, finishZone };

  const handleClick = useCallback((e: MapMouseEvent) => {
    const { mode, zonePoints, finishZone } = stateRef.current;
    const m = mapRef.current;
    if (mode !== "zone-select" || !m) return;

    const lng = e.lngLat.lng;
    const lat = e.lngLat.lat;

    if (zonePoints.length >= 3) {
      const [startLng, startLat] = zonePoints[0]!;
      const clickedPixel = m.project([lng, lat]);
      const startPixel = m.project([startLng, startLat]);
      const dist = Math.sqrt(
        (clickedPixel.x - startPixel.x) ** 2 + (clickedPixel.y - startPixel.y) ** 2,
      );
      if (dist < 15) {
        finishZone();
        return;
      }
    }

    setZonePoints(prev => [...prev, [lng, lat]]);
  }, []);

  const handleMouseMove = useCallback((e: MapMouseEvent) => {
    if (stateRef.current.mode === "zone-select") {
      setMousePos([e.lngLat.lng, e.lngLat.lat]);
    }
  }, []);

  const handleMouseOut = useCallback(() => {
    setMousePos(null);
  }, []);

  useControl(
    () => new ZoneControl(),
    ({ map }) => {
      const m = map.getMap();
      mapRef.current = m;
      m.on("click", handleClick);
      m.on("mousemove", handleMouseMove);
      m.on("mouseout", handleMouseOut);
    },
    ({ map }) => {
      const m = map.getMap();
      m.off("click", handleClick);
      m.off("mousemove", handleMouseMove);
      m.off("mouseout", handleMouseOut);
      mapRef.current = null;
    },
  );

  useEffect(() => {
    const m = mapRef.current;
    if (!m) return;
    if (mode === "zone-select") m.dragPan.disable();
    else m.dragPan.enable();
    return () => { m.dragPan.enable(); };
  }, [mode]);

  if (mode !== "zone-select" || zonePoints.length === 0) return null;

  const lineCoords = zonePoints;
  const closedCoords = [...zonePoints, zonePoints[0]!];

  const previewLineCoords =
    mousePos && zonePoints.length > 0
      ? [zonePoints[zonePoints.length - 1]!, mousePos]
      : null;

  return (
    <>
      {/* Filled polygon (shown when ≥ 3 points) */}
      {zonePoints.length >= 3 && (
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

      {/* Outline */}
      <Source
        id="zone-outline"
        type="geojson"
        data={{
          type: "Feature",
          geometry: { type: "LineString", coordinates: lineCoords },
          properties: {},
        }}
      >
        <Layer id="zone-outline-layer" type="line" paint={outlinePaint} />
      </Source>

      {/* Preview line to mouse cursor */}
      {previewLineCoords && (
        <Source
          id="zone-preview-line"
          type="geojson"
          data={{
            type: "Feature",
            geometry: { type: "LineString", coordinates: previewLineCoords },
            properties: {},
          }}
        >
          <Layer id="zone-preview-line-layer" type="line" paint={previewLinePaint} />
        </Source>
      )}

      {/* Mouse cursor dot */}
      {mousePos && (
        <Marker longitude={mousePos[0]} latitude={mousePos[1]} anchor="center">
          <div
            className="rounded-full cursor-crosshair"
            style={{
              width: 8,
              height: 8,
              backgroundColor: "rgba(59,130,246,0.5)",
              border: "1px solid #3b82f6",
            }}
          />
        </Marker>
      )}

      {/* Vertex dots */}
      {zonePoints.map(([lng, lat], index) => {
        const isFirst = index === 0;
        const canClose = isFirst && zonePoints.length >= 3;
        return (
          <Marker key={index} longitude={lng} latitude={lat} anchor="center">
            <div
              className="rounded-full"
              style={{
                width: canClose ? 20 : 12,
                height: canClose ? 20 : 12,
                backgroundColor: isFirst ? "#3b82f6" : "#fff",
                border: `${canClose ? 3 : 2}px solid #3b82f6`,
                cursor: canClose ? "pointer" : "crosshair",
                opacity: canClose ? 1 : 0.9,
              }}
              onPointerDown={e => { if (canClose) e.stopPropagation(); }}
              onClick={e => {
                if (canClose) {
                  e.stopPropagation();
                  finishZone();
                }
              }}
            />
          </Marker>
        );
      })}
    </>
  );
}
