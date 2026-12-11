// Shown while the map code (MapLibre, about 1 MB) is still downloading.
// The map is loaded as a separate file so pages without a map open faster.
export default function MapLoading({ className = 'h-full' }) {
  return (
    <div className={'flex items-center justify-center rounded-xl bg-panel text-sm text-muted ' + className}
      role="status">
      Loading map…
    </div>
  )
}
