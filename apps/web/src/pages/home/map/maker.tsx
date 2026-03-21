import type { Marker } from "../app.context";
import L from "leaflet";
import { PropsWithChildren } from "react";
import { Marker as MarkerLeaflet, Tooltip } from "react-leaflet";
import { makers } from "@/consts/makers";
import { MarkerModal } from "@/modals/marker.modal";

type MakerProps = {
  marker: Marker;
};

export const Maker: React.FC<PropsWithChildren<MakerProps>> = ({ marker }) => {
  return (
    <MarkerLeaflet
      position={[marker.lat, marker.lng]}
      icon={markerIcon(marker.markType || "medium")}
      eventHandlers={{
        click: () => {
          MarkerModal.open({
            mode: "edit",
            markerId: marker.id,
          });
        },
      }}
    >
      {(marker.name || marker.note) && (
        <Tooltip
          direction="top"
          offset={[0, -10]}
          opacity={1}
          permanent={false}
        >
          <div>{marker.name}</div>
          {marker.note && (
            <div className="text-xs text-muted-foreground mt-1 italic">
              {marker.note}
            </div>
          )}
        </Tooltip>
      )}
    </MarkerLeaflet>
  );
};

const markerIcon = (markType: string) =>
  L.divIcon({
    className: "custom-div-icon",
    html: `<img src="${makers[markType].url}" alt="${markType}" class="drop-shadow-lg" />`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -9],
  });
