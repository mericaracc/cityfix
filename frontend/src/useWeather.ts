import { useEffect, useState } from 'react'
import { getWeather } from './api'
import type { WeatherData } from './types'

export default function useWeather() {
  const [weather, setWeather] = useState<WeatherData | null>()
  useEffect(() => {
    function updateWeather() {
      getWeather().then(setWeather).catch(() => setWeather(null))
    }
    updateWeather()
    const timer = setInterval(updateWeather, 10 * 60 * 1000)
    return () => clearInterval(timer)
  }, [])
  return weather
}
