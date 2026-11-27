import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { LANGS, translate, type Lang, type TKey } from '../i18n'

export type Theme = 'emerald' | 'white' | 'black'
export const THEMES: Theme[] = ['emerald', 'white', 'black']

export type Platform = 'ios' | 'android'
export type PlatformMode = 'auto' | Platform

export type TextSize = 'normal' | 'large'

interface Settings {
  lang: Lang
  setLang: (l: Lang) => void
  theme: Theme
  setTheme: (t: Theme) => void
  platform: Platform
  platformMode: PlatformMode
  setPlatformMode: (p: PlatformMode) => void
  textSize: TextSize
  toggleTextSize: () => void
  t: (key: TKey) => string
  dir: 'ltr' | 'rtl'
}

const Ctx = createContext<Settings | null>(null)

function stored<T extends string>(key: string, fallback: T): T {
  try {
    return (localStorage.getItem(key) as T) || fallback
  } catch {
    return fallback
  }
}

function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'ios'
  const ua = navigator.userAgent || ''
  if (/Android/i.test(ua)) return 'android'
  if (/iPhone|iPad|iPod|Macintosh/i.test(ua)) return 'ios'
  return 'android'
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => stored('albaqaa.lang', 'en' as Lang))
  const [theme, setThemeState] = useState<Theme>(() => stored('albaqaa.theme', 'emerald' as Theme))
  const [platformMode, setPlatformModeState] = useState<PlatformMode>(() => stored('albaqaa.platform', 'auto' as PlatformMode))
  const [textSize, setTextSizeState] = useState<TextSize>(() => stored('albaqaa.textSize', 'normal' as TextSize))

  const dir = useMemo(() => LANGS.find((l) => l.code === lang)?.dir ?? 'ltr', [lang])
  const platform: Platform = useMemo(
    () => (platformMode === 'auto' ? detectPlatform() : platformMode),
    [platformMode],
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.dataset.platform = platform
    document.documentElement.dataset.textsize = textSize
    document.documentElement.lang = lang
    document.documentElement.dir = dir
  }, [theme, platform, lang, dir, textSize])

  const value: Settings = {
    lang,
    theme,
    platform,
    platformMode,
    textSize,
    toggleTextSize: () => {
      const next: TextSize = textSize === 'normal' ? 'large' : 'normal'
      setTextSizeState(next)
      try { localStorage.setItem('albaqaa.textSize', next) } catch { /* ignore */ }
    },
    dir,
    setLang: (l) => {
      setLangState(l)
      try { localStorage.setItem('albaqaa.lang', l) } catch { /* ignore */ }
    },
    setTheme: (th) => {
      setThemeState(th)
      try { localStorage.setItem('albaqaa.theme', th) } catch { /* ignore */ }
    },
    setPlatformMode: (pm) => {
      setPlatformModeState(pm)
      try { localStorage.setItem('albaqaa.platform', pm) } catch { /* ignore */ }
    },
    t: (key) => translate(lang, key),
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useSettings(): Settings {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useSettings outside SettingsProvider')
  return ctx
}
