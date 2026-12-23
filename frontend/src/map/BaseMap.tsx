import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Map, NavigationControl, setWorkerUrl, type ErrorEvent } from 'maplibre-gl'
// MapLibre looks for its worker file next to its own code. The build bundles that code, so the
// worker would be missing; `?url` makes Vite copy the file and give us its address.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useLanguage, type Translate } from '../i18n/useLanguage'
import { applyMapStyle, styleUrl, type MapTheme } from './mapStyle'
import type { MapView } from './view'
import styles from './BaseMap.module.css'

setWorkerUrl(workerUrl)

function mapCredit(t: Translate) {
  const link = (href: string, text: string) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`
  return t('{tiles} {copyright} Data from {osm}', {
    tiles: link('https://openfreemap.org', 'OpenFreeMap'),
    copyright: link('https://www.openmaptiles.org/', '&copy; OpenMapTiles'),
    osm: link('https://www.openstreetmap.org/copyright', 'OpenStreetMap'),
  })
}

type BaseMapProps = {
  view: MapView
  fallback: string
  // Children draw on the map once its style has loaded.
  children: (map: Map) => ReactNode
}

// The display settings switch the theme by changing the class on <html>.
// Watch that class so the map can follow the theme.
function usePageTheme(): MapTheme {
  const read = (): MapTheme => document.documentElement.classList.contains('light') ? 'light' : 'dark'
  const [theme, setTheme] = useState(read)
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(read()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])
  return theme
}

export default function BaseMap(props: BaseMapProps) {
  const { language, t } = useLanguage()
  const theme = usePageTheme()
  // MapLibre reads its control labels and style only when the map is created,
  // so a new language or theme builds a new map.
  return <LocalizedMap key={language + theme} t={t} theme={theme} {...props} />
}

function LocalizedMap({ view, fallback, children, t, theme }: BaseMapProps & { t: Translate; theme: MapTheme }) {
  // Refs hold the map's DOM element and the first view; changing them must not re-render.
  const container = useRef<HTMLDivElement>(null)
  const initialView = useRef(view)
  const [map, setMap] = useState<Map | null>(null)
  const [failed, setFailed] = useState(false)
  const unavailable = useRef<HTMLParagraphElement>(null)

  // MapLibre owns the canvas and observes the container's size. Changing pins
  // or typing in the report form should never create a second map.
  useEffect(() => {
    let instance: Map
    try {
      instance = new Map({
        container: container.current!,
        style: styleUrl(theme),
        // The tile server writes its credit line in English. Keep the same links
        // (the credit is required) but translate the words around them.
        transformStyle: (_previous, style) => {
          const tiles = style.sources.openmaptiles
          if (tiles.type === 'vector') tiles.attribution = mapCredit(t)
          return style
        },
        locale: {
          'Map.Title': t('Map'),
          'NavigationControl.ZoomIn': t('Zoom in'),
          'NavigationControl.ZoomOut': t('Zoom out'),
          'NavigationControl.ResetBearing': t('Drag to rotate map, click to reset north'),
          'AttributionControl.ToggleAttribution': t('Toggle attribution'),
          'Popup.Close': t('Close popup'),
        },
        attributionControl: { compact: false },
        ...initialView.current,
      })
    } catch {
      // A browser without WebGL can still use the list or neighborhood select.
      if (unavailable.current) unavailable.current.hidden = false
      return
    }

    if (unavailable.current) unavailable.current.hidden = true
    instance.addControl(new NavigationControl({
      showCompass: (initialView.current.pitch ?? 0) > 0,
      visualizePitch: true,
    }), 'top-left')
    instance.on('error', (event: ErrorEvent & { sourceId?: string }) => {
      // A missing icon or font alone does not make the map unusable.
      if (!instance.getStyle() || event.sourceId === 'openmaptiles' || !navigator.onLine) {
        setFailed(true)
      }
    })
    instance.on('sourcedata', (event) => {
      if (event.sourceId === 'openmaptiles' && event.tile?.state === 'loaded') setFailed(false)
    })
    instance.once('style.load', () => {
      applyMapStyle(instance, theme)
      setMap(instance)
    })
    return () => instance.remove()
  }, [t, theme])

  return (
    <div className={styles.frame}>
      <div ref={container} className={styles.container} />
      {map && children(map)}
      <p ref={unavailable} hidden={!failed} className={styles.fallback} role="alert">
        {fallback}
      </p>
    </div>
  )
}
