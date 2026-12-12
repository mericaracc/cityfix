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
  // Added for search and more precise names; positions from OpenStreetMap (Nominatim), 2026-12-12.
  { name: 'Ilidža', lat: 43.8306, lng: 18.3077 },
  { name: 'Dobrinja', lat: 43.8291, lng: 18.3464 },
  { name: 'Otoka', lat: 43.8474, lng: 18.3656 },
  { name: 'Stup', lat: 43.8428, lng: 18.3243 },
  { name: 'Nedžarići', lat: 43.8368, lng: 18.3365 },
  { name: 'Buća Potok', lat: 43.8612, lng: 18.3585 },
  { name: 'Švrakino Selo', lat: 43.8423, lng: 18.3579 },
  { name: 'Mojmilo', lat: 43.8382, lng: 18.3462 },
  { name: 'Pofalići', lat: 43.8595, lng: 18.3908 },
  { name: 'Velešići', lat: 43.8650, lng: 18.3956 },
  { name: 'Kovačići', lat: 43.8522, lng: 18.4033 },
  { name: 'Vraca', lat: 43.8453, lng: 18.3948 },
  { name: 'Bistrik', lat: 43.8551, lng: 18.4301 },
  { name: 'Kovači', lat: 43.8612, lng: 18.4335 },
  { name: 'Bjelave', lat: 43.8638, lng: 18.4195 },
  { name: 'Mejtaš', lat: 43.8612, lng: 18.4194 },
  { name: 'Koševsko Brdo', lat: 43.8680, lng: 18.4047 },
  { name: 'Breka', lat: 43.8712, lng: 18.4174 },
  { name: 'Sedrenik', lat: 43.8730, lng: 18.4347 },
  { name: 'Vratnik', lat: 43.8623, lng: 18.4407 },
  { name: 'Alifakovac', lat: 43.8577, lng: 18.4371 },
  { name: 'Čengić Vila', lat: 43.8504, lng: 18.3741 },
  { name: 'Hrasno Brdo', lat: 43.8443, lng: 18.3817 },
  { name: 'Soukbunar', lat: 43.8503, lng: 18.4146 },
  { name: 'Logavina', lat: 43.8630, lng: 18.4280 },
];

const metersPerDegree = 111195;

// Over city distances we can use a flat map. Longitude degrees get
// shorter away from the equator, so scale them by the local latitude.
export function distanceMeters(lat: number, lng: number, point: { lat: number; lng: number }) {
  const meanLat = (lat + point.lat) / 2;
  const north = (point.lat - lat) * metersPerDegree;
  const east = (point.lng - lng) * metersPerDegree * Math.cos(meanLat * Math.PI / 180);
  return Math.hypot(north, east);
}

export function nearestNeighborhood(lat: number, lng: number) {
  let nearest = neighborhoods[0].name;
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
