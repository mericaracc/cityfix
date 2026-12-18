import { Marker, Popup, type Map } from 'maplibre-gl'
import { categories } from '../categories'
import { statuses } from '../statuses'
import type { Translate } from '../i18n/useLanguage'
import type { Category, PublicReport } from '../types'

// A real button gives every pin keyboard focus and native Enter/Space clicks.
// No category yet (the report form) draws a hollow circle.
export function createPin(category: Category | '', t: Translate) {
  const item = category ? categories[category] : undefined
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'city-pin'
  button.dataset.tone = item?.tone ?? 'coral'
  button.setAttribute('aria-label', (item ? t(item.label) + ' — ' : '') + t('Problem location'))

  const span = document.createElement('span')
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS(svg.namespaceURI, 'path')
  // The hollow circle marks a location before the resident chooses a category.
  path.setAttribute('d', item?.glyph ?? 'M6 12a6 6 0 1 0 12 0a6 6 0 1 0-12 0')
  svg.append(path)
  span.append(svg)
  button.append(span)
  return button
}

export function createPopup() {
  // Leave room for the 46 px pin above the point, even on a short track map.
  return new Popup({
    maxWidth: 'min(15rem, 90%)',
    offset: {
      center: [0, 0], top: [0, 0], 'top-left': [0, 0], 'top-right': [0, 0], left: [0, 0], right: [0, 0],
      bottom: [0, -48], 'bottom-left': [0, -48], 'bottom-right': [0, -48],
    },
  })
}

export function openReport(map: Map, popup: Popup, report: PublicReport, t: Translate) {
  const content = document.createElement('div')
  const title = document.createElement('p')
  const status = document.createElement('span')
  const { label, tone } = statuses[report.status]
  // A resident's title may contain markup. Always display it as plain text.
  title.textContent = report.title
  title.className = 'popup-title'
  status.textContent = t(label)
  status.className = 'status-chip'
  status.dataset.tone = tone
  content.append(title, status)
  popup.remove().setLngLat(report).setDOMContent(content).addTo(map)
}

export function addReportPin(map: Map, report: PublicReport, t: Translate, onClick: () => void, pulse = false) {
  const { category, title, status } = report
  const element = createPin(category, t)
  element.setAttribute('aria-label', t(categories[category].label) + ' — ' + title + ', ' + t(statuses[status].label))
  if (pulse && status !== 'fixed') element.classList.add('pulsing')
  element.addEventListener('click', (event) => {
    // On the track page a click on the map itself closes the popup this click opens.
    event.stopPropagation()
    onClick()
  })
  return new Marker({ element, anchor: 'bottom', opacity: status === 'fixed' ? 0.55 : 1 })
    .setLngLat(report).addTo(map)
}
