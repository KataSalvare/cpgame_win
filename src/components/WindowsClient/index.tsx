import { Component, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { X, Minus, Square, Copy, ArrowLeft, CircleCheck, CircleAlert, CircleX, Info } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useDialogFocus } from './useDialogFocus'
import './style.css'

export interface WindowsClientFrameProps {
  titleBar: ReactNode
  sidebar: ReactNode
  children: ReactNode
  navigationPanel?: ReactNode
  navigationPanelWidth?: CSSProperties['width']
  rightPanel?: ReactNode
  rightPanelWidth?: CSSProperties['width']
  contentMaxWidth?: CSSProperties['maxWidth']
  overlayLayer?: ReactNode
  className?: string
}

class AnimatedRightPanel extends Component<{ panel: ReactNode; width: CSSProperties['width'] }, { previous: ReactNode }> {
  state: { previous: ReactNode } = { previous: this.props.panel }
  private timer: ReturnType<typeof setTimeout> | undefined

  componentDidUpdate(previousProps: Readonly<{ panel: ReactNode; width: CSSProperties['width'] }>) {
    if (this.props.panel !== previousProps.panel) {
      clearTimeout(this.timer)
      if (this.props.panel) this.setState({ previous: this.props.panel })
      else this.timer = setTimeout(() => this.setState({ previous: null }), 240)
    }
  }

  componentWillUnmount() { clearTimeout(this.timer) }

  render() {
    const { panel, width } = this.props
    if (!panel && !this.state.previous) return null
    return <aside className="windows-client-frame__right-panel" data-motion-open={Boolean(panel)} inert={!panel} style={{ width, flexBasis: width }}>{panel || this.state.previous}</aside>
  }
}

export function WindowsClientFrame({
  titleBar,
  sidebar,
  children,
  navigationPanel,
  navigationPanelWidth = 240,
  rightPanel,
  rightPanelWidth = 360,
  contentMaxWidth,
  overlayLayer,
  className = '',
}: WindowsClientFrameProps) {
  return <div className={`windows-client-frame ${className}`.trim()}>
    <div className="windows-client-frame__titlebar">{titleBar}</div>
    <div className="windows-client-frame__body">
      <aside className="windows-client-frame__sidebar">{sidebar}</aside>
      {navigationPanel && <aside className="windows-client-frame__navigation-panel" style={{ width: navigationPanelWidth, flexBasis: navigationPanelWidth }}>{navigationPanel}</aside>}
      <div className="windows-client-frame__workspace">
        <main className="windows-client-frame__main">
          {contentMaxWidth !== undefined
            ? <div className="windows-client-frame__content" style={{ maxWidth: contentMaxWidth }}>{children}</div>
            : children}
        </main>
        <AnimatedRightPanel panel={rightPanel} width={rightPanelWidth} />
      </div>
    </div>
    {overlayLayer}
  </div>
}

interface WindowActions {
  onMinimize?: () => void
  onToggleMaximize?: () => void
  maximized?: boolean
  onClose?: () => void
}

export interface WindowsTitleBarProps extends WindowActions {
  title: string
  leading?: ReactNode
  actions?: ReactNode
  showWindowControls?: boolean
  controlIcons?: WindowsControlButtonsProps['icons']
  className?: string
}

export function WindowsTitleBar({ title, leading, actions, showWindowControls = true, controlIcons, className = '', ...windowActions }: WindowsTitleBarProps) {
  return <header className={`windows-titlebar ${className}`.trim()} onDoubleClick={event => {
    if (event.target instanceof Element && event.target.closest('.windows-titlebar__actions, .windows-control-buttons')) return
    windowActions.onToggleMaximize?.()
  }}>
    <div className="windows-titlebar__identity">{leading}<span>{title}</span></div>
    {actions && <div className="windows-titlebar__actions">{actions}</div>}
    {showWindowControls && <WindowsControlButtons {...windowActions} icons={controlIcons} />}
  </header>
}

export interface WindowsControlButtonsProps extends WindowActions {
  icons?: { minimize: ReactNode; maximize: ReactNode; close: ReactNode }
  className?: string
}

export function WindowsControlButtons({ onMinimize, onToggleMaximize, maximized = false, onClose, icons, className = '' }: WindowsControlButtonsProps) {
  const minimizeIcon = icons?.minimize ?? <Minus size={14} strokeWidth={1.5} />
  const maximizeIcon = icons?.maximize ?? (maximized ? <Copy size={11} strokeWidth={1.5} /> : <Square size={11} strokeWidth={1.5} />)
  const maximizeLabel = maximized ? '还原' : '最大化'
  return <div className={`windows-control-buttons ${className}`.trim()} aria-label="窗口控制按钮">
    {onMinimize
      ? <button type="button" className="windows-control-buttons__button" aria-label="最小化" onClick={onMinimize}>{minimizeIcon}</button>
      : <span className="windows-control-buttons__button" aria-label="最小化">{minimizeIcon}</span>}
    {onToggleMaximize
      ? <button type="button" className="windows-control-buttons__button" aria-label={maximizeLabel} onClick={onToggleMaximize}>{maximizeIcon}</button>
      : <span className="windows-control-buttons__button" aria-label={maximizeLabel}>{maximizeIcon}</span>}
    <button type="button" className="windows-control-buttons__button windows-control-buttons__button--close" aria-label="关闭" onClick={onClose}>{icons?.close ?? <X size={14} strokeWidth={1.5} />}</button>
  </div>
}

export interface WindowsSidebarItem {
  id: string
  label: string
  icon?: ReactNode
  group?: string
  groupTitle?: string
  badge?: number
  variant?: 'default' | 'primary'
}

export interface WindowsSidebarProps {
  items: readonly WindowsSidebarItem[]
  activeId: string
  onSelect: (id: string) => void
  heading?: string
  footer?: ReactNode
  className?: string
  collapsed?: boolean
  toggle?: ReactNode
}

export function WindowsSidebar({ items, activeId, onSelect, heading, footer, className = '', collapsed = false, toggle }: WindowsSidebarProps) {
  const groups = [...new Set(items.map((item) => item.group ?? ''))]
  return <nav className={`windows-sidebar ${className}`.trim()} aria-label={heading ?? '主导航'}>
    {heading && <div className="windows-sidebar__heading">{heading}</div>}
    <div className="windows-sidebar__items">
      {groups.map((group) => <section className="windows-sidebar__group" key={group || 'default'}>
        {(() => {
          const firstItem = items.find((item) => (item.group ?? '') === group)
          const groupTitle = firstItem?.groupTitle ?? group
          return groupTitle && <h2 className="windows-sidebar__group-title">{groupTitle}</h2>
        })()}
        {items.filter((item) => (item.group ?? '') === group).map((item) => <button
          type="button"
          key={item.id}
          className={`windows-sidebar__item${item.variant === 'primary' ? ' windows-sidebar__item--primary' : ''}${activeId === item.id ? ' is-active' : ''}`}
          title={collapsed ? item.label : undefined}
          aria-current={activeId === item.id ? 'page' : undefined}
          aria-label={item.badge && item.badge > 0 ? `${item.label}，${item.badge} 条未读消息` : undefined}
          onClick={() => onSelect(item.id)}
        >{item.icon && <span className="windows-sidebar__icon" aria-hidden="true">{item.icon}</span>}<span className="windows-sidebar__label">{item.label}</span>{item.badge !== undefined && item.badge > 0 && <span className="windows-sidebar__badge" aria-hidden="true">{item.badge > 99 ? '99+' : item.badge}</span>}</button>)}
      </section>)}
    </div>
    {footer && <div className="windows-sidebar__footer">{footer}</div>}
    {toggle}
  </nav>
}

export interface FloatingPanelProps {
  children: ReactNode
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'
  width?: number | string
  className?: string
  style?: CSSProperties
}

export function FloatingPanel({ children, placement = 'bottom-end', width = 320, className = '', style }: FloatingPanelProps) {
  return <div className={`windows-floating-panel windows-floating-panel--${placement} ${className}`.trim()} style={{ ...style, width }}>
    {children}
  </div>
}

export interface DialogPanelProps {
  overlayId: string
  children: ReactNode
  title?: string
  description?: string
  footer?: ReactNode
  onClose?: () => void
  width?: number | string
  className?: string
  draggable?: boolean
  headerArtwork?: ReactNode
  onEscape?: () => void
}

export function DialogPanel({ overlayId, children, title, description, footer, onClose, width = 560, className = '', draggable = false, headerArtwork, onEscape }: DialogPanelProps) {
  const panelRef = useDialogFocus()
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 })
  const dragStartRef = useRef<{ pointerId: number; pointerX: number; pointerY: number; rect: DOMRect; bounds: DOMRect; scaleX: number; scaleY: number; x: number; y: number } | null>(null)
  const handlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (!draggable || event.button !== 0 || (event.target as HTMLElement).closest('button, input, textarea, a, select, [data-no-drag]')) return
    const panel = panelRef.current
    if (!panel) return
    const bounds = panel.closest<HTMLElement>('.game-companion-client') ?? panel.parentElement
    if (!bounds) return
    const boundsRect = bounds.getBoundingClientRect()
    const rect = panel.getBoundingClientRect()
    const scaleX = bounds.offsetWidth ? boundsRect.width / bounds.offsetWidth : 1
    const scaleY = bounds.offsetHeight ? boundsRect.height / bounds.offsetHeight : 1
    dragStartRef.current = { pointerId: event.pointerId, pointerX: event.clientX, pointerY: event.clientY, rect, bounds: boundsRect, scaleX: scaleX || 1, scaleY: scaleY || 1, ...dragPosition }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }
  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const start = dragStartRef.current
    if (!draggable || !start || start.pointerId !== event.pointerId) return
    const left = Math.min(Math.max(start.rect.left + event.clientX - start.pointerX, start.bounds.left), start.bounds.right - start.rect.width)
    const top = Math.min(Math.max(start.rect.top + event.clientY - start.pointerY, start.bounds.top), start.bounds.bottom - start.rect.height)
    setDragPosition({ x: start.x + (left - start.rect.left) / start.scaleX, y: start.y + (top - start.rect.top) / start.scaleY })
  }
  const handlePointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    if (dragStartRef.current?.pointerId !== event.pointerId) return
    dragStartRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  return <div className="windows-dialog-overlay" data-overlay={overlayId}>
    <section ref={panelRef} tabIndex={-1} onKeyDown={event => {
      if (event.key !== 'Escape' || event.defaultPrevented || !onEscape) return
      event.stopPropagation()
      onEscape()
    }} className={`windows-dialog-panel ${className}`.trim()} style={{ width, ...(draggable ? { transform: `translate3d(${dragPosition.x}px, ${dragPosition.y}px, 0)` } : {}) }} role="dialog" aria-modal="true" aria-labelledby={title ? `${overlayId}-title` : undefined}>
      {(title || onClose) && <header className={`windows-dialog-panel__header${draggable ? ' is-draggable' : ''}`} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp}>
        <div>{headerArtwork}{title && <h2 id={`${overlayId}-title`}>{title}</h2>}{description && <p>{description}</p>}</div>
        {onClose && <button type="button" className="windows-icon-button" aria-label="关闭弹窗" onClick={onClose}><X size={16} /></button>}
      </header>}
      {children != null && <div className="windows-dialog-panel__content">{children}</div>}
      {footer && <footer className="windows-dialog-panel__footer">{footer}</footer>}
    </section>
  </div>
}

type RightDrawerCommonProps = {
  children: ReactNode
  onBack?: () => void
  title?: string
  description?: string
  onClose?: () => void
  className?: string
}

export type RightDrawerProps = RightDrawerCommonProps & (
  | { mode: 'overlay'; overlayId: string; width?: number | string }
  | { mode: 'inline'; overlayId?: never; width?: number | string }
)

export function RightDrawer(props: RightDrawerProps) {
  const { children, title, description, onClose, onBack, className = '', width = 360 } = props
  const panel = <section className={`windows-right-drawer__panel${props.mode === 'inline' ? ' is-inline' : ''} ${className}`.trim()} style={{ width }}>
    {(title || onClose) && <header className="windows-right-drawer__header">
      <div className="windows-right-drawer__heading">{onBack && <button type="button" className="windows-icon-button" aria-label="返回列表" onClick={onBack}><ArrowLeft size={18} /></button>}<div>{title && <h2>{title}</h2>}{description && <p>{description}</p>}</div></div>
      {onClose && <button type="button" className="windows-icon-button" aria-label="关闭侧栏" onClick={onClose}><X size={16} /></button>}
    </header>}
    <div className="windows-right-drawer__content">{children}</div>
  </section>

  if (props.mode === 'inline') return <aside className="windows-right-drawer windows-right-drawer--inline">{panel}</aside>
  return <div className="windows-right-drawer windows-right-drawer--overlay" data-overlay={props.overlayId}>
    <div className="windows-right-drawer__scrim" aria-hidden="true" />{panel}
  </div>
}

export type NotificationVariant = 'neutral' | 'success' | 'warning' | 'error'

export interface NotificationToastProps {
  variant?: NotificationVariant
  title?: string
  message: string
  onDismiss?: () => void
  className?: string
}

export function NotificationToast({ variant = 'neutral', title, message, onDismiss, className = '' }: NotificationToastProps) {
  const anchorRef = useRef<HTMLSpanElement>(null)
  const [frame, setFrame] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => { setFrame(anchorRef.current?.closest<HTMLElement>('.windows-client-frame, .gc-login-page') ?? null) }, [])
  const Icon = { neutral: Info, success: CircleCheck, warning: CircleAlert, error: CircleX }[variant]
  const toast = <div className={`windows-notification-toast windows-notification-toast--${variant} ${className}`.trim()} role="status">
    <Icon className="windows-notification-toast__icon" size={18} aria-hidden="true" />
    <div className="windows-notification-toast__body">{title && <span className="windows-notification-toast__label">{title}</span>}<p>{message}</p></div>
    {onDismiss && <button type="button" className="windows-icon-button" aria-label="关闭通知" onClick={onDismiss}><X size={15} /></button>}
  </div>
  return <><span ref={anchorRef} hidden />{frame ? createPortal(toast, frame) : toast}</>
}
