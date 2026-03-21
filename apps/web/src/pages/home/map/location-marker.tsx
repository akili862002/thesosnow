import type { Location } from "../app.context";
import { Phone } from "lucide-react";
import { PropsWithChildren, useState } from "react";
import { Marker, Popup } from "react-map-gl/maplibre";
import { cn } from "@/lib/utils";

type LocationMarkerProps = {
  location: Location;
};

export const LocationMarker: React.FC<
  PropsWithChildren<LocationMarkerProps>
> = ({ location }) => {
  const { victims } = location;
  const [showPopup, setShowPopup] = useState(false);
  const emergencyLevel = location.emergencyLevel || "medium";

  return (
    <>
      <Marker
        longitude={location.lng}
        latitude={location.lat}
        anchor="center"
        onClick={e => {
          e.originalEvent.stopPropagation();
          setShowPopup(v => !v);
        }}
      >
        <div
          className="flex items-center justify-center bg-white rounded-full size-6"
          style={{ boxShadow: "0 3px 6px rgba(0,0,0,0.4)" }}
        >
          <div
            className={cn("rounded-full size-4 transition-transform hover:scale-120", {
              "bg-red-500": emergencyLevel === "critical",
              "bg-yellow-500": emergencyLevel === "high",
              "bg-blue-500": emergencyLevel === "medium",
            })}
          />
        </div>
      </Marker>
      {showPopup && (
        <Popup
          longitude={location.lng}
          latitude={location.lat}
          anchor="bottom"
          offset={[0, -12] as [number, number]}
          onClose={() => setShowPopup(false)}
          closeButton={false}
          className="[&_.maplibregl-popup-content]:rounded-xl [&_.maplibregl-popup-content]:shadow-lg [&_.maplibregl-popup-content]:p-3"
        >
          <div className="w-full">
            {victims && victims.length > 0 ? (
              <div className="space-y-2">
                {victims.map((victim, idx) => (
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
