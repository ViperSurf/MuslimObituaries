import { useEffect, useState } from 'react'
import type { Condolence, Obituary } from '../types'
import * as api from '../services/api'
import { DUA_TEMPLATES } from '../data/templates'
import {
  announcementText,
  downloadIcs,
  effectiveAge,
  formatDate,
  formatDateTime,
  locationLine,
  mapsUrl,
  money,
  shareObituary,
} from '../lib/format'
import { useSettings } from '../context/settings'
import { downloadAnnouncementCard } from '../lib/announcement'
import { PlatformActionMenu } from './platform/PlatformPrimitives'
import { usePlatformFeedback } from './platform/PlatformFeedback'
import { Calendar, Copy, Image, Share2 } from 'lucide-react'

interface Props {
  obituary: Obituary
  onBack: () => void
  onDua: (id: string) => void
  duaGiven: boolean
}

export default function DetailView({ obituary, onBack, onDua, duaGiven }: Props) {
  const { t } = useSettings()
  const { toast } = usePlatformFeedback()
  const [wall, setWall] = useState<Condolence[]>([])
  const [author, setAuthor] = useState('')
  const [relationship, setRelationship] = useState('')
  const [message, setMessage] = useState('')
  const [arabicDua, setArabicDua] = useState('')
  const [wallDuas, setWallDuas] = useState<Set<string>>(new Set())
  const [shareState, setShareState] = useState<'idle' | 'done'>('idle')
  const [announceState, setAnnounceState] = useState<'idle' | 'done'>('idle')

  const copyAnnouncement = async () => {
    await navigator.clipboard.writeText(announcementText(o))
    setAnnounceState('done')
    toast('WhatsApp announcement copied')
    setTimeout(() => setAnnounceState('idle'), 2500)
  }
  const o = obituary
  const age = effectiveAge(o)

  useEffect(() => {
    let live = true
    api.listCondolences(o.id).then((list) => {
      if (live) setWall(list)
    })
    return () => {
      live = false
    }
  }, [o.id])

  const postWall = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!author.trim() || !message.trim()) return
    const saved = await api.addCondolence(o.id, author.trim(), message.trim(), relationship.trim() || undefined, arabicDua || undefined)
    setWall((prev) => [saved, ...prev])
    setAuthor('')
    setRelationship('')
    setMessage('')
    setArabicDua('')
    toast(t('post_wall'))
  }

  const giveWallDua = async (id: string) => {
    if (wallDuas.has(id)) return
    const count = await api.incrementCondolenceDua(id)
    setWall((prev) => prev.map((c) => (c.id === id ? { ...c, duaCount: count } : c)))
    setWallDuas((prev) => new Set(prev).add(id))
  }

  const onShare = async () => {
    const result = await shareObituary(o)
    if (result === 'copied') {
      setShareState('done')
      toast(t('link_copied'))
      setTimeout(() => setShareState('idle'), 2000)
    }
  }

  const windowOpen =
    o.condolenceWindow &&
    new Date(`${o.condolenceWindow.startDate}T00:00:00`) <= new Date() &&
    new Date() <= new Date(`${o.condolenceWindow.endDate}T23:59:59`)

  return (
    <div className="mx-auto max-w-3xl pb-16 sm:pb-0">
      <div className="mb-4 flex items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="th-btn-secondary px-2 py-1 text-sm font-semibold">
          ← {t('nav_obituaries')}
        </button>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onShare}
            className="th-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold"
          >
            <Share2 className="h-4 w-4" />
            <span>{shareState === 'done' ? t('link_copied') : t('share')}</span>
          </button>
          <PlatformActionMenu
            label={o.name}
            actions={[
              {
                label: shareState === 'done' ? t('link_copied') : t('share'),
                icon: <Share2 className="h-4 w-4" />,
                onSelect: () => void onShare(),
              },
              {
                label: announceState === 'done' ? '✓ Copied' : 'Copy WhatsApp announcement',
                icon: <Copy className="h-4 w-4" />,
                onSelect: () => void copyAnnouncement(),
              },
              {
                label: 'Announcement image',
                icon: <Image className="h-4 w-4" />,
                onSelect: () => void downloadAnnouncementCard(o),
              },
              ...(o.janazah
                ? [
                    {
                      label: t('add_calendar'),
                      icon: <Calendar className="h-4 w-4" />,
                      onSelect: () => downloadIcs(o, o.janazah!),
                    },
                  ]
                : []),
            ]}
          />
        </div>
      </div>

      <div className="th-surface overflow-hidden">
        {o.photoUrl && <img src={o.photoUrl} alt="" className="h-64 w-full object-cover object-top" />}
        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            {o.verified && (
              <span className="th-primary-subtle rounded-full px-2.5 py-0.5 text-xs font-semibold">✓ {t('verified_badge')}</span>
            )}
            {o.kind === 'scholar' && (
              <span className="th-secondary-subtle rounded-full px-2.5 py-0.5 text-xs font-semibold">🎓 {t('notable_scholars')}</span>
            )}
            <span className="th-surface2 rounded-full px-2.5 py-0.5 text-xs font-semibold">{o.sect}</span>
          </div>
          <h2 className="font-display mt-3 text-3xl font-bold">{o.name}</h2>
          {o.arabicName && (
            <p className="font-arabic mt-1 text-2xl opacity-80" dir="rtl" lang="ar">
              {o.arabicName}
            </p>
          )}
          <p className="th-muted mt-2">
            {o.dateOfBirth && <>{formatDate(o.dateOfBirth)} — </>}
            {formatDate(o.dateOfPassing)}
            {o.hijriPassingDate && <> · <span className="font-arabic">{o.hijriPassingDate}</span></>}
            {age !== undefined && <> · {t('age')} {age}</>}
          </p>
          <p className="th-muted">{locationLine(o)}</p>
          <p className="font-arabic mt-4 text-xl" dir="rtl" lang="ar">
            إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ
          </p>

          <button
            type="button"
            onClick={() => onDua(o.id)}
            disabled={duaGiven}
            className={`mt-5 w-full px-4 py-3 font-semibold transition sm:w-auto ${
              duaGiven ? 'th-tertiary-subtle cursor-default' : 'th-tertiary'
            }`}
          >
            🤲 {duaGiven ? t('dua_offered_btn') : t('offer_dua')} · {o.duaCount.toLocaleString()} {t('duas_offered')}
          </button>

          <h3 className="mt-8 text-lg font-bold">{t('about')}</h3>
          <p className="mt-2 leading-relaxed whitespace-pre-line">{o.biography}</p>

          {(o.family || (o.familyMembers && o.familyMembers.length > 0)) && (
            <>
              <h3 className="mt-6 text-lg font-bold">{t('family')}</h3>
              {o.family && <p className="mt-2 leading-relaxed">{o.family}</p>}
              {o.familyMembers && o.familyMembers.length > 0 && (
                <ul className="mt-2 list-inside list-disc space-y-1">
                  {o.familyMembers.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </div>

      {o.janazah && (
        <section className="th-surface mt-6 p-6 sm:p-8">
          <h3 className="text-lg font-bold">🕌 {t('janazah_prayer')}</h3>
          <p className="mt-3">
            <span className="font-semibold">{o.janazah.mosque}</span>
            <br />
            {o.janazah.address}
          </p>
          <p className="th-muted mt-1">
            {formatDateTime(o.janazah.datetime)}
            {o.janazah.afterPrayer ? ` · ${o.janazah.afterPrayer}` : ''}
          </p>
          {o.janazah.notes && <p className="mt-2 text-sm leading-relaxed">{o.janazah.notes}</p>}
          {o.janazah.cemetery && (
            <p className="mt-3 text-sm">
              <span className="font-semibold">{t('burial_label')}:</span> {o.janazah.cemetery}
              {o.janazah.cemeteryAddress ? ` — ${o.janazah.cemeteryAddress}` : ''}
              {o.janazah.burialTime ? ` · ${o.janazah.burialTime}` : ''}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={mapsUrl(`${o.janazah.mosque} ${o.janazah.address}`)}
              target="_blank"
              rel="noreferrer"
              className="th-primary rounded-xl px-4 py-2 text-sm font-semibold transition hover:opacity-90"
            >
              🧭 {t('directions')}
            </a>
            <button
              onClick={() => downloadIcs(o, o.janazah!)}
              className="th-surface2 th-border rounded-xl border px-4 py-2 text-sm font-semibold transition hover:opacity-80"
            >
              📅 {t('add_calendar')}
            </button>
            {o.janazah.cemeteryAddress && (
              <a
                href={mapsUrl(o.janazah.cemeteryAddress)}
                target="_blank"
                rel="noreferrer"
                className="th-surface2 th-border rounded-xl border px-4 py-2 text-sm font-semibold transition hover:opacity-80"
              >
                🪦 {t('cemetery_label')} — {t('directions')}
              </a>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyAnnouncement}
              className="th-primary px-4 py-2 text-sm font-semibold transition"
            >
              {announceState === 'done' ? '✓ Copied' : '📋 Copy WhatsApp announcement'}
            </button>
            <button
              type="button"
              onClick={() => downloadAnnouncementCard(o)}
              className="th-btn-secondary px-4 py-2 text-sm font-semibold"
            >
              🖼️ Announcement image
            </button>
            <button
              type="button"
              onClick={() => {
                window.location.hash = '/pray'
              }}
              className="th-btn-secondary px-4 py-2 text-sm font-semibold"
            >
              🕌 {t('pray_link_detail')}
            </button>
          </div>
        </section>
      )}

      {o.condolenceWindow && (
        <section className="th-surface mt-6 p-6 sm:p-8">
          <h3 className="text-lg font-bold">
            🤝 {t('condolence_window')}{' '}
            <span className={`ms-1 rounded-full px-2 py-0.5 text-xs font-semibold ${windowOpen ? 'th-primary' : 'th-surface2 th-muted'}`}>
              {windowOpen ? 'Open' : 'Closed'}
            </span>
          </h3>
          <p className="mt-2">
            {formatDate(o.condolenceWindow.startDate)} — {formatDate(o.condolenceWindow.endDate)}
          </p>
          {o.condolenceWindow.visitationAddress && (
            <p className="th-muted mt-1 text-sm">
              {t('visitation')}: {o.condolenceWindow.visitationAddress}
              {o.condolenceWindow.visitationHours ? ` · ${o.condolenceWindow.visitationHours}` : ''}
            </p>
          )}
        </section>
      )}

      {o.sadaqah && o.sadaqah.length > 0 && (
        <section className="th-secondary-subtle th-border mt-6 rounded-2xl border p-6 sm:p-8">
          <h3 className="text-lg font-bold">💧 {t('sadaqah_title')}</h3>
          <div className="mt-4 space-y-5">
            {o.sadaqah.map((p) => {
              const pct = Math.min(100, Math.round((p.raised / Math.max(1, p.goal)) * 100))
              return (
                <div key={p.id} className="th-surface p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{p.title}</span>
                    <span className="th-surface2 rounded-full px-2 py-0.5 text-[11px] font-semibold">{p.category}</span>
                  </div>
                  <p className="th-muted text-sm">{p.organization}</p>
                  <p className="mt-1 text-sm leading-relaxed">{p.description}</p>
                  <div className="th-surface2 mt-3 h-2.5 overflow-hidden rounded-full">
                    <div className="th-secondary h-full rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold">
                      {money(p.raised)} {t('raised_of')} {money(p.goal)} · {pct}%
                      {pct >= 100 && <> · 🎉 {t('goal_reached')}</>}
                    </p>
                    {p.donationUrl && (
                      <a
                        href={p.donationUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="th-secondary px-3 py-1.5 text-sm font-semibold transition"
                      >
                        {t('donate_btn')} →
                      </a>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="th-surface mt-6 p-6 sm:p-8" id="memory-wall">
        <h3 className="text-lg font-bold">🕯️ {t('memory_wall')}</h3>
        <div className="mt-4 flex flex-wrap gap-2">
          {DUA_TEMPLATES.map((tpl) => (
            <button
              key={tpl.arabic}
              onClick={() => {
                setMessage(tpl.english)
                setArabicDua(tpl.arabic)
              }}
              className="th-surface2 th-border rounded-full border px-3 py-1.5 text-xs transition hover:opacity-80"
              title={tpl.transliteration}
            >
              <span className="font-arabic text-sm">{tpl.arabic}</span>
            </button>
          ))}
        </div>
        <form onSubmit={postWall} className="mt-4 grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder={t('your_name')}
              required
              className="th-input rounded-xl px-3 py-2"
            />
            <input
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              placeholder={t('relationship_ph')}
              className="th-input rounded-xl px-3 py-2"
            />
          </div>
          {arabicDua && (
            <p className="font-arabic th-surface2 rounded-xl px-3 py-2 text-lg" dir="rtl" lang="ar">
              {arabicDua}
            </p>
          )}
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={t('condolence_ph')}
            required
            rows={3}
            className="th-input rounded-xl px-3 py-2"
          />
          <button className="th-primary justify-self-start rounded-xl px-5 py-2 font-semibold transition hover:opacity-90">
            {t('post_wall')}
          </button>
        </form>
        <div className="mt-6 space-y-4">
          {wall.length === 0 && <p className="th-muted text-sm">{t('no_messages')}</p>}
          {wall.map((c) => (
            <article key={c.id} className="th-surface2 th-border rounded-2xl border p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-semibold">{c.author}</span>
                  {c.relationship && <span className="th-muted text-sm"> · {c.relationship}</span>}
                  <span className="th-muted block text-xs">{new Date(c.createdAt).toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  onClick={() => giveWallDua(c.id)}
                  disabled={wallDuas.has(c.id)}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition ${
                    wallDuas.has(c.id) ? 'th-tertiary-subtle cursor-default' : 'th-tertiary'
                  }`}
                  title={t('offer_dua')}
                >
                  🤲 {c.duaCount}
                </button>
              </div>
              {c.arabicDua && (
                <p className="font-arabic mt-2 text-lg" dir="rtl" lang="ar">
                  {c.arabicDua}
                </p>
              )}
              <p className="mt-1 leading-relaxed whitespace-pre-line">{c.message}</p>
            </article>
          ))}
        </div>
      </section>

      <p className="mt-6 text-center text-sm">
        <a
          className="th-muted underline"
          href={`https://github.com/ViperSurf/MuslimObituaries/issues/new?title=${encodeURIComponent(`Correction / removal: ${o.name}`)}&body=${encodeURIComponent(`Obituary: ${o.name} (${o.id})\n\nWhat needs correcting, or why should this listing be removed?\n`)}`}
          target="_blank"
          rel="noreferrer"
        >
          {t('report_error')}
        </a>
      </p>

      {o.janazah && new Date(o.janazah.datetime) >= new Date() && (
        <div className="th-surface th-hairline mt-6 flex items-center gap-2 border p-3">
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">
            🕌 {new Date(o.janazah.datetime).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })} · {o.janazah.mosque}
          </span>
          <a
            href={mapsUrl(`${o.janazah.mosque} ${o.janazah.address}`)}
            target="_blank"
            rel="noreferrer"
            className="th-primary shrink-0 px-3 py-1.5 text-sm font-semibold"
          >
            🧭 {t('directions')}
          </a>
          <button type="button" onClick={() => downloadIcs(o, o.janazah!)} className="th-btn-secondary shrink-0 px-3 py-1.5 text-sm font-semibold">
            📅
          </button>
        </div>
      )}
    </div>
  )
}
