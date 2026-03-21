import { useEffect, type PropsWithChildren } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { useAppContext } from "../app.context";
import { Sidebar } from "./sidebar/sidebar";
import { ContextMenuMap } from "./context-menu";
import { DrawPathLayer } from "./draw-path-layer";
import { useMapContext } from "./map.context";
import { LocationMarker } from "./location-marker";
import MarkerClusterGroup from "react-leaflet-markercluster";
import "leaflet/dist/leaflet.css";
// @ts-ignore
import "react-leaflet-markercluster/styles";
import { provinceOptions } from "../data";
import { LatLngExpression } from "leaflet";
import { MapToolbar } from "./toolbar/map.toolbar";
import { cn } from "@/lib/utils";
import { Shapes } from "./shapes";
import { ShapeDetail } from "./toolbar/shape-detail";
import { Maker } from "./maker";

export const Map: React.FC<PropsWithChildren<{}>> = () => {
  const { locations, markers } = useAppContext();
  const { tileProvider } = useMapContext();

  return (
    <>
      <div className="grid relative z-0 grid-cols-[342px_1fr] h-[calc(100vh-var(--height-header))] w-full font-sans text-slate-800 overflow-hidden">
        <Sidebar />
        <div className="relative w-full h-full">
          <MapContainer
            center={provinceOptions[0].latlng as LatLngExpression}
            zoom={13}
            zoomControl={false}
            className={cn("w-full h-full relative cursor-crosshair!")}
          >
            <TileLayer
              key={tileProvider.id}
              url={tileProvider.url}
              attribution={tileProvider.attribution}
              subdomains={tileProvider.subdomains}
              maxZoom={tileProvider.maxZoom}
            />
            <ContextMenuMap />
            <DrawPathLayer />
            <Shapes />
            <MarkerClusterGroup key={locations.length}>
              {locations.map(loc => (
                <LocationMarker key={loc.id} location={loc} />
              ))}
            </MarkerClusterGroup>
            {markers.map(
              marker =>
                marker.type === "mark" && (
                  <Maker key={marker.id} marker={marker} />
                ),
            )}
            <MapSync />
          </MapContainer>
        </div>
      </div>
      <MapToolbar />
      <ShapeDetail />
    </>
  );
};

const MapSync: React.FC<PropsWithChildren<{}>> = () => {
  const { setMap } = useMapContext();
  const _map = useMap();
  useEffect(() => {
    if (!_map) return;
    setMap(_map);
  }, [_map]);

  return null;
};
