import { type ReactNode } from 'react'

export function EmptyPanel({ icon, title, action, actionClassName = 'client-button--secondary', onAction }: { icon: ReactNode; title: string; action?: string; actionClassName?: string; onAction?: () => void }) {
  return <div className="personal-empty-state"><span>{icon}</span><strong>{title}</strong>{action && onAction && <button type="button" className={`client-button ${actionClassName}`} onClick={onAction}>{action}</button>}</div>
}
