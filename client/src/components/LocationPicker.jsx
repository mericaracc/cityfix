import { useRef } from 'react';
import { Marker, useMapEvents } from 'react-leaflet';
import { pinIcon } from '../mapIcons.js';
import CityMap from './CityMap.jsx';
import { FieldError } from './TextField.jsx';

// Six decimals is about 10 cm: more than enough to find a pothole.
function roundLocation({ lat, lng }) {
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
}

// useMapEvents only works inside the map, so this tiny component listens for clicks there.
function PlacePinOnClick({ onPlace }) {
  useMapEvents({ click: (event) => onPlace(roundLocation(event.latlng)) });
  return null;
}

// Optional map pin for the report form. Mouse and touch users click the map;
// keyboard users move the map with the arrow keys and press &quot;Place pin at map centre&quot;.
// `location` is { lat, lng } or null.
export default function LocationPicker({ location, error, onChange }) {
  const mapRef = useRef(null);
  const placeButtonRef = useRef(null);

  function handlePlaceAtCentre() {
    onChange(roundLocation(mapRef.current.getCenter()));
  }

  function handleRemove() {
    onChange(null);
    placeButtonRef.current.focus(); // the Remove button disappears, so keep focus nearby
  }

  const describedBy = ['location-hint', error && 'location-error'].filter(Boolean).join(' ');

  return (
    <fieldset>
      <legend className="label">
        Pin on the map <span className="font-normal text-slate-600">(optional)</span>
      </legend>
      <p id="location-hint" className="mb-2 text-sm text-slate-600">
        Click or tap the map where the problem is. With a keyboard, focus the map, move it with the arrow keys and
        press &quot;Place pin at map centre&quot;. You can skip this: the district and address are enough.
      </p>

      <CityMap ref={mapRef} label="Map of Sarajevo for placing an optional pin" className="h-72 sm:h-80">
        <PlacePinOnClick onPlace={onChange} />
        {/* Not interactive, so a click on the pin still reaches the map and moves the pin. */}
        {location && <Marker position={[location.lat, location.lng]} icon={pinIcon} interactive={false} keyboard={false} />}
      </CityMap>

      <p aria-live="polite" className="mt-2 font-medium">
        {location ? `Pin placed at latitude ${location.lat}, longitude ${location.lng}.` : 'No pin placed.'}
      </p>

      <div className="mt-2 flex flex-wrap gap-3">
        <button
          ref={placeButtonRef}
          id="place-pin"
          type="button"
          onClick={handlePlaceAtCentre}
          aria-describedby={describedBy}
          className="btn-secondary"
        >
          Place pin at map centre
        </button>
        {location && (
          <button type="button" onClick={handleRemove} className="btn-secondary">
            Remove pin
          </button>
        )}
      </div>
      {error && <FieldError id="location-error">{error}</FieldError>}
    </fieldset>
  );
}
