const EARTH_RADIUS_METRES = 6371000;

const toRadians = (degrees) => (degrees * Math.PI) / 180;

/**
 * Distance in metres between two { lat, lng } points, measured along the
 * Earth's surface (haversine formula). Treating the Earth as a sphere is off by
 * well under 1%, which is plenty for "is this report near my pin?".
 */
export function distanceInMetres(from, to) {
  const deltaLat = toRadians(to.lat - from.lat);
  const deltaLng = toRadians(to.lng - from.lng);
  // h is the squared half chord length between the points (0 = same point, 1 = opposite sides).
  const h =
    Math.sin(deltaLat / 2) ** 2 +
    Math.cos(toRadians(from.lat)) * Math.cos(toRadians(to.lat)) * Math.sin(deltaLng / 2) ** 2;
  return 2 * EARTH_RADIUS_METRES * Math.asin(Math.sqrt(h));
}
