import { useEffect, useState } from 'react'
import { errorMessage } from './errors'

// Pass a stable API function or useCallback. A refresh key can retry the same request.
export default function useFetch<T>(load: (() => Promise<T>) | null, refreshKey?: unknown) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [previous, setPrevious] = useState({ load, refreshKey })

  // Never display the previous report while its replacement is loading.
  if (previous.load !== load || previous.refreshKey !== refreshKey) {
    setPrevious({ load, refreshKey })
    // Keep the existing summary visible during a background refresh.
    if (previous.load !== load) setData(null)
    setError('')
  }

  useEffect(() => {
    if (!load) return
    let active = true
    load().then(result => {
      if (active) setData(result)
    }).catch((err: unknown) => {
      if (!active) return
      setData(null)
      setError(errorMessage(err))
    })
    return () => { active = false }
  }, [load, refreshKey])

  return { data, error, loading: data === null && !error, setData }
}
