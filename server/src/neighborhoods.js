// Approximate centers for assigning a neighborhood to a map pin.
export const neighborhoods = [
  { name: 'Baščaršija', lat: 43.8597, lng: 18.4312 },
  { name: 'Marijin Dvor', lat: 43.8561, lng: 18.4087 },
  { name: 'Grbavica', lat: 43.8496, lng: 18.3890 },
  { name: 'Centar', lat: 43.8588, lng: 18.4216 },
  { name: 'Novo Sarajevo', lat: 43.8534, lng: 18.3793 },
  { name: 'Skenderija', lat: 43.8556, lng: 18.4136 },
  { name: 'Koševo', lat: 43.8718, lng: 18.4120 },
  { name: 'Ciglane', lat: 43.8666, lng: 18.4106 },
  { name: 'Hrasno', lat: 43.8486, lng: 18.3813 },
  { name: 'Alipašino Polje', lat: 43.8452, lng: 18.3476 },
];

const metersPerDegree = 111195;

// Over city distances we can use a flat map. Longitude degrees get
// shorter away from the equator, so scale them by the local latitude.
export function distanceMeters(lat, lng, point) {
  const meanLat = (lat + point.lat) / 2;
  const north = (point.lat - lat) * metersPerDegree;
  const east = (point.lng - lng) * metersPerDegree * Math.cos(meanLat * Math.PI / 180);
  return Math.hypot(north, east);
}

export function nearestNeighborhood(lat, lng) {
  let nearest;
  let shortest = Infinity;
  for (const center of neighborhoods) {
    const distance = distanceMeters(lat, lng, center);
    if (distance < shortest) {
      nearest = center.name;
      shortest = distance;
    }
  }
  return nearest;
}
