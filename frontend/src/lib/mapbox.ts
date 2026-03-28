export const MAPBOX_TOKEN = process.env.MAPBOX_TOKEN
export const DJIBOUTI_BOUNDS: [[number, number], [number, number]] = [
  [40.5, 10.9], // SW
  [43.5, 12.8], // NE
];

export const cityCoords: Record<string, [number, number]> = {
  "Djibouti-ville": [43.1456, 11.5880],
  "Tadjourah": [42.8833, 11.7833],
  "Obock": [43.2903, 11.9683],
  "Dikhil": [42.3700, 11.1092],
  "Ali Sabieh": [42.7125, 11.1559],
  "Arta": [42.8472, 11.5236],
  "Lac Assal": [42.4000, 11.5500],
  "Lac Abbé": [42.0833, 11.1667],
  "Loyada": [43.2500, 11.4500],
  "Îles Moucha": [43.2333, 11.5167],
  "Forêt du Day": [42.6333, 11.7667],
};

// Helper: [lng, lat] to [lat, lng] for haversine etc.
export function toLngLat(city: string): [number, number] {
  return cityCoords[city] || [43.1456, 11.5880];
}

export function toLatLng(city: string): [number, number] {
  const [lng, lat] = toLngLat(city);
  return [lat, lng];
}

export function haversine(a: [number, number], b: [number, number]) {
  const R = 6371;
  const dLat = ((b[0] - a[0]) * Math.PI) / 180;
  const dLon = ((b[1] - a[1]) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
}
