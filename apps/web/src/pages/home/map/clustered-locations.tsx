import { useMemo, useState, useEffect, useCallback } from "react";
import { Source, Layer, Popup } from "react-map-gl/maplibre";
import type { Location } from "../app.context";
import { Phone } from "lucide-react";
import { useMapContext } from "./map.context";

const EMERGENCY_COLORS: Record<string, string> = {
  critical: "#ef4444",
  high: "#eab308",
  medium: "#3b82f6",
};

type Props = {
  locations: Location[];
};

export const ClusteredLocations: React.FC<Props> = ({ locations }) => {
  const { map } = useMapContext();
  const [popupLocation, setPopupLocation] = useState<Location | null>(null);

  const geojson = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features: locations.map(loc => ({
        type: "Feature" as const,
        geometry: {
          type: "Point" as const,
          coordinates: [loc.lng, loc.lat] as [number, number],
        },
        properties: {
          id: loc.id,
          emergencyLevel: loc.emergencyLevel || "medium",
        },
      })),
    }),
    [locations],
  );

  const handleClusterClick = useCallback(
    (
      e: maplibregl.MapMouseEvent & { features?: maplibregl.GeoJSONFeature[] },
    ) => {
      const feature = e.features?.[0];
      if (!feature || !map) return;

      const clusterId = feature.properties?.cluster_id;
      const source = map.getSource(
        "locations-source",
      ) as maplibregl.GeoJSONSource;
      source.getClusterExpansionZoom(clusterId).then(zoom => {
        map.easeTo({
          center: (feature.geometry as GeoJSON.Point).coordinates as [
            number,
            number,
          ],
          zoom,
          duration: 300,
        });
      });
    },
    [map],
  );

  const handlePointClick = useCallback(
    (
      e: maplibregl.MapMouseEvent & { features?: maplibregl.GeoJSONFeature[] },
    ) => {
      const feature = e.features?.[0];
      if (!feature) return;

      const id = feature.properties?.id;
      const loc = locations.find(l => l.id === id);
      if (loc) setPopupLocation(loc);
    },
    [locations],
  );

  useEffect(() => {
    if (!map) return;

    map.on("click", "location-clusters", handleClusterClick);
    map.on("click", "location-unclustered", handlePointClick);

    return () => {
      map.off("click", "location-clusters", handleClusterClick);
      map.off("click", "location-unclustered", handlePointClick);
    };
  }, [map, handleClusterClick, handlePointClick]);

  return (
    <>
      <Source
        id="locations-source"
        type="geojson"
        data={geojson}
        cluster
        clusterMaxZoom={16}
        clusterRadius={50}
        clusterProperties={{
          hasCritical: ["any", ["==", ["get", "emergencyLevel"], "critical"]],
          hasHigh: ["any", ["==", ["get", "emergencyLevel"], "high"]],
        }}
      >
        <Layer
          id="location-clusters"
          type="circle"
          filter={["has", "point_count"]}
          paint={{
            "circle-color": [
              "case",
              ["get", "hasCritical"],
              EMERGENCY_COLORS.critical,
              ["get", "hasHigh"],
              EMERGENCY_COLORS.high,
              EMERGENCY_COLORS.medium,
            ],
            "circle-opacity": 0.85,
            "circle-radius": [
              "step",
              ["get", "point_count"],
              16,
              5,
              20,
              15,
              26,
              50,
              32,
            ],
            "circle-stroke-width": 3,
            "circle-stroke-color": "#ffffff",
          }}
        />

        <Layer
          id="location-cluster-count"
          type="symbol"
          filter={["has", "point_count"]}
          layout={{
            "text-field": "{point_count_abbreviated}",
            "text-size": 13,
            "text-font": ["Open Sans Bold"],
            "text-allow-overlap": true,
          }}
          paint={{
            "text-color": "#ffffff",
          }}
        />

        <Layer
          id="location-unclustered"
          type="circle"
          filter={["!", ["has", "point_count"]]}
          paint={{
            "circle-color": [
              "match",
              ["get", "emergencyLevel"],
              "critical",
              EMERGENCY_COLORS.critical,
              "high",
              EMERGENCY_COLORS.high,
              EMERGENCY_COLORS.medium,
            ],
            "circle-radius": 8,
            "circle-stroke-width": 3,
            "circle-stroke-color": "#ffffff",
          }}
        />
      </Source>

      {popupLocation && (
        <Popup
          longitude={popupLocation.lng}
          latitude={popupLocation.lat}
          anchor="bottom"
          offset={[0, -12] as [number, number]}
          onClose={() => setPopupLocation(null)}
          closeButton={false}
        >
          <div className="w-full">
            {popupLocation.victims && popupLocation.victims.length > 0 ? (
              <div className="space-y-2">
                {popupLocation.victims.map((victim, idx) => (
                  <div
                    key={victim.id || idx}
                    className="flex gap-4 p-2 rounded-lg border mb-2 last:mb-0"
                  >
                    <div className="text-xs">
                      <div className="font-semibold text-sm">
                        {victim.fullname}
                      </div>
                      {victim.phone && (
                        <div className="text-muted-foreground flex gap-1 items-center">
                          <Phone className="size-3" /> {victim.phone}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">
                No victims at this location.
              </div>
            )}
          </div>
        </Popup>
      )}
    </>
  );
};
