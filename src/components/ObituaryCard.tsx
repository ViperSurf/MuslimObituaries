import type { Obituary } from '../types'
import { effectiveAge, formatDate, formatDateTime, locationLine } from '../lib/format'
import { useSettings } from '../context/settings'

interface Props {
  obituary: Obituary
  onOpen: (id: string) => void
  onQuickDua: (id: string) => void
  duaGiven: boolean
}

export default function ObituaryCard({ obituary: o, onOpen, onQuickDua, duaGiven }: Props) {
  const { t } = useSettings()
  const upcoming = o.janazah && new Date(o.janazah.datetime).getTime() >= Date.now()
  const age = effectiveAge(o)
  return (
    <article className="th-surface flex flex-col overflow-hidden transition">
      {o.photoUrl && (
        <img src={o.photoUrl} alt="" className="h-44 w-full object-cover object-top" loading="lazy" />
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          {o.verified && (
            <span className="th-primary-subtle rounded-full px-2 py-0.5 text-[11px] font-semibold">
              ✓ {t('verified_badge')}
            </span>
          )}
          {o.kind === 'scholar' && (
            <span className="th-secondary-subtle rounded-full px-2 py-0.5 text-[11px] font-semibold">
              🎓 {t('scholar_badge')}
            </span>
          )}
          {upcoming && (
            <span className="th-tertiary rounded-full px-2 py-0.5 text-[11px] font-semibold">
              {t('janazah_label')} · {new Date(o.janazah!.datetime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>
        <h3 className="mt-2.5 text-lg leading-snug font-bold">{o.name}</h3>
        {o.arabicName && (
          <p className="font-arabic text-base leading-relaxed opacity-80" dir="rtl" lang="ar">
            {o.arabicName}
          </p>
        )}
        <p className="th-muted mt-1 text-sm">
          {locationLine(o)}
          {age !== undefined && <> · {t('age')} {age}</>}
        </p>
        <p className="th-muted text-sm">
          {t('passed')}: {formatDate(o.dateOfPassing)}
          {o.hijriPassingDate && <> · <span className="font-arabic">{o.hijriPassingDate}</span></>}
        </p>
        <p className="mt-3 line-clamp-3 text-sm leading-relaxed">{o.biography}</p>
        {o.janazah && (
          <div className="th-surface2 th-hairline mt-3 rounded-xl border p-3 text-sm">
            <span className="font-semibold">{t('janazah_prayer')}:</span> {o.janazah.mosque}
            <br />
            <span className="th-muted">
              {formatDateTime(o.janazah.datetime)}
              {o.janazah.afterPrayer ? ` · ${o.janazah.afterPrayer}` : ''}
            </span>
          </div>
        )}
        <div className="mt-auto flex items-center gap-2 pt-4">
          <button
            type="button"
            onClick={() => onOpen(o.id)}
            className="th-primary flex-1 px-3 py-2 text-sm font-semibold transition"
          >
            {t('view_dua')}
          </button>
          <button
            type="button"
            onClick={() => onQuickDua(o.id)}
            disabled={duaGiven}
            className={`px-3 py-2 text-sm font-semibold transition ${
              duaGiven ? 'th-tertiary-subtle cursor-default' : 'th-tertiary'
            }`}
            title={t('offer_dua')}
          >
            🤲 {o.duaCount.toLocaleString()}
          </button>
        </div>
        <p className="th-muted mt-2 text-center text-xs">{t('duas_offered')}</p>
      </div>
    </article>
  )
}
