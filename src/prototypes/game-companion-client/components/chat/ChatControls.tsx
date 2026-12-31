import type { ClientOrder } from '../../data/accountMockData'
import { useEffect, useState, type KeyboardEvent } from 'react'
import { ChevronDown, Clipboard, Flag, Mic, Reply, Search, Undo2, X } from 'lucide-react'
import { currentSocialUser, type SocialMessage } from '../../data/socialMockData'
import { PageStatePanel } from '../PageStatePanel'
import { AvatarMark } from '../AvatarMark'
import { UserNameWithLevel } from '../UserNameWithLevel'
import { type MentionMember, type PageStateProps } from './chatTypes'
import { mentionsSelf, messagePreview } from './chatUtils'

export function MentionComposer({ inputRef, value, onChange, onKeyDown, members, placeholder, label }: { inputRef: React.RefObject<HTMLTextAreaElement | null>; value: string; onChange: (value: string) => void; onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void; members: MentionMember[]; placeholder: string; label: string }) {
  const [cursor, setCursor] = useState(0)
  const [dismissed, setDismissed] = useState(false)
  const [active, setActive] = useState(0)
  const [multiple, setMultiple] = useState(false)
  const [selected, setSelected] = useState<MentionMember[]>([])
  const [selectionRange, setSelectionRange] = useState({ start: 0, end: 0 })
  const match = value.slice(0, cursor).match(/@([^@\s]*)$/)
  const query = multiple ? '' : match?.[1].toLocaleLowerCase() ?? ''
  const options = [...(multiple ? [] : [{ id: 'all', name: '所有人', initials: '全' }]), ...members.filter((member) => member.id !== currentSocialUser.id)].filter((member) => member.name.toLocaleLowerCase().includes(query))
  const open = Boolean((multiple || match) && !dismissed)
  const insert = (chosen: MentionMember[]) => {
    if (!match || !chosen.length) return
    const start = cursor - match[0].length
    const inserted = chosen.map((member) => `@${member.name} `).join('')
    onChange(value.slice(0, start) + inserted + value.slice(cursor))
    setDismissed(true)
    setMultiple(false)
    setSelected([])
  }
  const select = (member: MentionMember) => {
    if (!multiple) { insert([member]); return }
    const next = selected.some((item) => item.id === member.id) ? selected.filter((item) => item.id !== member.id) : [...selected, member]
    const inserted = next.map((item) => `@${item.name} `).join('')
    onChange(value.slice(0, selectionRange.start) + inserted + value.slice(selectionRange.end))
    setSelectionRange({ start: selectionRange.start, end: selectionRange.start + inserted.length })
    setSelected(next)
  }
  return <>
    {open && <div className="mention-picker"><div className="mention-picker__header"><span>选择提醒的人</span><button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => { if (multiple) { setMultiple(false); setDismissed(true) } else if (match) { setSelectionRange({ start: cursor - match[0].length, end: cursor }); setMultiple(true) } setSelected([]) }}>{multiple ? '完成' : '多选'}</button></div><div role="listbox" aria-label="选择要提醒的成员" aria-multiselectable={multiple}>{options.length ? options.map((member, index) => <button type="button" role="option" aria-selected={multiple ? selected.some((item) => item.id === member.id) : index === active} key={member.id} onMouseDown={(event) => event.preventDefault()} onClick={() => select(member)}>{multiple && <span className="mention-picker__check" aria-hidden="true">{selected.some((item) => item.id === member.id) ? '✓' : ''}</span>}<AvatarMark initials={member.initials} identityId={member.id} size="sm" /><span>{member.name}</span></button>) : <div className="mention-picker__empty">没有匹配的成员</div>}</div></div>}
    <textarea ref={inputRef} value={value} onFocus={() => { setDismissed(true); setMultiple(false); setSelected([]) }} onChange={(event) => { onChange(event.target.value); setCursor(event.target.selectionStart); setDismissed(false); setMultiple(false); setSelected([]); setActive(0) }} onClick={(event) => { setCursor(event.currentTarget.selectionStart); setDismissed(false); setMultiple(false); setSelected([]) }} onKeyDown={(event) => {
      if (open && event.key === 'Escape') { event.preventDefault(); setDismissed(true); setMultiple(false); setSelected([]); return }
      if (open && options.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) { event.preventDefault(); setActive((index) => (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length); return }
      if (open && options.length && event.key === 'Enter' && !event.shiftKey && !event.ctrlKey && !event.nativeEvent.isComposing) { event.preventDefault(); select(options[Math.min(active, options.length - 1)]); return }
      onKeyDown(event)
    }} placeholder={placeholder} aria-label={label} aria-expanded={open} />
  </>
}

export function MentionJump({ messages, selfId, selfName, listRef }: { messages: SocialMessage[]; selfId: string; selfName: string; listRef: React.RefObject<HTMLDivElement | null> }) {
  const [visited, setVisited] = useState<string[]>([])
  const target = messages.find((message) => message.senderId !== selfId && !message.systemNotice && mentionsSelf(message, selfName) && !visited.includes(message.id))
  if (!target) return null
  return <button type="button" className="mention-jump" onClick={() => {
    const element = Array.from(listRef.current?.querySelectorAll<HTMLElement>('[data-chat-message-id]') ?? []).find((item) => item.dataset.chatMessageId === target.id)
    if (!element) return
    element.scrollIntoView({ block: 'center', behavior: 'smooth' })
    setVisited((current) => [...current, target.id])
  }}>有人@你 <ChevronDown size={14} /></button>
}

export function ChatOrderPicker({ orders, selectedOrderId, onSelect, radioName }: { orders: ClientOrder[]; selectedOrderId: string; onSelect: (orderId: string) => void; radioName: string }) {
  const [query, setQuery] = useState('')
  const normalizedQuery = query.trim().toLocaleLowerCase()
  const filteredOrders = normalizedQuery
    ? orders.filter((order) => [order.companionName, order.companionId, order.id].some((value) => value.toLocaleLowerCase().includes(normalizedQuery)))
    : orders

  return <div className="chat-order-picker">
    {orders.length > 0 && <label className="chat-order-search"><Search size={15} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索陪玩名称、ID或订单号" aria-label="搜索陪玩名称、ID或订单号" /></label>}
    <div className="chat-order-options" role="radiogroup" aria-label="选择要发送的订单">{orders.length ? filteredOrders.length ? filteredOrders.map((order) => {
      const status = order.earlyEndPending ? '待陪玩确认' : order.status === '待用户确认' ? '待确认' : order.status
      return <label className={`chat-order-option${selectedOrderId === order.id ? ' is-selected' : ''}`} key={order.id}><input type="radio" name={radioName} value={order.id} checked={selectedOrderId === order.id} onChange={() => onSelect(order.id)} /><span className="chat-order-option__content"><span className="chat-order-option__identity"><AvatarMark initials={order.companionInitials} size="sm" /><strong><UserNameWithLevel name={order.companionName} identityId={order.companionId} /></strong><span data-status={status} className={`order-item__status order-item__status--${order.status === '已取消' ? 'cancelled' : order.status === '已完成' ? 'completed' : 'active'}`}>{status}</span></span><span className="chat-order-option__service">{order.gameName} · {order.serviceName} · {order.levelName} · {order.serviceItemName || '—'}</span><span className="chat-order-option__amount">总价 {order.amount.toLocaleString()} 金豆 · 数量 {order.duration} {order.durationUnit}</span></span></label>
    }) : <p className="chat-order-empty" role="status">没有匹配的订单</p> : <p className="chat-order-empty">暂无订单</p>}</div>
  </div>
}

export function VoiceRecordingPanel({ onSendVoice, onTranscribe, onCancel }: { onSendVoice: (duration: number) => void; onTranscribe: () => void; onCancel: () => void }) {
  const [duration, setDuration] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setDuration((seconds) => seconds + 1), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const timeLabel = `${String(Math.floor(duration / 60)).padStart(2, '0')}:${String(duration % 60).padStart(2, '0')}`
  return <div className="voice-recording-panel" role="group" aria-label="录音操作">
    <div className="voice-recording-panel__status"><span className="voice-recording-panel__indicator" aria-hidden="true" /><div><strong>正在录音</strong><time aria-label={`录音时长 ${timeLabel}`}>{timeLabel}</time></div><button type="button" className="windows-icon-button" aria-label="取消录音" onClick={onCancel}><X size={15} /></button></div>
    <div className="voice-recording-panel__actions"><button type="button" className="client-button client-button--primary" onClick={() => onSendVoice(Math.max(duration, 1))}><Mic size={14} />发送语音</button><button type="button" className="client-button client-button--secondary" onClick={onTranscribe}>语音转文字</button><button type="button" className="client-button client-button--secondary" onClick={onCancel}>取消</button></div>
  </div>
}

export function NonNormalPageState({ pageState, onRetry }: PageStateProps) {
  if (pageState === 'normal') return null
  return <div className="social-state-wrap"><PageStatePanel
    state={pageState}
    title={pageState === 'empty' ? '暂时没有内容' : '暂时无法加载'}
    description={pageState === 'error' ? '加载遇到问题，请重试。' : '当前没有可展示的内容。'}
    actionLabel={pageState === 'error' ? '重新加载' : '返回消息'}
    onAction={onRetry}
  /></div>
}

export function ChatSettingsSwitch({ label, accessibleLabel, checked, onChange }: {
  label: string
  accessibleLabel?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return <button type="button" className="chat-settings-row" role="switch" aria-label={accessibleLabel} aria-checked={checked} onClick={() => onChange(!checked)}>
    {label}<span className={`group-settings-toggle${checked ? ' is-on' : ''}`} aria-hidden="true"><span /></span>
  </button>
}

export function FriendPresence({ online }: { online: boolean }) {
  return <small className={`social-friend-presence${online ? ' is-online' : ''}`}>{online ? '在线' : '离线'}</small>
}

export function ReplyPreview({ message, onCancel }: { message: SocialMessage; onCancel: () => void }) {
  const preview = messagePreview(message)
  return <div className="message-reply-preview"><div><span>回复：{preview}</span></div><button type="button" aria-label="取消回复" onClick={onCancel}><X size={15} /></button></div>
}

export function MessageContextMenu({ point, canRecall = false, canReport = true, onClose, onReply, onCopy, onRecall, onReport }: { point: { x: number; y: number }; canRecall?: boolean; canReport?: boolean; onClose: () => void; onReply: () => void; onCopy: () => void; onRecall?: () => void; onReport: () => void }) {
  return <><button type="button" className="message-context-backdrop" aria-label="关闭消息菜单" onClick={onClose} /><div className="message-context-menu" role="menu" style={{ left: point.x, top: point.y }} onContextMenu={(event) => event.preventDefault()}>
    <button type="button" role="menuitem" onClick={onReply}><Reply size={15} />回复</button>
    <button type="button" role="menuitem" onClick={onCopy}><Clipboard size={15} />复制</button>
    {canRecall && onRecall && <button type="button" role="menuitem" onClick={onRecall}><Undo2 size={15} />撤回</button>}
    {canReport && <><span className="message-context-menu__divider" /><button type="button" role="menuitem" className="is-danger" onClick={onReport}><Flag size={15} />举报</button></>}
  </div></>
}
