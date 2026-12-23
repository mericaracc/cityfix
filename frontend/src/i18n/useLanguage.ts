import { createContext, useContext } from 'react'

export type Language = 'en' | 'bs'
export type Translate = (text: string, values?: Record<string, string | number>) => string

type LanguageSettings = {
  language: Language
  setLanguage: (language: Language) => void
  locale: string
  t: Translate
}

export const LanguageContext = createContext<LanguageSettings | null>(null)

export function useLanguage() {
  const settings = useContext(LanguageContext)
  if (!settings) throw new Error('useLanguage needs a LanguageProvider')
  return settings
}

export function useT() {
  return useLanguage().t
}
