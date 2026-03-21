import { env } from "../env";

class MapClient {
  constructor() {}

  geocode = async (address: string): Promise<GoongGeocodeResponse> => {
    const response = await fetch(
      `https://rsapi.goong.io/geocode?address=${encodeURIComponent(address)}&api_key=${env.GOONG_MAP_API_KEY}`,
    );
    if (!response.ok) {
      throw new Error("Failed to fetch geocode data from Goong API");
    }
    const data = (await response.json()) as GoongGeocodeResponse;
    return data;
  };
}

export const mapClient = new MapClient();

export type { MapClient };

export interface GoongAddressComponent {
  long_name: string;
  short_name: string;
}

export interface GoongGeometry {
  location: {
    lat: number;
    lng: number;
  };
  boundary: any | null;
}

export interface GoongPlusCode {
  compound_code: string;
  global_code: string;
}

export interface GoongCompound {
  district?: string;
  commune?: string;
  province?: string;
}

export interface GoongGeocodeResult {
  address_components: GoongAddressComponent[];
  formatted_address: string;
  geometry: GoongGeometry;
  place_id: string;
  reference: string;
  plus_code: GoongPlusCode;
  compound: GoongCompound;
  types: string[];
  name: string;
  address: string;
}

export interface GoongGeocodeResponse {
  results: GoongGeocodeResult[];
  status: string;
}
