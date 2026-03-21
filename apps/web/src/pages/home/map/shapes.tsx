import { PropsWithChildren } from "react";
import { useAppContext } from "../app.context";
import { Polyline, Tooltip } from "react-leaflet";
import { useToolbarContext } from "./toolbar/toolbar.context";

export const Shapes: React.FC<PropsWithChildren<{}>> = () => {
  const { markers } = useAppContext();
  const { setSelectedMarker } = useToolbarContext();

  return (
    <>
      {markers.map(
        marker =>
          marker.type === "area" && (
            <Polyline
              key={marker.id}
              positions={
                marker.paths?.map(p => [p[0], p[1]] as [number, number]) || []
              }
              pathOptions={{
                fillColor: marker.color || "#3b82f6",
                fillOpacity: marker.fillOpacity || 0,
                fill: marker.fillOpacity ? marker.fillOpacity > 0 : false,
                color: marker.color || "#3b82f6",
                weight: 2,
              }}
              eventHandlers={{
                click: () => {
                  setSelectedMarker(marker);
                },
              }}
            >
              {/* {marker.name && (
                <Tooltip
                  permanent
                  direction="center"
                  className="bg-transparent! border-none! shadow-none! text-sm! font-medium!"
                >
                  <span style={{ color: marker.color || "#3b82f6" }}>
                    {marker.name}
                  </span>
                </Tooltip>
              )} */}
            </Polyline>
          ),
      )}
    </>
  );
};
