import L from 'leaflet';
import { categoryLetter, findStatus } from './constants.js';

// Map markers are small HTML elements (L.divIcon) styled with Tailwind classes.
// This also avoids Leaflet's default image icons, whose file paths break in Vite builds.
// className: '' removes Leaflet's default white box around a divIcon.

// Square markers match the square swatches in the map legend (IssuesMap).
// Colour shows the status, the letter shows the category, so neither relies on colour alone.
// The letter is aria-hidden: the marker's `title` (set in IssuesMap) gives the full text instead.
export function issueIcon(issue) {
  return L.divIcon({
    className: '',
    html: `<span aria-hidden="true" class="flex h-8 w-8 items-center justify-center rounded border-2 border-white text-sm font-black outline outline-1 outline-ink ${
      findStatus(issue.status).markerClass
    }">${categoryLetter(issue.category)}</span>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -16],
  });
}

// The pin a reporter places on the report form.
export const pinIcon = L.divIcon({
  className: '',
  html: '<span aria-hidden="true" class="block h-6 w-6 rounded border-4 border-white bg-signal outline outline-2 outline-signal"></span>',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});
