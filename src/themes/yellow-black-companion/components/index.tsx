import { useEffect, useId, useRef, useState, type ComponentPropsWithRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { DialogPanel, type DialogPanelProps } from '@/components/WindowsClient'
import './components.css'

type Children = { children: ReactNode; className?: string }
export function CompanionTheme({ children, className = '' }: Children) { return <div className={`yb-kit ${className}`}>{children}</div> }
export function Button({ variant = 'secondary', shape = 'standard', className = '', type = 'button', ...props }: ComponentPropsWithRef<'button'> & { variant?: 'primary' | 'secondary' | 'danger' | 'soft'; shape?: 'standard' | 'pill' }) { return <button type={type} className={`yb-button ${variant === 'secondary' ? '' : variant} ${shape === 'pill' ? 'pill' : ''} ${className}`} {...props} /> }
/** Borderless glass action with the grayscale client button as its fallback. */
export function GlassButton({ variant = 'secondary', size = 'standard', className = '', type = 'button', ...props }: ComponentPropsWithRef<'button'> & { variant?: 'primary' | 'secondary'; size?: 'standard' | 'compact' | 'toolbar' }) {
  return <button type={type} className={`client-button client-button--${variant} yb-glass-button yb-glass-button--${variant} ${size === 'standard' ? '' : `yb-glass-button--${size}`} ${className}`} {...props} />
}
export function TextField({ label, error, id, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const generatedId = useId(); const fieldId = id ?? generatedId; const errorId = `${fieldId}-error`
  return <div className={className}><label className="yb-label" htmlFor={fieldId}>{label}</label><input {...props} id={fieldId} className={`yb-field${error ? ' error' : ''}`} aria-invalid={error ? true : undefined} aria-describedby={[props['aria-describedby'], error ? errorId : undefined].filter(Boolean).join(' ') || undefined}/>{error && <span id={errorId} className="yb-error">{error}</span>}</div>
}
export function SegmentedControl({ label, options, value, onChange }: { label: string; options: readonly { value: string; label: string; disabled?: boolean }[]; value: string; onChange: (value: string) => void }) { return <div className="yb-segment" role="group" aria-label={label}>{options.map(item => <button key={item.value} type="button" disabled={item.disabled} aria-pressed={value === item.value} className={value === item.value ? 'selected' : ''} onClick={() => onChange(item.value)}>{item.label}</button>)}</div> }
export function Switch({ label, checked, onChange, disabled = false }: { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean }) { return <button type="button" className="yb-switch-row" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}>{label}<span className={`yb-switch${checked ? ' on' : ''}`} aria-hidden="true"><i/></span></button> }
export function Badge({ children, label }: { children: ReactNode; label?: string }) { return <span className="yb-badge" aria-label={label}>{children}</span> }
export function Tag({ children, tone = 'neutral' }: Children & { tone?: 'neutral' | 'online' }) { return <span className={`yb-tag ${tone}`}>{children}</span> }
export function Avatar({ children, size = 'normal', alternate = false }: { children: ReactNode; size?: 'normal' | 'large'; alternate?: boolean }) { return <span className={`yb-avatar${size === 'large' ? ' large' : ''}${alternate ? ' alt' : ''}`} aria-hidden="true">{children}</span> }
export function Card({ children, className = '' }: Children) { return <div className={`yb-card ${className}`}>{children}</div> }
export function Message({ children, avatar, self = false }: { children: ReactNode; avatar: ReactNode; self?: boolean }) { return <div className={`yb-message${self ? ' self' : ''}`}>{!self && avatar}<span className="yb-bubble">{children}</span>{self && avatar}</div> }
export function Navigation({ items, value, onChange, label = '主导航' }: { items: readonly { value: string; label: string; icon?: ReactNode; badge?: number }[]; value: string; onChange: (value: string) => void; label?: string }) { return <nav className="yb-nav" aria-label={label}>{items.map(item => <button type="button" key={item.value} className={item.value === value ? 'current' : ''} aria-current={item.value === value ? 'page' : undefined} onClick={() => onChange(item.value)}>{item.icon}{item.label}{!!item.badge && <Badge label={`${item.badge} 条未读消息`}>{item.badge}</Badge>}</button>)}</nav> }
export function Conversation({ selected = false, avatar, title, description, trailing, onClick }: { selected?: boolean; avatar: ReactNode; title: string; description: string; trailing?: ReactNode; onClick: () => void }) { return <button type="button" className={`yb-conversation${selected ? ' selected' : ''}`} aria-pressed={selected} onClick={onClick}>{avatar}<span className="yb-conversation__text"><strong>{title}</strong><small>{description}</small></span>{trailing}</button> }
export type MenuItem = { id: string; label: string; danger?: boolean; disabled?: boolean }
export function Menu({ label, items, onSelect }: { label: string; items: readonly MenuItem[]; onSelect: (id: string) => void }) {
  const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const menuId = useId(); const [open, setOpen] = useState(false)
  useEffect(() => { if (!open) return; const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false) }; document.addEventListener('pointerdown', outside); return () => document.removeEventListener('pointerdown', outside) }, [open])
  return <div className="yb-menu-root" ref={root} onKeyDown={event => { if (event.key === 'Escape' && open) { setOpen(false); trigger.current?.focus() } }}><Button ref={trigger} aria-haspopup="menu" aria-controls={menuId} aria-expanded={open} onClick={() => setOpen(!open)}>{label}</Button>{open && <div className="yb-menu" id={menuId} role="menu">{items.map(item => <button type="button" role="menuitem" key={item.id} disabled={item.disabled} className={item.danger ? 'danger' : ''} onClick={() => { setOpen(false); trigger.current?.focus(); onSelect(item.id) }}>{item.label}</button>)}</div>}</div>
}
export function Dialog({ open, overlayId, title, children, onClose, footer, afterPanel }: { open: boolean; overlayId: string; title: string; children: ReactNode; onClose: () => void; footer?: ReactNode; afterPanel?: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null); const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose }, [onClose])
  useEffect(() => { if (!open) return; const previous = document.activeElement as HTMLElement | null; const element = panel.current; const focusable = () => Array.from(element?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])') ?? []); (focusable()[0] ?? element)?.focus(); const handler = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); return } if (event.key !== 'Tab') return; const nodes = focusable(); if (!nodes.length) { event.preventDefault(); element?.focus(); return } const first = nodes[0]; const last = nodes[nodes.length - 1]; if (event.shiftKey && (document.activeElement === first || document.activeElement === element)) { event.preventDefault(); last.focus() } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() } }; document.addEventListener('keydown', handler); return () => { document.removeEventListener('keydown', handler); previous?.focus() } }, [open])
  if (!open) return null
  return <div className="yb-dialog-overlay" data-overlay={overlayId} onMouseDown={event => { if (event.target === event.currentTarget) onClose() }}><div className="yb-dialog-shell" ref={panel} role="dialog" aria-modal="true" aria-labelledby={`${overlayId}-title`} tabIndex={-1}><section className="yb-dialog"><div className="yb-dialog-title"><strong id={`${overlayId}-title`}>{title}</strong><button type="button" className="yb-dialog-close" onClick={onClose} aria-label="关闭弹窗">×</button></div><div className="yb-dialog-body">{children}</div>{footer && <div className="yb-dialog-actions">{footer}</div>}</section>{afterPanel}</div></div>
}

/** 375px 黄黑主题公共弹窗，状态与事件由调用方控制。 */
export function CompanionDialogPanel({ className = '', ...props }: Omit<DialogPanelProps, 'width'>) {
  return <DialogPanel {...props} width={375} className={`yb-windows-dialog ${className}`.trim()} />
}

/** 内容须知弹窗；勾选状态和确认行为由调用方负责。 */
export function NoticeDialog({ open, overlayId, title, children, onClose, onConfirm, confirmLabel = '同意并继续', reminder }: { open: boolean; overlayId: string; title: string; children: ReactNode; onClose: () => void; onConfirm: () => void; confirmLabel?: string; reminder?: { checked: boolean; onChange: (checked: boolean) => void; label: string } }) {
  return <Dialog open={open} overlayId={overlayId} title={title} onClose={onClose} footer={<Button variant="primary" onClick={onConfirm}>{confirmLabel}</Button>} afterPanel={reminder && <label className="yb-dialog-reminder"><input type="checkbox" checked={reminder.checked} onChange={event => reminder.onChange(event.target.checked)}/>{reminder.label}</label>}>{children}</Dialog>
}
export { ClubRating, GenderAgeBadge, IdentityBadge } from './ProfileBadges'
export { FilterChip, ReviewCard, ProgressBar } from './ReviewControls'
