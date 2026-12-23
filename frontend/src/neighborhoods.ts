import type { Point } from './types'

// Same centers as backend/src/reports/neighborhoods.ts (keep them in sync), so a pin placed
// from the list finds the same nearby reports. They let keyboard users place a pin. The server assigns
// the final neighborhood from the submitted coordinates.
export const neighborhoods: Record<string, Point> = {
  'Baščaršija': { lat: 43.8597, lng: 18.4312 },
  'Marijin Dvor': { lat: 43.8561, lng: 18.4087 },
  Grbavica: { lat: 43.8496, lng: 18.3890 },
  Centar: { lat: 43.8588, lng: 18.4216 },
  'Novo Sarajevo': { lat: 43.8534, lng: 18.3793 },
  Skenderija: { lat: 43.8556, lng: 18.4136 },
  'Koševo': { lat: 43.8718, lng: 18.4120 },
  Ciglane: { lat: 43.8666, lng: 18.4106 },
  Hrasno: { lat: 43.8486, lng: 18.3813 },
  'Alipašino Polje': { lat: 43.8452, lng: 18.3476 },
  // Added for search and more precise names; positions from OpenStreetMap (Nominatim), 2026-12-12.
  'Ilidža': { lat: 43.8306, lng: 18.3077 },
  Dobrinja: { lat: 43.8291, lng: 18.3464 },
  Otoka: { lat: 43.8474, lng: 18.3656 },
  Stup: { lat: 43.8428, lng: 18.3243 },
  'Nedžarići': { lat: 43.8368, lng: 18.3365 },
  'Buća Potok': { lat: 43.8612, lng: 18.3585 },
  'Švrakino Selo': { lat: 43.8423, lng: 18.3579 },
  Mojmilo: { lat: 43.8382, lng: 18.3462 },
  'Pofalići': { lat: 43.8595, lng: 18.3908 },
  'Velešići': { lat: 43.8650, lng: 18.3956 },
  'Kovačići': { lat: 43.8522, lng: 18.4033 },
  Vraca: { lat: 43.8453, lng: 18.3948 },
  Bistrik: { lat: 43.8551, lng: 18.4301 },
  'Kovači': { lat: 43.8612, lng: 18.4335 },
  Bjelave: { lat: 43.8638, lng: 18.4195 },
  'Mejtaš': { lat: 43.8612, lng: 18.4194 },
  'Koševsko Brdo': { lat: 43.8680, lng: 18.4047 },
  Breka: { lat: 43.8712, lng: 18.4174 },
  Sedrenik: { lat: 43.8730, lng: 18.4347 },
  Vratnik: { lat: 43.8623, lng: 18.4407 },
  Alifakovac: { lat: 43.8577, lng: 18.4371 },
  'Čengić Vila': { lat: 43.8504, lng: 18.3741 },
  'Hrasno Brdo': { lat: 43.8443, lng: 18.3817 },
  Soukbunar: { lat: 43.8503, lng: 18.4146 },
  Logavina: { lat: 43.8630, lng: 18.4280 },
}

export function insideSarajevo({ lat, lng }: Point) {
  return lat >= 43.82 && lat <= 43.88 && lng >= 18.30 && lng <= 18.45
}
