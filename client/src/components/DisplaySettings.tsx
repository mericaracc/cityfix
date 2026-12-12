import { useEffect, useState } from 'react'
import { useT } from '../i18n/useLanguage'
import usePanel from './usePanel'

// Keep saved values independent of the translated labels.
const sizes: [number, string][] = [[1, 'Normal'], [2, 'Large'], [3, 'Extra large']]
const contrasts: [string, string][] = [['standard', 'Standard'], ['high', 'High']]
const themes: [string, string][] = [['dark', 'Dark'], ['light', 'Light']]

type ChoicesProps<T> = {
  label: string
  options: [T, string][]
  selected: T
  onSelect: (value: T) => void
}

function Choices<T extends string | number>({ label, options, selected, onSelect }: ChoicesProps<T>) {
  const t = useT()
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-bold">{t(label)}</legend>
      <div className="flex flex-wrap gap-1">
        {options.map(([value, text]) => (
          <button key={value} type="button" aria-pressed={selected === value} onClick={() => onSelect(value)}
            className="secondary flex-auto px-2 text-sm aria-pressed:border-coral aria-pressed:bg-coral aria-pressed:text-on-accent">
            {t(text)}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export default function DisplaySettings() {
  const t = useT()
  const { wrapper, trigger, open, setOpen } = usePanel()
  // Start with the classes index.html already chose, including the OS preference.
  const [settings, setSettings] = useState(() => {
    const classes = document.documentElement.classList
    return {
      scale: [1, 2, 3].find(n => classes.contains('text-scale-' + n)) ?? 1,
      contrast: classes.contains('high-contrast') ? 'high' : 'standard',
      theme: classes.contains('light') ? 'light' : 'dark',
    }
  })

  // Apply and save all choices together so quick clicks cannot save stale values.
  useEffect(() => {
    const classes = document.documentElement.classList
    classes.remove('text-scale-1', 'text-scale-2', 'text-scale-3')
    classes.add('text-scale-' + settings.scale)
    classes.toggle('high-contrast', settings.contrast === 'high')
    classes.toggle('light', settings.theme === 'light')
    const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (themeColor) themeColor.content = settings.theme === 'light' ? '#F5F7FB' : '#0B1220'
    try {
      localStorage.setItem('cityfix-display', JSON.stringify(settings))
    } catch {
      // Keep the current choices for this visit even if storage is blocked.
    }
  }, [settings])

  return (
    <div ref={wrapper}>
      <button type="button" ref={trigger} onClick={() => setOpen(!open)} className="header-button font-bold"
        aria-label={t('Display settings')} aria-expanded={open} aria-controls={open ? 'display-settings' : undefined}>
        Aa
      </button>
      {open && (
        <section id="display-settings" aria-label={t('Display settings')} className="glass header-panel space-y-4">
          <Choices label="Text size" options={sizes} selected={settings.scale} onSelect={scale => setSettings(old => ({ ...old, scale }))} />
          <Choices label="Contrast" options={contrasts} selected={settings.contrast} onSelect={contrast => setSettings(old => ({ ...old, contrast }))} />
          <Choices label="Theme" options={themes} selected={settings.theme} onSelect={theme => setSettings(old => ({ ...old, theme }))} />
        </section>
      )}
    </div>
  )
}
