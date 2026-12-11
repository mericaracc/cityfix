// Same centers as server/src/neighborhoods.js (keep them in sync), so a pin placed
// from the list finds the same nearby reports. They let keyboard users place a pin. The server assigns
// the final neighborhood from the submitted coordinates.
export const neighborhoods = {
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
}

export function insideSarajevo({ lat, lng }) {
  return lat >= 43.82 && lat <= 43.88 && lng >= 18.30 && lng <= 18.45
}
