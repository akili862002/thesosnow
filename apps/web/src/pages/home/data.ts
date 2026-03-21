export const provinceOptions = [
  {
    label: "TP.HCM",
    latlng: [10.790061, 106.687781],
  },
  {
    label: "Phú Yên",
    latlng: [13.212299508194226, 109.10991171720488],
  },
  {
    label: "Lâm Đồng",
    latlng: [11.602143993714483, 107.85465808429359],
  },
  {
    label: "Kon Tum",
    latlng: [14.327538950612608, 107.9743415274392],
  },
  {
    label: "Quảng Ngãi",
    latlng: [15.144834069139891, 108.83922999532152],
  },
  {
    label: "Dak Lak",
    latlng: [12.8474631799239, 108.29506025817201],
  },
  {
    label: "Gia Lai",
    latlng: [13.834572235323995, 108.28279439123877],
  },
];

import type { StyleSpecification } from "maplibre-gl";

type TileProvider = {
  id: string;
  name: string;
  style: StyleSpecification;
  preview: string;
};

export const TILE_PROVIDERS: TileProvider[] = [
  {
    id: "carto-light",
    name: "Light",
    style: {
      version: 8,
      sources: {
        "base-tiles": {
          type: "raster",
          tiles: [
            "https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png",
            "https://b.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png",
            "https://c.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png",
            "https://d.basemaps.cartocdn.com/light_all/{z}/{x}/{y}@2x.png",
          ],
          tileSize: 256,
          maxzoom: 20,
          attribution:
            '&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors',
        },
      },
      layers: [
        { id: "base-tiles-layer", type: "raster", source: "base-tiles" },
      ],
    },
    preview: "/tiles/light.png",
  },
  {
    id: "satellite",
    name: "Satellite",
    style: {
      version: 8,
      sources: {
        "base-tiles": {
          type: "raster",
          tiles: [
            "https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=sModJ27dvEwgTYKeBYp5",
          ],
          tileSize: 256,
          maxzoom: 19,
          attribution:
            '&copy; <a href="http://osm.org/copyright">Maptiler</a> contributors',
        },
      },
      layers: [
        { id: "base-tiles-layer", type: "raster", source: "base-tiles" },
      ],
    },
    preview: "/tiles/satellite.png",
  },
];

export const COLORS = [
  "#ef4444",
  "#d97706",
  "#16a34a",
  "#0891b2",
  "#2563eb",
  "#7c3aed",
  "#e11d48",
  "#404040",
];
