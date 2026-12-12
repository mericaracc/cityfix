import { createContext, useCallback, useContext, useLayoutEffect, useState } from 'react'
import bs from './bs'

const LanguageContext = createContext(null)
const storageKey = 'cityfix.language'

function initialLanguage() {
  try {
    const saved = localStorage.getItem(storageKey)
    if (saved === 'bs' || saved === 'en') return saved
  } catch {
    // Private browsing can block storage. The switch still works for this visit.
  }
  return /^(bs|hr|sr)/i.test(navigator.language) ? 'bs' : 'en'
}

export function LanguageProvider({ children }) {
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

  const t = useCallback((text, values) => {
    const message = language === 'bs' && Object.hasOwn(bs, text) ? bs[text] : text
    if (!values) return message
    return message.replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder)
  }, [language])

  return (
    <LanguageContext.Provider value={{ language, setLanguage, locale, t }}>
      {children}
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  return useContext(LanguageContext)
}

export function useT() {
  return useLanguage().t
}
