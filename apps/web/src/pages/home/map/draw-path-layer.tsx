import { useEffect, useState } from "react";
import { useMapEvents, Polyline, CircleMarker } from "react-leaflet";
import { useMapContext } from "./map.context";
import { useToolbarContext } from "./toolbar/toolbar.context";
import { LatLng } from "../types";
import { api } from "@/trpc/react";
import { toastManager } from "@/components/ui/toast";
import { COLORS } from "../data";

export function DrawPathLayer() {
  const {
    mode,
    drawingPoints,
    addDrawingPoint,
    cancelDrawing,
    setSelectedMarker,
  } = useToolbarContext();
  const [mousePosition, setMousePosition] = useState<LatLng | null>(null);

  const { map } = useMapContext();

  const createMakerMutation = api.marker.create.useMutation({
    onSuccess: created => {
      toastManager.add({
        title: "Shaped created successfully",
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
    // escape mode if press escape key
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        cancelDrawing();
      }
    };
    window.addEventListener("keydown", handleEscape);
    return () => window.removeEventListener("keydown", handleEscape);
  }, []);

  const closeAndSavePath = () => {
    if (drawingPoints.length < 3) return;

    // add first point to the end of the array
    const points = [...drawingPoints, drawingPoints[0]];

    createMakerMutation.mutate({
      lat: points[0].lat,
      lng: points[0].lng,
      type: "area",
      paths: points.map(p => [p.lat, p.lng]),
      color: COLORS[0],
      fillOpacity: 0.1,
      isClosedPath: true,
    });

    cancelDrawing();
  };

  useMapEvents({
    click: e => {
      if (mode !== "draw-path") return;

      if (drawingPoints.length >= 3) {
        const startPoint = drawingPoints[0];
        const clickedPoint = map?.latLngToContainerPoint([
          e.latlng.lat,
          e.latlng.lng,
        ]);
        const startPixel = map?.latLngToContainerPoint([
          startPoint.lat,
          startPoint.lng,
        ]);

        if (clickedPoint && startPixel) {
          const distance = Math.sqrt(
            Math.pow(clickedPoint.x - startPixel.x, 2) +
              Math.pow(clickedPoint.y - startPixel.y, 2),
          );

          if (distance < 15) {
            // closeAndSavePath();
            return;
          }
        }
      }

      addDrawingPoint({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
    mousemove: e => {
      if (mode === "draw-path") {
        setMousePosition({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    },
    mouseout: () => {
      if (mode === "draw-path") {
        setMousePosition(null);
      }
    },
  });

  useEffect(() => {
    if (!map) return;
    if (mode === "draw-path") {
      map.dragging.disable();
    } else {
      map.dragging.enable();
    }
    return () => {
      map.dragging.enable();
    };
  }, [mode, map]);

  if (mode !== "draw-path" || drawingPoints.length === 0) return null;

  return (
    <>
      <Polyline
        positions={drawingPoints.map(p => [p.lat, p.lng] as [number, number])}
        pathOptions={{
          color: "#ef4444",
          weight: 2,
          opacity: 0.8,
          dashArray: "10, 10",
        }}
      />
      {/* Preview line from last point to mouse cursor */}
      {mousePosition && (
        <>
          <Polyline
            positions={[
              [
                drawingPoints[drawingPoints.length - 1].lat,
                drawingPoints[drawingPoints.length - 1].lng,
              ],
              [mousePosition.lat, mousePosition.lng],
            ]}
            pathOptions={{
              color: "#ef4444",
              weight: 2,
              opacity: 0.5,
              dashArray: "10, 10",
            }}
          />
          {/* Small circle at mouse position */}
          <CircleMarker
            center={[mousePosition.lat, mousePosition.lng]}
            radius={4}
            pathOptions={{
              color: "#ef4444",
              fillColor: "#ef4444",
              fillOpacity: 0.5,
              weight: 1,
            }}
            className="cursor-crosshair!"
          />
        </>
      )}
      {drawingPoints.map((point, index) => (
        <CircleMarker
          key={index}
          center={[point.lat, point.lng]}
          radius={index === 0 && drawingPoints.length >= 3 ? 10 : 6}
          pathOptions={{
            color:
              index === 0 && drawingPoints.length >= 3 ? "#22c55e" : "#ef4444",
            fillColor: index === 0 ? "#22c55e" : "#fff",
            fillOpacity: 1,
            weight: index === 0 && drawingPoints.length >= 3 ? 3 : 2,
          }}
          eventHandlers={
            index === 0 && drawingPoints.length >= 3
              ? {
                  click: e => {
                    e.originalEvent.stopPropagation();
                    closeAndSavePath();
                  },
                }
              : undefined
          }
        />
      ))}
    </>
  );
}
