/** Offline vector map landmasses, viewports, and city coordinate presets. */
export interface BundledLocationPreset {
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
}

export interface MapViewportPreset {
  id: string;
  label: string;
  minLng: number;
  maxLng: number;
  minLat: number;
  maxLat: number;
}

// Simplified locally bundled vector landmass polygons (lng, lat pairs) for offline map display.
export interface BundledLandmass {
  id: string;
  name: string;
  coords: Array<[number, number]>;
}

export const MAP_VIEWPORTS: MapViewportPreset[] = [
  { id: 'world', label: 'World Overview', minLng: -168, maxLng: 175, minLat: -55, maxLat: 72 },
  { id: 'europe', label: 'Europe & UK', minLng: -12, maxLng: 28, minLat: 35, maxLat: 61 },
  { id: 'japan', label: 'Japan & Seto Inland', minLng: 128, maxLng: 146, minLat: 30, maxLat: 44 },
  { id: 'italy', label: 'Southern Italy', minLng: 11, maxLng: 19, minLat: 37.5, maxLat: 43 },
  { id: 'scotland', label: 'Scotland & Hebrides', minLng: -8.5, maxLng: -0.5, minLat: 54.5, maxLat: 59 },
  { id: 'americas', label: 'North America', minLng: -135, maxLng: -55, minLat: 18, maxLat: 60 },
];

export const BUNDLED_LANDMASSES: BundledLandmass[] = [
  {
    id: 'north-america',
    name: 'North America',
    coords: [
      [-165, 62], [-150, 70], [-125, 70], [-95, 68], [-80, 62], [-64, 52],
      [-55, 47], [-67, 44], [-75, 35], [-81, 25], [-89, 29], [-97, 26],
      [-95, 18], [-83, 10], [-87, 13], [-105, 20], [-115, 32], [-124, 42],
      [-125, 49], [-138, 59], [-152, 60],
    ],
  },
  {
    id: 'south-america',
    name: 'South America',
    coords: [
      [-80, 9], [-72, 11], [-61, 10], [-50, 1], [-35, -6], [-39, -15],
      [-43, -23], [-53, -34], [-65, -43], [-68, -55], [-74, -52], [-73, -38],
      [-71, -18], [-81, -5],
    ],
  },
  {
    id: 'europe-mainland',
    name: 'Continental Europe',
    coords: [
      [-9.5, 37], [-9.2, 43], [-1.8, 43.4], [-4.5, 48.2], [2, 51], [6, 53.4],
      [9, 55], [10.5, 57.5], [14, 54], [20, 55], [24, 59], [28, 60.5],
      [28, 70], [18, 69], [10, 63], [5, 60], [11, 58], [16, 56], [22, 55],
      [30, 60], [42, 65], [52, 55], [40, 46], [29, 41], [23, 37], [20, 40],
      [14, 45.6], [12.5, 44], [16, 41.2], [18.4, 40.2], [16.2, 38], [15.5, 38.2],
      [13.8, 40.8], [11.5, 42.5], [9, 44.4], [5, 43.3], [3, 42], [-0.5, 38],
      [-5.5, 36],
    ],
  },
  {
    id: 'sicily',
    name: 'Sicily',
    coords: [[12.4, 38], [15.5, 38.2], [15.2, 36.7], [13.5, 37.3]],
  },
  {
    id: 'sardinia',
    name: 'Sardinia',
    coords: [[8.2, 41.2], [9.7, 41], [9.6, 39], [8.3, 39.2]],
  },
  {
    id: 'great-britain',
    name: 'Great Britain',
    coords: [
      [-5.6, 50.1], [-2.5, 50.6], [1.6, 51.2], [1.7, 52.8], [0, 53.6],
      [-1.5, 55.6], [-2.1, 57.6], [-3.1, 58.6], [-5.2, 58.5], [-5.8, 57.2],
      [-5.5, 55.6], [-4.8, 54.8], [-3.2, 53.4], [-4.8, 51.8], [-3.2, 51.3],
    ],
  },
  {
    id: 'skye',
    name: 'Isle of Skye',
    coords: [[-6.7, 57.5], [-6.1, 57.65], [-5.7, 57.15], [-6.4, 57.2]],
  },
  {
    id: 'ireland',
    name: 'Ireland',
    coords: [
      [-9.8, 51.6], [-6.2, 52.2], [-6, 54.4], [-7.8, 55.2], [-10, 53.8],
    ],
  },
  {
    id: 'africa',
    name: 'Africa',
    coords: [
      [-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 11],
      [40, -5], [35, -24], [20, -35], [15, -26], [11, -6], [8, 4],
      [-8, 5],
    ],
  },
  {
    id: 'asia',
    name: 'Asia',
    coords: [
      [30, 41], [42, 42], [55, 25], [68, 23], [77, 8], [88, 22], [100, 14],
      [104, 2], [109, 12], [120, 23], [122, 31], [120, 39], [128, 36],
      [130, 42], [141, 54], [160, 62], [170, 66], [120, 72], [75, 70],
      [50, 64], [40, 46],
    ],
  },
  {
    id: 'japan-honshu',
    name: 'Honshu',
    coords: [
      [130.9, 34.0], [132.5, 34.3], [134.1, 34.5], [135.5, 34.6], [136.0, 33.6],
      [137.0, 34.7], [139.0, 35.1], [140.8, 35.7], [141.6, 38.3], [141.9, 40.3],
      [140.7, 41.3], [139.9, 39.8], [139.0, 37.9], [137.0, 36.8], [135.8, 35.6],
      [133.2, 35.5], [131.4, 34.5],
    ],
  },
  {
    id: 'japan-shikoku',
    name: 'Shikoku',
    coords: [
      [132.2, 33.4], [133.5, 34.2], [134.6, 34.2], [134.3, 33.2], [132.9, 32.8],
    ],
  },
  {
    id: 'japan-kyushu',
    name: 'Kyushu',
    coords: [
      [129.8, 33.5], [131.6, 33.8], [131.5, 31.4], [130.2, 31.2], [129.9, 32.6],
    ],
  },
  {
    id: 'japan-hokkaido',
    name: 'Hokkaido',
    coords: [
      [140.0, 42.0], [141.6, 45.4], [144.6, 44.0], [145.3, 43.2], [143.2, 42.0],
      [141.0, 42.4],
    ],
  },
  {
    id: 'australia',
    name: 'Australia',
    coords: [
      [114, -22], [130, -12], [142, -11], [153, -27], [149, -37], [136, -35],
      [115, -34],
    ],
  },
];

export const BUNDLED_CITY_PRESETS: BundledLocationPreset[] = [
  { name: 'Kyoto Station', region: 'Kansai', country: 'Japan', lat: 34.9858, lng: 135.7588 },
  { name: 'Arashiyama', region: 'Kyoto', country: 'Japan', lat: 35.0094, lng: 135.6668 },
  { name: 'Uji Tea District', region: 'Kyoto', country: 'Japan', lat: 34.8893, lng: 135.8077 },
  { name: 'Uno Port', region: 'Okayama', country: 'Japan', lat: 34.4926, lng: 133.9547 },
  { name: 'Naoshima Island', region: 'Kagawa', country: 'Japan', lat: 34.4601, lng: 133.9958 },
  { name: 'Tokyo Station', region: 'Kanto', country: 'Japan', lat: 35.6812, lng: 139.7671 },
  { name: 'Naples Centrale', region: 'Campania', country: 'Italy', lat: 40.8529, lng: 14.2729 },
  { name: 'Salerno Harbor', region: 'Campania', country: 'Italy', lat: 40.6754, lng: 14.7592 },
  { name: 'Amalfi Town', region: 'Campania', country: 'Italy', lat: 40.6340, lng: 14.6027 },
  { name: 'Ravello Terrace', region: 'Campania', country: 'Italy', lat: 40.6490, lng: 14.6128 },
  { name: 'Matera Sassi', region: 'Basilicata', country: 'Italy', lat: 40.6664, lng: 16.6043 },
  { name: 'Edinburgh Waverley', region: 'Scotland', country: 'United Kingdom', lat: 55.9520, lng: -3.1899 },
  { name: 'Glencoe Valley', region: 'Highlands', country: 'United Kingdom', lat: 56.6826, lng: -5.1023 },
  { name: 'Mallaig Ferry Pier', region: 'Highlands', country: 'United Kingdom', lat: 57.0063, lng: -5.8286 },
  { name: 'Portree, Isle of Skye', region: 'Inner Hebrides', country: 'United Kingdom', lat: 57.4125, lng: -6.1960 },
  { name: 'Lisbon Alfama', region: 'Lisbon', country: 'Portugal', lat: 38.7117, lng: -9.1303 },
  { name: 'Lauterbrunnen', region: 'Bernese Oberland', country: 'Switzerland', lat: 46.5935, lng: 7.9091 },
  { name: 'Zermatt', region: 'Valais', country: 'Switzerland', lat: 46.0207, lng: 7.7491 },
];

export function calculateHaversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}
// End of bundledMapData.ts [part 2/2]
