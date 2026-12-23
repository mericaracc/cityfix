import { useLayoutEffect, useState, type ReactNode } from 'react'
import { LanguageContext, type Language, type Translate } from './useLanguage'
import bs from './bs'

type LanguageProviderProps = { children: ReactNode }
const storageKey = 'cityfix.language'

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'bs' || saved === 'en') return saved
  } catch {
    // Private browsing can block storage. The switch still works for this visit.
  }
  return /^(bs|hr|sr)/i.test(navigator.language) ? 'bs' : 'en'
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [language, setLanguage] = useState(initialLanguage)
  // Chrome ships incomplete Bosnian number/date data ("-6 h", "6 days").
  // Croatian uses the same words for these ("prije 6 h", "6 dana"), so Intl
  // formats Bosnian with hr-BA. Month names differ, so dates stay numeric.
  const locale = language === 'bs' ? 'hr-BA' : 'en-GB'

  // Save the language before the remounted pages fetch their data in useEffect.
  useLayoutEffect(() => {
    document.documentElement.lang = language
    try {
      localStorage.setItem(storageKey, language)
    } catch {
      // Storage is optional.
    }
  }, [language])

  const t: Translate = (text, values) => {
    const message = language === 'bs' && Object.hasOwn(bs, text) ? bs[text] : text
    if (!values) return message
    return message.replace(/\{(\w+)\}/g, (placeholder, name: string) => String(values[name] ?? placeholder))
  }

  return (
    <LanguageContext value={{ language, setLanguage, locale, t }}>
      {children}
    </LanguageContext>
  )
}
