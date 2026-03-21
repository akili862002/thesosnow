export class Map {
  private map: any;
  private GOONGJS_ACCESS_TOKEN: string =
    "ZamWegMzg87lwO7yO8Cl4ZG5HBO3SbaqyVsb8nG2";
  private goongjs: any;

  constructor(private element: Element) {
    this.init();
  }

  async init() {
    this.goongjs = (await import("@goongmaps/goong-js")).default;
    this.goongjs.accessToken = this.GOONGJS_ACCESS_TOKEN;

    this.map = new this.goongjs.Map({
      container: this.element.id,
      style: "https://tiles.goong.io/assets/goong_map_web.json",
      center: [106.70705702026544, 10.712564879232392],
      zoom: 13,
    });
  }

  setMarker(lngLat: [number, number]) {
    let marker = new this.goongjs.Marker().setLngLat(lngLat).addTo(this.map);
  }
}
