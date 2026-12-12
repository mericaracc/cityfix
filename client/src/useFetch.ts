import { useEffect, useState, type DependencyList } from 'react'
import { errorMessage } from './errors'

export default function useFetch<T>(load: (() => Promise<T>) | null, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!load) return // Wait for the session check on the home page.
    let active = true
    setError('')
    load()
      .then((result) => { if (active) setData(result) })
      .catch((err: unknown) => {
        if (!active) return
        setData(null)
        setError(errorMessage(err))
      })
    return () => { active = false }
    // Callers list the inputs to load. Inline functions change on every render.
  }, deps)

  return { data, error, loading: data === null && !error, setData }
}
