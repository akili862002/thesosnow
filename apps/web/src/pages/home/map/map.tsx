import { useCallback, useState, type PropsWithChildren } from "react";
import { Map as ReactMap, type MapRef } from "react-map-gl/maplibre";
import "maplibre-gl/dist/maplibre-gl.css";
import { useAppContext } from "../app.context";
import { Sidebar } from "./sidebar/sidebar";
import { ContextMenuMap } from "./context-menu";
import { DrawPathLayer } from "./draw-path-layer";
import { ZoneSelectLayer } from "./zone-select-layer";
import { useMapContext } from "./map.context";
import { provinceOptions } from "../data";
import { MapToolbar } from "./toolbar/map.toolbar";
import { Shapes } from "./shapes";
import { ShapeDetail } from "./toolbar/shape-detail";
import { ClusteredLocations } from "./clustered-locations";
import { Maker } from "./maker";

const HIDE_MARKERS_ZOOM = 12;

export const Map: React.FC<PropsWithChildren<{}>> = () => {
  const { locations, markers } = useAppContext();
  const { tileProvider, setMap } = useMapContext();
  const [zoom, setZoom] = useState(13);

  const mapRef = useCallback(
    (ref: MapRef | null) => {
      if (ref) setMap(ref);
    },
    [setMap],
  );

  return (
    <>
      <div className="grid relative z-0 grid-cols-[442px_1fr] h-[calc(100vh-var(--height-header))] w-full font-sans text-slate-800 overflow-hidden">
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
            onZoom={e => setZoom(e.viewState.zoom)}
          >
            <ContextMenuMap />
            <DrawPathLayer />
            <ZoneSelectLayer />
            <Shapes />
            <ClusteredLocations locations={locations} />
            {zoom >= HIDE_MARKERS_ZOOM &&
              markers.map(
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
