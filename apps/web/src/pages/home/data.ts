export const provinceOptions = [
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

export const TILE_PROVIDERS = [
  {
    id: "carto-light",
    name: "Light",
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    attribution:
      '&copy; <a href="http://osm.org/copyright">OpenStreetMap</a> contributors',
    subdomains: "abcd",
    preview: "/tiles/light.png",
    maxZoom: 20,
  },
  {
    id: "satellite",
    name: "Satellite",
    url: "https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=sModJ27dvEwgTYKeBYp5",
    preview: "/tiles/satellite.png",
    subdomains: "api",
    attribution:
      '&copy; <a href="http://osm.org/copyright">Maptiler</a> contributors',
    maxZoom: 19,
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
