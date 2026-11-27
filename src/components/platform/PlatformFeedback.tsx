import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { Info, X } from 'lucide-react'
import { useSettings } from '../../context/settings'

interface ConfirmOptions {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
}

interface ToastOptions {
  message: string
  actionLabel?: string
  onAction?: () => void
}

interface FeedbackCtx {
  /** Blocking modal alert (iOS hairline-divided alert / Android Material Dialog) */
  confirm: (opts: ConfirmOptions) => Promise<boolean>
  /** Transient low-priority feedback (Android Snackbar / iOS subtle toast) */
  toast: (opts: ToastOptions | string) => void
}

const Ctx = createContext<FeedbackCtx | null>(null)

export function PlatformFeedbackProvider({ children }: { children: ReactNode }) {
  const { platform } = useSettings()
  const [modal, setModal] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null)
  const [snackbar, setSnackbar] = useState<ToastOptions | null>(null)

  const confirm = useCallback((opts: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setModal({ ...opts, resolve })
    })
  }, [])

  const toast = useCallback((opts: ToastOptions | string) => {
    const next = typeof opts === 'string' ? { message: opts } : opts
    setSnackbar(next)
    window.setTimeout(() => {
      setSnackbar((curr) => (curr === next ? null : curr))
    }, 3200)
  }, [])

  const close = (ok: boolean) => {
    if (!modal) return
    modal.resolve(ok)
    setModal(null)
  }

  return (
    <Ctx.Provider value={{ confirm, toast }}>
      {children}

      {/* Tier 1: Transient Snackbar (Android) / Pill Toast (iOS) */}
      {snackbar && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed inset-x-4 z-50 mx-auto max-w-md transition-all ${
            platform === 'ios'
              ? 'top-16 flex justify-center'
              : 'bottom-20 md:bottom-6'
          }`}
        >
          {platform === 'ios' ? (
            <div className="th-surface inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium backdrop-blur-xl">
              <span>{snackbar.message}</span>
            </div>
          ) : (
            <div
              className="flex items-center justify-between gap-3 rounded-lg bg-[var(--ink)] px-4 py-3 text-sm text-[var(--bg)]"
              style={{ boxShadow: 'var(--elevation-raised)' }}
            >
              <span>{snackbar.message}</span>
              {snackbar.actionLabel && snackbar.onAction && (
                <button
                  type="button"
                  onClick={() => {
                    snackbar.onAction?.()
                    setSnackbar(null)
                  }}
                  className="font-semibold uppercase tracking-wide text-[var(--accent-secondary)]"
                >
                  {snackbar.actionLabel}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tier 3: Blocking Modal Alert (iOS hairline dividers / Android Material Dialog) */}
      {modal && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="pf-alert-title"
          aria-describedby="pf-alert-desc"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
        >
          {platform === 'ios' ? (
            <div className="th-surface w-full max-w-[270px] overflow-hidden rounded-[14px] text-center backdrop-blur-xl">
              <div className="px-4 pt-5 pb-4">
                <h3 id="pf-alert-title" className="text-[17px] font-semibold leading-snug">
                  {modal.title}
                </h3>
                <p id="pf-alert-desc" className="th-muted mt-1 text-[13px] leading-snug">
                  {modal.message}
                </p>
              </div>
              {/* Crisp hairline divider separating message from action buttons */}
              <div className="th-hairline grid grid-cols-2 border-t">
                <button
                  type="button"
                  onClick={() => close(false)}
                  className="th-hairline th-accent-primary border-e py-3 text-[17px] font-normal transition hover:bg-[var(--surface2)]"
                >
                  {modal.cancelLabel ?? 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => close(true)}
                  className={`py-3 text-[17px] font-semibold transition hover:bg-[var(--surface2)] ${
                    modal.destructive ? 'th-accent-tertiary' : 'th-accent-primary'
                  }`}
                >
                  {modal.confirmLabel ?? 'OK'}
                </button>
              </div>
            </div>
          ) : (
            <div
              className="th-surface w-full max-w-sm rounded-[28px] p-6 text-start"
              style={{ boxShadow: 'var(--elevation-raised)' }}
            >
              <h3 id="pf-alert-title" className="text-xl font-medium">
                {modal.title}
              </h3>
              <p id="pf-alert-desc" className="th-muted mt-3 text-sm leading-relaxed">
                {modal.message}
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => close(false)}
                  className="th-btn-secondary rounded-full px-4 py-2 text-sm font-medium"
                >
                  {modal.cancelLabel ?? 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => close(true)}
                  className={`rounded-full px-5 py-2 text-sm font-medium ${
                    modal.destructive ? 'th-tertiary' : 'th-primary'
                  }`}
                >
                  {modal.confirmLabel ?? 'Confirm'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </Ctx.Provider>
  )
}

export function usePlatformFeedback(): FeedbackCtx {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('usePlatformFeedback outside PlatformFeedbackProvider')
  return ctx
}

/**
 * Tier 2 (Android Material Banner / iOS inline notice): Non-blocking persistent banner.
 */
export function PlatformBanner({
  message,
  actionLabel,
  onAction,
  onDismiss,
}: {
  message: string
  actionLabel?: string
  onAction?: () => void
  onDismiss?: () => void
}) {
  const { platform } = useSettings()

  return (
    <div
      role="status"
      className={`th-surface2 th-hairline flex flex-wrap items-center gap-3 border px-4 py-3 text-sm ${
        platform === 'ios' ? 'rounded-[12px]' : 'rounded-[16px]'
      }`}
    >
      <Info className="th-accent-primary h-4 w-4 shrink-0" />
      <p className="min-w-0 flex-1 leading-snug">{message}</p>
      <div className="flex items-center gap-2">
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="th-accent-primary text-sm font-semibold"
          >
            {actionLabel}
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss"
            className="th-muted rounded-full p-1 hover:bg-[var(--surface)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  )
}
