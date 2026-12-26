import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { ErrorEvent, Map } from 'maplibre-gl'
import { useT } from '../i18n/useLanguage'
import styles from './SatelliteControl.module.css'

const imagery = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer'

// Keep the street style underneath so missing tiles never leave a blank map.
// Drawing below the heatmap keeps all report layers, filters and camera state intact.
function switchLayer(map: Map, enabled: boolean) {
  if (enabled) {
    map.addSource('satellite', {
      type: 'raster', tiles: [imagery + '/tile/{z}/{y}/{x}'], tileSize: 256, maxzoom: 19,
      attribution: '<a href="' + imagery + '" target="_blank" rel="noopener">Esri World Imagery</a> · Maxar, Earthstar Geographics',
    })
    map.addLayer({
      id: 'satellite', type: 'raster', source: 'satellite',
      paint: { 'raster-saturation': -0.15, 'raster-brightness-max': 0.88 },
    }, 'report-heatmap')
  } else {
    map.removeLayer('satellite')
    map.removeSource('satellite')
  }
  map.getContainer().classList.toggle(styles.satellite, enabled)
  map.setLayoutProperty('buildings-3d', 'visibility', enabled ? 'none' : 'visible')
  map.setPaintProperty('cluster', 'circle-stroke-color', enabled ? '#FFFFFF' : '#FF5A5F')
  map.setPaintProperty('cluster-glow', 'circle-color', enabled ? '#091424' : '#FF5A5F')
}

type SatelliteProps = { map: Map; active: boolean; setActive: (active: boolean) => void }

export default function SatelliteControl({ map, active, setActive }: SatelliteProps) {
  const t = useT()
  const [host] = useState(() => {
    const element = document.createElement('div')
    element.className = 'maplibregl-ctrl'
    return element
  })
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (active !== Boolean(map.getLayer('satellite'))) switchLayer(map, active)
  }, [map, active])

  useEffect(() => {
    // Share MapLibre's bottom-right stack so the control sits above wrapping credits.
    const control = { onAdd: () => host, onRemove: () => host.remove() }
    map.addControl(control, 'bottom-right')
    const onError = (event: ErrorEvent & { sourceId?: string }) => {
      if (event.sourceId !== 'satellite' || !map.getLayer('satellite')) return
      switchLayer(map, false)
      setActive(false)
      setFailed(true)
    }
    map.on('error', onError)
    return () => {
      map.off('error', onError)
      if (map.hasControl(control)) map.removeControl(control)
    }
  }, [map, host, setActive])

  function toggle() {
    setFailed(false)
    setActive(!active)
  }

  return createPortal(
    <div className={styles.control}>
      {failed && <span role="status">{t('Satellite unavailable. Showing streets.')}</span>}
      <button type="button" className={styles.toggle} onClick={toggle}
        data-active={active}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 7l10-5 10 5-10 5z" fill="currentColor" />
          <path d="M2 12l10 5 10-5M2 17l10 5 10-5" />
        </svg>
        {active ? t('Streets') : t('Satellite')}
      </button>
    </div>, host,
  )
}
