import { useLanguage } from './i18n/useLanguage'

export function formatDays(days: number, locale: string) {
  return new Intl.NumberFormat(locale, { style: 'unit', unit: 'day', unitDisplay: 'long' }).format(days)
}

export function useRelativeTime() {
  const { t, locale } = useLanguage()
  // Intl handles Bosnian endings (1 sat, 2 sata, 5 sati).
  const time = new Intl.RelativeTimeFormat(locale, { style: 'short' })
  return function relativeTime(date: string) {
    const minutes = Math.floor((Date.now() - Date.parse(date)) / 60000)
    if (minutes < 1) return t('Just now')
    if (minutes < 60) return time.format(-minutes, 'minute')
    if (minutes < 1440) return time.format(-Math.floor(minutes / 60), 'hour')
    return time.format(-Math.floor(minutes / 1440), 'day')
  }
}
