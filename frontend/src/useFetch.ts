import { useEffect, useState } from 'react'
import { errorMessage } from './errors'

// Pass the API function directly. A refresh key retries the same request.
export default function useFetch<T, A = void>(
  load: ((arg: A) => Promise<T>) | null, refreshKey?: unknown, arg?: A,
) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [previous, setPrevious] = useState({ load, refreshKey, arg })

  // Never display the previous report while its replacement is loading.
  const requestChanged = previous.load !== load || previous.arg !== arg
  if (requestChanged || previous.refreshKey !== refreshKey) {
    setPrevious({ load, refreshKey, arg })
    // Keep the existing summary visible during a background refresh.
    if (requestChanged) setData(null)
    setError('')
  }

  useEffect(() => {
    if (!load) return
    let active = true
    load(arg as A).then(result => {
      if (active) setData(result)
    }).catch((err: unknown) => {
      if (!active) return
      setData(null)
      setError(errorMessage(err))
    })
    return () => { active = false }
  }, [load, refreshKey, arg])

  return { data, error, loading: data === null && !error, setData }
}
