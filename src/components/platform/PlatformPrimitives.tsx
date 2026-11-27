import { useEffect, useId, useState, type ReactNode } from 'react'
import { MoreHorizontal, MoreVertical, X } from 'lucide-react'
import { useSettings } from '../../context/settings'

export interface SegmentOption<T extends string> {
  value: T
  label: string
  badge?: string | number
}

/**
 * Same-screen view switcher:
 * - iOS HIG: Segmented Control (inset pill track with elevated active segment)
 * - Android Material: Tab Bar (horizontal tabs with active bottom indicator bar)
 */
export function PlatformViewSwitcher<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (v: T) => void
  ariaLabel?: string
}) {
  const { platform } = useSettings()

  if (platform === 'ios') {
    return (
      <div
        role="tablist"
        aria-label={ariaLabel}
        className="th-surface2 th-hairline inline-flex w-full rounded-[10px] border p-0.5 sm:w-auto"
      >
        {options.map((opt) => {
          const active = opt.value === value
          return (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(opt.value)}
              className={`flex-1 rounded-[8px] px-3 py-1.5 text-[13px] font-semibold transition-colors sm:flex-initial ${
                active ? 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--hairline)]' : 'th-muted hover:text-[var(--ink)]'
              }`}
            >
              {opt.label}
              {opt.badge !== undefined && (
                <span className="ms-1.5 text-[11px] opacity-75">{opt.badge}</span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="th-hairline flex w-full overflow-x-auto border-b"
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={`relative shrink-0 px-4 py-2.5 text-sm font-medium transition-colors ${
              active ? 'th-accent-primary' : 'th-muted hover:text-[var(--ink)]'
            }`}
          >
            {opt.label}
            {opt.badge !== undefined && (
              <span className="th-primary-subtle ms-1.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold">
                {opt.badge}
              </span>
            )}
            {active && (
              <span
                aria-hidden="true"
                className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-full bg-[var(--accent-primary)]"
              />
            )}
          </button>
        )
      })}
    </div>
  )
}

export interface SheetAction {
  label: string
  icon?: ReactNode
  destructive?: boolean
  onSelect: () => void
}

/**
 * Contextual Action Sheet (iOS) / 3-dot Kebab + Bottom Sheet (Android).
 */
export function PlatformActionMenu({
  actions,
  label = 'Actions',
  trigger,
}: {
  actions: SheetAction[]
  label?: string
  trigger?: ReactNode
}) {
  const { platform } = useSettings()
  const [open, setOpen] = useState(false)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={
          trigger
            ? undefined
            : 'th-btn-secondary inline-flex h-9 w-9 items-center justify-center rounded-full'
        }
      >
        {trigger ?? (platform === 'ios' ? <MoreHorizontal className="h-5 w-5" /> : <MoreVertical className="h-5 w-5" />)}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-2 sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpen(false)
          }}
        >
          {platform === 'ios' ? (
            <div className="w-full max-w-md space-y-2 pb-[env(safe-area-inset-bottom)]">
              <div className="th-surface overflow-hidden rounded-[14px] backdrop-blur-xl">
                <div id={titleId} className="th-hairline th-muted border-b px-4 py-2.5 text-center text-xs font-medium">
                  {label}
                </div>
                {actions.map((a, i) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      a.onSelect()
                    }}
                    className={`flex w-full items-center justify-center gap-2 px-4 py-3.5 text-[17px] font-normal transition hover:bg-[var(--surface2)] ${
                      i > 0 ? 'th-hairline border-t' : ''
                    } ${a.destructive ? 'th-accent-tertiary font-medium' : 'th-accent-primary'}`}
                  >
                    {a.icon}
                    <span>{a.label}</span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="th-surface th-accent-primary w-full rounded-[14px] px-4 py-3.5 text-[17px] font-semibold transition hover:bg-[var(--surface2)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div
              className="th-surface w-full max-w-md overflow-hidden rounded-t-[28px] pb-[env(safe-area-inset-bottom)] sm:rounded-[28px]"
              style={{ boxShadow: 'var(--elevation-raised)' }}
            >
              <div className="flex justify-center pt-3 pb-1">
                <span aria-hidden="true" className="h-1 w-8 rounded-full bg-[var(--muted)]/40" />
              </div>
              <div className="th-hairline flex items-center justify-between border-b px-5 py-3">
                <h3 id={titleId} className="text-base font-medium">
                  {label}
                </h3>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="th-muted rounded-full p-1 hover:bg-[var(--surface2)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="py-2">
                {actions.map((a) => (
                  <button
                    key={a.label}
                    type="button"
                    onClick={() => {
                      setOpen(false)
                      a.onSelect()
                    }}
                    className={`flex w-full items-center gap-3.5 px-5 py-3.5 text-start text-[15px] font-medium transition hover:bg-[var(--surface2)] ${
                      a.destructive ? 'th-accent-tertiary' : ''
                    }`}
                  >
                    {a.icon && <span className="shrink-0 opacity-80">{a.icon}</span>}
                    <span>{a.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  )
}

/**
 * Reusable Bottom Sheet for larger pickers/settings (Language, Theme, Platform, Filters).
 */
export function PlatformBottomSheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
}) {
  const { platform } = useSettings()
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className={`th-surface w-full max-w-lg overflow-hidden pb-[calc(1rem+env(safe-area-inset-bottom))] ${
          platform === 'ios' ? 'rounded-t-[16px] sm:rounded-[16px]' : 'rounded-t-[28px] sm:rounded-[28px]'
        }`}
        style={{ boxShadow: platform === 'android' ? 'var(--elevation-raised)' : 'none' }}
      >
        {platform === 'android' && (
          <div className="flex justify-center pt-3 pb-1">
            <span aria-hidden="true" className="h-1 w-8 rounded-full bg-[var(--muted)]/40" />
          </div>
        )}
        <div className="th-hairline flex items-center justify-between border-b px-5 py-3.5">
          {platform === 'ios' ? (
            <>
              <span className="w-14" />
              <h3 id={titleId} className="text-[17px] font-semibold">
                {title}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className="th-accent-primary w-14 text-end text-[17px] font-semibold"
              >
                Done
              </button>
            </>
          ) : (
            <>
              <h3 id={titleId} className="text-lg font-medium">
                {title}
              </h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="th-muted rounded-full p-1.5 hover:bg-[var(--surface2)]"
              >
                <X className="h-5 w-5" />
              </button>
            </>
          )}
        </div>
        <div className="max-h-[75vh] overflow-y-auto p-5">{children}</div>
      </div>
    </div>
  )
}
