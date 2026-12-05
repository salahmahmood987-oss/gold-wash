import type { ReactNode } from 'react'

export function Spinner({ label = 'جارٍ التحميل…' }: { label?: string }) {
  return (
    <div className="center muted">
      <div className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  )
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="error-box" role="alert">
      <p>⚠️ {message}</p>
      {onRetry ? (
        <button className="btn small" type="button" onClick={onRetry}>
          حاول تاني
        </button>
      ) : null}
    </div>
  )
}

export function EmptyState({ icon, text }: { icon: string; text: string }) {
  return (
    <div className="center muted">
      <div className="empty-icon">{icon}</div>
      <p>{text}</p>
    </div>
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
    </label>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>
}
