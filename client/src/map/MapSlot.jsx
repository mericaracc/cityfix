import { Component, Suspense } from 'react'
import MapLoading from './MapLoading'

// React can only catch rendering errors in a class component (there is no hook
// for it yet). This is the app's only class: if the map file fails to download,
// the page shows a message instead of going blank.
class MapErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className={'flex items-center justify-center rounded-xl bg-panel p-4 text-center text-sm ' + this.props.className}
        role="alert">
        {this.props.message}
      </div>
    )
  }
}

// Wraps a lazily loaded map: "Loading map…" while it downloads, `message` if it fails.
export default function MapSlot({ message, className = 'h-full', children }) {
  return (
    <MapErrorBoundary message={message} className={className}>
      <Suspense fallback={<MapLoading className={className} />}>{children}</Suspense>
    </MapErrorBoundary>
  )
}
