import type { Location } from "../app.context";
import L from "leaflet";
import { Phone } from "lucide-react";
import { PropsWithChildren } from "react";
import { Marker, Popup } from "react-leaflet";
import { cn } from "@/lib/utils";

type LocationMarkerProps = {
  location: Location;
};

export const LocationMarker: React.FC<
  PropsWithChildren<LocationMarkerProps>
> = ({ location }) => {
  const { victims } = location;

  return (
    <Marker
      position={[location.lat, location.lng]}
      icon={victimIcon(location.emergencyLevel || "medium")}
    >
      <Popup>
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
    </Marker>
  );
};

const victimIcon = (emergencyLevel: string) =>
  L.divIcon({
    className: "custom-div-icon",
    html: `<div class="flex items-center justify-center bg-white rounded-full size-6" style="box-shadow: 0 3px 6px rgba(0,0,0,0.4);"> <div class="custom-marker ${cn(
      {
        "bg-red-500": emergencyLevel === "critical",
        "bg-yellow-500": emergencyLevel === "high",
        "bg-blue-500": emergencyLevel === "medium",
      },
    )} rounded-full size-4"></div> </div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -9],
  });
