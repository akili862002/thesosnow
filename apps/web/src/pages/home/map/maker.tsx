import type { Marker as MarkerType } from "../app.context";
import { PropsWithChildren, useState } from "react";
import { Marker } from "react-map-gl/maplibre";
import { makers } from "@/consts/makers";
import { MarkerModal } from "@/modals/marker.modal";

type MakerProps = {
  marker: MarkerType;
};

export const Maker: React.FC<PropsWithChildren<MakerProps>> = ({ marker }) => {
  const [showTooltip, setShowTooltip] = useState(false);

  return (
    <Marker
      longitude={marker.lng}
      latitude={marker.lat}
      anchor="center"
      onClick={e => {
        e.originalEvent.stopPropagation();
        MarkerModal.open({
          mode: "edit",
          markerId: marker.id,
        });
      }}
    >
      <div
        className="relative"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <img
          src={makers[marker.markType as keyof typeof makers]?.url}
          alt={marker.markType || ""}
          className="drop-shadow-lg size-[18px]"
        />
        {showTooltip && (marker.name || marker.note) && (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-white px-2 py-1 rounded shadow text-xs whitespace-nowrap z-10">
            {marker.name && <div>{marker.name}</div>}
            {marker.note && (
              <div className="text-muted-foreground italic">{marker.note}</div>
            )}
          </div>
        )}
      </div>
    </Marker>
  );
};
