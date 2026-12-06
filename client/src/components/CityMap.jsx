import { forwardRef } from 'react';
import { MapContainer, TileLayer } from 'react-leaflet';
import { MAP_CENTER, MAP_MAX_BOUNDS, MAP_ZOOM } from '../constants.js';

// Options that turn the map into a still picture: no dragging, zooming or keyboard focus.
const STATIC_OPTIONS = {
  dragging: false,
  zoomControl: false,
  doubleClickZoom: false,
  touchZoom: false,
  boxZoom: false,
  keyboard: false,
};

// The base map used on every page: OpenStreetMap tiles, kept inside Sarajevo.
// `label` names the map for screen readers. The map is always extra help:
// every page also shows the same information as text.
// The ref gives the Leaflet map object (used by the pin picker to read the centre).
const CityMap = forwardRef(function CityMap(
  { label, center = MAP_CENTER, zoom = MAP_ZOOM, interactive = true, className = '', children },
  ref
) {
  // react-leaflet hands unknown props to Leaflet, not to the <div>, so the
  // accessible name is set on Leaflet's container once the map is ready.
  function labelContainer(event) {
    const container = event.target.getContainer();
    container.setAttribute('role', 'region');
    container.setAttribute('aria-label', label);
  }

  return (
    <MapContainer
      ref={ref}
      center={center}
      zoom={zoom}
      minZoom={11}
      maxBounds={MAP_MAX_BOUNDS}
      maxBoundsViscosity={1}
      scrollWheelZoom={false} // so scrolling the page never gets stuck on the map
      whenReady={labelContainer}
      className={`z-0 overflow-hidden rounded-xl border border-rule ${className}`}
      {...(interactive ? {} : STATIC_OPTIONS)}
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      {children}
    </MapContainer>
  );
});

export default CityMap;
