import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Building2,
  ChevronLeft,
  HeartHandshake,
  Home,
  MoreVertical,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import type { Obituary, Sect } from './types'
import * as api from './services/api'
import ObituaryCard from './components/ObituaryCard'
import DetailView from './components/DetailView'
import SubmitForm from './components/SubmitForm'
import VendorDirectory from './components/VendorDirectory'
import AlertsForm from './components/AlertsForm'
import AdminView from './components/AdminView'
import PrayerGuide from './components/PrayerGuide'
import ChecklistView from './components/ChecklistView'
import { LANGS } from './i18n'
import { THEMES, useSettings, type PlatformMode, type Theme } from './context/settings'
import { PlatformBottomSheet, PlatformViewSwitcher } from './components/platform/PlatformPrimitives'
import { PlatformBanner, PlatformFeedbackProvider, usePlatformFeedback } from './components/platform/PlatformFeedback'

type Route =
  | { name: 'home' }
  | { name: 'detail'; id: string }
  | { name: 'submit' }
  | { name: 'vendors' }
  | { name: 'alerts' }
  | { name: 'admin' }
  | { name: 'pray' }
  | { name: 'checklist' }

type HomeTab = 'all' | 'upcoming' | 'today' | 'scholars'

function parseRoute(): Route {
  const h = window.location.hash.replace(/^#/, '')
  if (h.startsWith('/obituary/')) return { name: 'detail', id: decodeURIComponent(h.slice('/obituary/'.length)) }
  if (h === '/submit') return { name: 'submit' }
  if (h === '/vendors') return { name: 'vendors' }
  if (h === '/alerts') return { name: 'alerts' }
  if (h === '/admin') return { name: 'admin' }
  if (h === '/pray') return { name: 'pray' }
  if (h === '/checklist') return { name: 'checklist' }
  return { name: 'home' }
}

function go(path: string) {
  window.location.hash = path
}

function AppShell() {
  const { t, lang, setLang, theme, setTheme, platform, platformMode, setPlatformMode, textSize, toggleTextSize } = useSettings()
  const { toast } = usePlatformFeedback()
  const [route, setRoute] = useState<Route>(() => parseRoute())
  const [dataVersion, setDataVersion] = useState(0)

  const [community, setCommunity] = useState<Obituary[]>([])
  const [scholars, setScholars] = useState<Obituary[]>([])
  const [regions, setRegions] = useState<string[]>([])
  const [years, setYears] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Obituary | null>(null)
  const [duaGiven, setDuaGiven] = useState<Set<string>>(new Set())

  const [q, setQ] = useState('')
  const [region, setRegion] = useState('')
  const [sect, setSect] = useState<Sect | ''>('')
  const [year, setYear] = useState('')
  const [homeTab, setHomeTab] = useState<HomeTab>('all')
  const [androidSearchOpen, setAndroidSearchOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [bannerDismissed, setBannerDismissed] = useState(false)

  useEffect(() => {
    const onHash = () => setRoute(parseRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const refreshHome = useCallback(async () => {
    setLoading(true)
    const [c, s, r, y] = await Promise.all([
      api.listObituaries({ kind: 'community' }),
      api.listObituaries({ kind: 'scholar' }),
      api.listRegions(),
      api.listYears(),
    ])
    setCommunity(c)
    setScholars(s)
    setRegions(r)
    setYears(y)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refreshHome()
  }, [refreshHome, dataVersion])

  useEffect(() => {
    if (route.name !== 'detail') return
    let live = true
    api.getObituary(route.id).then((o) => {
      if (live) setSelected(o)
    })
    return () => {
      live = false
    }
  }, [route, dataVersion])

  const filteredCommunity = useMemo(() => {
    let list = community
    if (q) {
      const needle = q.toLowerCase()
      list = list.filter(
        (o) =>
          o.name.toLowerCase().includes(needle) ||
          (o.arabicName ?? '').toLowerCase().includes(needle) ||
          o.city.toLowerCase().includes(needle) ||
          o.biography.toLowerCase().includes(needle) ||
          (o.janazah?.mosque ?? '').toLowerCase().includes(needle),
      )
    }
    if (region) list = list.filter((o) => `${o.city}, ${o.state}`.includes(region) || o.city === region)
    if (sect) list = list.filter((o) => o.sect === sect)
    if (year) list = list.filter((o) => o.dateOfPassing.startsWith(year))
    if (homeTab === 'upcoming') list = list.filter((o) => o.janazah && new Date(o.janazah.datetime) >= new Date())
    if (homeTab === 'today')
      list = list.filter((o) => o.janazah && new Date(o.janazah.datetime).toDateString() === new Date().toDateString())
    return list
  }, [community, q, region, sect, year, homeTab])

  const filteredScholars = useMemo(() => {
    let list = scholars
    if (q) {
      const needle = q.toLowerCase()
      list = list.filter((o) => o.name.toLowerCase().includes(needle) || o.biography.toLowerCase().includes(needle))
    }
    if (sect) list = list.filter((o) => o.sect === sect)
    if (year) list = list.filter((o) => o.dateOfPassing.startsWith(year))
    return list
  }, [scholars, q, sect, year])

  const giveDua = async (id: string) => {
    if (duaGiven.has(id)) return
    const count = await api.incrementDua(id)
    setDuaGiven((prev) => new Set(prev).add(id))
    setCommunity((prev) => prev.map((o) => (o.id === id ? { ...o, duaCount: count } : o)))
    setScholars((prev) => prev.map((o) => (o.id === id ? { ...o, duaCount: count } : o)))
    setSelected((prev) => (prev && prev.id === id ? { ...prev, duaCount: count } : prev))
    toast(t('dua_offered_btn'))
  }

  if (route.name === 'admin') {
    return (
      <div className="flex min-h-screen flex-col">
        <header className="th-appbar sticky top-0 z-20">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
            <button onClick={() => go('/')} className="th-btn-secondary inline-flex items-center gap-1 px-2 py-1 text-sm">
              {platform === 'ios' ? <ChevronLeft className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
              <span>{t('nav_obituaries')}</span>
            </button>
            <span className={`font-display text-lg font-bold ${platform === 'ios' ? 'mx-auto' : ''}`}>
              Al-Baqaa — Admin
            </span>
            <span className="th-tertiary rounded-full px-2.5 py-0.5 text-[11px] font-bold">PRIVATE</span>
            <select
              aria-label={t('language')}
              value={lang}
              onChange={(e) => setLang(e.target.value as typeof lang)}
              className="th-input ms-auto rounded-lg px-2 py-1.5 text-sm"
            >
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          <AdminView onDataChanged={() => setDataVersion((v) => v + 1)} />
        </main>
      </div>
    )
  }

  const isNested = route.name === 'detail' || route.name === 'submit'
  const pageTitle =
    route.name === 'vendors'
      ? t('nav_vendors')
      : route.name === 'alerts'
        ? t('nav_alerts')
        : route.name === 'pray'
          ? t('nav_pray')
          : route.name === 'checklist'
            ? t('nav_checklist')
            : route.name === 'submit'
              ? t('nav_submit')
              : route.name === 'detail'
                ? selected?.name ?? t('nav_obituaries')
                : 'Al-Baqaa'

  const activeFiltersCount = [region, sect, year].filter(Boolean).length

  const bottomDestinations = [
    { id: 'home', label: t('nav_obituaries'), path: '/', icon: Home, active: route.name === 'home' || route.name === 'detail' },
    { id: 'vendors', label: t('nav_vendors'), path: '/vendors', icon: Building2, active: route.name === 'vendors' },
    { id: 'alerts', label: t('nav_alerts'), path: '/alerts', icon: Bell, active: route.name === 'alerts' },
    { id: 'pray', label: t('nav_pray'), path: '/pray', icon: BookOpen, active: route.name === 'pray' },
    { id: 'checklist', label: t('nav_checklist'), path: '/checklist', icon: HeartHandshake, active: route.name === 'checklist' },
  ]

  const forceMobileShell = platformMode !== 'auto'
  const mobileOnly = forceMobileShell ? '' : 'md:hidden'

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="skip-link">
        {t('skip_content')}
      </a>

      {/* Desktop Top Header (visible on md:+ when platformMode === 'auto') */}
      {!forceMobileShell && (
        <header className="th-header sticky top-0 z-30 hidden md:block">
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
            <button type="button" onClick={() => go('/')} className="flex items-center gap-3 text-start">
              <img src="favicon.svg" alt="" className="h-9 w-9" />
              <span>
                <span className="font-display block text-lg leading-tight font-bold">
                  Al-Baqaa <span className="font-arabic">البقاء</span>
                </span>
                <span className="block text-xs opacity-80">{t('tagline')}</span>
              </span>
            </button>
            <nav aria-label="Desktop navigation" className="ms-auto flex items-center gap-1">
              {bottomDestinations.map((dest) => (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => go(dest.path)}
                  aria-current={dest.active ? 'page' : undefined}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${
                    dest.active ? 'bg-white/15 underline underline-offset-4' : 'hover:bg-white/10'
                  }`}
                >
                  {dest.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => go('/submit')}
                className="th-secondary ms-2 px-4 py-1.5 text-sm font-bold transition"
              >
                + {t('nav_submit')}
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label="Settings"
                title="Display & Platform"
                className="ms-1 inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
            </nav>
          </div>
        </header>
      )}

      {/* Platform-Native Mobile Top App Bar */}
      <header className={`th-appbar sticky top-0 z-30 ${mobileOnly}`}>
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">
          {platform === 'ios' ? (
            <>
              {/* iOS Left: Back button when nested, or Settings trigger on root */}
              <div className="flex min-w-[76px] items-center justify-start">
                {isNested ? (
                  <button
                    type="button"
                    onClick={() => go('/')}
                    className="th-btn-secondary inline-flex items-center gap-0.5 py-1.5 pe-2 text-[17px] font-normal"
                  >
                    <ChevronLeft className="h-5 w-5" />
                    <span>{t('back')}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    aria-label="Settings"
                    className="th-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-full"
                  >
                    <SlidersHorizontal className="h-5 w-5" />
                  </button>
                )}
              </div>

              {/* iOS Center: Centered navigation title */}
              <button
                type="button"
                onClick={() => go('/')}
                className="flex min-w-0 flex-1 items-center justify-center gap-2 text-center"
              >
                <span className="font-display truncate text-[17px] font-semibold">
                  {pageTitle}
                </span>
                {route.name === 'home' && <span className="font-arabic text-base opacity-80">البقاء</span>}
              </button>

              {/* iOS Right: Add (+) action in top-right */}
              <div className="flex min-w-[76px] items-center justify-end gap-1">
                {route.name !== 'submit' && (
                  <button
                    type="button"
                    onClick={() => go('/submit')}
                    aria-label={t('nav_submit')}
                    title={t('nav_submit')}
                    className="th-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-full"
                  >
                    <Plus className="h-6 w-6" />
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              {/* Android Left: Up arrow when nested + Left-aligned title */}
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                {isNested ? (
                  <button
                    type="button"
                    onClick={() => go('/')}
                    aria-label={t('back')}
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-white/10"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                ) : (
                  <img src="favicon.svg" alt="" className="h-8 w-8 shrink-0" />
                )}
                <button type="button" onClick={() => go('/')} className="min-w-0 text-start">
                  <span className="font-display block truncate text-xl font-medium tracking-tight">
                    {pageTitle}{' '}
                    {route.name === 'home' && <span className="font-arabic text-base opacity-80">البقاء</span>}
                  </span>
                </button>
              </div>

              {/* Android Right: Search icon in top-right + 3-dot kebab menu */}
              <div className="flex shrink-0 items-center gap-1">
                {route.name === 'home' && (
                  <button
                    type="button"
                    onClick={() => setAndroidSearchOpen((v) => !v)}
                    aria-label="Search"
                    aria-expanded={androidSearchOpen}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"
                  >
                    {androidSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="More options"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-white/10"
                >
                  <MoreVertical className="h-5 w-5" />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Android Expandable Top Search Bar */}
        {platform === 'android' && route.name === 'home' && androidSearchOpen && (
          <div className="th-hairline border-t bg-[var(--surface)] px-4 py-3 text-[var(--ink)]">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="th-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2" />
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t('search_ph')}
                  className="th-input w-full rounded-full py-2 ps-9 pe-9 text-sm"
                  autoFocus
                />
                {q && (
                  <button
                    type="button"
                    onClick={() => setQ('')}
                    aria-label="Clear search"
                    className="th-muted absolute end-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setFiltersOpen(true)}
                className="th-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Filters{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      <main
        id="main"
        className={`mx-auto w-full max-w-6xl flex-1 px-4 py-6 ${
          platform === 'ios' && route.name === 'home' ? 'pb-40' : 'pb-28'
        } ${forceMobileShell ? '' : 'md:pb-8'}`}
      >
        {route.name === 'home' && (
          <>
            <section className="th-hero p-5 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold sm:text-3xl">{t('hero_title')}</h1>
                <span className="th-secondary rounded-full px-3 py-1 text-xs font-semibold">
                  {t('footer_free')}
                </span>
              </div>
              <p className="mt-2.5 max-w-3xl text-sm leading-relaxed opacity-90 sm:text-base">{t('hero_sub')}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => go('/pray')}
                  className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold transition hover:bg-white/25 sm:text-sm"
                >
                  🕌 {t('nav_pray')}
                </button>
                <button
                  type="button"
                  onClick={() => go('/checklist')}
                  className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold transition hover:bg-white/25 sm:text-sm"
                >
                  🤲 {t('nav_checklist')}
                </button>
              </div>
              {/* Desktop Inline Search & Filters (md:+ in auto mode) */}
              {!forceMobileShell && (
                <div className="mt-5 hidden gap-3 md:grid md:grid-cols-4">
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder={t('search_ph')}
                    className="th-input rounded-xl px-4 py-2.5 text-sm md:col-span-2"
                  />
                  <select value={region} onChange={(e) => setRegion(e.target.value)} className="th-input rounded-xl px-3 py-2.5 text-sm">
                    <option value="">{t('city_ph')}</option>
                    {regions.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <select value={sect} onChange={(e) => setSect(e.target.value as Sect | '')} className="th-input min-w-0 flex-1 rounded-xl px-2.5 py-2.5 text-sm">
                      <option value="">{t('all_traditions')}</option>
                      <option value="Sunni">Sunni</option>
                      <option value="Shia">Shia</option>
                      <option value="Non-denominational">Non-denominational</option>
                    </select>
                    <select value={year} onChange={(e) => setYear(e.target.value)} className="th-input w-24 rounded-xl px-2.5 py-2.5 text-sm">
                      <option value="">{t('all_years')}</option>
                      {years.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </section>

            {/* Tier 2 Persistent Banner (Android Material Banner / iOS inline notice) */}
            {!bannerDismissed && (
              <div className="mt-4">
                <PlatformBanner
                  message={t('pray_link_detail')}
                  actionLabel={t('nav_pray')}
                  onAction={() => go('/pray')}
                  onDismiss={() => setBannerDismissed(true)}
                />
              </div>
            )}

            {/* Same-screen View Switcher: iOS Segmented Control vs Android Tab Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <PlatformViewSwitcher<HomeTab>
                ariaLabel="Obituary view filter"
                value={homeTab}
                onChange={setHomeTab}
                options={[
                  { value: 'all', label: 'All', badge: community.length },
                  { value: 'upcoming', label: t('upcoming_only') },
                  { value: 'today', label: t('today_only') },
                  { value: 'scholars', label: t('scholars_only'), badge: scholars.length },
                ]}
              />
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setRegion('')
                    setSect('')
                    setYear('')
                  }}
                  className="th-btn-secondary px-2.5 py-1 text-xs"
                >
                  Clear filters ({activeFiltersCount})
                </button>
              )}
            </div>

            {loading ? (
              <p className="th-muted mt-10 text-center">{t('loading')}</p>
            ) : (
              <>
                {homeTab !== 'scholars' && (
                  <>
                    <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {filteredCommunity.map((o) => (
                        <ObituaryCard
                          key={o.id}
                          obituary={o}
                          onOpen={(id) => go(`/obituary/${id}`)}
                          onQuickDua={giveDua}
                          duaGiven={duaGiven.has(o.id)}
                        />
                      ))}
                    </div>
                    {filteredCommunity.length === 0 && <p className="th-muted mt-8 text-center">{t('no_results')}</p>}
                  </>
                )}
                {(homeTab === 'scholars' || (homeTab === 'all' && !q && !sect && !year && !region)) &&
                  filteredScholars.length > 0 && (
                    <section className="mt-10">
                      <h2 className="font-display text-xl font-bold sm:text-2xl">🎓 {t('notable_scholars')}</h2>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredScholars.map((o) => (
                          <ObituaryCard
                            key={o.id}
                            obituary={o}
                            onOpen={(id) => go(`/obituary/${id}`)}
                            onQuickDua={giveDua}
                            duaGiven={duaGiven.has(o.id)}
                          />
                        ))}
                      </div>
                    </section>
                  )}
                {homeTab === 'scholars' && filteredScholars.length === 0 && (
                  <p className="th-muted mt-8 text-center">{t('no_results')}</p>
                )}
              </>
            )}
          </>
        )}

        {route.name === 'detail' &&
          (selected ? (
            <DetailView obituary={selected} onBack={() => go('/')} onDua={giveDua} duaGiven={duaGiven.has(selected.id)} />
          ) : (
            <p className="th-muted text-center">{t('loading')}</p>
          ))}

        {route.name === 'submit' && <SubmitForm />}
        {route.name === 'vendors' && <VendorDirectory />}
        {route.name === 'alerts' && <AlertsForm />}
        {route.name === 'pray' && <PrayerGuide />}
        {route.name === 'checklist' && <ChecklistView />}

        <footer className="th-hairline mt-12 border-t pt-6 text-center text-xs">
          <p className="font-arabic text-base" dir="rtl" lang="ar">
            إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ
          </p>
          <p className="th-muted mt-1">Al-Baqaa · {t('footer_free')} · Built by Bara Zalloum (ViperSurf)</p>
        </footer>
      </main>

      {/* iOS Bottom-Anchored Search Bar (above Tab Bar on Home) */}
      {platform === 'ios' && route.name === 'home' && (
        <div className={`th-tabbar fixed inset-x-0 bottom-[calc(52px+env(safe-area-inset-bottom))] z-20 px-3 py-2 ${mobileOnly}`}>
          <div className="mx-auto flex max-w-6xl items-center gap-2">
            <div className="relative flex-1">
              <Search className="th-muted pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('search_ph')}
                className="th-input w-full rounded-[10px] py-1.5 ps-9 pe-8 text-sm"
              />
              {q && (
                <button
                  type="button"
                  onClick={() => setQ('')}
                  aria-label="Clear search"
                  className="th-muted absolute end-2 top-1/2 -translate-y-1/2"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              aria-label="Filters"
              className={`rounded-[10px] px-3 py-1.5 text-sm font-medium ${
                activeFiltersCount > 0 ? 'th-primary' : 'th-btn-secondary'
              }`}
            >
              <SlidersHorizontal className="inline h-4 w-4" />
              {activeFiltersCount > 0 && <span className="ms-1">{activeFiltersCount}</span>}
            </button>
          </div>
        </div>
      )}

      {/* Android Bottom-Right Floating Action Button (FAB) for Add (+) */}
      {platform === 'android' && route.name !== 'submit' && (
        <button
          type="button"
          onClick={() => go('/submit')}
          aria-label={t('nav_submit')}
          title={t('nav_submit')}
          className={`th-fab fixed end-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-30 inline-flex h-14 items-center gap-2 px-4 font-medium transition active:scale-95 ${mobileOnly}`}
        >
          <Plus className="h-6 w-6" />
          <span className="hidden text-sm sm:inline">{t('nav_submit')}</span>
        </button>
      )}

      {/* Platform-Native Bottom Tab Bar (iOS) / Bottom Navigation Bar (Android) */}
      <nav aria-label="Primary navigation" className={`th-tabbar fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)] ${mobileOnly}`}>
        <div className="mx-auto flex max-w-6xl items-stretch justify-around">
          {bottomDestinations.map((dest) => {
            const Icon = dest.icon
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => go(dest.path)}
                aria-current={dest.active ? 'page' : undefined}
                className={`flex flex-1 flex-col items-center justify-center gap-0.5 transition ${
                  platform === 'ios' ? 'py-1.5' : 'py-2'
                } ${dest.active ? 'th-accent-primary' : 'th-muted hover:text-[var(--ink)]'}`}
              >
                <span
                  className={`inline-flex items-center justify-center transition ${
                    platform === 'android' && dest.active
                      ? 'th-primary-subtle rounded-full px-4 py-1'
                      : 'px-2 py-0.5'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span className="max-w-[76px] truncate text-[11px] font-medium">{dest.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* Filters Bottom Sheet */}
      <PlatformBottomSheet open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
        <div className="grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium">
            {t('city_ph')}
            <select value={region} onChange={(e) => setRegion(e.target.value)} className="th-input rounded-xl px-3 py-2.5">
              <option value="">{t('city_ph')}</option>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t('all_traditions')}
            <select value={sect} onChange={(e) => setSect(e.target.value as Sect | '')} className="th-input rounded-xl px-3 py-2.5">
              <option value="">{t('all_traditions')}</option>
              <option value="Sunni">Sunni</option>
              <option value="Shia">Shia</option>
              <option value="Non-denominational">Non-denominational</option>
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            {t('all_years')}
            <select value={year} onChange={(e) => setYear(e.target.value)} className="th-input rounded-xl px-3 py-2.5">
              <option value="">{t('all_years')}</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => {
              setRegion('')
              setSect('')
              setYear('')
              setFiltersOpen(false)
            }}
            className="th-btn-secondary py-2 text-sm"
          >
            Reset all filters
          </button>
        </div>
      </PlatformBottomSheet>

      {/* Settings Bottom Sheet (Language, 3-Accent Theme, Platform UI Mode, A+ Text Size) */}
      <PlatformBottomSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Display & Platform">
        <div className="grid gap-5">
          <label className="grid gap-1.5 text-sm font-medium">
            {t('language')}
            <select
              aria-label={t('language')}
              value={lang}
              onChange={(e) => setLang(e.target.value as typeof lang)}
              className="th-input rounded-xl px-3 py-2.5"
            >
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>

          <div className="grid gap-1.5 text-sm font-medium">
            <span>{t('theme')}</span>
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map((th: Theme) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => setTheme(th)}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                    theme === th ? 'th-primary' : 'th-surface2 th-border border'
                  }`}
                >
                  {th === 'emerald' ? t('theme_emerald') : th === 'white' ? t('theme_white') : `${t('theme_black')} (OLED)`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-1.5 text-sm font-medium">
            <span>Platform UI Convention</span>
            <div className="grid grid-cols-3 gap-2">
              {(['auto', 'ios', 'android'] as PlatformMode[]).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPlatformMode(pm)}
                  className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                    platformMode === pm ? 'th-primary' : 'th-surface2 th-border border'
                  }`}
                >
                  {pm === 'auto' ? `Auto (${platform.toUpperCase()})` : pm === 'ios' ? 'iOS (HIG)' : 'Android (M3)'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{t('text_size')}</span>
            <button
              type="button"
              onClick={toggleTextSize}
              aria-pressed={textSize === 'large'}
              className={`rounded-xl px-4 py-2 text-sm font-bold ${
                textSize === 'large' ? 'th-primary' : 'th-surface2 th-border border'
              }`}
            >
              A+ {textSize === 'large' ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      </PlatformBottomSheet>
    </div>
  )
}

export default function App() {
  return (
    <PlatformFeedbackProvider>
      <AppShell />
    </PlatformFeedbackProvider>
  )
}
