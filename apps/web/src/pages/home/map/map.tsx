import { useCallback, type PropsWithChildren } from "react";
import { Map as ReactMap, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { useAppContext } from "../app.context";
import { Sidebar } from "./sidebar/sidebar";
import { ContextMenuMap } from "./context-menu";
import { DrawPathLayer } from "./draw-path-layer";
import { useMapContext } from "./map.context";
import { LocationMarker } from "./location-marker";
import { provinceOptions } from "../data";
import { MapToolbar } from "./toolbar/map.toolbar";
import { Shapes } from "./shapes";
import { ShapeDetail } from "./toolbar/shape-detail";
import { Maker } from "./maker";

export const Map: React.FC<PropsWithChildren<{}>> = () => {
  const { locations, markers } = useAppContext();
  const { tileProvider, setMap } = useMapContext();

  const mapRef = useCallback(
    (ref: MapRef | null) => {
      if (ref) setMap(ref);
    },
    [setMap],
  );

  return (
    <>
      <div className="grid relative z-0 grid-cols-[342px_1fr] h-[calc(100vh-var(--height-header))] w-full font-sans text-slate-800 overflow-hidden">
        <Sidebar />
        <div className="relative w-full h-full">
          <ReactMap
            ref={mapRef}
            initialViewState={{
              longitude: provinceOptions[0].latlng[1],
              latitude: provinceOptions[0].latlng[0],
              zoom: 13,
            }}
            mapStyle={tileProvider.style}
            style={{ width: "100%", height: "100%" }}
            cursor="crosshair"
          >
            <ContextMenuMap />
            <DrawPathLayer />
            <Shapes />
            {locations.map(loc => (
              <LocationMarker key={loc.id} location={loc} />
            ))}
            {markers.map(
              marker =>
                marker.type === "mark" && (
                  <Maker key={marker.id} marker={marker} />
                ),
            )}
          </ReactMap>
        </div>
      </div>
      <MapToolbar />
      <ShapeDetail />
    </>
  );
};
