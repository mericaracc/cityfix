import { useEffect, useState } from 'react'

export default function useFetch(load, deps) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!load) return // Wait for the session check on the home page.
    let active = true
    setError('')
    load()
      .then((result) => { if (active) setData(result) })
      .catch((err) => {
        if (!active) return
        setData(null)
        setError(err.message)
      })
    return () => { active = false }
    // Callers list the inputs to load. Inline functions change on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  return { data, error, loading: data === null && !error, setData }
}
