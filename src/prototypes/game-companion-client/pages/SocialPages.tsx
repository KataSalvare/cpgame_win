import { voiceModes as inputModes, type ChatSendMode, type ClientSystemSettings } from '../data/systemSettingsMockData'
import { DirectorySelect } from '../components/DirectorySelect'
import { ImageCropDialog } from '../components/ImageCropDialog'
import { FeedbackToast } from '../components/FeedbackToast'
import { GlassButton } from '@/themes/yellow-black-companion/components'
import { GenderAgeBadge } from '../components/GenderAgeBadge'
import { useRemovalConfirmation } from '../components/RemovalConfirmation'
import type { ClientOrder } from '../data/accountMockData'
import { groupMembersMockData } from '../data/groupMembersMockData'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
import {
  BellOff, BrushCleaning, Heart, Star, ReceiptText, Check, CheckCheck, ChevronDown, ChevronLeft, ChevronRight, Circle, Clipboard, Eraser, Flag, Globe2, Headphones,
  CircleArrowDown, CircleArrowUp, Gift, ImagePlus, List, LockKeyhole, Maximize2, MessageCircle, Mic, MicOff, MoreHorizontal, Pencil,
  Power, Pin, Play, Pause, Plus, Reply, Search, Send, SlidersHorizontal, Smile, Trash2, Undo2, UserPlus, Users,
  Volume2, VolumeX, Copy, X,
} from 'lucide-react'
import { DialogPanel, NotificationToast } from '@/components/WindowsClient'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { currentSocialUser, initialSupportQueue, MAX_VOICE_CHANNEL_MEMBERS, MAX_VOICE_GROUP_MEMBERS, UNASSIGNED_VOICE_ROOM_ID, socialFriends, voiceSubchannelIsFull, voiceSubchannelOpenSeats, type ChatMessageKind, type SocialFriend, type SocialMessage, type VoiceActionScope, type VoiceMember, type VoiceRole, type VoiceSubchannel } from '../data/socialMockData'
import { clubs, companions } from '../data/mockData'
import { GiftArtwork } from '../components/GiftArtwork'
import { getMessageDecoration } from '../data/messageDecorations'
import { PageStatePanel } from '../components/PageStatePanel'
import type { useSocialLogic } from '../hooks/useSocialLogic'
import { FixedMessageFeedPanel } from '../components/FixedMessageFeedPanel'
import { fixedMessageFeeds } from '../data/socialMockData'
import type { GiftRecipient } from '../components/GiftPanel'
import { AvatarMark } from '../components/AvatarMark'
import { SystemNotificationIcon } from '../components/SystemNotificationIcon'
import groupNotificationIcon from '../assets/generated/group-notification-round.webp'
import platformSupportAvatar from '../assets/platform-support-mascot.png'
import { OrderNumberCopy } from '../components/OrderNumberCopy'
import { UserNameWithLevel } from '../components/UserNameWithLevel'
import { CompanionProfileCard } from '../components/CompanionProfileCard'
import { ClubInfoDialog } from '../components/ClubMoreActions'
import type { ProfileCardData } from '../components/profileCardData'
import { CompanionDetailPage } from './CompanionDetailPage'
import { UserReportDialog } from '../components/UserReportDialog'
import chatGiftIcon from '../assets/chat-gift.webp'
import chatVoiceIcon from '../assets/chat-voice.webp'
import chatImageIcon from '../assets/chat-image.webp'
import chatEmojiIcon from '../assets/chat-emoji.webp'
import '../social.css'

const MAX_VOICE_NAME_LENGTH = 20

function VoiceNameField({ label, value, onChange, required = false }: {
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
}) {
  return <label className="social-form-field voice-name-field">
    <span>{label}{required && <span className="social-required-mark" aria-hidden="true">*</span>}</span>
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      maxLength={MAX_VOICE_NAME_LENGTH}
      placeholder={required ? '请输入房间名称' : '输入分组名称'}
      required={required}
      aria-describedby="voice-name-count"
    />
    <small id="voice-name-count" aria-hidden="true">{value.length}/{MAX_VOICE_NAME_LENGTH}</small>
  </label>
}

const scopeLabels = {
  channel: '仅当前房间',
  group: '分组下全部房间',
  server: '服务器下全部房间',
}

export function VoiceRoomPasswordDialog({ channel, onConfirm, onClose }: { channel: VoiceSubchannel; onConfirm: () => void; onClose: () => void }) {
  const [privateRoomPasswordInput, setPrivateRoomPasswordInput] = useState('')
  const [privateRoomPasswordError, setPrivateRoomPasswordError] = useState('')
  const confirmPrivateRoomPassword = () => {
    if (privateRoomPasswordInput !== channel.password) {
      setPrivateRoomPasswordError('房间密码错误，请重试')
      return
    }
    onConfirm()
  }
  return <DialogPanel overlayId="voice-private-room-password" title="输入房间密码" onClose={onClose} width={400} className="voice-private-room-password-dialog" footer={<><button type="button" className="client-button client-button--secondary" onClick={onClose}>取消</button><button type="button" className="client-button client-button--primary" onClick={confirmPrivateRoomPassword} disabled={privateRoomPasswordInput.length !== 4}>确定</button></>}>
      <label className="voice-private-room-password" aria-label={`房间密码，4位数字，${channel.name}`}>
        <span className="voice-private-room-password__slots" aria-hidden="true">{Array.from({ length: 4 }, (_, index) => <span className={`voice-private-room-password__slot${Math.min(privateRoomPasswordInput.length, 3) === index ? ' is-current' : ''}`} key={index}>{privateRoomPasswordInput[index] ?? ''}{privateRoomPasswordInput.length === index && <i />}</span>)}</span>
        <input autoFocus type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="one-time-code" maxLength={4} value={privateRoomPasswordInput} onChange={(event) => { setPrivateRoomPasswordInput(event.target.value.replace(/\D/g, '').slice(0, 4)); setPrivateRoomPasswordError('') }} onKeyDown={(event) => { if (event.key === 'Enter' && privateRoomPasswordInput.length === 4) confirmPrivateRoomPassword() }} aria-label="输入4位房间密码" aria-invalid={Boolean(privateRoomPasswordError)} aria-describedby={privateRoomPasswordError ? 'voice-private-room-password-error' : undefined} />
      </label>
      {privateRoomPasswordError && <p id="voice-private-room-password-error" className="voice-private-room-password-error" role="alert">{privateRoomPasswordError}</p>}
    </DialogPanel>
}

function VoiceScopeOptions({ value, onChange }: { value: VoiceActionScope; onChange: (scope: VoiceActionScope) => void }) {
  return <fieldset className="voice-action-scope" aria-label="选择范围">
    {(['channel', 'group', 'server'] as const).map(scope => <label key={scope}>
      <input type="radio" name="voice-action-scope" checked={value === scope} onChange={() => onChange(scope)} />
      {scopeLabels[scope]}
    </label>)}
  </fieldset>
}

const emojiAssets = Object.entries(import.meta.glob<string>('../assets/emoji/*.webp', { eager: true, query: '?url', import: 'default' }))
  .map(([path, url]) => ({ id: path.split('/').pop()!.replace(/\.webp$/, ''), url }))
  .sort((a, b) => a.id.localeCompare(b.id, 'zh-CN'))
const emojiAssetById = new Map(emojiAssets.map((emoji) => [emoji.id, emoji.url]))
const emojiLabel = (id: string) => id.replace(/@3x(?:-\d+)?$/, '')

type SocialLogic = ReturnType<typeof useSocialLogic>
type VoiceRoomOption = SocialLogic['voiceRooms'][number]
type VoiceMemberAction = 'mute' | 'remove' | 'block' | 'role'
type GroupManagementAction = { type: 'admin'; memberId: string; memberName: string; makeAdmin: boolean } | { type: 'remove'; memberId: string; memberName: string } | { type: 'admin-batch'; members: { id: string; name: string }[]; makeAdmin: boolean } | { type: 'remove-batch'; members: { id: string; name: string }[] } | { type: 'leave' | 'dissolve' }
type ConversationActionType = 'pin' | 'mute' | 'read' | 'clear' | 'delete'
type ConversationAction = { type: 'clear' | 'delete'; conversation: NonNullable<SocialLogic['selectedConversation']> }
type VoiceMode = '自由模式' | '麦序模式'
const getMicQueueMembers = (channel?: VoiceSubchannel | null) => {
  if (!channel) return []
  const activeIds = channel.members.filter((member) => member.micOn).map((member) => member.id)
  const orderedIds = [...new Set(channel.micQueueMemberIds ?? activeIds)]
  const knownIds = new Set(orderedIds)
  return [...orderedIds, ...activeIds.filter((id) => !knownIds.has(id))]
    .map((id) => channel.members.find((member) => member.id === id))
    .filter((member): member is VoiceMember => Boolean(member?.micOn))
}
function VoiceDestinationCascade({ groups, selectedGroupId, selectedChannelId, onSelectGroup, onSelectChannel, getUnavailableReason }: {
  groups: VoiceRoomOption[]
  selectedGroupId: string
  selectedChannelId: string
  onSelectGroup: (id: string) => void
  onSelectChannel: (id: string) => void
  getUnavailableReason: (group: VoiceRoomOption, channel: VoiceSubchannel) => string | null
}) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLocaleLowerCase()
  const selectedGroup = groups.find((group) => group.id === selectedGroupId)
  const matches = query ? groups.flatMap((group) => group.channels.filter((channel) => [channel.name, channel.id].some((value) => value.toLocaleLowerCase().includes(query))).map((channel) => ({ group, channel }))) : []
  return <div className="voice-destination-picker">
    <label className="voice-move-search"><Search size={15} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索房间名称或 ID" aria-label="搜索房间名称或 ID" /></label>
    {query ? <div className="voice-destination-results" aria-label="房间搜索结果">{matches.length ? matches.map(({ group, channel }) => {
      const reason = getUnavailableReason(group, channel)
      return <button type="button" key={`${group.id}:${channel.id}`} className={`checkout-cascader__option${selectedGroupId === group.id && selectedChannelId === channel.id ? ' is-selected' : ''}`} disabled={Boolean(reason)} aria-pressed={selectedGroupId === group.id && selectedChannelId === channel.id} onClick={() => { onSelectGroup(group.id); onSelectChannel(channel.id) }}><span className="voice-destination-result__main"><span className="voice-destination-result__top"><strong>{channel.name} · {channel.id}</strong><span>{channel.members.length}/{channel.capacity ?? '不限'}</span></span><small>{group.name}{reason ? ` · ${reason}` : ''}</small></span></button>
    }) : <p className="voice-destination-cascade__empty">没有匹配的房间</p>}</div> : <div className="voice-destination-cascade" role="group" aria-label="选择目标位置">
    <section className="voice-destination-cascade__column" aria-label="分组">
      <h3>分组</h3>
      <div className="voice-destination-cascade__options">
        {groups.map((group) => <button type="button" key={group.id} className={`checkout-cascader__option${selectedGroupId === group.id ? ' is-selected' : ''}`} aria-pressed={selectedGroupId === group.id} onClick={() => onSelectGroup(group.id)}><span>{group.name}</span><ChevronRight size={14} /></button>)}
        {!groups.length && <p className="voice-destination-cascade__empty">没有可选分组</p>}
      </div>
    </section>
    <section className="voice-destination-cascade__column" aria-label="房间">
      <h3>房间</h3>
      <div className="voice-destination-cascade__options">
        {selectedGroup ? selectedGroup.channels.map((channel) => {
          const unavailableReason = getUnavailableReason(selectedGroup, channel)
          return <button type="button" key={channel.id} className={`checkout-cascader__option${selectedChannelId === channel.id ? ' is-selected' : ''}${unavailableReason ? ' is-disabled' : ''}`} aria-pressed={selectedChannelId === channel.id} disabled={Boolean(unavailableReason)} onClick={() => onSelectChannel(channel.id)}><span>{channel.name}<small>{channel.members.length}/{channel.capacity ?? '不限'}{unavailableReason ? ` · ${unavailableReason}` : ''}</small></span><ChevronRight size={14} /></button>
        }) : <p className="voice-destination-cascade__empty">选择分组</p>}
      </div>
    </section>
  </div>}
  </div>
}
type PageState = 'normal' | 'loading' | 'empty' | 'error'
type PageStateProps = { pageState: PageState; onRetry: () => void }

const clubPresaleStaff = [
  { id: 'presale-1', name: '客服1号', initials: '客', hours: '13:00–22:00', available: true },
  { id: 'presale-2', name: '客服2号', initials: '服', hours: '13:00–22:00', available: true },
  { id: 'presale-3', name: '客服3号', initials: '3', hours: '13:00–22:00', available: false },
]
const clubAftersaleStaff = [
  { id: 'aftersale-1', name: '售后客服1号', initials: '售', hours: '09:00–18:00', available: true },
  { id: 'aftersale-2', name: '售后客服2号', initials: '后', hours: '09:00–18:00', available: false },
]
type MentionMember = { id: string; name: string; initials: string }

function handleChatEnter(event: KeyboardEvent<HTMLTextAreaElement>, mode: ChatSendMode, send: () => void) {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.shiftKey || event.altKey || event.metaKey) return
  if (event.ctrlKey !== (mode === 'ctrlEnter')) return
  event.preventDefault()
  send()
}

function useKeepChatAtBottom(listRef: React.RefObject<HTMLDivElement | null>, visible: boolean) {
  useEffect(() => {
    const list = listRef.current
    if (!visible || !list) return
    let atBottom = true
    const trackScroll = () => {
      atBottom = list.scrollHeight - list.scrollTop - list.clientHeight <= 2
    }
    const observer = new ResizeObserver(() => {
      if (atBottom) list.scrollTop = list.scrollHeight
    })
    list.addEventListener('scroll', trackScroll)
    observer.observe(list)
    return () => {
      list.removeEventListener('scroll', trackScroll)
      observer.disconnect()
    }
  }, [listRef, visible])
}

function useChatDraft() {
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const focusAfterEdit = useRef(false)

  useLayoutEffect(() => {
    const input = inputRef.current
    if (!focusAfterEdit.current || !input) return
    focusAfterEdit.current = false
    input.focus()
    input.setSelectionRange(draft.length, draft.length)
    input.scrollTop = input.scrollHeight
  }, [draft])

  const reedit = (content: string) => {
    focusAfterEdit.current = true
    setDraft((current) => current + content)
  }
  return { draft, setDraft, inputRef, reedit }
}

function MentionComposer({ inputRef, value, onChange, onKeyDown, members, placeholder, label }: { inputRef: React.RefObject<HTMLTextAreaElement | null>; value: string; onChange: (value: string) => void; onKeyDown: (event: KeyboardEvent<HTMLTextAreaElement>) => void; members: MentionMember[]; placeholder: string; label: string }) {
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

function mentionsSelf(message: SocialMessage, selfName = currentSocialUser.name) {
  return !message.recalled && message.kind === 'text' && [selfName, '所有人'].some((name) => message.content.includes(`@${name} `) || message.content.endsWith(`@${name}`))
}

function MentionJump({ messages, selfId, selfName, listRef }: { messages: SocialMessage[]; selfId: string; selfName: string; listRef: React.RefObject<HTMLDivElement | null> }) {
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

function MentionText({ message, selfId }: { message: SocialMessage; selfId: string }) {
  const isSelf = message.senderId === selfId
  return <>{message.content.split(/(@[^@\s]+)(?=\s|$)/g).map((part, index) => {
    const highlight = part.startsWith('@') && (isSelf || part === `@${currentSocialUser.name}` || part === '@所有人')
    return highlight ? <span className={isSelf ? 'mention-text--sent' : 'mention-text--received'} key={index}>{part}</span> : part
  })}</>
}

function ChatOrderPicker({ orders, selectedOrderId, onSelect, radioName }: { orders: ClientOrder[]; selectedOrderId: string; onSelect: (orderId: string) => void; radioName: string }) {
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

function VoiceRecordingPanel({ onSendVoice, onTranscribe, onCancel }: { onSendVoice: (duration: number) => void; onTranscribe: () => void; onCancel: () => void }) {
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

function NonNormalPageState({ pageState, onRetry }: PageStateProps) {
  if (pageState === 'normal') return null
  return <div className="social-state-wrap"><PageStatePanel
    state={pageState}
    title={pageState === 'empty' ? '暂时没有内容' : '暂时无法加载'}
    description={pageState === 'error' ? '加载遇到问题，请重试。' : '当前没有可展示的内容。'}
    actionLabel={pageState === 'error' ? '重新加载' : '返回消息'}
    onAction={onRetry}
  /></div>
}

export function MessagesPage({ sendMode, logic, orders, pageState, onRetry, onOrder, onOpenGift, onOpenVoiceRoom }: PageStateProps & { sendMode: ChatSendMode; onOpenVoiceRoom: (roomId: string, channelId: string) => void; logic: SocialLogic; orders: ClientOrder[]; onOrder: (serviceId: string, companionId: string) => void; onOpenGift: (recipients: GiftRecipient[], fixedRecipient?: GiftRecipient, anchor?: HTMLButtonElement) => void }) {
  const [orderDialogConversationId, setOrderDialogConversationId] = useState<string | null>(null)
  const [selectedSendOrderId, setSelectedSendOrderId] = useState('')
  const [kindFilter, setKindFilter] = useState<'all' | 'direct' | 'group'>('all')
  const [groupDialog, setGroupDialog] = useState(false)
  const [groupName, setGroupName] = useState('')
  const [groupMembers, setGroupMembers] = useState<string[]>([])
  const [groupInviteOpen, setGroupInviteOpen] = useState(false)
  const [groupInvitees, setGroupInvitees] = useState<string[]>([])
  const { draft, setDraft, inputRef, reedit } = useChatDraft()
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [playingMessage, setPlayingMessage] = useState<string | null>(null)
  const [voiceRecordingOpen, setVoiceRecordingOpen] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [globalNotice, setGlobalNotice] = useState('')
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(true)
  const [directSettingsId, setDirectSettingsId] = useState<string | null>(null)
  const settingsButtonRef = useRef<HTMLButtonElement>(null)
  const [groupManagementAction, setGroupManagementAction] = useState<GroupManagementAction | null>(null)
  const [groupMemberDialog, setGroupMemberDialog] = useState<'admin' | 'remove' | null>(null)
  const [replyTarget, setReplyTarget] = useState<SocialMessage | null>(null)
  const [contextMessage, setContextMessage] = useState<SocialMessage | null>(null)
  const [contextPoint, setContextPoint] = useState({ x: 0, y: 0 })
  const [contextConversation, setContextConversation] = useState<NonNullable<SocialLogic['selectedConversation']> | null>(null)
  const [conversationAction, setConversationAction] = useState<ConversationAction | null>(null)
  const [reportTarget, setReportTarget] = useState<SocialMessage | null>(null)

  const conversation = logic.selectedConversation
  const chatMessagesRef = useRef<HTMLDivElement>(null)
  useKeepChatAtBottom(chatMessagesRef, pageState === 'normal' && Boolean(conversation) && !logic.activeFixedFeed && logic.activeMessagesTab === 'messages')
  const latestChatMessageId = conversation?.messages.at(-1)?.id
  useEffect(() => {
    const list = chatMessagesRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [conversation?.id, latestChatMessageId, logic.activeFixedFeed, logic.activeMessagesTab, pageState])
  if (pageState !== 'normal') return <NonNormalPageState pageState={pageState} onRetry={onRetry} />
  const directMemberId = conversation?.kind === 'direct' ? conversation.members[0] : undefined
  const directFriend = directMemberId ? socialFriends.find((friend) => friend.id === directMemberId) : undefined
  const directCompanion = (directFriend?.companionId ? companions.find((companion) => companion.id === directFriend.companionId) : undefined)
    ?? companions.find((companion) => companion.id === directMemberId)
  const directUserTags = directFriend?.tags ?? directCompanion?.tags ?? []
  const directSettingsOpen = conversation?.kind === 'direct' && conversation.id === directSettingsId
    && logic.activeMessagesTab === 'messages' && !logic.activeFixedFeed && !logic.selectedProfile
  const directName = directFriend?.name ?? directCompanion?.name ?? conversation?.title.replace(/-用户视角|-客服视角/, '') ?? ''
  const directProfileId = directCompanion?.id ?? directMemberId
  const selectedProfile = logic.selectedProfile
  const selectedProfileFriend = socialFriends.find((friend) => friend.id === selectedProfile?.id)
  const fallbackProfile = !selectedProfile && directMemberId && logic.selectedProfileId === directMemberId
  const linkedCompanion = fallbackProfile ? directCompanion : companions.find((item) => item.id === selectedProfileFriend?.companionId)
  const selectedProfileCard: ProfileCardData | undefined = selectedProfile ? {
    name: selectedProfile.name,
    initials: selectedProfile.initials,
    status: selectedProfile.status,
    gender: selectedProfile.gender,
    age: selectedProfile.age,
    userId: selectedProfile.profileId,
    rating: selectedProfile.rating,
    tags: selectedProfile.tags,
    intro: selectedProfile.intro,
  } : undefined
  const filteredConversations = logic.visibleConversations.filter((item) => kindFilter === 'all' || item.kind === kindFilter)
  const groupMemberCandidates: SocialFriend[] = conversation?.kind === 'group' ? conversation.members.map((id) => {
    const friend = socialFriends.find((item) => item.id === id)
    if (friend) return friend
    const member = groupMembersMockData[conversation.id]?.find((item) => item.id === id)
    return member ? { ...member, status: member.online ? '在线' : '离线', role: '好友', gender: '女', age: 0, rating: 0, tags: [], intro: '' } : undefined
  }).filter((friend): friend is SocialFriend => Boolean(friend)) : []
  const conversationGiftRecipient: GiftRecipient | undefined = conversation?.kind === 'direct' ? (() => {
    const memberId = conversation.members[0]
    const friend = socialFriends.find((item) => item.id === memberId)
    const companion = companions.find((item) => item.id === memberId)
    return friend ? { id: friend.id, name: friend.name, initials: friend.initials, profileId: friend.profileId } : companion ? { id: companion.id, name: companion.name, initials: companion.initials, profileId: companion.id.replace('companion-', 'P-') } : conversation ? { id: memberId ?? conversation.id, name: conversation.title.replace(/-用户视角|-客服视角/, ''), initials: conversation.initials } : undefined
  })() : undefined
  const sendText = () => {
    if (!draft.trim()) return
    logic.sendChatMessage('text', draft.trim(), undefined, replyTarget ? replySnapshot(replyTarget) : undefined)
    setDraft('')
    setReplyTarget(null)
    setEmojiOpen(false)
  }
  const handleEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => handleChatEnter(event, sendMode, sendText)
  const createGroup = () => {
    if (!groupName.trim() || groupMembers.length < 2) return
    logic.createGroup(groupName, groupMembers)
    setGroupName('')
    setGroupMembers([])
    setGroupDialog(false)
  }
  const toggleGroupMember = (id: string) => setGroupMembers((members) => members.includes(id) ? members.filter((item) => item !== id) : [...members, id])
  const showFriendProfile = (friendId: string) => {
    setDirectSettingsId(null)
    setGroupSettingsOpen(false)
    logic.setSelectedProfileId(friendId)
  }
  const openGroupSettings = () => { logic.setSelectedProfileId(null); setGroupSettingsOpen(true) }
  const availableGroupFriends = conversation?.kind === 'group' ? socialFriends.filter((friend) => !conversation.members.includes(friend.id)) : []
  const submitGroupInvite = () => {
    if (!conversation || conversation.kind !== 'group') return
    logic.inviteFriendsToGroup(conversation.id, groupInvitees)
    setGroupInviteOpen(false)
    setGroupInvitees([])
  }
  const confirmGroupManagementAction = () => {
    if (!conversation || conversation.kind !== 'group' || !groupManagementAction) return
    if (groupManagementAction.type === 'admin') logic.setGroupAdmin(conversation.id, groupManagementAction.memberId, groupManagementAction.makeAdmin)
    if (groupManagementAction.type === 'remove') logic.removeGroupMember(conversation.id, groupManagementAction.memberId)
    if (groupManagementAction.type === 'admin-batch') groupManagementAction.members.forEach((member) => logic.setGroupAdmin(conversation.id, member.id, groupManagementAction.makeAdmin))
    if (groupManagementAction.type === 'remove-batch') groupManagementAction.members.forEach((member) => logic.removeGroupMember(conversation.id, member.id))
    if (groupManagementAction.type === 'leave') {
      logic.leaveGroup(conversation.id)
      setGroupSettingsOpen(false)
    }
    if (groupManagementAction.type === 'dissolve') {
      logic.dissolveGroup(conversation.id)
      setGroupSettingsOpen(false)
    }
    const names = groupManagementAction.type === 'admin-batch' || groupManagementAction.type === 'remove-batch' ? groupManagementAction.members.map((member) => member.name).join('、') : ''
    setGlobalNotice(groupManagementAction.type === 'dissolve' ? `已解散群聊「${conversation.title}」。` : groupManagementAction.type === 'leave' ? `已退出群聊「${conversation.title}」。` : groupManagementAction.type === 'admin' ? groupManagementAction.makeAdmin ? `已将「${groupManagementAction.memberName}」设为管理员。` : `已撤销「${groupManagementAction.memberName}」的管理员身份。` : groupManagementAction.type === 'remove' ? `已将「${groupManagementAction.memberName}」移出群聊。` : groupManagementAction.type === 'admin-batch' ? `${groupManagementAction.makeAdmin ? '已设置' : '已撤销'}「${names}」的管理员身份。` : `已将「${names}」移出群聊。`)
    setFeedback('')
    setGroupManagementAction(null)
  }
  const isRemoveAction = groupManagementAction?.type === 'remove' || groupManagementAction?.type === 'remove-batch'
  const isRevokingGroupAdmin = (groupManagementAction?.type === 'admin' || groupManagementAction?.type === 'admin-batch') && !groupManagementAction.makeAdmin
  const actionNames = groupManagementAction?.type === 'admin-batch' || groupManagementAction?.type === 'remove-batch' ? groupManagementAction.members.map((member) => member.name).join('、') : groupManagementAction?.type === 'admin' || groupManagementAction?.type === 'remove' ? groupManagementAction.memberName : ''
  const groupManagementTitle = groupManagementAction?.type === 'dissolve' ? '确认解散群聊' : groupManagementAction?.type === 'leave' ? '确认退出群聊' : isRemoveAction ? '确认移除成员' : isRevokingGroupAdmin ? '确认撤销管理员' : '确认设置管理员'
  const groupManagementDescription = groupManagementAction?.type === 'dissolve' ? `解散后，「${conversation?.title}」将从会话列表移除，群成员也无法继续在此群聊。` : groupManagementAction?.type === 'leave' ? `退出后，「${conversation?.title}」将从会话列表移除，你将不再收到群消息。` : isRemoveAction ? `确定将「${actionNames}」移出群聊吗？` : isRevokingGroupAdmin ? `确定撤销「${actionNames}」的管理员身份吗？` : `确定将「${actionNames}」设为管理员吗？`
  const groupManagementConfirmLabel = groupManagementAction?.type === 'dissolve' ? '确认解散' : groupManagementAction?.type === 'leave' ? '确认退出' : isRemoveAction ? '确认移除' : isRevokingGroupAdmin ? '确认撤销' : '确认设置'
  const openConversationMenu = (event: ReactMouseEvent<HTMLButtonElement>, item: NonNullable<SocialLogic['selectedConversation']>) => {
    event.preventDefault()
    setContextMessage(null)
    setContextPoint(getMessageMenuPoint(event, 196, 200))
    setContextConversation(item)
  }
  const requestConversationAction = (type: ConversationAction['type']) => {
    if (!contextConversation) return
    setConversationAction({ type, conversation: contextConversation })
    setContextConversation(null)
  }
  const handleConversationMenuAction = (type: ConversationActionType) => {
    if (!contextConversation) return
    if (type === 'pin') {
      logic.setConversationPinned(contextConversation.id, !contextConversation.pinned)
      setGlobalNotice(contextConversation.pinned ? '已取消置顶' : '会话已置顶')
      setContextConversation(null)
      return
    }
    if (type === 'mute') {
      logic.setConversationMuted(contextConversation.id, !contextConversation.muted)
      setGlobalNotice(contextConversation.muted ? '已关闭消息免打扰' : '已开启消息免打扰')
      setContextConversation(null)
      return
    }
    if (type === 'read') {
      logic.markConversationRead(contextConversation.id)
      setGlobalNotice('消息已标为已读')
      setContextConversation(null)
      return
    }
    requestConversationAction(type)
  }
  const confirmConversationAction = () => {
    if (!conversationAction) return
    const { type, conversation: target } = conversationAction
    if (type === 'clear') {
      logic.clearConversationMessages(target.id)
      if (target.id === conversation?.id) {
        setReplyTarget(null)
        setPlayingMessage(null)
      }
    }
    if (type === 'delete') logic.deleteConversation(target.id)
    setGlobalNotice(type === 'clear' ? '聊天记录已清空' : '聊天已删除')
    setFeedback('')
    setConversationAction(null)
  }
  const conversationActionTitle = conversationAction ? ({ clear: '清空消息', delete: '删除聊天' } as const)[conversationAction.type] : ''
  const conversationActionDescription = conversationAction ? ({
    clear: `清空后，「${conversationAction.conversation.title}」的聊天记录将被删除，且无法恢复。`,
    delete: `删除后，「${conversationAction.conversation.title}」及其聊天记录将从会话列表移除，且无法恢复。`,
  } as const)[conversationAction.type] : ''
  const conversationActionConfirmLabel = conversationAction ? ({ clear: '确认清空', delete: '确认删除' } as const)[conversationAction.type] : ''

  return <div className="social-page messages-page">
    {globalNotice && <NotificationToast message={globalNotice} onDismiss={() => setGlobalNotice('')} />}
    <div className={`messages-layout${!logic.activeFixedFeed && (selectedProfile || fallbackProfile || directSettingsOpen || (groupSettingsOpen && conversation?.kind === 'group')) ? ' messages-layout--profile-open' : ''}`}>
      <aside className="messages-list-panel" aria-label="会话和好友">
        <div className="social-segmented" role="tablist" aria-label="消息内容">
          <button type="button" role="tab" aria-selected={logic.activeMessagesTab === 'messages'} className={logic.activeMessagesTab === 'messages' ? 'is-active' : ''} onClick={() => { logic.setActiveMessagesTab('messages'); logic.setSelectedFriendId(null) }}>会话{logic.totalUnread > 0 && <span className="social-unread-count">{logic.totalUnread}</span>}</button>
          <button type="button" role="tab" aria-selected={logic.activeMessagesTab === 'friends'} className={logic.activeMessagesTab === 'friends' ? 'is-active' : ''} onClick={() => { logic.setActiveFixedFeed(null); logic.setActiveMessagesTab('friends'); setDirectSettingsId(null); setGroupSettingsOpen(false) }}>好友</button>
        </div>
        <label className="social-search"><Search size={16} /><input value={logic.chatSearch} onChange={(event) => logic.setChatSearch(event.target.value)} placeholder={logic.activeMessagesTab === 'friends' ? '搜索好友' : '搜索会话'} aria-label={logic.activeMessagesTab === 'friends' ? '搜索好友' : '搜索会话'} /></label>
        {logic.activeMessagesTab === 'messages' ? <>
          <div className="conversation-filter" aria-label="会话类型">
            {(['all', 'direct', 'group'] as const).map((filter) => <button type="button" key={filter} className={kindFilter === filter ? 'is-active' : ''} onClick={() => setKindFilter(filter)}>{filter === 'all' ? '全部' : filter === 'direct' ? '私聊' : '群聊'}</button>)}
            <button type="button" className="conversation-mark-all-read" aria-label="一键已读" title="一键已读" onClick={logic.markAllConversationsRead}><BrushCleaning size={18} /></button>
          </div>
          {kindFilter === 'group' && <button type="button" className="conversation-create-group" onClick={() => { setGroupDialog(true); setFeedback('') }}><Users size={15} />创建群聊</button>}
          <div className="conversation-list">
            <div className="conversation-fixed-feeds">
            {fixedMessageFeeds.filter((item) => !logic.chatSearch.trim() || item.title.includes(logic.chatSearch.trim())).map((item) => {
              return <button type="button" key={item.id} className={`conversation-row conversation-row--fixed${logic.activeFixedFeed === item.id ? ' is-active' : ''}`} onClick={() => { logic.setActiveFixedFeed(item.id); setDirectSettingsId(null); logic.setSelectedProfileId(null); setGroupSettingsOpen(false) }}>{item.id === 'platform-support' ? <span className="fixed-notification-icon fixed-notification-icon--support" aria-hidden="true"><img src={platformSupportAvatar} alt="" /><span className="fixed-notification-icon__support-label">客服</span></span> : item.id === 'system' ? <SystemNotificationIcon /> : <span className="fixed-notification-icon fixed-notification-icon--group" aria-hidden="true"><img src={groupNotificationIcon} alt="" /></span>}<span className="conversation-row__copy"><span className="conversation-row__title"><strong>{item.title}</strong></span>{item.summary && <small>{item.summary}</small>}</span></button>
            })}
            </div>

            {filteredConversations.map((item) => {
              const last = item.messages[item.messages.length - 1]
              const member = socialFriends.find(friend => friend.id === item.members[0])
              const memberCompanion = companions.find(companion => companion.id === (member?.companionId ?? item.members[0]))
              const isOnline = item.kind === 'direct' && (member?.online ?? (memberCompanion ? memberCompanion.onlineStatus === '在线' : item.status === '在线'))
              return <button type="button" className={`conversation-row${item.pinned ? ' is-pinned' : ''}${!logic.activeFixedFeed && conversation?.id === item.id ? ' is-active' : ''}`} key={item.id} onClick={() => { logic.openConversation(item); setDirectSettingsId(null); logic.setSelectedProfileId(null); if (item.kind !== 'group') setGroupSettingsOpen(false) }} onContextMenu={(event) => openConversationMenu(event, item)}>
                <span className="social-avatar-wrap"><AvatarMark initials={item.initials} imageUrl={item.avatarDataUrl} identityId={item.kind === 'direct' ? item.members[0] : undefined} size="md" />{isOnline && <i className="is-online" aria-label="在线" />}{item.unread > 0 && <span className={`social-unread-count conversation-row__unread${item.muted ? ' conversation-unread--muted' : ''}`} aria-label={item.muted ? '有未读消息' : `${item.unread}条未读消息`}>{item.muted ? null : item.unread}</span>}</span>
                <span className="conversation-row__copy"><span className="conversation-row__title"><strong>{item.kind === 'direct' ? <UserNameWithLevel name={item.title} supportLabel={item.label === '客服'} identityId={socialFriends.find((friend) => friend.id === item.members[0])?.profileId ?? companions.find((companion) => companion.id === item.members[0])?.id ?? item.members[0] ?? item.id} /> : item.title}</strong>{item.label && item.label !== '客服' && <span className={`conversation-group-tag${item.label === '客服' ? ' conversation-group-tag--support' : ''}`}>{item.label}</span>}{item.kind === 'group' && <span className="conversation-group-tag">群</span>}</span><small>{item.kind === 'group' && item.unread > 0 && item.messages.slice(-item.unread).some((message) => message.senderId !== (item.self?.id ?? currentSocialUser.id) && mentionsSelf(message, item.self?.name)) && <span className="mention-text--received">[有人@我] </span>}{item.muted && item.unread > 0 && `[${item.unread}条] `}{last ? <>{item.kind === 'group' && !last.systemNotice && `${last.senderName}：`}{messagePreview(last)}</> : '开始一段新对话'}</small></span>
                <span className="conversation-row__meta"><small>{last?.time}</small>{item.muted && <BellOff className="conversation-row__muted" size={14} role="img" aria-label="消息免打扰已开启" />}</span>
              </button>
            })}
            {filteredConversations.length === 0 && !fixedMessageFeeds.some((item) => !logic.chatSearch.trim() || item.title.includes(logic.chatSearch.trim())) && <div className="social-empty-inline">没有匹配的会话</div>}
          </div>
        </> : <div className="social-friend-list">
          <div className="social-list-caption">好友 · {logic.visibleFriends.length}</div>
          {logic.visibleFriends.map((friend) => <div className={`social-friend-row${logic.selectedFriendId === friend.id ? ' is-active' : ''}`} key={friend.id}>
            <button type="button" className="social-friend-identity" onClick={() => { logic.startDirectMessage(friend.id); logic.setSelectedProfileId(friend.id); setGroupSettingsOpen(false) }} aria-label={`打开与${friend.name}的聊天和资料`}><span className="social-avatar-wrap"><AvatarMark initials={friend.initials} identityId={friend.id} size="md" /><i className={friend.online ? 'is-online' : ''} /></span><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span></button>
            <button type="button" className="windows-icon-button" aria-label={`查看${friend.name}资料`} onClick={() => showFriendProfile(friend.id)}><MoreHorizontal size={18} /></button>
          </div>)}
        </div>}
      </aside>

      {logic.activeMessagesTab === 'friends' ? logic.selectedFriend ? <FriendPreview
        friend={logic.selectedFriend}
        onMessage={() => logic.startDirectMessage(logic.selectedFriend!.id)}
        onOpenProfile={() => showFriendProfile(logic.selectedFriend!.id)}
      /> : <section className="chat-empty-state"><Users size={28} /><h2>选择一位好友</h2></section> : logic.activeFixedFeed ? <FixedMessageFeedPanel feed={logic.activeFixedFeed} requests={logic.groupJoinRequests} onResolve={logic.resolveGroupJoinRequest} /> : conversation ? <section className="chat-panel" aria-label={`${conversation.title}聊天`}>
        <header className="chat-panel__header">
          <div className="chat-panel__identity">
            <button type="button" className="chat-avatar-trigger" aria-expanded={conversation.kind === 'group' ? groupSettingsOpen : Boolean(logic.selectedProfile)} onClick={() => conversation.kind === 'direct' ? showFriendProfile(conversation.members[0]) : openGroupSettings()} aria-label={conversation.kind === 'group' ? `打开${conversation.title}群设置` : `查看${conversation.title}资料`}><span className="social-avatar-wrap"><AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} identityId={directMemberId} size="md" />{conversation.kind === 'direct' && (directFriend?.online ?? (directCompanion ? directCompanion.onlineStatus === '在线' : conversation.status === '在线')) && <i className="is-online" aria-label="在线" />}</span></button>
            <div>{conversation.kind === 'direct' ? <>
              <div className="chat-panel__titleline"><h2><UserNameWithLevel name={conversation.title} supportLabel={conversation.label === '客服'} identityId={directFriend?.profileId ?? directCompanion?.id ?? directMemberId ?? conversation.id} /></h2>{(conversation.status || directCompanion) && <span className="chat-companion-status" data-person-status={conversation.supportAction && conversation.status === '在线' ? '空闲中' : conversation.status ?? directCompanion?.status} aria-label="状态">{conversation.supportAction && conversation.status === '在线' ? '空闲中' : conversation.status ?? directCompanion?.status}</span>}{conversation.label && conversation.label !== '客服' && <span className={`conversation-group-tag${conversation.label === '客服' ? ' conversation-group-tag--support' : ''}`}>{conversation.label}</span>}</div>
              {directUserTags.length > 0 && <div className="chat-user-tags" aria-label="用户标签">{directUserTags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div>}
            </> : <><h2>{conversation.title}</h2><small>{conversation.members.length + 1} 位成员</small></>}</div>
          </div>
          {conversation.kind === 'direct' ? <button type="button" ref={settingsButtonRef} className="windows-icon-button"
            aria-label="私聊设置" aria-expanded={directSettingsOpen} title="私聊设置" onClick={() => {
              logic.setSelectedProfileId(null)
              setDirectSettingsId(directSettingsOpen ? null : conversation.id)
            }}><MoreHorizontal size={18} /></button>
            : !logic.selectedProfile && !groupSettingsOpen && <button type="button" className="windows-icon-button" aria-label="更多功能：群聊管理" title="更多功能" onClick={openGroupSettings}><MoreHorizontal size={18} /></button>}
        </header>
        <div className="chat-panel__anti-fraud-notice" role="note">反诈提示：近期有不法分子冒充官方客服诈骗，请认准官方客服后缀标识，诱导第三方平台交易均为诈骗。</div>
        <div className="chat-message-list" ref={chatMessagesRef} aria-live="polite"><div className="chat-bottom-spacer" aria-hidden="true" />
          {conversation.messages.map((message, index) => <div className="chat-message-group" key={message.id} data-chat-message-id={message.id}>
            {shouldShowChatTimestamp(message, conversation.messages[index - 1]) && <time className="social-message__time social-message__time--grouped">{formatChatMessageTime(message.time)}</time>}
            <ChatMessage onReedit={reedit} selfId={conversation.self?.id} identityMode={conversation.kind === 'direct' ? 'direct' : 'group'} showInlineTime={false} onReviewChange={(rating, submitted) => logic.updateSupportReview(message.id, rating, submitted)} message={message} playing={playingMessage === message.id} onTogglePlay={() => setPlayingMessage(playingMessage === message.id ? null : message.id)} onAvatarClick={() => message.senderId !== currentSocialUser.id && showFriendProfile(message.senderId)} onOpenVoiceRoom={onOpenVoiceRoom} onContextMenu={(event) => openMessageMenu(event, message, setContextMessage, setContextPoint)} />
          </div>)}
        </div>
        {conversation.kind === 'group' && <MentionJump key={conversation.id} messages={conversation.messages} selfId={conversation.self?.id ?? currentSocialUser.id} selfName={conversation.self?.name ?? currentSocialUser.name} listRef={chatMessagesRef} />}
        <div className="chat-composer">
          {conversation.supportAction && <div className="chat-support-actions"><button type="button" className={`client-button client-button--secondary client-button--small${conversation.supportAction === 'order' ? ' chat-support-actions__order' : ''}`} onClick={() => { if (conversation.supportAction === 'order') { setSelectedSendOrderId(''); setOrderDialogConversationId(conversation.id) } else logic.sendSupportCard() }}>{conversation.supportAction === 'order' ? <ReceiptText size={15} /> : <Star size={15} />}{conversation.supportAction === 'order' ? '发送订单' : '评价'}</button></div>}
          {replyTarget && <ReplyPreview message={replyTarget} onCancel={() => setReplyTarget(null)} />}
          {voiceRecordingOpen && <VoiceRecordingPanel onCancel={() => setVoiceRecordingOpen(false)} onSendVoice={(duration) => { logic.sendChatMessage('voice', '语音消息', duration, replyTarget ? replySnapshot(replyTarget) : undefined); setReplyTarget(null); setVoiceRecordingOpen(false) }} onTranscribe={() => { setDraft((value) => `${value}${value ? '\n' : ''}这是一段语音转文字示例。`); setVoiceRecordingOpen(false) }} />}
          {emojiOpen && <div className="emoji-picker emoji-picker--library" role="group" aria-label="选择表情">{emojiAssets.map((emoji) => <button type="button" key={emoji.id} onClick={() => { logic.sendChatMessage('emoji', emoji.id); setEmojiOpen(false) }} aria-label={`发送${emojiLabel(emoji.id)}`} title={emojiLabel(emoji.id)}><img src={emoji.url} alt="" /></button>)}</div>}
          {conversation.kind === 'group' ? <MentionComposer inputRef={inputRef} value={draft} onChange={setDraft} onKeyDown={handleEnter} members={groupMemberCandidates} placeholder={`发送消息给 ${conversation.title}…`} label="消息内容" /> : <textarea ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={handleEnter} placeholder={`发送消息给 ${conversation.title}…`} aria-label="消息内容" />}
          <div className="chat-composer__toolbar">
            <div className="chat-composer__tools">
              <button type="button" className="windows-icon-button" aria-label="表情" aria-expanded={emojiOpen} onClick={() => setEmojiOpen((value) => !value)}><span className="chat-tool-icon--grayscale"><Smile size={18} /></span><img className="chat-tool-icon--high-fidelity" src={chatEmojiIcon} alt="" /></button>
              <button type="button" className="windows-icon-button" aria-label="发送示例图片" onClick={() => logic.sendChatMessage('image', '战绩截图 · 示例图片')}><span className="chat-tool-icon--grayscale"><ImagePlus size={18} /></span><img className="chat-tool-icon--high-fidelity" src={chatImageIcon} alt="" /></button>
              <button type="button" className="windows-icon-button" aria-label="录制语音" title="录制语音" aria-expanded={voiceRecordingOpen} onClick={() => { setEmojiOpen(false); setVoiceRecordingOpen(true) }}><span className="chat-tool-icon--grayscale"><Mic size={18} /></span><img className="chat-tool-icon--high-fidelity" src={chatVoiceIcon} alt="" /></button>
          {conversation?.kind !== 'group' && <button type="button" className="windows-icon-button" aria-label="送礼" title="送礼" onClick={(event) => conversationGiftRecipient && onOpenGift([], conversationGiftRecipient, event.currentTarget)}><span className="chat-tool-icon--grayscale"><Gift size={17} /></span><img className="chat-tool-icon--high-fidelity" src={chatGiftIcon} alt="" /></button>}

            </div>
            <button type="button" className="client-button client-button--primary chat-send-button" onClick={sendText} disabled={!draft.trim()}><Send size={15} />发送</button>
          </div>
          {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
        </div>
      </section> : <section className="chat-empty-state"><MessageCircle size={28} /><h2>选择一个会话</h2></section>}

      {(selectedProfile || fallbackProfile) && <aside className="social-profile-panel theme-side-surface" aria-label={`${selectedProfile?.name ?? directName}资料`}>
        {linkedCompanion ? <CompanionDetailPage
          key={linkedCompanion.id}
          companion={linkedCompanion}
          pageState="normal"
          presentation="panel"
          onClose={() => logic.setSelectedProfileId(null)}
          onBack={() => logic.setSelectedProfileId(null)}
          onRetry={onRetry}
          onOrder={onOrder}
          profileOverride={selectedProfileCard}
          followed={logic.followedProfileIds.includes(linkedCompanion.id)}
          blocked={logic.blockedProfileIds.includes(linkedCompanion.id)}
          onShare={(friendIds) => logic.shareCompanionToFriends(linkedCompanion.id, friendIds)}
          onToggleFollow={() => logic.toggleProfileFollow(linkedCompanion.id)}
          onBlock={() => logic.blockProfile(linkedCompanion.id)}
          onChat={selectedProfile && selectedProfile.id !== currentSocialUser.id ? () => logic.startDirectMessage(selectedProfile.id) : undefined}
          onGift={(anchor) => onOpenGift([], { id: linkedCompanion.id, name: linkedCompanion.name, initials: linkedCompanion.initials, profileId: linkedCompanion.id.replace('companion-', 'P-') }, anchor)}
        /> : selectedProfileCard ? <div className="client-content companion-detail-page companion-detail-page--panel">
          <CompanionProfileCard profile={selectedProfileCard} immersive onClose={() => logic.setSelectedProfileId(null)}
            blocked={logic.blockedProfileIds.includes(selectedProfile!.id)} onBlock={() => logic.blockProfile(selectedProfile!.id)} />
        </div> : conversation && <>
          <header><h2>个人主页</h2><button type="button" className="windows-icon-button" aria-label="关闭用户详情" onClick={() => logic.setSelectedProfileId(null)}><X size={17} /></button></header>
          <div className="group-settings-identity"><AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} identityId={directMemberId} size="lg" /><h3>{directName}</h3></div>
        </>}
      </aside>}
      {directSettingsOpen && directProfileId && <DirectSettingsPanel
        key={conversation.id}
        conversation={conversation}
        name={directName}
        profileId={directProfileId}
        logic={logic}
        onClose={() => { setDirectSettingsId(null); settingsButtonRef.current?.focus() }}
        onOpenProfile={() => showFriendProfile(conversation.members[0])}
        onClear={() => setConversationAction({ type: 'clear', conversation })}
        onNotice={setGlobalNotice}
      />}
      {!logic.selectedProfile && groupSettingsOpen && conversation?.kind === 'group' && <GroupSettingsPanel
        key={conversation.id}
        conversation={conversation}
        onClose={() => setGroupSettingsOpen(false)}
        onInvite={() => { setGroupInviteOpen(true); setFeedback('') }}
        onRename={(name) => logic.renameGroup(conversation.id, name)}
        onUpdateAvatar={(avatarDataUrl) => logic.updateGroupAvatar(conversation.id, avatarDataUrl)}
        onOpenProfile={showFriendProfile}
        onSetJoinApproval={(required) => logic.setGroupJoinApproval(conversation.id, required)}
        onSetMuted={(muted) => logic.setConversationMuted(conversation.id, muted)}
        onSetPinned={(pinned) => logic.setConversationPinned(conversation.id, pinned)}
        onOpenMemberDialog={setGroupMemberDialog}
        onClear={() => setConversationAction({ type: 'clear', conversation })}
        onLeave={() => setGroupManagementAction({ type: 'leave' })}
        onDissolve={() => setGroupManagementAction({ type: 'dissolve' })}
      />}
    </div>

    {groupDialog && <GroupCreateDialog
      name={groupName}
      members={groupMembers}
      onNameChange={setGroupName}
      onToggle={toggleGroupMember}
      onClose={() => setGroupDialog(false)}
      onSubmit={createGroup}
    />}
    {groupInviteOpen && <GroupInviteDialog
      friends={availableGroupFriends}
      selected={groupInvitees}
      onToggle={(id) => setGroupInvitees((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])}
      onClose={() => setGroupInviteOpen(false)}
      onSubmit={submitGroupInvite}
    />}
    {groupMemberDialog === 'admin' && conversation?.kind === 'group' && <GroupMemberAdminDialog friends={groupMemberCandidates} adminIds={conversation.adminIds ?? []} onClose={() => setGroupMemberDialog(null)} onSubmit={(action) => { setGroupMemberDialog(null); setGroupManagementAction(action) }} />}
    {groupMemberDialog === 'remove' && conversation?.kind === 'group' && <GroupMemberRemoveDialog friends={groupMemberCandidates} onClose={() => setGroupMemberDialog(null)} onSubmit={(action) => { setGroupMemberDialog(null); setGroupManagementAction(action) }} />}
    {groupManagementAction && <ConfirmationDialog overlayId="group-management-confirm" title={groupManagementTitle} message={groupManagementDescription} confirmLabel={groupManagementConfirmLabel} onCancel={() => setGroupManagementAction(null)} onConfirm={confirmGroupManagementAction} />}
    {contextConversation && <ConversationContextMenu conversation={contextConversation} point={contextPoint} onClose={() => setContextConversation(null)} onAction={handleConversationMenuAction} />}
    {conversationAction && <ConfirmationDialog overlayId="conversation-action-confirm" title={conversationActionTitle} message={conversationActionDescription} confirmLabel={conversationActionConfirmLabel} onCancel={() => setConversationAction(null)} onConfirm={confirmConversationAction} />}
    {contextMessage && <MessageContextMenu point={contextPoint} canRecall={contextMessage.senderId === (conversation?.self?.id ?? currentSocialUser.id)} canReport={contextMessage.senderId !== (conversation?.self?.id ?? currentSocialUser.id)} onClose={() => setContextMessage(null)} onReply={() => { setReplyTarget(contextMessage); setContextMessage(null) }} onCopy={() => copyMessage(contextMessage, setFeedback, () => setContextMessage(null))} onRecall={() => { if (conversation) logic.recallChatMessage(conversation.id, contextMessage.id); setContextMessage(null) }} onReport={() => { setReportTarget(contextMessage); setContextMessage(null) }} />}
    {orderDialogConversationId === conversation?.id && <DialogPanel overlayId="send-chat-order" title="选择订单" width={460} className="chat-order-dialog" onClose={() => setOrderDialogConversationId(null)} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setOrderDialogConversationId(null)}>取消</button><button type="button" className="client-button client-button--primary" disabled={!orders.some((order) => order.id === selectedSendOrderId)} onClick={() => { const order = orders.find((item) => item.id === selectedSendOrderId); if (order) { logic.sendSupportCard(order); setOrderDialogConversationId(null) } }}>发送订单</button></>}>
      <ChatOrderPicker orders={orders} selectedOrderId={selectedSendOrderId} onSelect={setSelectedSendOrderId} radioName="chat-order" />
    </DialogPanel>}

    {reportTarget && <UserReportDialog overlayId="report-chat-message" onClose={() => setReportTarget(null)} onSubmit={() => { setFeedback('举报已提交（仅演示）'); setReportTarget(null) }} />}
  </div>
}

function FriendPreview({ friend, onMessage, onOpenProfile }: { friend: (typeof socialFriends)[number]; onMessage: () => void; onOpenProfile: () => void }) {
  return <section className="friend-preview"><button type="button" className="friend-preview__avatar" onClick={onOpenProfile} aria-label={`查看${friend.name}资料`}><AvatarMark initials={friend.initials} identityId={friend.id} size="lg" /></button><h2><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></h2><FriendPresence online={friend.online} /><div className="friend-preview__actions"><button type="button" className="client-button client-button--primary" onClick={onMessage}><MessageCircle size={15} />发起私聊</button><button type="button" className="client-button client-button--secondary" onClick={onOpenProfile}>查看资料</button></div></section>
}

function DirectSettingsPanel({ conversation, name, profileId, logic, onClose, onOpenProfile, onClear, onNotice }: {
  conversation: NonNullable<SocialLogic['selectedConversation']>
  name: string
  profileId: string
  logic: SocialLogic
  onClose: () => void
  onOpenProfile: () => void
  onClear: () => void
  onNotice: (message: string) => void
}) {
  const [reportOpen, setReportOpen] = useState(false)
  const [confirmBlock, setConfirmBlock] = useState(false)
  const panelRef = useRef<HTMLElement>(null)
  const blocked = logic.blockedProfileIds.includes(profileId)

  useLayoutEffect(() => {
    panelRef.current?.focus()
  }, [])

  return <aside ref={panelRef} tabIndex={-1} className="chat-settings-panel direct-settings-panel theme-side-surface" aria-label="私聊设置"
    onKeyDown={(event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.stopPropagation()
      if (reportOpen) setReportOpen(false)
      else onClose()
    }}>
    <header>
      <h2>私聊设置</h2>
      <button type="button" className="windows-icon-button" aria-label="关闭私聊设置" onClick={onClose}><X size={17} /></button>
    </header>
    <div className="chat-settings-content">
      <button type="button" className="chat-settings-card chat-settings-row direct-settings-profile" onClick={onOpenProfile} aria-label={`查看${name}个人主页`}>
        <AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} identityId={profileId} size="lg" />
        <strong>{name}</strong><ChevronRight size={18} />
      </button>
      <div className="chat-settings-card">
        <ChatSettingsSwitch label="置顶聊天" checked={Boolean(conversation.pinned)} onChange={(value) => logic.setConversationPinned(conversation.id, value)} />
        <ChatSettingsSwitch label="消息免打扰" checked={Boolean(conversation.muted)} onChange={(value) => logic.setConversationMuted(conversation.id, value)} />
      </div>
      <div className="chat-settings-card">
        <button type="button" className="chat-settings-row" onClick={() => {
          if (blocked) logic.unblockProfile(profileId)
          else setConfirmBlock(true)
        }}>{blocked ? '取消黑名单' : '加入黑名单'}</button>
        <button type="button" className="chat-settings-row" aria-haspopup="dialog" onClick={() => setReportOpen(true)}>举报<ChevronRight size={18} /></button>
      </div>
      <button type="button" className="chat-settings-card chat-settings-row chat-settings-danger" onClick={onClear}>清空消息</button>
    </div>
    {reportOpen && <UserReportDialog overlayId="direct-settings-report" onClose={() => setReportOpen(false)} onSubmit={() => {
      setReportOpen(false)
      onNotice('举报已提交（仅演示）')
    }} />}
    {confirmBlock && <ConfirmationDialog overlayId="direct-settings-block" title="拉黑用户" message={`确定拉黑「${name}」吗？`}
      confirmLabel="确认拉黑" onCancel={() => setConfirmBlock(false)} onConfirm={() => {
        logic.blockProfile(profileId)
        setConfirmBlock(false)
      }} />}
  </aside>
}

function ChatSettingsSwitch({ label, accessibleLabel, checked, onChange }: {
  label: string
  accessibleLabel?: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return <button type="button" className="chat-settings-row" role="switch" aria-label={accessibleLabel} aria-checked={checked} onClick={() => onChange(!checked)}>
    {label}<span className={`group-settings-toggle${checked ? ' is-on' : ''}`} aria-hidden="true"><span /></span>
  </button>
}

function GroupSettingsPanel({ conversation, onClose, onInvite, onRename, onUpdateAvatar, onOpenProfile, onSetJoinApproval, onSetMuted, onSetPinned, onOpenMemberDialog, onClear, onLeave, onDissolve }: {
  conversation: NonNullable<SocialLogic['selectedConversation']>
  onClose: () => void
  onInvite: () => void
  onRename: (name: string) => void
  onUpdateAvatar: (avatarDataUrl: string) => void
  onOpenProfile: (id: string) => void
  onSetJoinApproval: (required: boolean) => void
  onSetMuted: (muted: boolean) => void
  onSetPinned: (pinned: boolean) => void
  onOpenMemberDialog: (mode: 'admin' | 'remove') => void
  onClear: () => void
  onLeave: () => void
  onDissolve: () => void
}) {
  const [name, setName] = useState(conversation.title)
  const [isEditingName, setIsEditingName] = useState(false)
  const [showAllMembers, setShowAllMembers] = useState(false)
  const [cropFiles, setCropFiles] = useState<File[]>([])
  const isOwner = conversation.ownerId === currentSocialUser.id
  const extraMembers = groupMembersMockData[conversation.id] ?? []
  const members = conversation.members.map((id) => socialFriends.find((friend) => friend.id === id) ?? extraMembers.find((member) => member.id === id)).filter((member): member is NonNullable<typeof member> => Boolean(member))
  const memberTiles = [{ id: currentSocialUser.id, name: `${currentSocialUser.name}（我）`, initials: currentSocialUser.initials, profileId: currentSocialUser.profileId, online: currentSocialUser.online }, ...members]
  const visibleMemberTiles = showAllMembers ? memberTiles : memberTiles.slice(0, 20)
  const hasMoreMembers = memberTiles.length > 15

  return <aside className="chat-settings-panel theme-side-surface" aria-label="群聊设置">
    {cropFiles.length > 0 && <ImageCropDialog files={cropFiles} aspect={1} onSave={onUpdateAvatar} onClose={() => setCropFiles([])} />}
    <header><div><h2>群聊设置</h2><small>{conversation.members.length + 1} 位成员</small></div><button type="button" className="windows-icon-button" aria-label="关闭群聊设置" onClick={onClose}><X size={17} /></button></header>
    <div className="chat-settings-content">
      <section className="chat-settings-card group-settings-identity group-settings-identity--grayscale">
        <AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} size="lg" />
        {isEditingName ? <form onSubmit={(event) => { event.preventDefault(); if (!name.trim()) return; onRename(name); setIsEditingName(false) }}>
          <input value={name} onChange={(event) => setName(event.target.value)} aria-label="群名称" maxLength={24} />
          <button type="submit" className="client-button client-button--primary client-button--small" disabled={!name.trim()}>保存</button>
          <button type="button" className="client-button client-button--secondary client-button--small" onClick={() => { setName(conversation.title); setIsEditingName(false) }}>取消</button>
        </form> : <div><h3>{conversation.title}</h3><small className="group-settings-id"><span className="group-settings-id__prefix">群聊ID：</span>{conversation.id}</small>{isOwner && <div className="group-settings-identity-actions"><button type="button" className="group-settings-edit-name" onClick={() => setIsEditingName(true)}><Pencil size={13} />修改群名称</button><label className="group-settings-edit-name group-settings-avatar-upload"><ImagePlus size={13} />更换群头像<input type="file" accept="image/*" aria-label="上传群头像图片" onChange={(event) => { const input = event.currentTarget; const file = input.files?.[0]; input.value = ''; if (file) setCropFiles([file]) }} /></label></div>}</div>}
      </section>
      <section className="chat-settings-card group-settings-identity group-settings-identity--high-fidelity">
        <div className="group-settings-avatar-editor"><AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} size="lg" />{isOwner && <label className="group-settings-avatar-upload" title="更换群头像"><ImagePlus size={13} /><input type="file" accept="image/*" aria-label="更换群头像" onChange={(event) => { const input = event.currentTarget; const file = input.files?.[0]; input.value = ''; if (file) setCropFiles([file]) }} /></label>}</div>
        <div className="group-settings-identity__info">
          {isEditingName ? <form className="group-settings-name-form" onSubmit={(event) => { event.preventDefault(); if (!name.trim()) return; onRename(name.trim()); setIsEditingName(false) }} onKeyDown={(event) => { if (event.key === 'Escape') { setName(conversation.title); setIsEditingName(false) } }}><input autoFocus value={name} onChange={(event) => setName(event.target.value)} aria-label="群名称" maxLength={24} /><button type="submit" className="client-button client-button--primary client-button--small" disabled={!name.trim()}>保存</button></form> : <div className="group-settings-name-row"><h3>{conversation.title}</h3>{isOwner && <button type="button" className="group-settings-edit-name" aria-label="修改群名称" title="修改群名称" onClick={() => setIsEditingName(true)}><Pencil size={14} /></button>}</div>}
          <small className="group-settings-id">{conversation.id}</small>
        </div>
      </section>
      <section className="chat-settings-card group-settings-members" aria-label="群成员列表">
        <div className="group-settings-section-heading"><strong>群聊成员</strong><div><span>{memberTiles.length} 人</span></div></div>
        <div className="group-settings-member-grid" data-expanded={showAllMembers}>
          {visibleMemberTiles.map((member) => {
            const isKnownMember = member.id === currentSocialUser.id || socialFriends.some((friend) => friend.id === member.id)
            const role = member.id === conversation.ownerId ? '群主' : conversation.adminIds?.includes(member.id) ? '管理员' : undefined
            return <GroupMemberTile key={member.id} initials={member.initials} name={member.name} identityId={member.profileId} role={role} online={member.online} onClick={isKnownMember ? () => onOpenProfile(member.id) : undefined} />
          })}
        </div>
        {hasMoreMembers && <button type="button" className={`group-settings-members-more${memberTiles.length <= 20 ? " group-settings-members-more--high-fidelity-only" : ""}`} aria-expanded={showAllMembers} onClick={() => setShowAllMembers((expanded) => !expanded)}>{showAllMembers ? '收起' : '查看更多'}<ChevronDown size={14} className={showAllMembers ? 'is-expanded' : ''} /></button>}
        <div className="group-settings-member-actions">{(isOwner || conversation.adminIds?.includes(currentSocialUser.id)) && <button type="button" className="group-settings-member-tile group-settings-member-add" onClick={onInvite}><span className="group-settings-member-avatar"><UserPlus size={19} /></span><strong>添加</strong></button>}{isOwner && <button type="button" className="group-settings-member-tile group-settings-member-action" onClick={() => onOpenMemberDialog('remove')}><span className="group-settings-member-avatar"><X size={19} /></span><strong>移除</strong></button>}{isOwner && <button type="button" className="group-settings-member-tile group-settings-member-action" onClick={() => onOpenMemberDialog('admin')}><span className="group-settings-member-avatar"><Users size={19} /></span><strong>管理</strong></button>}</div>
      </section>
      <div className="chat-settings-card">
        {isOwner && <section className="chat-settings-row group-settings-options" aria-label="群聊选项">
          <div><strong>加入群聊验证</strong><small>{conversation.joinApprovalRequired ? '新成员申请加入后，需要群主确认' : '好友可直接加入群聊'}</small></div>
          <div className="group-settings-switch"><button type="button" role="switch" aria-checked={conversation.joinApprovalRequired ?? false} aria-label="加入群聊需要验证" disabled={!isOwner} className={`group-settings-toggle${conversation.joinApprovalRequired ? ' is-on' : ''}`} onClick={() => onSetJoinApproval(!(conversation.joinApprovalRequired ?? false))}><span /></button></div>
        </section>}
        <ChatSettingsSwitch label="消息免打扰" accessibleLabel="群聊消息免打扰" checked={Boolean(conversation.muted)} onChange={onSetMuted} />
        <ChatSettingsSwitch label="置顶群聊" checked={Boolean(conversation.pinned)} onChange={onSetPinned} />
      </div>
      <div className="chat-settings-card">
        <button type="button" className="chat-settings-row chat-settings-danger" onClick={onClear}>清空消息</button>
        <button type="button" className="chat-settings-row chat-settings-danger" onClick={isOwner ? onDissolve : onLeave}>
          {isOwner ? '解散群聊' : '退出群聊'}
        </button>
      </div>
    </div>
  </aside>
}

function GroupMemberTile({ initials, name, identityId, role, online, onClick }: { initials: string; name: string; identityId: string; role?: string; online: boolean; onClick?: () => void }) {
  const content = <><span className="group-settings-member-avatar"><AvatarMark initials={initials} identityId={identityId} size="sm" /></span><strong title={name}><UserNameWithLevel name={name} identityId={identityId} /></strong>{role && <small>{role}</small>}<FriendPresence online={online} /></>
  return <div className="group-settings-member-tile">{onClick ? <button type="button" className="group-settings-member-profile" onClick={onClick} aria-label={`查看${name}资料`}>{content}</button> : <div className="group-settings-member-profile is-static">{content}</div>}</div>
}

function FriendPresence({ online }: { online: boolean }) {
  return <small className={`social-friend-presence${online ? ' is-online' : ''}`}>{online ? '在线' : '离线'}</small>
}

function matchesMemberSearch(member: Pick<SocialFriend, 'name' | 'id' | 'profileId'>, query: string) {
  const normalized = query.trim().toLocaleLowerCase()
  return !normalized || [member.name, member.id, member.profileId].some((value) => value.toLocaleLowerCase().includes(normalized))
}

function MemberSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="social-search social-member-search"><Search size={15} /><input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder="搜索用户名称或ID" aria-label="搜索用户名称或ID" /></label>
}

function GroupCreateDialog({ name, members, onNameChange, onToggle, onClose, onSubmit }: { name: string; members: string[]; onNameChange: (value: string) => void; onToggle: (id: string) => void; onClose: () => void; onSubmit: () => void }) {
  const [query, setQuery] = useState('')
  const friends = socialFriends.filter((friend) => matchesMemberSearch(friend, query))
  return <DialogPanel className="group-create-dialog" overlayId="create-group" title="创建群聊" onClose={onClose} width={520} footer={<button type="button" className="client-button client-button--primary" onClick={onSubmit} disabled={!name.trim() || members.length < 2}>创建群聊</button>}>
    <label className="social-form-field">群名称<input value={name} onChange={(event) => onNameChange(event.target.value)} placeholder="例如：周末开黑小队" maxLength={24} /></label>
    <div className="social-dialog-section-title">选择好友 <span>已选 {members.length}/至少 2 位</span></div>
    <MemberSearch value={query} onChange={setQuery} />
    <div className="social-select-friends">{friends.length ? friends.map((friend) => <label className="social-select-friend" key={friend.id}><input type="checkbox" checked={members.includes(friend.id)} onChange={() => onToggle(friend.id)} /><AvatarMark initials={friend.initials} identityId={friend.id} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span></label>) : <p className="social-dialog-copy">没有匹配的用户。</p>}</div>
  </DialogPanel>
}

function GroupInviteDialog({ friends, selected, onToggle, onClose, onSubmit }: { friends: typeof socialFriends; selected: string[]; onToggle: (id: string) => void; onClose: () => void; onSubmit: () => void }) {
  const [query, setQuery] = useState('')
  const filteredFriends = friends.filter((friend) => matchesMemberSearch(friend, query))
  return <DialogPanel className="group-member-select-dialog" overlayId="invite-group-members" title="邀请好友入群" onClose={onClose} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={onClose}>取消</button><button type="button" className="client-button client-button--primary" onClick={onSubmit} disabled={!selected.length}>邀请（{selected.length}）</button></>}>
    {friends.length ? <><MemberSearch value={query} onChange={setQuery} /><div className="social-select-friends">{filteredFriends.length ? filteredFriends.map((friend) => <label className="social-select-friend" key={friend.id}><input type="checkbox" checked={selected.includes(friend.id)} onChange={() => onToggle(friend.id)} /><AvatarMark initials={friend.initials} identityId={friend.id} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span></label>) : <p className="social-dialog-copy">没有匹配的用户。</p>}</div></> : <p className="social-dialog-copy">所有好友都已在群聊中。</p>}
  </DialogPanel>
}

function GroupMemberAdminDialog({ friends, adminIds, onClose, onSubmit }: { friends: SocialFriend[]; adminIds: string[]; onClose: () => void; onSubmit: (action: Extract<GroupManagementAction, { type: 'admin-batch' }>) => void }) {
  const [selected, setSelected] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const filteredFriends = friends.filter((friend) => matchesMemberSearch(friend, query))
  const selectedMembers = friends.filter((friend) => selected.includes(friend.id))
  const regularMembers = selectedMembers.filter((friend) => !adminIds.includes(friend.id))
  const admins = selectedMembers.filter((friend) => adminIds.includes(friend.id))
  const toActionMembers = (items: SocialFriend[]) => items.map(({ id, name }) => ({ id, name }))
  return <DialogPanel className="group-member-select-dialog" overlayId="group-member-admin-select" title="设置群管理员" onClose={onClose} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={onClose}>取消</button><button type="button" className="client-button client-button--secondary" disabled={!admins.length} onClick={() => onSubmit({ type: 'admin-batch', members: toActionMembers(admins), makeAdmin: false })}><span className="group-admin-label--grayscale">取消管理员</span><span className="group-admin-label--high-fidelity">移除管理员</span>（{admins.length}）</button><button type="button" className="client-button client-button--primary" disabled={!regularMembers.length} onClick={() => onSubmit({ type: 'admin-batch', members: toActionMembers(regularMembers), makeAdmin: true })}>设为管理员（{regularMembers.length}）</button></>}>
    <div className="social-dialog-section-title">群成员 <span>已选 {selected.length} 位</span></div>
    <MemberSearch value={query} onChange={setQuery} />
    <div className="social-select-friends">{filteredFriends.length ? filteredFriends.map((friend) => <label className="social-select-friend" key={friend.id}><input type="checkbox" checked={selected.includes(friend.id)} onChange={() => setSelected((items) => items.includes(friend.id) ? items.filter((id) => id !== friend.id) : [...items, friend.id])} /><AvatarMark initials={friend.initials} identityId={friend.id} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span>{adminIds.includes(friend.id) && <em className="social-select-role">管理员</em>}</label>) : <p className="social-dialog-copy">没有匹配的成员。</p>}</div>
  </DialogPanel>
}

function GroupMemberRemoveDialog({ friends, onClose, onSubmit }: { friends: SocialFriend[]; onClose: () => void; onSubmit: (action: Extract<GroupManagementAction, { type: 'remove-batch' }>) => void }) {
  const [selected, setSelected] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const filteredFriends = friends.filter((friend) => matchesMemberSearch(friend, query))
  const selectedMembers = friends.filter((friend) => selected.includes(friend.id))
  return <DialogPanel className="group-member-select-dialog" overlayId="group-member-remove-select" title="移除群成员" onClose={onClose} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={onClose}>取消</button><button type="button" className="client-button client-button--primary" disabled={!selectedMembers.length} onClick={() => onSubmit({ type: 'remove-batch', members: selectedMembers.map(({ id, name }) => ({ id, name })) })}>移除（{selected.length}）</button></>}>
    <div className="social-dialog-section-title">群成员 <span>已选 {selected.length} 位</span></div>
    <MemberSearch value={query} onChange={setQuery} />
    <div className="social-select-friends">{filteredFriends.length ? filteredFriends.map((friend) => <label className="social-select-friend" key={friend.id}><input type="checkbox" checked={selected.includes(friend.id)} onChange={() => setSelected((items) => items.includes(friend.id) ? items.filter((id) => id !== friend.id) : [...items, friend.id])} /><AvatarMark initials={friend.initials} identityId={friend.id} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span></label>) : <p className="social-dialog-copy">没有匹配的成员。</p>}</div>
  </DialogPanel>
}

export function VoiceRoomsPage({ logic, pageState, onRetry, onOrder, onExitVoice, onOpenClubSupport, onOpenCallNotifications, onOpenVoiceRoom, onOpenGift, onChatWithCompanion, onSwitchServer, settings, onChangeSettings, onOpenSettings, ownerSource = 'personal', userPerspective = false, customerServicePerspective = false, callNotificationCount = 0 }: PageStateProps & { logic: SocialLogic; onOrder: (serviceId: string, companionId: string) => void; onExitVoice: () => void; onOpenClubSupport: () => void; onOpenCallNotifications: () => void; onOpenVoiceRoom: (roomId: string, channelId: string) => void; onOpenGift: (recipients: GiftRecipient[], fixedRecipient?: GiftRecipient, anchor?: HTMLButtonElement) => void; onChatWithCompanion: (companionId: string) => void; onSwitchServer: (source: 'personal' | 'club') => void; settings: ClientSystemSettings; onChangeSettings: (changes: Partial<ClientSystemSettings>) => void; onOpenSettings: () => void; ownerSource?: 'personal' | 'club'; userPerspective?: boolean; customerServicePerspective?: boolean; callNotificationCount?: number }) {
  const voicePageRef = useRef<HTMLDivElement>(null)
  const [serverMenuOpen, setServerMenuOpen] = useState(false)
  const [switchRoomOpen, setSwitchRoomOpen] = useState(false)
  const [pendingServer, setPendingServer] = useState<'personal' | 'club' | null>(null)
  const channelMenuRef = useRef<HTMLDivElement>(null)
  const roomMenuRef = useRef<HTMLDivElement>(null)
  const memberMenuRef = useRef<HTMLDivElement>(null)
  const voiceModeMenuRef = useRef<HTMLDivElement>(null)
  const moreFeaturesRef = useRef<HTMLDivElement>(null)
  const voiceAudioControlsRef = useRef<HTMLDivElement>(null)
  const [treeSelection, setTreeSelection] = useState(() => ({ roomId: logic.activeVoiceRoomId, channelId: logic.activeSubchannelId, activeRoomId: logic.activeVoiceRoomId, activeChannelId: logic.activeSubchannelId }))
  const [roomDialog, setRoomDialog] = useState<'create' | 'edit' | null>(null)
  const [roomDialogTargetId, setRoomDialogTargetId] = useState<string | undefined>()
  const [roomName, setRoomName] = useState('')
  const [channelDialog, setChannelDialog] = useState<{ mode: 'create' | 'edit'; id?: string; roomId?: string } | null>(null)
  const [channelName, setChannelName] = useState('')
  const [channelCapacity, setChannelCapacity] = useState('')
  const [channelMessageFrequency, setChannelMessageFrequency] = useState('')
  const [channelMicQueueDuration, setChannelMicQueueDuration] = useState('')
  const [channelMicApproval, setChannelMicApproval] = useState(false)
  const [channelPrivacy, setChannelPrivacy] = useState<VoiceSubchannel['privacy']>('公开')
  const [channelPassword, setChannelPassword] = useState('')
  const [channelImageDataUrl, setChannelImageDataUrl] = useState('')
  const [inviteDialog, setInviteDialog] = useState(false)
  const [inviteTargetChannel, setInviteTargetChannel] = useState<{ roomName: string; channelName: string } | null>(null)
  const [invitees, setInvitees] = useState<string[]>([])
  const [inviteSearch, setInviteSearch] = useState('')
  const [inviteCopyStatus, setInviteCopyStatus] = useState('')
  const { requestRemoval, dialog: removalDialog } = useRemovalConfirmation()
  const [moreFeaturesOpen, setMoreFeaturesOpen] = useState(false)
  const [roomBlacklistOpen, setRoomBlacklistOpen] = useState(false)
  const [scope, setScope] = useState<VoiceActionScope>('channel')
  const [removeBlockedMember, setRemoveBlockedMember] = useState<{ channelId: string; friend: VoiceMember } | null>(null)
  const [deleteChannelId, setDeleteChannelId] = useState<string | null>(null)
  const [memberAction, setMemberAction] = useState<{ type: VoiceMemberAction; member: VoiceMember; channelId: string } | null>(null)
  const [memberContextMenu, setMemberContextMenu] = useState<{ member: VoiceMember; roomId: string; channelId: string; x: number; y: number } | null>(null)
  const [singleMoveDialog, setSingleMoveDialog] = useState<{ member: VoiceMember; roomId: string; channelId: string } | null>(null)
  const [singleMoveTargetRoomId, setSingleMoveTargetRoomId] = useState('')
  const [singleMoveTargetChannelId, setSingleMoveTargetChannelId] = useState('')
  const [voiceProfileId, setVoiceProfileId] = useState<string | null>(null)
  const [membersDrawerOpen, setMembersDrawerOpen] = useState(false)
  const [roomChatCollapsed, setRoomChatCollapsed] = useState(false)
  const [pricingOpen, setPricingOpen] = useState(false)
  const [memberSearch, setMemberSearch] = useState('')
  const [roomSearch, setRoomSearch] = useState('')
  const [voiceModes, setVoiceModes] = useState<Record<string, VoiceMode>>({})
  const [micQueueCountdown, setMicQueueCountdown] = useState<{ memberId: string; seconds: number } | null>(null)
  const [voiceModeOpen, setVoiceModeOpen] = useState(false)
  const [pendingMicRequests, setPendingMicRequests] = useState<{ channelId: string; member: VoiceMember }[]>(() => (logic.activeSubchannel?.members ?? []).filter(member => member.id !== currentSocialUser.id && !member.micOn).map(member => ({ channelId: logic.activeSubchannel!.id, member })))
  const [feedback, setFeedback] = useState('')
  const [ownerIdCopyFeedback, setOwnerIdCopyFeedback] = useState('')
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false)
  const [collapsedRoomIds, setCollapsedRoomIds] = useState<string[]>([])
  const [collapsedChannelIds, setCollapsedChannelIds] = useState<string[]>([])
  const [channelContextMenu, setChannelContextMenu] = useState<{ roomId: string; channelId: string; x: number; y: number } | null>(null)
  const [roomContextMenu, setRoomContextMenu] = useState<{ roomId: string; x: number; y: number } | null>(null)
  const [deleteVoiceRoomId, setDeleteVoiceRoomId] = useState<string | null>(null)
  const [deleteVoiceRoomWithChannels, setDeleteVoiceRoomWithChannels] = useState(false)
  const [draggedVoiceChannel, setDraggedVoiceChannel] = useState<{ roomId: string; channelId: string } | null>(null)
  const [draggedVoiceGroupId, setDraggedVoiceGroupId] = useState<string | null>(null)
  const [batchMoveDialog, setBatchMoveDialog] = useState<{ roomId: string; channelId: string } | null>(null)
  const [batchMoveStep, setBatchMoveStep] = useState<'members' | 'room'>('members')
  const [batchMoveMemberIds, setBatchMoveMemberIds] = useState<string[]>([])
  const [batchMoveTargetRoomId, setBatchMoveTargetRoomId] = useState('')
  const [batchMoveTargetChannelId, setBatchMoveTargetChannelId] = useState('')
  const [batchMoveMemberPage, setBatchMoveMemberPage] = useState(0)
  const [batchMoveMemberSearch, setBatchMoveMemberSearch] = useState('')
  const [recording, setRecording] = useState(false)
  const [recordingPromptOpen, setRecordingPromptOpen] = useState(false)
  const recordingStartButton = useRef<HTMLButtonElement>(null)
  const recordingEntryButton = useRef<HTMLButtonElement>(null)
  const [skipRecordingPrompt, setSkipRecordingPrompt] = useState(false)
  const startRoomRecording = () => {
    if (!logic.isInVoice) return
    if (skipRecordingPrompt) window.sessionStorage.setItem('game-companion-room-recording-skip-prompt', 'true')
    setRecordingPromptOpen(false)
    setRecording(true)
    setFeedback('录音已开始（仅演示）。')
  }
  const requestRoomRecording = () => {
    if (recording) { setRecording(false); setFeedback('录音已停止（仅演示）。'); return }
    if (window.sessionStorage.getItem('game-companion-room-recording-skip-prompt') === 'true') { startRoomRecording(); return }
    setSkipRecordingPrompt(false)
    setRecordingPromptOpen(true)
  }
  useEffect(() => {
    if (!recordingPromptOpen) return
    const entryButton = recordingEntryButton.current
    recordingStartButton.current?.focus({ preventScroll: true })
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setRecordingPromptOpen(false) }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => { window.removeEventListener('keydown', closeOnEscape); entryButton?.focus({ preventScroll: true }) }
  }, [recordingPromptOpen])
  const { microphoneVolume, speakerVolume, voiceMode: micMode, pushToTalkShortcut } = settings
  const [volumePopover, setVolumePopover] = useState<'speaker' | null>(null)
  const [supportDialogOpen, setSupportDialogOpen] = useState(false)
  const [supportQueued, setSupportQueued] = useState(false)
  const [clubSupportSelectionOpen, setClubSupportSelectionOpen] = useState(false)
  const micSetterRef = useRef(logic.setVoiceMemberMic)
  useEffect(() => { micSetterRef.current = logic.setVoiceMemberMic }, [logic.setVoiceMemberMic])
  const timerChannel = logic.activeSubchannel
  const timerQueue = getMicQueueMembers(timerChannel)
  const timerMode = timerChannel ? voiceModes[timerChannel.id] ?? '自由模式' : '自由模式'
  const timerFirstMemberId = timerMode === '麦序模式' ? timerQueue[0]?.id : undefined
  const timerDuration = timerChannel?.micQueueDurationSeconds
  useEffect(() => {
    if (!timerChannel?.id || !timerFirstMemberId || timerDuration === null || timerDuration === undefined) return
    const duration = Math.max(1, timerDuration)
    const deadline = Date.now() + duration * 1000
    const intervalId = window.setInterval(() => {
      const secondsRemaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setMicQueueCountdown({ memberId: timerFirstMemberId, seconds: secondsRemaining })
      if (secondsRemaining === 0) {
        window.clearInterval(intervalId)
        micSetterRef.current(timerFirstMemberId, false)
      }
    }, 250)
    return () => window.clearInterval(intervalId)
  }, [timerChannel?.id, timerDuration, timerMode, timerFirstMemberId])
  useEffect(() => {
    if (!voiceModeOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!voiceModeMenuRef.current?.contains(event.target as Node)) setVoiceModeOpen(false)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setVoiceModeOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [voiceModeOpen])
  useEffect(() => {
    if (!moreFeaturesOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!moreFeaturesRef.current?.contains(event.target as Node)) setMoreFeaturesOpen(false)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMoreFeaturesOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [moreFeaturesOpen])
  useEffect(() => {
    if (!volumePopover) return
    const onPointerDown = (event: PointerEvent) => {
      if (!voiceAudioControlsRef.current?.contains(event.target as Node)) setVolumePopover(null)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setVolumePopover(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [volumePopover])

  useEffect(() => {
    if (!channelContextMenu) return
    const onPointerDown = (event: PointerEvent) => {
      if (!channelMenuRef.current?.contains(event.target as Node)) setChannelContextMenu(null)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setChannelContextMenu(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [channelContextMenu])
  useEffect(() => {
    if (!roomContextMenu) return
    const onPointerDown = (event: PointerEvent) => {
      if (!roomMenuRef.current?.contains(event.target as Node)) setRoomContextMenu(null)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setRoomContextMenu(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('pointerdown', onPointerDown); document.removeEventListener('keydown', onKeyDown) }
  }, [roomContextMenu])
  useEffect(() => {
    if (!roomContextMenu || !roomMenuRef.current || !voicePageRef.current) return
    const root = voicePageRef.current
    const menu = roomMenuRef.current
    const maxX = Math.max(8, root.clientWidth - menu.offsetWidth - 8)
    const maxY = Math.max(8, root.clientHeight - menu.offsetHeight - 8)
    const x = Math.min(Math.max(8, roomContextMenu.x), maxX)
    const y = Math.min(Math.max(8, roomContextMenu.y), maxY)
    if (x !== roomContextMenu.x || y !== roomContextMenu.y) setRoomContextMenu((current) => current ? { ...current, x, y } : null)
  }, [roomContextMenu])
  useEffect(() => {
    if (!channelContextMenu || !channelMenuRef.current || !voicePageRef.current) return
    const root = voicePageRef.current
    const menu = channelMenuRef.current
    const maxX = Math.max(8, root.clientWidth - menu.offsetWidth - 8)
    const maxY = Math.max(8, root.clientHeight - menu.offsetHeight - 8)
    const x = Math.min(Math.max(8, channelContextMenu.x), maxX)
    const y = Math.min(Math.max(8, channelContextMenu.y), maxY)
    if (x !== channelContextMenu.x || y !== channelContextMenu.y) {
      setChannelContextMenu((current) => current ? { ...current, x, y } : null)
    }
  }, [channelContextMenu])
  useEffect(() => {
    if (!membersDrawerOpen) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMembersDrawerOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [membersDrawerOpen])
  useEffect(() => {
    if (!memberContextMenu) return
    const onPointerDown = (event: PointerEvent) => {
      if (!memberMenuRef.current?.contains(event.target as Node)) setMemberContextMenu(null)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMemberContextMenu(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [memberContextMenu])
  useEffect(() => {
    if (!memberContextMenu || !memberMenuRef.current || !voicePageRef.current) return
    const root = voicePageRef.current
    const menu = memberMenuRef.current
    const maxX = Math.max(8, root.clientWidth - menu.offsetWidth - 8)
    const maxY = Math.max(8, root.clientHeight - menu.offsetHeight - 8)
    const x = Math.min(Math.max(8, memberContextMenu.x), maxX)
    const y = Math.min(Math.max(8, memberContextMenu.y), maxY)
    if (x !== memberContextMenu.x || y !== memberContextMenu.y) {
      setMemberContextMenu((current) => current ? { ...current, x, y } : null)
    }
  }, [memberContextMenu])

  if (treeSelection.activeRoomId !== logic.activeVoiceRoomId || treeSelection.activeChannelId !== logic.activeSubchannelId) {
    setTreeSelection({ roomId: logic.activeVoiceRoomId, channelId: logic.activeSubchannelId, activeRoomId: logic.activeVoiceRoomId, activeChannelId: logic.activeSubchannelId })
  }
  const selectedVoiceChannel = treeSelection

  if (pageState !== 'normal') return <NonNormalPageState pageState={pageState} onRetry={onRetry} />

  const room = logic.activeVoiceRoom
  const channel = logic.activeSubchannel
  const selectVoiceSubchannel = (roomId: string, channelId: string) => onOpenVoiceRoom(roomId, channelId)
  const channelDialogRoom = logic.voiceRooms.find((item) => item.id === channelDialog?.roomId)
  const channelDialogIsUngrouped = channelDialogRoom?.isUngrouped || channelDialog?.roomId === UNASSIGNED_VOICE_ROOM_ID
  const channelCapacityLimit = MAX_VOICE_CHANNEL_MEMBERS
  const channelCapacityValue = channelCapacity.trim() === '' ? null : Number(channelCapacity)
  const channelDialogCanSave = Boolean(channelDialog && channelName.trim() && (channelDialog.mode !== 'create' || channelImageDataUrl) && (channelCapacityValue === null || Number.isSafeInteger(channelCapacityValue) && channelCapacityValue >= Math.max(1, channelDialog.mode === 'edit' ? channelDialogRoom?.channels.find((item) => item.id === channelDialog.id)?.members.length ?? 1 : 1) && channelCapacityValue <= channelCapacityLimit) && (channelMessageFrequency.trim() === '' || Number.isSafeInteger(Number(channelMessageFrequency)) && Number(channelMessageFrequency) >= 1) && (channelMicQueueDuration.trim() === '' || Number.isSafeInteger(Number(channelMicQueueDuration)) && Number(channelMicQueueDuration) >= 1) && (channelPrivacy !== '私密' || /^\d{4}$/.test(channelPassword)))
  const members = channel?.members ?? []
  const connectedChannel = room?.channels.find(item => item.members.some(member => member.id === currentSocialUser.id))
  const switchingRoom = !logic.isInVoice && Boolean(connectedChannel)
  const joinLabel = logic.isInVoice ? logic.isMicOn ? '下麦' : '上麦' : switchingRoom ? '切换房间' : '加入语音'
  const roomMemberCount = room?.channels.reduce((total, item) => total + item.members.length, 0) ?? 0
  const handleVoiceAction = () => {
    if (switchingRoom) {
      setSwitchRoomOpen(true)
      return
    }
    if (!logic.isInVoice) {
      logic.joinVoice()
      return
    }
    if (logic.isMicOn || !channel?.micApprovalRequired || canManage) {
      logic.toggleMic()
      return
    }
    const self = channel.members.find(member => member.id === currentSocialUser.id)
    if (self) setPendingMicRequests(current => current.some(request => request.channelId === channel.id && request.member.id === self.id)
      ? current : [...current, { channelId: channel.id, member: self }])
    setFeedback('已提交上麦申请。')
  }
  const roomClub = ownerSource === 'club' ? clubs.find((club) => club.id === room?.clubId) ?? clubs[0] : undefined
  const roomOwner = ownerSource === 'personal' ? undefined : room?.ownerType === 'personal' ? socialFriends.find((friend) => friend.id === room.ownerId) : undefined
  const roomOwnerId = roomClub?.id ?? roomOwner?.profileId ?? currentSocialUser.profileId
  const copyRoomOwnerId = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(roomOwnerId)
      setOwnerIdCopyFeedback('复制成功')
    } catch {
      setOwnerIdCopyFeedback('复制失败，请重试')
    }
  }
  const voiceMode = channel ? voiceModes[channel.id] ?? '自由模式' : '自由模式'
  const queueMembers = getMicQueueMembers(channel)
  const activeStageMembers = voiceMode === '麦序模式' ? queueMembers : members.filter((member) => member.micOn)
  const activeMicRequests = pendingMicRequests.filter(request => request.channelId === channel?.id && members.some(member => member.id === request.member.id && !member.micOn))
  const normalizedMemberSearch = memberSearch.trim().toLocaleLowerCase()
  const filteredMembers = members.filter((member) => member.name.toLocaleLowerCase().includes(normalizedMemberSearch))
  const contextRoom = channelContextMenu ? logic.voiceRooms.find((item) => item.id === channelContextMenu.roomId) : undefined
  const contextChannel = contextRoom?.channels.find((item) => item.id === channelContextMenu?.channelId)
  const menuRoom = roomContextMenu ? logic.voiceRooms.find((item) => item.id === roomContextMenu.roomId) : undefined
  const deletingVoiceRoom = logic.voiceRooms.find((item) => item.id === deleteVoiceRoomId)
  const deletingRoomMemberCount = deletingVoiceRoom?.channels.reduce((total, item) => total + item.members.length, 0) ?? 0
  const remainingVoiceRooms = logic.voiceRooms.filter((item) => item.id !== deleteVoiceRoomId)
  const canPreserveVoiceGroupRooms = Boolean(deletingVoiceRoom && !deletingVoiceRoom.isUngrouped)
  const canDeleteVoiceGroup = deleteVoiceRoomWithChannels
    ? remainingVoiceRooms.reduce((total, target) => total + Math.min(target.capacity - target.channels.reduce((count, child) => count + child.members.length, 0), target.channels.reduce((count, child) => count + voiceSubchannelOpenSeats(child), 0)), 0) >= deletingRoomMemberCount
    : canPreserveVoiceGroupRooms
  const batchMoveSourceRoom = batchMoveDialog ? logic.voiceRooms.find((item) => item.id === batchMoveDialog.roomId) : undefined
  const batchMoveSourceChannel = batchMoveSourceRoom?.channels.find((item) => item.id === batchMoveDialog?.channelId)
  const batchMoveTargetRoom = logic.voiceRooms.find((item) => item.id === batchMoveTargetRoomId)
  const batchMoveTargetGroups = logic.voiceRooms.filter((item) => item.channels.some((target) => item.id !== batchMoveSourceRoom?.id || target.id !== batchMoveDialog?.channelId))
  const batchMoveTargets = batchMoveTargetRoom?.channels.filter((item) => batchMoveTargetRoom.id !== batchMoveSourceRoom?.id || item.id !== batchMoveDialog?.channelId) ?? []
  const batchMoveTarget = batchMoveTargets.find((item) => item.id === batchMoveTargetChannelId)
  const batchMoveTargetRoomCount = batchMoveTargetRoom?.channels.reduce((total, item) => total + item.members.length, 0) ?? 0
  const batchMoveGroupFits = batchMoveTargetRoom?.id === batchMoveSourceRoom?.id || Boolean(batchMoveTargetRoom && batchMoveTargetRoom.capacity - batchMoveTargetRoomCount >= batchMoveMemberIds.length)
  const batchMoveUnavailableReason = (group: VoiceRoomOption, target: VoiceSubchannel) => {
    if (group.id === batchMoveSourceRoom?.id && target.id === batchMoveSourceChannel?.id) return '当前房间'
    if (!batchMoveMemberIds.length) return '先选择成员'
    const groupCount = group.channels.reduce((total, item) => total + item.members.length, 0)
    if (group.id !== batchMoveSourceRoom?.id && group.capacity - groupCount < batchMoveMemberIds.length) return '分组容量不足'
    if (target.blockedMembers?.some(member => batchMoveMemberIds.includes(member.id))) return '成员在目标房间黑名单中'
    if (voiceSubchannelOpenSeats(target) < batchMoveMemberIds.length) return '房间容量不足'
    return null
  }
  const batchMovePageSize = 6
  const batchMoveFilteredMembers = (batchMoveSourceChannel?.members ?? []).filter((member) => {
    const profileId = member.id === currentSocialUser.id ? currentSocialUser.profileId : socialFriends.find((friend) => friend.id === member.id)?.profileId ?? member.id
    return matchesMemberSearch({ ...member, profileId }, batchMoveMemberSearch)
  })
  const batchMovePageCount = Math.max(1, Math.ceil(batchMoveFilteredMembers.length / batchMovePageSize))
  const batchMovePageMembers = batchMoveFilteredMembers.slice(batchMoveMemberPage * batchMovePageSize, (batchMoveMemberPage + 1) * batchMovePageSize)
  const singleMoveSourceRoom = singleMoveDialog ? logic.voiceRooms.find((item) => item.id === singleMoveDialog.roomId) : undefined
  const singleMoveSourceChannel = singleMoveSourceRoom?.channels.find((item) => item.id === singleMoveDialog?.channelId)
  const singleMoveTargetRoom = logic.voiceRooms.find((item) => item.id === singleMoveTargetRoomId)
  const singleMoveTargetGroups = logic.voiceRooms.filter((item) => item.channels.some((target) => item.id !== singleMoveSourceRoom?.id || target.id !== singleMoveSourceChannel?.id))
  const singleMoveTargets = singleMoveTargetRoom?.channels.filter((item) => singleMoveTargetRoom.id !== singleMoveSourceRoom?.id || item.id !== singleMoveSourceChannel?.id) ?? []
  const singleMoveTarget = singleMoveTargets.find((item) => item.id === singleMoveTargetChannelId)
  const singleMoveUnavailableReason = (group: VoiceRoomOption, target: VoiceSubchannel) => {
    if (group.id === singleMoveSourceRoom?.id && target.id === singleMoveSourceChannel?.id) return '当前房间'
    if (group.id !== singleMoveSourceRoom?.id && singleMoveDialog && group.channels.some((item) => item.members.some((member) => member.id === singleMoveDialog.member.id))) return '成员已在此分组'
    const groupCount = group.channels.reduce((total, item) => total + item.members.length, 0)
    if (target.blockedMembers?.some(member => member.id === singleMoveDialog?.member.id)) return '成员在目标房间黑名单中'
    if (voiceSubchannelIsFull(target)) return '房间已满'
    if (group.id !== singleMoveSourceRoom?.id && group.capacity - groupCount < 1) return '分组已满'
    return null
  }
  const singleMoveCanConfirm = Boolean(singleMoveDialog && singleMoveTargetRoom && singleMoveTarget && !singleMoveUnavailableReason(singleMoveTargetRoom, singleMoveTarget))
  const deletingChannel = room?.channels.find((item) => item.id === deleteChannelId)
  const deleteAvailableCapacity = room?.channels
    .filter((item) => item.id !== deleteChannelId)
    .reduce((total, item) => total + voiceSubchannelOpenSeats(item), 0) ?? 0
  const canDeleteChannel = Boolean(deletingChannel && deletingChannel.members.length <= deleteAvailableCapacity)
  const canManage = !userPerspective && room?.currentRole !== 'member'
  const isOwner = !userPerspective && room?.currentRole === 'owner'
  const selectedProfile = voiceProfileId === currentSocialUser.id
    ? { ...currentSocialUser, status: '在线', online: true }
    : socialFriends.find((friend) => friend.id === voiceProfileId) ?? null
  const selectedProfileFriend = selectedProfile ? socialFriends.find((friend) => friend.id === selectedProfile.id) : undefined
  const linkedCompanion = selectedProfileFriend?.companionId ? companions.find((item) => item.id === selectedProfileFriend.companionId) : undefined
  const selectedProfileCard: ProfileCardData | undefined = selectedProfile ? {
    name: selectedProfile.name,
    initials: selectedProfile.initials,
    status: selectedProfile.status,
    gender: selectedProfile.gender,
    age: selectedProfile.age,
    userId: selectedProfile.profileId,
    rating: selectedProfile.rating,
    tags: selectedProfile.tags,
    intro: selectedProfile.intro,
  } : undefined
  const openInviteForChannel = (roomName: string, channelName: string) => {
    setInviteTargetChannel({ roomName, channelName })
    setInvitees([])
    setInviteSearch('')
    setInviteCopyStatus('')
    setInviteDialog(true)
  }
  const closeInviteDialog = () => {
    setInviteDialog(false)
    setInviteTargetChannel(null)
    setInvitees([])
    setInviteSearch('')
  }
  const openCreateRoom = () => { setRoomName(''); setRoomDialogTargetId(undefined); setRoomDialog('create') }
  const openEditRoom = (targetRoom = room) => { if (!targetRoom) return; setRoomName(targetRoom.name); setRoomDialogTargetId(targetRoom.id); setRoomDialog('edit') }
  const saveRoom = () => {
    if (!roomName.trim()) return
    if (roomDialog === 'create') logic.createVoiceRoom(roomName)
    else logic.updateVoiceRoom(roomName, roomDialogTargetId)
    setRoomDialog(null)
  }
  const openChannelDialog = (mode: 'create' | 'edit', id?: string, roomId = room?.id) => {
    const targetRoom = logic.voiceRooms.find((item) => item.id === roomId)
    if (mode === 'create' && targetRoom) logic.selectVoiceRoom(targetRoom.id)
    const targetChannel = mode === 'edit' ? targetRoom?.channels.find((item) => item.id === id) : undefined
    setChannelName(targetChannel?.name ?? '')
    setChannelCapacity(targetChannel?.capacity == null ? '' : String(targetChannel.capacity))
    setChannelMessageFrequency(targetChannel ? String(targetChannel.messageFrequencySeconds || '') : '')
    setChannelMicQueueDuration(targetChannel ? String(targetChannel.micQueueDurationSeconds ?? '') : '')
    setChannelMicApproval(targetChannel?.micApprovalRequired ?? false)
    setChannelPrivacy(targetChannel?.privacy ?? '公开')
    setChannelPassword(targetChannel?.password ?? '')
    setChannelImageDataUrl(targetChannel?.imageDataUrl ?? '')
    setChannelDialog({ mode, id, roomId })
  }
  const saveChannel = () => {
    if (!channelName.trim() || !channelDialog) return
    const messageFrequencySeconds = channelMessageFrequency.trim() === '' ? 0 : Number(channelMessageFrequency)
    const micQueueDurationSeconds = channelMicQueueDuration.trim() === '' ? null : Number(channelMicQueueDuration)
    const capacity = channelCapacity.trim() === '' ? null : Number(channelCapacity)
    if (!Number.isSafeInteger(messageFrequencySeconds) || messageFrequencySeconds < 0 || (micQueueDurationSeconds !== null && (!Number.isSafeInteger(micQueueDurationSeconds) || micQueueDurationSeconds < 1)) || (capacity !== null && (!Number.isSafeInteger(capacity) || capacity < 1))) return
    if (!channelName.trim() || (channelDialog.mode === 'create' && !channelImageDataUrl) || (channelPrivacy === '私密' && !/^\d{4}$/.test(channelPassword))) return
    const editingChannel = channelDialog.mode === 'edit'
      ? logic.voiceRooms.find((item) => item.id === channelDialog.roomId)?.channels.find((item) => item.id === channelDialog.id)
      : undefined
    if (logic.voiceRooms.some((item) => item.channels.some((child) => child.id !== editingChannel?.id && child.name.trim() === channelName.trim()))) {
      setFeedback('房间名称不能重复。')
      return
    }
    const capacityLimit = MAX_VOICE_CHANNEL_MEMBERS
    if ((capacity !== null && (capacity < Math.max(1, editingChannel?.members.length ?? 1) || capacity > capacityLimit))) return
    const details = { name: channelName, imageDataUrl: channelImageDataUrl || undefined, capacity, messageFrequencySeconds, micQueueDurationSeconds, micApprovalRequired: channelMicApproval, privacy: channelPrivacy, password: channelPassword }
    if (channelDialog.mode === 'create') logic.createSubchannel(details, channelDialog.roomId)
    else if (channelDialog.id) logic.updateSubchannel(channelDialog.roomId, channelDialog.id, details)
    setChannelDialog(null)
  }
  const inviteFriend = (id: string) => {
    logic.inviteFriendsToRoom([id])
    setInvitees((items) => items.includes(id) ? items : [...items, id])
  }
  const inviteRoom = logic.voiceRooms.find((item) => item.name === inviteTargetChannel?.roomName || (item.isUngrouped && !inviteTargetChannel?.roomName))
  const inviteChannel = inviteRoom?.channels.find((item) => item.name === inviteTargetChannel?.channelName)
  const inviteLink = new URL(window.location.href)
  const inviteParams = new URLSearchParams(inviteLink.hash.slice(1))
  inviteParams.set('page', 'voice-room')
  if (inviteRoom && inviteChannel) { inviteParams.set('room', inviteRoom.id); inviteParams.set('channel', inviteChannel.id) }
  inviteLink.hash = inviteParams.toString()
  const copyInviteLink = async () => {
    try { await navigator.clipboard.writeText(inviteLink.toString()); setInviteCopyStatus('已复制') }
    catch { setInviteCopyStatus('复制失败，请重试') }
  }
  const filteredInviteFriends = socialFriends.filter((friend) => matchesMemberSearch(friend, inviteSearch))
  const onDropMember = (targetChannelId: string) => {
    if (!logic.draggedMemberId) return
    logic.moveMember(logic.draggedMemberId, targetChannelId)
    setFeedback('已将成员移动到目标房间。')
    logic.setDraggedMemberId(null)
  }
  const memberActionLabel = !memberAction ? '' : memberAction.type === 'mute'
    ? memberAction.member.muted ? '解除静麦' : '静麦'
    : memberAction.type === 'remove' ? '移出房间'
      : memberAction.type === 'role' ? memberAction.member.role === 'admin' ? '撤销管理员' : '设为管理员'
        : '拉黑'
  const openMemberAction = (type: VoiceMemberAction, member: VoiceMember, channelId = channel?.id) => {
    if (!channelId) return
    setScope('channel')
    setMemberAction({ type, member, channelId })
  }

  const confirmMemberAction = () => {
    if (!memberAction) return
    const { type, member, channelId } = memberAction
    if (type === 'mute') logic.setVoiceMemberMuted(member.id)
    if (type === 'remove') logic.removeVoiceMember(member.id)
    if (type === 'block') logic.updateVoiceMemberScope(member, 'block', scope, channelId)
    if (type === 'role') logic.updateVoiceMemberScope(member, member.role === 'admin' ? 'member' : 'admin', scope, channelId)
    const range = type === 'block' || type === 'role' ? `（${scopeLabels[scope]}）` : ''
    setFeedback(`已${memberActionLabel}「${member.name}」${range}。`)
    setMemberAction(null)
  }

  const openMemberProfile = (memberId: string) => {
    setVoiceProfileId(memberId)
    setMemberContextMenu(null)
  }

  const openMemberContextMenu = (event: ReactMouseEvent, member: VoiceMember, sourceRoomId = room?.id, sourceChannelId = channel?.id) => {
    event.preventDefault()
    event.stopPropagation()
    if (userPerspective) return
    const root = voicePageRef.current
    if (!root) return
    const bounds = root.getBoundingClientRect()
    const scale = bounds.width / root.clientWidth || 1
    if (!sourceRoomId || !sourceChannelId) return
    setMemberContextMenu({ member, roomId: sourceRoomId, channelId: sourceChannelId, x: (event.clientX - bounds.left) / scale, y: (event.clientY - bounds.top) / scale })
  }

  const openSingleMoveDialogFor = (member: VoiceMember, sourceRoomId: string, sourceChannelId: string) => {
    setSingleMoveDialog({ member, roomId: sourceRoomId, channelId: sourceChannelId })
    setSingleMoveTargetRoomId('')
    setSingleMoveTargetChannelId('')
  }
  const openSingleMoveDialog = () => {
    if (!memberContextMenu) return
    openSingleMoveDialogFor(memberContextMenu.member, memberContextMenu.roomId, memberContextMenu.channelId)
    setMemberContextMenu(null)
  }
  const confirmSingleMove = () => {
    if (!singleMoveDialog || !singleMoveTargetRoom || !singleMoveTarget) return
    const moved = logic.moveVoiceMember(singleMoveDialog.member.id, singleMoveTargetRoom.id, singleMoveTarget.id)
    setFeedback(moved
      ? `已将「${singleMoveDialog.member.name}」移动到「${singleMoveTargetRoom.name} · ${singleMoveTarget.name}」。`
      : '目标房间剩余人数不足，无法移动成员。')
    setSingleMoveDialog(null)
  }

  const openChannelContextMenu = (event: ReactMouseEvent, roomId: string, channelId: string) => {
    event.preventDefault()
    event.stopPropagation()
    const root = voicePageRef.current
    if (!root) return
    const bounds = root.getBoundingClientRect()
    const scale = bounds.width / root.clientWidth || 1
    setChannelContextMenu({ roomId, channelId, x: (event.clientX - bounds.left) / scale, y: (event.clientY - bounds.top) / scale })
  }
  const openRoomContextMenu = (event: ReactMouseEvent, roomId: string) => {
    event.preventDefault()
    event.stopPropagation()
    const targetRoom = logic.voiceRooms.find((item) => item.id === roomId)
    if (!targetRoom || targetRoom.isUngrouped || !userPerspective && targetRoom.currentRole === 'member') return
    const root = voicePageRef.current
    if (!root) return
    const bounds = root.getBoundingClientRect()
    const scale = bounds.width / root.clientWidth || 1
    setChannelContextMenu(null)
    setRoomContextMenu({ roomId, x: (event.clientX - bounds.left) / scale, y: (event.clientY - bounds.top) / scale })
  }
  const moveDraggedVoiceChannel = (targetRoomId: string, beforeChannelId?: string) => {
    if (!draggedVoiceChannel) return
    const moved = logic.moveVoiceSubchannel(draggedVoiceChannel.roomId, draggedVoiceChannel.channelId, targetRoomId, beforeChannelId)
    if (!moved) setFeedback('目标分组人数或房间上限不足，无法移动。')
    else if (draggedVoiceChannel.roomId !== targetRoomId) setFeedback('房间已移动到目标分组。')
    setDraggedVoiceChannel(null)
  }
  const moveDraggedVoiceGroup = (targetRoomId: string, insertAfter: boolean) => {
    if (!draggedVoiceGroupId) return
    const moved = logic.moveVoiceRoom(draggedVoiceGroupId, targetRoomId, insertAfter)
    if (moved) setFeedback('分组顺序已更新。')
    setDraggedVoiceGroupId(null)
  }

  const collapseAllVoiceChannels = () => {
    setCollapsedChannelIds(logic.voiceRooms.flatMap((item) => item.channels.map((subchannel) => subchannel.id)))
    setChannelContextMenu(null)
  }

  const collapseAllVoiceGroups = () => {
    setCollapsedRoomIds(logic.voiceRooms.map((item) => item.id))
    setRoomContextMenu(null)
  }

  const locateMyVoicePosition = () => {
    if (!contextRoom) return
    const myChannel = contextRoom.channels.find((item) => item.members.some((member) => member.id === currentSocialUser.id))
    setChannelContextMenu(null)
    if (!myChannel) {
      setFeedback('你当前不在这个语音分组中。')
      return
    }
    setCollapsedRoomIds((ids) => ids.filter((id) => id !== contextRoom.id))
    setCollapsedChannelIds((ids) => ids.filter((id) => id !== myChannel.id))
    logic.selectVoiceSubchannel(contextRoom.id, myChannel.id)
    window.requestAnimationFrame(() => {
      const target = voicePageRef.current?.querySelector<HTMLElement>('[data-voice-member-id="player"]')
      target?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      target?.focus({ preventScroll: true })
    })
  }

  const openBatchMoveDialog = () => {
    if (!contextRoom || !contextChannel) return
    setBatchMoveDialog({ roomId: contextRoom.id, channelId: contextChannel.id })
    setBatchMoveStep('members')
    setBatchMoveMemberIds([])
    setBatchMoveTargetRoomId('')
    setBatchMoveTargetChannelId('')
    setBatchMoveMemberPage(0)
    setBatchMoveMemberSearch('')
    setChannelContextMenu(null)
  }
  const setBatchMoveSelection = (next: string[]) => {
    if (batchMoveTargetChannelId && (!next.length || !batchMoveTarget || next.length > voiceSubchannelOpenSeats(batchMoveTarget) || (batchMoveTargetRoom?.id !== batchMoveSourceRoom?.id && next.length > (batchMoveTargetRoom?.capacity ?? 0) - batchMoveTargetRoomCount))) setBatchMoveTargetChannelId('')
    setBatchMoveMemberIds(next)
  }
  const toggleBatchMoveMember = (memberId: string) => setBatchMoveSelection(batchMoveMemberIds.includes(memberId) ? batchMoveMemberIds.filter((id) => id !== memberId) : [...batchMoveMemberIds, memberId])
  const confirmBatchMove = () => {
    if (!batchMoveDialog || !batchMoveTargetRoomId || !batchMoveTargetChannelId || !batchMoveMemberIds.length) return
    const movedCount = logic.moveMembers(batchMoveDialog.roomId, batchMoveDialog.channelId, batchMoveMemberIds, batchMoveTargetRoomId, batchMoveTargetChannelId)
    if (movedCount && batchMoveMemberIds.includes(currentSocialUser.id)) logic.selectVoiceSubchannel(batchMoveTargetRoomId, batchMoveTargetChannelId)
    setFeedback(movedCount ? `已将 ${movedCount} 位成员移动到「${batchMoveTargetRoom?.name ?? '目标分组'} · ${batchMoveTarget?.name ?? '目标房间'}」。` : '目标房间剩余人数不足，未能移动成员。')
    setBatchMoveDialog(null)
  }
  const roomQuery = roomSearch.trim().toLocaleLowerCase()
  const searchableVoiceRooms = logic.visibleVoiceRooms.filter((item) => !item.isUngrouped || item.channels.length > 0).map((item) => {
    const groupMatches = item.name.toLocaleLowerCase().includes(roomQuery)
    return { ...item, channels: !roomQuery || groupMatches ? item.channels : item.channels.filter((voiceChannel) => voiceChannel.name.toLocaleLowerCase().includes(roomQuery)) }
  }).filter((item) => !roomQuery || item.name.toLocaleLowerCase().includes(roomQuery) || item.channels.length > 0)

  return <div className={`social-page voice-page${userPerspective ? ' voice-page--user-view' : ''}`} ref={voicePageRef}>
    <div className="voice-workspace">
      <aside className="voice-room-tree" aria-label="语音分组与房间">
        <section className="voice-owner-card" aria-label="房间归属" data-club-id={roomClub?.id}>
          <AvatarMark initials={roomClub?.initials ?? roomOwner?.initials ?? currentSocialUser.initials} size="md" />
          <div className="voice-owner-card__identity">{roomClub ? <strong>{roomClub.name}</strong> : <strong><UserNameWithLevel name={roomOwner?.name ?? currentSocialUser.name} identityId={roomOwner?.id ?? currentSocialUser.profileId} /></strong>}<span className="voice-owner-card__id-row">ID：<button type="button" className="voice-owner-card__id-copy" onClick={() => void copyRoomOwnerId()} aria-label={`复制 ID ${roomOwnerId}`} title="点击复制 ID">{roomOwnerId}<Copy size={11} /></button>{ownerIdCopyFeedback && <FeedbackToast message={ownerIdCopyFeedback} variant={ownerIdCopyFeedback === '复制成功' ? 'success' : 'error'} onDismiss={() => setOwnerIdCopyFeedback('')} />}</span></div>
          {roomClub && <button type="button" className="voice-owner-card__support" aria-label="联系俱乐部客服" onClick={() => setClubSupportSelectionOpen(true)}><Headphones size={14} />客服</button>}
        </section>
        <label className="voice-room-search"><Search size={15} /><input type="search" value={roomSearch} onChange={(event) => setRoomSearch(event.target.value)} placeholder="搜索房间" aria-label="搜索房间" /></label>
        <div className="voice-tree-section-actions">
          <div className="voice-server-switcher" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setServerMenuOpen(false) }} onKeyDown={(event) => { if (event.key === 'Escape') setServerMenuOpen(false) }}>
            <button type="button" className="voice-create-group-entry voice-server-trigger" aria-haspopup="menu" aria-expanded={serverMenuOpen} onClick={() => setServerMenuOpen((open) => !open)}>切换<ChevronDown size={13} /></button>
            {serverMenuOpen && <div className="voice-server-menu" role="menu" aria-label="切换服务器">{([{ id: 'personal', label: '个人服务器' }, { id: 'club', label: clubs[0].name }] as const).map((server) => <button key={server.id} type="button" role="menuitemradio" className={ownerSource === server.id ? 'is-selected' : ''} aria-checked={ownerSource === server.id} onClick={() => { setServerMenuOpen(false); if (server.id === ownerSource) return; if (logic.isInVoice) setPendingServer(server.id); else onSwitchServer(server.id) }}><span>{server.label}</span>{ownerSource === server.id && <Check size={14} />}</button>)}</div>}
          </div>
          {!userPerspective && <>
          <button type="button" className="voice-create-group-entry" onClick={openCreateRoom}><Plus size={14} />创建分组</button>
          <button type="button" className="voice-create-group-entry" onClick={() => openChannelDialog('create', undefined, UNASSIGNED_VOICE_ROOM_ID)}><Plus size={14} />创建房间</button>
          </>}
        </div>
        <div className="voice-room-list">{searchableVoiceRooms.map((item) => <section className={`voice-room-group${item.isUngrouped ? ' is-ungrouped-rooms' : ''}${selectedVoiceChannel.roomId === item.id ? ' is-active' : ''}${draggedVoiceChannel && item.id !== draggedVoiceChannel.roomId && item.currentRole !== 'member' ? ' is-channel-drop-target' : ''}${draggedVoiceGroupId && draggedVoiceGroupId !== item.id && !item.isUngrouped && item.currentRole !== 'member' ? ' is-group-drop-target' : ''}${draggedVoiceGroupId === item.id ? ' is-group-dragging' : ''}`} key={item.id} onDragOver={(event) => { if (item.isUngrouped && event.dataTransfer.types.includes('application/x-voice-room-channel') && draggedVoiceChannel?.roomId !== item.id) event.preventDefault() }} onDrop={(event) => { if (item.isUngrouped && event.dataTransfer.types.includes('application/x-voice-room-channel')) { event.preventDefault(); moveDraggedVoiceChannel(item.id) } }}>
          {!item.isUngrouped && <div className="voice-room-heading-row" onContextMenu={(event) => openRoomContextMenu(event, item.id)} onDragOver={(event) => { if (event.dataTransfer.types.includes('application/x-voice-room-group') && draggedVoiceGroupId !== item.id && item.currentRole !== 'member') event.preventDefault(); else if (event.dataTransfer.types.includes('application/x-voice-room-channel') && item.currentRole !== 'member' && draggedVoiceChannel?.roomId !== item.id) event.preventDefault() }} onDrop={(event) => { if (event.dataTransfer.types.includes('application/x-voice-room-group')) { event.preventDefault(); event.stopPropagation(); const bounds = event.currentTarget.getBoundingClientRect(); moveDraggedVoiceGroup(item.id, event.clientY >= bounds.top + bounds.height / 2); return } if (event.dataTransfer.types.includes('application/x-voice-room-channel')) { event.preventDefault(); event.stopPropagation(); moveDraggedVoiceChannel(item.id) } }}>
            <button type="button" className="voice-room-heading" draggable={!userPerspective && !item.isUngrouped && item.currentRole !== 'member'} onDragStart={(event) => { if (userPerspective || item.isUngrouped || item.currentRole === 'member') { event.preventDefault(); return } event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-voice-room-group', item.id); setDraggedVoiceGroupId(item.id) }} onDragEnd={() => setDraggedVoiceGroupId(null)} aria-expanded={!collapsedRoomIds.includes(item.id)} onClick={() => setCollapsedRoomIds((ids) => ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id])}><ChevronRight size={14} className={`voice-room-chevron${collapsedRoomIds.includes(item.id) ? '' : ' is-expanded'}`} /><strong>{item.name}</strong></button>
            {!userPerspective && !item.isUngrouped && <button type="button" className="voice-create-child-channel" aria-label={`在${item.name}创建房间`} title="新增房间" onClick={() => openChannelDialog('create', undefined, item.id)}><Plus size={13} /></button>}
            {!userPerspective && !item.isUngrouped && <button type="button" className="windows-icon-button voice-tree-manage" aria-label={`编辑${item.name}分组`} title="编辑分组" onClick={() => openEditRoom(item)}><Pencil size={13} /></button>}
          </div>}
          {(!roomQuery && !item.isUngrouped && collapsedRoomIds.includes(item.id)) ? null : <div className={`voice-subchannel-list${item.isUngrouped ? ' is-direct-room-list' : ''}`}>{item.channels.map((subchannel) => <div className={`voice-subchannel${selectedVoiceChannel.channelId === subchannel.id && selectedVoiceChannel.roomId === item.id ? ' is-active' : ''}${logic.draggedMemberId && room?.id === item.id && logic.draggedMemberId !== currentSocialUser.id ? ' is-drop-target' : ''}${draggedVoiceChannel?.channelId === subchannel.id ? ' is-channel-dragging' : ''}${draggedVoiceChannel && draggedVoiceChannel.channelId !== subchannel.id && item.currentRole !== 'member' ? ' is-channel-drop-target' : ''}`} key={subchannel.id} onContextMenu={(event) => openChannelContextMenu(event, item.id, subchannel.id)} onDragOver={(event) => { if (event.dataTransfer.types.includes('application/x-voice-room-channel') && item.currentRole !== 'member') event.preventDefault(); else if (room?.id === item.id && canManage) event.preventDefault() }} onDrop={(event) => { if (event.dataTransfer.types.includes('application/x-voice-room-channel')) { event.preventDefault(); event.stopPropagation(); moveDraggedVoiceChannel(item.id, subchannel.id); return } event.preventDefault(); if (room?.id === item.id) onDropMember(subchannel.id) }}>
            <div className="voice-subchannel__heading-row">
              <button type="button" className="voice-subchannel__collapse" aria-label={`${collapsedChannelIds.includes(subchannel.id) ? '展开' : '折叠'}${subchannel.name}成员`} aria-expanded={!collapsedChannelIds.includes(subchannel.id)} onClick={() => setCollapsedChannelIds((ids) => ids.includes(subchannel.id) ? ids.filter((id) => id !== subchannel.id) : [...ids, subchannel.id])}><ChevronRight size={13} className={`voice-room-chevron${collapsedChannelIds.includes(subchannel.id) ? '' : ' is-expanded'}`} /></button>
              <button type="button" className="voice-subchannel__heading" draggable={!userPerspective && item.currentRole !== 'member'} onDragStart={(event) => { if (userPerspective || item.currentRole === 'member') { event.preventDefault(); return } event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-voice-room-channel', subchannel.id); setDraggedVoiceChannel({ roomId: item.id, channelId: subchannel.id }) }} onDragEnd={() => setDraggedVoiceChannel(null)} onClick={() => setTreeSelection({ roomId: item.id, channelId: subchannel.id, activeRoomId: logic.activeVoiceRoomId, activeChannelId: logic.activeSubchannelId })} onDoubleClick={() => selectVoiceSubchannel(item.id, subchannel.id)}>{subchannel.privacy === '私密' ? <LockKeyhole size={14} /> : <Volume2 size={14} />}<span><span>{subchannel.name}</span>{subchannel.isDefault && <em className="voice-default-room-badge"><Star size={10} fill="currentColor" />默认</em>}</span><small>{subchannel.members.length}/{subchannel.capacity ?? '不限'}</small></button>
              <span className="voice-subchannel__hover-hint" aria-hidden="true">双击进入房间</span>
              {!userPerspective && <div className="voice-subchannel__tools">
                <button type="button" className="voice-subchannel__action" aria-label={`邀请好友加入${item.isUngrouped ? '' : `${item.name}的`}${subchannel.name}`} title="邀请好友进房" onClick={() => openInviteForChannel(item.isUngrouped ? '' : item.name, subchannel.name)}><UserPlus size={13} /></button>
                <button type="button" className="voice-subchannel__action" aria-label={`编辑${subchannel.name}`} title="编辑房间" onClick={() => openChannelDialog('edit', subchannel.id, item.id)}><Pencil size={13} /></button>
              </div>}
            </div>
            {!collapsedChannelIds.includes(subchannel.id) && <div className="voice-channel-members">{subchannel.members.map((member) => <span className={`voice-channel-member${member.id === currentSocialUser.id ? ' is-self' : ''}`} data-voice-member-id={member.id} tabIndex={member.id === currentSocialUser.id ? -1 : undefined} key={member.id} draggable={room?.id === item.id && canManage && member.id !== currentSocialUser.id} onDragStart={() => logic.setDraggedMemberId(member.id)} onDragEnd={() => logic.setDraggedMemberId(null)} onContextMenu={(event) => openMemberContextMenu(event, member, item.id, subchannel.id)} title={canManage ? '拖动到其他房间' : member.name}><button type="button" className="voice-channel-member__avatar" aria-label={`查看${member.name}陪玩详情`} onClick={() => openMemberProfile(member.id)} onContextMenu={(event) => openMemberContextMenu(event, member, item.id, subchannel.id)}><AvatarMark initials={member.initials} size="sm" /></button><UserNameWithLevel name={member.name} identityId={member.id} />{member.muted && <MicOff size={12} />}</span>)}</div>}
          </div>)}
        </div>}
        </section>)}
          {searchableVoiceRooms.length === 0 && <div className="social-empty-inline">{roomQuery ? '没有匹配的房间' : '暂无可发现的语音房'}</div>}
        </div>
        <section className="voice-device-panel" aria-label="语音设备控制">
          <div className="voice-device-panel__heading"><span><i className={`voice-status-dot${logic.isInVoice ? ' is-connected' : ''}`} /><span>{channel?.name ?? '未选择房间'}</span></span><button type="button" className="voice-leave-button" onClick={() => setLeaveDialogOpen(true)} disabled={!logic.isInVoice} aria-label="退出房间" data-tooltip="退出房间"><Power size={22} strokeWidth={2.7} /></button></div>
          <div className="voice-quick-actions" ref={voiceAudioControlsRef}>
            <div className="voice-mic-mode">
              <button type="button" className="voice-settings-button" aria-label="系统设置" title="系统设置"
                data-overlay-trigger="client-system-settings" onClick={onOpenSettings}>
                <SlidersHorizontal size={14} />
              </button>
              <DirectorySelect label="语音模式" value={micMode} scrollContainer=".voice-page"
                options={inputModes.map(mode => ({
                  value: mode,
                  label: mode === '按键发言' ? `按键发言（${pushToTalkShortcut}）` : mode,
                }))}
                onChange={voiceMode => onChangeSettings({ voiceMode: voiceMode as ClientSystemSettings['voiceMode'] })} />
            </div>
            {!userPerspective && <button type="button" className={`voice-quick-action voice-quick-action--icon${recording ? ' is-active' : ''}`} ref={recordingEntryButton} onClick={requestRoomRecording} disabled={!logic.isInVoice} aria-label={recording ? '停止录音' : '录音'} data-tooltip={recording ? '停止录音' : '录音'}><Circle size={15} />{recording && <i />}</button>}
            <div className="voice-device-control">
              <button type="button" className={`voice-quick-action voice-quick-action--icon${logic.isInVoice && logic.isSelfMuted ? ' is-active' : ''}`} onClick={logic.toggleSelfMute} disabled={!logic.isInVoice} aria-label={logic.isSelfMuted ? '解除静麦' : '静麦'}>{logic.isSelfMuted ? <MicOff size={15} /> : <Mic size={15} />}</button>
              <div className="voice-volume-popover"><label><output>{microphoneVolume}</output><input type="range" min="0" max="100" value={microphoneVolume} onChange={(event) => onChangeSettings({ microphoneVolume: Number(event.target.value) })} aria-label="麦克风音量" /></label></div>
            </div>
            <div className={`voice-device-control${volumePopover === 'speaker' ? ' is-open' : ''}`}>
              <button type="button" className={`voice-quick-action voice-quick-action--icon${volumePopover === 'speaker' ? ' is-active' : ''}`} onClick={() => setVolumePopover((current) => current === 'speaker' ? null : 'speaker')} aria-label="扬声器音量" aria-expanded={volumePopover === 'speaker'}><Volume2 size={15} /></button>
              <div className="voice-volume-popover"><label><output>{speakerVolume}</output><input type="range" min="0" max="100" value={speakerVolume} onChange={(event) => onChangeSettings({ speakerVolume: Number(event.target.value) })} aria-label="扬声器音量" /></label></div>
            </div>
          </div>
          <div className="voice-device-panel__join">
            <span>{logic.isInVoice ? logic.isMicOn ? '麦克风已开启' : '当前在听' : '正在浏览房间'}</span>
            <button type="button" onClick={handleVoiceAction}
              disabled={!logic.isInVoice && (!channel || voiceSubchannelIsFull(channel) || (!switchingRoom && roomMemberCount >= (room?.capacity ?? MAX_VOICE_GROUP_MEMBERS)))}
              aria-label={joinLabel}>
              {logic.isInVoice ? logic.isMicOn ? <MicOff size={14} /> : <Mic size={14} /> : <Headphones size={14} />}
              {joinLabel}
            </button>
          </div>
        </section>
      </aside>

      <section className="voice-stage" aria-label="语音房麦位">
        <header className="voice-stage__header">
          <div className="voice-stage__room-identity"><AvatarMark initials={channel?.name.slice(0, 1) ?? '房'} imageUrl={channel?.imageDataUrl} size="md" /><div className="voice-stage__room-copy"><strong className="voice-stage__room-name">{channel?.name ?? '语音房'}</strong><div className="voice-stage__room-meta"><span>ID：{channel?.id ?? '—'}</span><span>{members.length}/{channel?.capacity ?? '不限'} 人</span></div></div></div>
          <div className="voice-stage__header-actions">
            {roomClub && <GlassButton className="client-display-action voice-pricing-entry" variant="secondary" aria-label="价目表" title="价目表" onClick={() => setPricingOpen(true)}><List size={15} /><span>价目表</span></GlassButton>}
            <button type="button" className="voice-support-call" aria-label={customerServicePerspective ? `呼叫通知，${callNotificationCount} 条待处理` : supportQueued ? `排队中，第 ${initialSupportQueue.length + 1} 位` : '呼叫客服'} title={customerServicePerspective ? '呼叫通知' : supportQueued ? `排队中 · 第 ${initialSupportQueue.length + 1} 位` : '呼叫客服'} onClick={customerServicePerspective ? onOpenCallNotifications : () => setSupportDialogOpen(true)}><Headphones size={14} /><span className="voice-support-call__label">{customerServicePerspective ? '呼叫通知' : supportQueued ? `排队中 · 第 ${initialSupportQueue.length + 1} 位` : '呼叫客服'}</span>{customerServicePerspective && callNotificationCount > 0 && <span className="voice-support-call__count" aria-hidden="true">{callNotificationCount > 99 ? '99+' : callNotificationCount}</span>}</button>
            <div className="voice-mode-control" ref={voiceModeMenuRef}>
            {userPerspective ? <span className="voice-mode-trigger voice-mode-trigger--readonly"><span className="voice-mode-full">{voiceMode}</span><span className="voice-mode-short">{voiceMode.replace('模式', '')}</span></span> : <button type="button" className="voice-mode-trigger" aria-haspopup="menu" aria-expanded={voiceModeOpen} onClick={() => setVoiceModeOpen((open) => !open)}><span className="voice-mode-full">{voiceMode}</span><span className="voice-mode-short">{voiceMode.replace('模式', '')}</span><ChevronDown size={14} /></button>}
            {voiceModeOpen && <div className="voice-mode-menu" role="menu" aria-label="选择房间模式">{(['自由模式', '麦序模式'] as const).map((mode) => <button type="button" role="menuitemradio" aria-checked={voiceMode === mode} className={voiceMode === mode ? 'is-selected' : ''} key={mode} onClick={() => { if (channel) { setVoiceModes((current) => ({ ...current, [channel.id]: mode })) } setVoiceModeOpen(false) }}>{mode}{voiceMode === mode && <Check size={14} />}</button>)}</div>}
            </div>
            <div className="voice-more-control" ref={moreFeaturesRef}>
              <button type="button" className="voice-more-trigger" aria-label="更多功能" data-tooltip="更多功能" aria-haspopup="menu" aria-expanded={moreFeaturesOpen} onClick={() => { setMoreFeaturesOpen((open) => !open); setVoiceModeOpen(false) }}><MoreHorizontal size={16} /></button>
              {moreFeaturesOpen && <div className="voice-more-menu" role="menu" aria-label="房间更多功能">
                <button type="button" role="menuitem" onClick={() => { if (room && channel) { const id = `${room.id}:${channel.id}`; if (logic.followedChannelIds.includes(id)) requestRemoval('取消收藏', channel.name, () => logic.toggleChannelFollow(id)); else logic.toggleChannelFollow(id) }; setMoreFeaturesOpen(false) }}><Heart className={room && channel && logic.followedChannelIds.includes(`${room.id}:${channel.id}`) ? "follow-heart is-selected" : "follow-heart"} size={15} fill={room && channel && logic.followedChannelIds.includes(`${room.id}:${channel.id}`) ? 'currentColor' : 'none'} />{room && channel && logic.followedChannelIds.includes(`${room.id}:${channel.id}`) ? '取消收藏' : '收藏房间'}</button>
                <button type="button" role="menuitem" onClick={() => { openInviteForChannel(room?.isUngrouped ? '' : room?.name ?? '', channel?.name ?? ''); setMoreFeaturesOpen(false) }}><UserPlus size={15} />邀请进房</button>
                {!userPerspective && <button type="button" role="menuitem" onClick={() => { setMoreFeaturesOpen(false); setRoomBlacklistOpen(true) }}><Flag size={15} />房间黑名单 <span>{channel ? channel.blockedMembers?.length ?? 0 : 0}</span></button>}
              </div>}
            </div>
          </div>
        </header>
        {voiceMode === '麦序模式' && channel?.micApprovalRequired && canManage && activeMicRequests.map(({ member }) => <div className="voice-mic-request" role="status" key={member.id}><div><AvatarMark initials={member.initials} size="sm" /><span className="voice-mic-request__copy"><strong>{member.name}</strong> 请求上麦</span></div><div><button type="button" onClick={() => setPendingMicRequests(current => current.filter(request => request.channelId !== channel?.id || request.member.id !== member.id))}>拒绝</button><button type="button" className="is-primary" onClick={() => { logic.setVoiceMemberMic(member.id, true); setPendingMicRequests(current => current.filter(request => request.channelId !== channel?.id || request.member.id !== member.id)); setFeedback(`已同意 ${member.name} 上麦。`) }}>同意</button></div></div>)}
        <div className="voice-member-grid">{Array.from({ length: voiceMode === '麦序模式' ? channel?.capacity ?? activeStageMembers.length : activeStageMembers.length }, (_, index) => {
          const member = activeStageMembers[index]
          return <div className={`voice-seat${member ? ' is-occupied' : ''}`} key={member?.id ?? `seat-${index}`}>
            {member ? <>
              <button type="button" className="voice-seat__avatar" aria-label={`查看${member.name}陪玩详情`} onClick={() => openMemberProfile(member.id)}><AvatarMark initials={member.initials} size="lg" />{member.muted ? <span className="voice-seat__mic"><MicOff size={14} /></span> : member.micOn ? <span className="voice-seat__mic"><Mic size={14} /></span> : <span className="voice-seat__mic"><VolumeX size={14} /></span>}</button>
              <strong><UserNameWithLevel name={`${member.name}${member.id === currentSocialUser.id ? '（我）' : ''}`} identityId={member.id} /></strong>
              {member.role !== 'member' && !(userPerspective && member.id === currentSocialUser.id) && <span className="voice-role-label">{roleLabel(member.role)}</span>}
              {voiceMode === '麦序模式' && timerDuration != null && index === 0 && micQueueCountdown?.memberId === member.id && <span className="voice-seat__countdown" role="timer" aria-label={`麦序剩余${micQueueCountdown.seconds}秒`}>{micQueueCountdown.seconds}秒</span>}
              {canManage && member.id !== currentSocialUser.id && <div className="voice-seat__management"><button type="button" onClick={() => { logic.setVoiceMemberMic(member.id, false); setFeedback(`已请「${member.name}」下麦。`) }}>请下麦</button><button type="button" onClick={() => openMemberAction('mute', member)}>{member.muted ? '解除静麦' : '静麦'}</button><button type="button" onClick={() => openMemberAction('remove', member)}>移出</button><button type="button" onClick={() => openMemberAction('block', member)}>拉黑</button></div>}
            </> : <><span className="voice-seat__empty"><Mic size={18} /></span><span>空麦位 {index + 1}</span></>}
          </div>
        })}</div>
        <footer className="voice-stage__footer"><button type="button" className="voice-members-entry" onClick={() => { setMemberSearch(''); setMembersDrawerOpen(true) }} aria-expanded={membersDrawerOpen} aria-controls="voice-members-drawer"><Users size={14} />全部成员<span>{members.length}</span></button></footer>
        {membersDrawerOpen && <>
          <button type="button" className="voice-members-backdrop" onClick={() => setMembersDrawerOpen(false)} aria-label="关闭全部成员面板" />
          <aside id="voice-members-drawer" className="voice-members-drawer" aria-label="房间成员">
            <header className="voice-members-drawer__header"><div><h2><Users size={16} />房间成员</h2><span>{members.length} 人</span></div><label className="voice-members-drawer__search"><Search size={15} /><input type="search" value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="搜索当前房间成员" aria-label="搜索当前房间成员" /></label><button type="button" className="windows-icon-button" onClick={() => setMembersDrawerOpen(false)} aria-label="关闭全部成员面板"><X size={17} /></button></header>
            <div className="voice-members-drawer__list">
              {filteredMembers.map((member) => <div className="voice-members-row" key={member.id} onContextMenu={(event) => openMemberContextMenu(event, member)}>
                <button type="button" className="voice-members-row__avatar" onClick={() => openMemberProfile(member.id)} onContextMenu={(event) => openMemberContextMenu(event, member)} aria-label={`查看${member.name}陪玩详情`}><AvatarMark initials={member.initials} size="sm" /></button>
                <button type="button" className="voice-members-row__name" onClick={() => openMemberProfile(member.id)} onContextMenu={(event) => openMemberContextMenu(event, member)}><UserNameWithLevel name={`${member.name}${member.id === currentSocialUser.id ? '（我）' : ''}`} identityId={member.id} /></button>
                {member.role !== 'member' && <span className={`voice-members-row__role is-${member.role}`}>{roleLabel(member.role)}</span>}
                <span className="voice-members-row__mic" role="img" aria-label={member.muted || !member.micOn ? '麦克风已关闭' : '麦克风已开启'} title={member.muted || !member.micOn ? '麦克风已关闭' : '麦克风已开启'}>{member.muted || !member.micOn ? <MicOff size={14} /> : <Mic size={14} />}</span>
              </div>)}
              {!filteredMembers.length && <p className="voice-members-empty">{members.length ? '没有匹配的成员' : '当前房间暂无成员'}</p>}
            </div>
          </aside>
        </>}
      </section>
      {recordingPromptOpen && <ConfirmationDialog overlayId="room-recording-prompt" title="房间录音" message="开始后可点击录音按钮结束录音。" confirmLabel="开始录音" confirmButtonRef={recordingStartButton} confirmDisabled={!logic.isInVoice} onCancel={() => setRecordingPromptOpen(false)} onConfirm={startRoomRecording}>
        <label className="screen-recording-prompt__skip"><input type="checkbox" checked={skipRecordingPrompt} onChange={event => setSkipRecordingPrompt(event.target.checked)} /><span>本次会话不再提醒</span></label>
      </ConfirmationDialog>}
      {leaveDialogOpen && <ConfirmationDialog overlayId="voice-leave-options" title="退出语音房" message="退出房间后将断开语音连接，确定退出吗？" confirmLabel="退出房间" onCancel={() => setLeaveDialogOpen(false)} onConfirm={() => { logic.leaveVoice(); setLeaveDialogOpen(false); onExitVoice() }} />}
      {switchRoomOpen && channel && connectedChannel && <ConfirmationDialog
        overlayId="voice-room-switch-confirm"
        title="切换房间"
        message={`确定从「${connectedChannel.name}」切换到「${channel.name}」吗？`}
        confirmLabel="确认切换"
        onCancel={() => setSwitchRoomOpen(false)}
        onConfirm={() => {
          logic.moveMember(currentSocialUser.id, channel.id)
          setSwitchRoomOpen(false)
        }}
      />}
      {pendingServer && <ConfirmationDialog overlayId="voice-server-switch-confirm" title="切换服务器" message={<>切换至<strong>{pendingServer === 'personal' ? '个人服务器' : clubs[0].name}</strong>将退出当前语音房并断开语音连接，是否继续？</>} confirmLabel="确认切换" onCancel={() => setPendingServer(null)} onConfirm={() => { onSwitchServer(pendingServer); setPendingServer(null); setRoomSearch('') }} />}
      {pricingOpen && roomClub && <ClubInfoDialog club={roomClub} initialTab="pricing" onClose={() => setPricingOpen(false)} />}

      <RoomChatPanel sendMode={settings.chatSendMode} key={logic.activeVoiceRoomId} collapsed={roomChatCollapsed} userPerspective={userPerspective} onToggleCollapsed={() => setRoomChatCollapsed((value) => !value)} messages={logic.roomMessages} onRecallMessage={logic.recallRoomMessage} onSend={(kind, text, duration, replyTo) => logic.sendRoomMessage(kind, text, duration, replyTo)} onOpenProfile={openMemberProfile} onAvatarContextMenu={openMemberContextMenu} onOpenGift={(anchor) => onOpenGift(activeStageMembers.filter((member) => member.id !== currentSocialUser.id).map((member) => ({ id: member.id, name: member.name, initials: member.initials, profileId: socialFriends.find((friend) => friend.id === member.id)?.profileId })), undefined, anchor)} members={channel?.members ?? []} />
      {selectedProfile && <aside className="social-profile-panel voice-profile-panel theme-side-surface" aria-label={`${selectedProfile.name}陪玩详情`}>
        {!selectedProfileCard && <header><h2><UserNameWithLevel name={selectedProfile.name} identityId={selectedProfile.id} /></h2><button type="button" className="windows-icon-button" aria-label="关闭陪玩详情" onClick={() => setVoiceProfileId(null)}><X size={17} /></button></header>}
        {linkedCompanion && selectedProfileCard ? <CompanionDetailPage
          key={linkedCompanion.id}
          companion={linkedCompanion}
          pageState="normal"
          presentation="panel"
          onClose={() => setVoiceProfileId(null)}
          onBack={() => setVoiceProfileId(null)}
          onRetry={onRetry}
          onOrder={onOrder}
          profileOverride={selectedProfileCard}
          followed={logic.followedProfileIds.includes(linkedCompanion.id)}
          blocked={logic.blockedProfileIds.includes(linkedCompanion.id)}
          onShare={(friendIds) => logic.shareCompanionToFriends(linkedCompanion.id, friendIds)}
          onToggleFollow={() => logic.toggleProfileFollow(linkedCompanion.id)}
          onBlock={() => logic.blockProfile(linkedCompanion.id)}
          onChat={() => onChatWithCompanion(linkedCompanion.id)}
          onGift={(anchor) => onOpenGift([], { id: linkedCompanion.id, name: linkedCompanion.name, initials: linkedCompanion.initials, profileId: linkedCompanion.id.replace('companion-', 'P-') }, anchor)}
        /> : selectedProfileCard ? <div className="client-content companion-detail-page companion-detail-page--panel"><CompanionProfileCard profile={selectedProfileCard} immersive onClose={() => setVoiceProfileId(null)} /></div> : null}
      </aside>}
    </div>
    {feedback && <NotificationToast message={feedback} onDismiss={() => setFeedback('')} />}

    {channelContextMenu && contextRoom && contextChannel && <div ref={channelMenuRef} className="voice-channel-context-menu" role="menu" aria-label={`${contextChannel.name}房间操作`} style={{ left: channelContextMenu.x, top: channelContextMenu.y }} onContextMenu={(event) => event.preventDefault()}>
      {userPerspective ? <>
        <button type="button" role="menuitemcheckbox" aria-checked={collapsedChannelIds.includes(contextChannel.id)} onClick={() => { setCollapsedChannelIds((ids) => ids.includes(contextChannel.id) ? ids.filter((id) => id !== contextChannel.id) : [...ids, contextChannel.id]); setChannelContextMenu(null) }}><span>收起该房间</span><i className={collapsedChannelIds.includes(contextChannel.id) ? 'is-checked' : ''} /></button>
        <button type="button" role="menuitem" onClick={collapseAllVoiceChannels}>收起所有房间</button>
        <button type="button" role="menuitem" onClick={locateMyVoicePosition}>定位我的位置</button>
      </> : <>
        <button type="button" role="menuitem" onClick={() => { openInviteForChannel(contextRoom.isUngrouped ? '' : contextRoom.name, contextChannel.name); setChannelContextMenu(null) }}>邀请进房</button>
        {contextRoom.currentRole !== 'member' && <>
          <button type="button" role="menuitem" disabled={!contextChannel.members.length || !contextRoom.channels.some((item) => item.id !== contextChannel.id)} onClick={openBatchMoveDialog}>批量移动用户至</button>
        </>}
        <button type="button" role="menuitemradio" aria-checked={Boolean(contextChannel.isDefault)} onClick={() => { const updated = logic.setDefaultVoiceSubchannel(contextRoom.id, contextChannel.id); if (updated) setFeedback(`已将「${contextChannel.name}」设为默认房间。`); setChannelContextMenu(null) }}><Star size={15} fill={contextChannel.isDefault ? 'currentColor' : 'none'} />{contextChannel.isDefault ? '默认房间（当前）' : '设为默认房间'}</button>
        <button type="button" role="menuitemcheckbox" aria-checked={collapsedChannelIds.includes(contextChannel.id)} onClick={() => { setCollapsedChannelIds((ids) => ids.includes(contextChannel.id) ? ids.filter((id) => id !== contextChannel.id) : [...ids, contextChannel.id]); setChannelContextMenu(null) }}><span>收起该房间</span><i className={collapsedChannelIds.includes(contextChannel.id) ? 'is-checked' : ''} /></button>
        <button type="button" role="menuitem" onClick={collapseAllVoiceChannels}>收起所有房间</button>
        {contextRoom.currentRole === 'owner' && <>
          <div className="voice-channel-context-separator" />
          <button type="button" role="menuitem" onClick={() => { openChannelDialog('edit', contextChannel.id, contextRoom.id); setChannelPrivacy('私密'); setChannelContextMenu(null) }}><LockKeyhole size={15} />设置密码</button>
          <button type="button" role="menuitem" onClick={() => { openChannelDialog('edit', contextChannel.id, contextRoom.id); setChannelContextMenu(null) }}><Pencil size={15} />编辑房间</button>
          <div className="voice-channel-context-separator" />
          <button type="button" role="menuitem" className="is-danger" disabled={contextRoom.channels.length <= 1} onClick={() => { logic.selectVoiceRoom(contextRoom.id); setDeleteChannelId(contextChannel.id); setChannelContextMenu(null) }}><Trash2 size={15} />删除房间</button>
        </>}
        <div className="voice-channel-context-separator" />
        <button type="button" role="menuitem" onClick={locateMyVoicePosition}>定位我的位置</button>
      </>}
    </div>}

    {roomContextMenu && menuRoom && <div ref={roomMenuRef} className="voice-channel-context-menu voice-room-context-menu" role="menu" aria-label={`${menuRoom.name}分组操作`} style={{ left: roomContextMenu.x, top: roomContextMenu.y }} onContextMenu={(event) => event.preventDefault()}>
      {userPerspective ? <>
        <button type="button" role="menuitemcheckbox" aria-checked={collapsedRoomIds.includes(menuRoom.id)} onClick={() => { setCollapsedRoomIds((ids) => ids.includes(menuRoom.id) ? ids.filter((id) => id !== menuRoom.id) : [...ids, menuRoom.id]); setRoomContextMenu(null) }}><span>收起该分组</span><i className={collapsedRoomIds.includes(menuRoom.id) ? 'is-checked' : ''} /></button>
        <button type="button" role="menuitem" onClick={collapseAllVoiceGroups}>收起全部分组</button>
      </> : <>
        <button type="button" role="menuitem" onClick={() => { openChannelDialog('create', undefined, menuRoom.id); setRoomContextMenu(null) }}><Plus size={15} />创建房间</button>
        <button type="button" role="menuitem" onClick={() => { openEditRoom(menuRoom); setRoomContextMenu(null) }}><Pencil size={15} />编辑分组</button>
        <button type="button" role="menuitemcheckbox" aria-checked={collapsedRoomIds.includes(menuRoom.id)} onClick={() => { setCollapsedRoomIds((ids) => ids.includes(menuRoom.id) ? ids.filter((id) => id !== menuRoom.id) : [...ids, menuRoom.id]); setRoomContextMenu(null) }}><span>收起该分组</span><i className={collapsedRoomIds.includes(menuRoom.id) ? 'is-checked' : ''} /></button>
        <button type="button" role="menuitem" onClick={collapseAllVoiceGroups}>收起全部分组</button>
        <div className="voice-channel-context-separator" />
        <button type="button" role="menuitem" className="is-danger" disabled={menuRoom.currentRole !== 'owner'} onClick={() => { setDeleteVoiceRoomId(menuRoom.id); setDeleteVoiceRoomWithChannels(false); setRoomContextMenu(null) }}><Trash2 size={15} />删除分组</button>
      </>}
    </div>}

    {removalDialog}
    {roomDialog && <DialogPanel overlayId="voice-room-dialog" title={roomDialog === 'create' ? '创建分组' : '编辑分组'} onClose={() => setRoomDialog(null)} width={500} className="voice-group-dialog" footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setRoomDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" onClick={saveRoom} disabled={!roomName.trim()}>{roomDialog === 'create' ? '创建分组' : '保存'}</button></>}>
      <VoiceNameField label="分组名称" value={roomName} onChange={setRoomName} />
    </DialogPanel>}
    {deleteVoiceRoomId && <ConfirmationDialog overlayId="delete-voice-group-dialog" title={`删除「${deletingVoiceRoom?.name ?? '分组'}」`} confirmLabel="确认删除" confirmDisabled={!canDeleteVoiceGroup} onCancel={() => setDeleteVoiceRoomId(null)} onConfirm={() => { const removed = logic.deleteVoiceRoom(deleteVoiceRoomId, deleteVoiceRoomWithChannels); setFeedback(removed ? deleteVoiceRoomWithChannels ? '分组及房间已删除，成员已移入其他房间。' : '分组已删除，房间已移至未分组。' : '其他房间没有足够的空位，无法删除。'); setDeleteVoiceRoomId(null) }}>
      <fieldset className="voice-delete-group-options" aria-label="删除范围"><label><input type="radio" name="voice-delete-group-scope" checked={!deleteVoiceRoomWithChannels} onChange={() => setDeleteVoiceRoomWithChannels(false)} /><span><strong>仅删除分组</strong><small>保留房间</small></span></label><label><input type="radio" name="voice-delete-group-scope" checked={deleteVoiceRoomWithChannels} onChange={() => setDeleteVoiceRoomWithChannels(true)} /><span><strong>删除分组及房间</strong><small>删除当前分组下的全部房间，房间内成员从被删除的房间内移出</small></span></label></fieldset>
      {!canDeleteVoiceGroup && <p className="social-dialog-copy">其他分组没有足够的空位，无法按当前选项删除。</p>}
    </ConfirmationDialog>}

    {memberContextMenu && <div ref={memberMenuRef} className="voice-channel-context-menu voice-member-context-menu" role="menu" aria-label={`${memberContextMenu.member.name}成员操作`} style={{ left: memberContextMenu.x, top: memberContextMenu.y }} onContextMenu={(event) => event.preventDefault()}>
      <div className="voice-member-context-menu__title"><AvatarMark initials={memberContextMenu.member.initials} size="sm" /><strong><UserNameWithLevel name={memberContextMenu.member.name} identityId={memberContextMenu.member.id} /></strong></div>
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id} onClick={() => { const onMic = memberContextMenu.member.micOn; logic.setVoiceMemberMic(memberContextMenu.member.id, !onMic, memberContextMenu.roomId, memberContextMenu.channelId); if (!onMic) setPendingMicRequests(current => current.filter(request => request.channelId !== memberContextMenu.channelId || request.member.id !== memberContextMenu.member.id)); setFeedback(onMic ? `已请「${memberContextMenu.member.name}」下麦。` : `已将「${memberContextMenu.member.name}」抱上麦。`); setMemberContextMenu(null) }}>{memberContextMenu.member.micOn ? <CircleArrowDown size={15} /> : <CircleArrowUp size={15} />}{memberContextMenu.member.micOn ? '请下麦' : '抱上麦'}</button>
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id} onClick={() => { openMemberAction('mute', memberContextMenu.member, memberContextMenu.channelId); setMemberContextMenu(null) }}><MicOff size={15} />{memberContextMenu.member.muted ? '解除静麦' : '静麦'}</button>
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id} onClick={() => { openMemberAction('remove', memberContextMenu.member, memberContextMenu.channelId); setMemberContextMenu(null) }}><X size={15} />移出房间</button>
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id} onClick={() => { openMemberAction('block', memberContextMenu.member, memberContextMenu.channelId); setMemberContextMenu(null) }}><Flag size={15} />拉黑</button>
      {isOwner && memberContextMenu.member.id !== currentSocialUser.id && <button type="button" role="menuitem" onClick={() => { openMemberAction('role', memberContextMenu.member, memberContextMenu.channelId); setMemberContextMenu(null) }}><Users size={15} />{memberContextMenu.member.role === 'admin' ? '撤销管理员' : '设为管理员'}</button>}
      <div className="voice-channel-context-separator" />
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id || !logic.voiceRooms.some((voiceRoom) => voiceRoom.channels.some((target) => voiceRoom.id !== memberContextMenu.roomId || target.id !== memberContextMenu.channelId))} onClick={openSingleMoveDialog}>移动至其他房间<ChevronRight size={14} /></button>
    </div>}

    {channelDialog && <DialogPanel overlayId="voice-channel-dialog" title={channelDialog.mode === 'create' ? '创建房间' : '编辑房间'} description={channelDialog.mode === 'create' && !channelDialogIsUngrouped ? `添加到「${channelDialogRoom?.name ?? ''}」` : undefined} onClose={() => setChannelDialog(null)} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setChannelDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" onClick={saveChannel} disabled={!channelDialogCanSave}>{channelDialog.mode === 'create' ? '创建房间' : '保存'}</button></>}>
      <div className="voice-channel-form">
        <VoiceNameField label="房间名称" value={channelName} onChange={setChannelName} required />
        <div className="social-form-field"><span>房间图片<span className="social-required-mark" aria-hidden="true">*</span></span><label className="voice-room-image-upload" aria-required={channelDialog.mode === 'create' ? 'true' : undefined}>{channelImageDataUrl ? <img src={channelImageDataUrl} alt="房间图片预览" /> : <ImagePlus size={20} />}<span>{channelImageDataUrl ? '更换图片' : '上传图片'}</span><input type="file" accept="image/*" aria-label="上传房间图片（必填）" onChange={(event) => { const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === 'string') setChannelImageDataUrl(reader.result) }; reader.readAsDataURL(file); input.value = '' }} /></label></div>
        <label className="social-form-field">人数上限<input type="number" min={1} max={channelCapacityLimit} value={channelCapacity} onChange={(event) => setChannelCapacity(event.target.value)} placeholder="控制进入房间的人数上限，置空表示不限制。" aria-label="人数上限，置空表示不限制" /></label>
        <label className="social-form-field voice-frequency-field">发言频控（秒）<input type="number" min={1} step={1} value={channelMessageFrequency} onChange={(event) => setChannelMessageFrequency(event.target.value)} placeholder="控制房间内连续发言的频率，置空表示不限制。" aria-label="发言频控秒数，置空表示不限制" /></label>
        <label className="social-form-field">麦序时长（秒）<input type="number" min={1} step={1} value={channelMicQueueDuration} onChange={(event) => setChannelMicQueueDuration(event.target.value)} placeholder="控制房间内麦序模式的发言时长，置空表示不限制。" aria-label="麦序时长秒数，置空表示不限制" /></label>
        <div className="voice-mic-approval"><span><strong>上麦申请</strong><small>设置房间内成员上麦是否需要房主/管理员同意。</small></span><button type="button" role="switch" aria-label="上麦申请" aria-checked={channelMicApproval} className={`group-settings-toggle${channelMicApproval ? ' is-on' : ''}`} onClick={() => setChannelMicApproval(current => !current)}><span /></button></div>
        <fieldset className="voice-privacy-choice"><legend>房间权限</legend><div className="voice-privacy-choice__options"><label><input type="radio" name="channelPrivacy" checked={channelPrivacy === '公开'} onChange={() => { setChannelPrivacy('公开'); setChannelPassword('') }} /><Globe2 size={17} /><span><strong>公开房间</strong></span></label><label><input type="radio" name="channelPrivacy" checked={channelPrivacy === '私密'} onChange={() => setChannelPrivacy('私密')} /><LockKeyhole size={17} /><span><strong>私密房间</strong><small>需设置4位数字密码</small></span></label></div></fieldset>
        {channelPrivacy === '私密' && <label className="social-form-field"><span>房间密码<span className="social-required-mark" aria-hidden="true">*</span></span><input type="text" inputMode="numeric" value={channelPassword} onChange={(event) => setChannelPassword(event.target.value.replace(/\D/g, '').slice(0, 4))} maxLength={4} pattern="[0-9]{4}" placeholder="请设置房间密码，4位数字" autoComplete="new-password" required aria-invalid={Boolean(channelPassword) && !/^\d{4}$/.test(channelPassword)} /></label>}
      </div>
    </DialogPanel>}

    {singleMoveDialog && <DialogPanel overlayId="voice-single-move-dialog" title={`移动「${singleMoveDialog.member.name}」`} onClose={() => setSingleMoveDialog(null)} width={560} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setSingleMoveDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" onClick={confirmSingleMove} disabled={!singleMoveCanConfirm}>确认移动</button></>}>
      <VoiceDestinationCascade groups={singleMoveTargetGroups} selectedGroupId={singleMoveTargetRoomId} selectedChannelId={singleMoveTargetChannelId} onSelectGroup={(id) => { setSingleMoveTargetRoomId(id); setSingleMoveTargetChannelId('') }} onSelectChannel={setSingleMoveTargetChannelId} getUnavailableReason={singleMoveUnavailableReason} />
    </DialogPanel>}

    {batchMoveDialog && batchMoveSourceChannel && <DialogPanel overlayId="voice-batch-move-dialog" title="批量移动成员" onClose={() => setBatchMoveDialog(null)} width={520} footer={batchMoveStep === 'members' ? <><button type="button" className="client-button client-button--secondary" onClick={() => setBatchMoveDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" disabled={!batchMoveMemberIds.length} onClick={() => setBatchMoveStep('room')}>下一步</button></> : <><button type="button" className="client-button client-button--secondary" onClick={() => setBatchMoveStep('members')}>上一步（已选{batchMoveMemberIds.length}人）</button><button type="button" className="client-button client-button--primary" onClick={confirmBatchMove} disabled={!batchMoveMemberIds.length || !batchMoveTarget || !batchMoveGroupFits || voiceSubchannelOpenSeats(batchMoveTarget) < batchMoveMemberIds.length}>确认移动（{batchMoveMemberIds.length}）</button></>}>
      <div className="voice-batch-move-form">
        <fieldset className="voice-batch-move-section" hidden={batchMoveStep !== 'members'}>
          <legend>选择成员（{batchMoveMemberIds.length}/{batchMoveSourceChannel.members.length}）</legend>
          <div className="voice-batch-move-search-row"><label className="voice-move-search"><Search size={15} /><input type="search" value={batchMoveMemberSearch} onChange={(event) => { setBatchMoveMemberSearch(event.target.value); setBatchMoveMemberPage(0) }} placeholder="搜索用户名称或 ID" aria-label="搜索用户名称或 ID" /></label>
          <div className="voice-batch-move-tools"><button type="button" className="client-text-button" onClick={() => setBatchMoveSelection([...new Set([...batchMoveMemberIds, ...batchMoveFilteredMembers.map((member) => member.id)])])}>全选</button><button type="button" className="client-text-button" onClick={() => { const filteredIds = new Set(batchMoveFilteredMembers.map((member) => member.id)); setBatchMoveSelection([...batchMoveMemberIds.filter((id) => !filteredIds.has(id)), ...batchMoveFilteredMembers.filter((member) => !batchMoveMemberIds.includes(member.id)).map((member) => member.id)]) }}>反选</button></div></div>
          <div className="voice-batch-move-members">{batchMovePageMembers.map((member) => <label className="voice-batch-move-member" key={member.id}><input type="checkbox" checked={batchMoveMemberIds.includes(member.id)} onChange={() => toggleBatchMoveMember(member.id)} /><AvatarMark initials={member.initials} size="sm" /><span><UserNameWithLevel name={member.name} identityId={member.id} /></span></label>)}</div>
          {!batchMoveFilteredMembers.length && <p className="voice-batch-move-empty">没有匹配的成员</p>}
          {batchMovePageCount > 1 && <nav className="voice-batch-move-pagination" aria-label="成员分页"><button type="button" className="client-button client-button--secondary" disabled={batchMoveMemberPage === 0} onClick={() => setBatchMoveMemberPage((page) => Math.max(0, page - 1))}>上一页</button><span>第 {batchMoveMemberPage + 1} / {batchMovePageCount} 页</span><button type="button" className="client-button client-button--secondary" disabled={batchMoveMemberPage >= batchMovePageCount - 1} onClick={() => setBatchMoveMemberPage((page) => Math.min(batchMovePageCount - 1, page + 1))}>下一页</button></nav>}
        </fieldset>
        <fieldset className="voice-batch-move-section" hidden={batchMoveStep !== 'room'}>
          <legend>选择目标房间</legend>
          <VoiceDestinationCascade groups={batchMoveTargetGroups} selectedGroupId={batchMoveTargetRoomId} selectedChannelId={batchMoveTargetChannelId} onSelectGroup={(id) => { setBatchMoveTargetRoomId(id); setBatchMoveTargetChannelId('') }} onSelectChannel={setBatchMoveTargetChannelId} getUnavailableReason={batchMoveUnavailableReason} />
          {!batchMoveTargetGroups.length && <p className="voice-batch-move-empty">没有可移动到的其他房间。</p>}
        </fieldset>
      </div>
    </DialogPanel>}

    {deleteChannelId && <ConfirmationDialog overlayId="delete-channel-dialog" title={`删除「${deletingChannel?.name ?? '房间'}」`} message="房间成员将返回其他房间。" confirmLabel="删除房间" confirmDisabled={!canDeleteChannel} onCancel={() => setDeleteChannelId(null)} onConfirm={() => { logic.deleteSubchannel(deleteChannelId); setDeleteChannelId(null) }}>{!canDeleteChannel && <p className="social-dialog-copy">其他房间剩余人数不足，无法删除。请先调整人数上限或移出成员。</p>}</ConfirmationDialog>}

    {memberAction?.type === 'block' && <ConfirmationDialog overlayId="voice-member-block-dialog" title="请选择拉黑范围" message={`确定拉黑「${memberAction.member.name}」吗？拉黑后会同步将TA移出房间。`} confirmLabel="确认拉黑" onCancel={() => setMemberAction(null)} onConfirm={confirmMemberAction}><VoiceScopeOptions value={scope} onChange={setScope} /></ConfirmationDialog>}
    {memberAction && memberAction.type !== 'block' && <ConfirmationDialog overlayId="voice-member-action-dialog" title={memberAction.type === 'role' ? memberAction.member.role === 'admin' ? '请选择撤销范围' : '请选择设置范围' : `确认${memberActionLabel}`} message={memberAction.type === 'remove' ? `确定将「${memberAction.member.name}」移出当前语音房吗？` : memberAction.type === 'role' ? memberAction.member.role === 'admin' ? `确定撤销「${memberAction.member.name}」的管理员身份吗？` : `确定将「${memberAction.member.name}」设为管理员吗？` : `确定${memberActionLabel}「${memberAction.member.name}」吗？`} confirmLabel={`确认${memberActionLabel}`} onCancel={() => setMemberAction(null)} onConfirm={confirmMemberAction}>{memberAction.type === 'role' && <VoiceScopeOptions value={scope} onChange={setScope} />}</ConfirmationDialog>}

    {clubSupportSelectionOpen && roomClub && <ClubSupportSelectionDialog onClose={() => setClubSupportSelectionOpen(false)} onConsult={onOpenClubSupport} />}
    {supportDialogOpen && <DialogPanel overlayId="voice-customer-support-queue" title="呼叫客服" description="为防止诈骗，平台已将用户信息隐藏，请勿脱离平台交易" onClose={() => setSupportDialogOpen(false)} width={500} footer={supportQueued ? <><button type="button" className="client-button client-button--secondary" onClick={() => setSupportQueued(false)}>取消呼叫</button><button type="button" className="client-button client-button--primary" onClick={() => setSupportDialogOpen(false)}>完成</button></> : <><button type="button" className="client-button client-button--secondary" onClick={() => setSupportDialogOpen(false)}>暂不呼叫</button><button type="button" className="client-button client-button--primary" onClick={() => setSupportQueued(true)}>确认呼叫</button></>}>
      <div className="support-queue-summary"><Headphones size={18} /><strong>{supportQueued ? `正在排队 · 第 ${initialSupportQueue.length + 1} 位` : `当前 ${initialSupportQueue.length} 人排队`}</strong>{!supportQueued && <span>预计排在第 {initialSupportQueue.length + 1} 位</span>}</div>
      <div className="support-queue-list" aria-label="客服排队列表">{initialSupportQueue.map((person, index) => <div className="support-queue-row" key={person.id}><AvatarMark initials={person.initials} size="sm" /><strong><UserNameWithLevel name={person.name} identityId={person.name} /></strong><span>第 {index + 1} 位</span></div>)}{supportQueued && <div className="support-queue-row is-self"><AvatarMark initials={currentSocialUser.initials} size="sm" /><strong><UserNameWithLevel name={`${currentSocialUser.name}（我）`} identityId={currentSocialUser.profileId} /></strong><span>第 {initialSupportQueue.length + 1} 位</span></div>}</div>
    </DialogPanel>}
    {inviteDialog && <DialogPanel overlayId="invite-friends-dialog" title="邀请进房" onClose={closeInviteDialog} width={500} className="voice-invite-dialog" footer={<div className="voice-invite-share"><p>分享此链接，好友点击即可加入你的房间</p><div className="voice-invite-share__controls"><input aria-label="分享链接" readOnly value={inviteLink.toString()} /><button type="button" className="client-button client-button--secondary" onClick={copyInviteLink}>复制</button></div><span role="status">{inviteCopyStatus}</span></div>}>
      <label className="social-search social-member-search voice-invite-search"><Search size={15} /><input type="search" aria-label="搜索好友" placeholder="搜索好友昵称或 ID" value={inviteSearch} onChange={(event) => setInviteSearch(event.target.value)} /></label>
      <div className="social-select-friends voice-invite-friends">{filteredInviteFriends.length ? filteredInviteFriends.map((friend) => <div className="social-select-friend voice-invite-friend" key={friend.id}><AvatarMark initials={friend.initials} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong></span><button type="button" className="client-button client-button--secondary client-button--small" disabled={invitees.includes(friend.id)} onClick={() => inviteFriend(friend.id)}>{invitees.includes(friend.id) ? '已邀请' : '邀请'}</button></div>) : <p className="social-dialog-copy voice-invite-empty">没有匹配的好友。</p>}</div>
    </DialogPanel>}

    {roomBlacklistOpen && <DialogPanel overlayId="voice-room-blacklist" title="房间黑名单" onClose={() => setRoomBlacklistOpen(false)} width={520} footer={<button type="button" className="client-button client-button--secondary" onClick={() => setRoomBlacklistOpen(false)}>关闭</button>}>
      <div className="voice-room-blacklist-list">{(channel ? channel.blockedMembers ?? [] : []).map((friend) => <div className="voice-room-blacklist-row" key={friend.id}><AvatarMark initials={friend.initials} size="sm" /><div><strong><UserNameWithLevel name={friend.name} identityId={friend.id} /></strong><small>ID：{socialFriends.find(item => item.id === friend.id)?.profileId ?? friend.id}</small></div><button type="button" className="client-button client-button--secondary" disabled={!canManage} onClick={() => { setScope('channel'); setRemoveBlockedMember({ channelId: channel!.id, friend }) }}>移除</button></div>)}{(!channel || !(channel.blockedMembers?.length)) && <div className="voice-room-blacklist-empty">当前房间暂无黑名单用户</div>}</div>
    </DialogPanel>}
    {removeBlockedMember && <ConfirmationDialog overlayId="voice-room-blacklist-remove" title="请选择取消拉黑范围" message={`确定将「${removeBlockedMember.friend.name}」从房间黑名单移除吗？`} confirmLabel="确认移除" onCancel={() => setRemoveBlockedMember(null)} onConfirm={() => { logic.updateVoiceMemberScope(removeBlockedMember.friend, 'unblock', scope, removeBlockedMember.channelId); setFeedback(`已将「${removeBlockedMember.friend.name}」移出房间黑名单。`); setRemoveBlockedMember(null) }}><VoiceScopeOptions value={scope} onChange={setScope} /></ConfirmationDialog>}
  </div>
}

export function ClubSupportSelectionDialog({ onClose, onConsult }: { onClose: () => void; onConsult: () => void }) {
  const [tab, setTab] = useState<'presale' | 'aftersale'>('presale')
  const [messageSentTo, setMessageSentTo] = useState<string | null>(null)
  const staffList = tab === 'presale' ? clubPresaleStaff : clubAftersaleStaff
  return <DialogPanel overlayId="club-support-selection" title="咨询客服" onClose={onClose} width={520} className="club-support-selection-dialog">
    <div className="club-support-tabs" role="tablist" aria-label="客服类型">
      <button type="button" role="tab" aria-selected={tab === 'presale'} className={tab === 'presale' ? 'is-active' : ''} onClick={() => setTab('presale')}>售前客服</button>
      <button type="button" role="tab" aria-selected={tab === 'aftersale'} className={tab === 'aftersale' ? 'is-active' : ''} onClick={() => setTab('aftersale')}>售后客服</button>
    </div>
    <div className="club-support-list" role="tabpanel" aria-label={tab === 'presale' ? '售前客服列表' : '售后客服列表'}>
        {staffList.map((staff) => <article className="club-support-staff" key={staff.id}>
        <AvatarMark initials={staff.initials} size="md" />
        <div className="club-support-staff__info"><strong>{staff.name}</strong><span>工作时间：{staff.hours}</span></div>
        {staff.available
          ? <GlassButton variant="primary" onClick={onConsult}>咨询</GlassButton>
          : <GlassButton disabled={messageSentTo === staff.id} onClick={() => setMessageSentTo(staff.id)}>{messageSentTo === staff.id ? '已留言' : '留言'}</GlassButton>}
      </article>)}
      {messageSentTo && <p className="club-support-message-status" role="status">已留言（仅演示）</p>}
    </div>
  </DialogPanel>
}

export function ClubSupportChatPanel({ sendMode, conversation, orders, onClose, onExpand, onSend, onSendOrder, onReview, onRecall, onOpenGift }: { sendMode: ChatSendMode; conversation?: NonNullable<SocialLogic['selectedConversation']>; orders: ClientOrder[]; onClose: () => void; onExpand: () => void; onSend: (kind: ChatMessageKind, content: string, duration?: number, replyTo?: SocialMessage['replyTo']) => void; onSendOrder: (order?: ClientOrder) => void; onReview: (messageId: string, rating: number, submitted: boolean) => void; onRecall: (messageId: string) => boolean; onOpenGift: (recipient: GiftRecipient, anchor: HTMLButtonElement) => void }) {
  const { draft, setDraft, inputRef, reedit } = useChatDraft()
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [replyTarget, setReplyTarget] = useState<SocialMessage | null>(null)
  const [contextMessage, setContextMessage] = useState<SocialMessage | null>(null)
  const [contextPoint, setContextPoint] = useState({ x: 0, y: 0 })
  const [reportTarget, setReportTarget] = useState<SocialMessage | null>(null)
  const [feedback, setFeedback] = useState('')
  const [playingMessage, setPlayingMessage] = useState<string | null>(null)
  const [voiceRecordingOpen, setVoiceRecordingOpen] = useState(false)
  const [orderDialogOpen, setOrderDialogOpen] = useState(false)
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const messagesRef = useRef<HTMLDivElement>(null)
  useKeepChatAtBottom(messagesRef, Boolean(conversation))
  const draggablePanelRef = useRef<HTMLElement>(null)
  const dragStartRef = useRef<{ pointerId: number; pointerX: number; pointerY: number; rect: DOMRect; bounds: DOMRect; scaleX: number; scaleY: number; x: number; y: number } | null>(null)
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 })
  useEffect(() => { if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight }, [conversation?.messages.length])
  if (!conversation) return null
  const memberId = conversation.members[0]
  const friend = socialFriends.find((item) => item.id === memberId)
  const companion = companions.find((item) => item.id === (friend?.companionId ?? memberId))
  const userTags = friend?.tags ?? companion?.tags ?? []
  const submit = () => {
    if (!draft.trim()) return
    onSend('text', draft.trim(), undefined, replyTarget ? replySnapshot(replyTarget) : undefined)
    setDraft('')
    setReplyTarget(null)
  }
  const handleEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => handleChatEnter(event, sendMode, submit)
  const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('button, input, textarea, a, select, [data-no-drag]')) return
    const panel = draggablePanelRef.current
    const bounds = panel?.closest<HTMLElement>('.game-companion-client') ?? panel?.parentElement
    if (!panel || !bounds) return
    const boundsRect = bounds.getBoundingClientRect()
    const rect = panel.getBoundingClientRect()
    const scaleX = bounds.offsetWidth ? boundsRect.width / bounds.offsetWidth : 1
    const scaleY = bounds.offsetHeight ? boundsRect.height / bounds.offsetHeight : 1
    dragStartRef.current = { pointerId: event.pointerId, pointerX: event.clientX, pointerY: event.clientY, rect, bounds: boundsRect, scaleX: scaleX || 1, scaleY: scaleY || 1, ...dragPosition }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }
  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const start = dragStartRef.current
    if (!start || start.pointerId !== event.pointerId) return
    const left = Math.min(Math.max(start.rect.left + event.clientX - start.pointerX, start.bounds.left), start.bounds.right - start.rect.width)
    const top = Math.min(Math.max(start.rect.top + event.clientY - start.pointerY, start.bounds.top), start.bounds.bottom - start.rect.height)
    setDragPosition({ x: start.x + (left - start.rect.left) / start.scaleX, y: start.y + (top - start.rect.top) / start.scaleY })
  }
  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (dragStartRef.current?.pointerId !== event.pointerId) return
    dragStartRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  return <section ref={draggablePanelRef} className="club-support-chat" style={{ transform: `translate3d(${dragPosition.x}px, ${dragPosition.y}px, 0)` }} aria-label={`${conversation.title}聊天窗口`} role="region">
    <header className="chat-panel__header is-draggable" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}><div className="chat-panel__identity"><span className="social-avatar-wrap"><AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} identityId={memberId} size="md" />{(friend?.online ?? (companion ? companion.onlineStatus === '在线' : conversation.status === '在线')) && <i className="is-online" aria-label="在线" />}</span><div><div className="chat-panel__titleline"><h2><UserNameWithLevel name={conversation.title} supportLabel={conversation.label === '客服'} identityId={friend?.profileId ?? companion?.id ?? memberId ?? conversation.id} /></h2>{(conversation.status || companion) && conversation.status !== '在线' && <span className="chat-companion-status" data-person-status={conversation.status ?? companion?.status} aria-label="状态">{conversation.status ?? companion?.status}</span>}{conversation.label && conversation.label !== '客服' && <span className={`conversation-group-tag${conversation.label === '客服' ? ' conversation-group-tag--support' : ''}`}>{conversation.label}</span>}</div>{userTags.length > 0 && <div className="chat-user-tags" aria-label="用户标签">{userTags.slice(0, 3).map(tag => <span key={tag}>{tag}</span>)}</div>}</div></div><div className="chat-panel__window-actions"><button type="button" className="windows-icon-button" onClick={onExpand} aria-label="在消息中打开聊天" title="在消息中打开"><Maximize2 size={16} /></button><button type="button" className="windows-icon-button" onClick={onClose} aria-label={`关闭与${conversation.title}的聊天`}><X size={17} /></button></div></header>
    <div className="chat-message-list" ref={messagesRef} aria-live="polite"><div className="chat-bottom-spacer" aria-hidden="true" />{conversation.messages.map((message, index) => <div className="chat-message-group" key={message.id}>
      {shouldShowChatTimestamp(message, conversation.messages[index - 1]) && <time className="social-message__time social-message__time--grouped">{formatChatMessageTime(message.time)}</time>}
      <ChatMessage onReedit={reedit} message={message} selfId={conversation.self?.id} identityMode="direct" showInlineTime={false} onReviewChange={(rating, submitted) => onReview(message.id, rating, submitted)} playing={playingMessage === message.id} onTogglePlay={() => setPlayingMessage(playingMessage === message.id ? null : message.id)} onContextMenu={(event) => openMessageMenu(event, message, setContextMessage, setContextPoint)} />
    </div>)}</div>
    <div className="chat-composer">
      {conversation.supportAction && <div className="chat-support-actions"><button type="button" className={`client-button client-button--secondary client-button--small${conversation.supportAction === 'order' ? ' chat-support-actions__order' : ''}`} onClick={() => { if (conversation.supportAction === 'order') { setSelectedOrderId(''); setOrderDialogOpen(true) } else onSendOrder() }}>{conversation.supportAction === 'order' ? <ReceiptText size={15} /> : <Star size={15} />}{conversation.supportAction === 'order' ? '发送订单' : '评价'}</button></div>}
      {replyTarget && <ReplyPreview message={replyTarget} onCancel={() => setReplyTarget(null)} />}
      {voiceRecordingOpen && <VoiceRecordingPanel onCancel={() => setVoiceRecordingOpen(false)} onSendVoice={(duration) => { onSend('voice', '语音消息', duration, replyTarget ? replySnapshot(replyTarget) : undefined); setReplyTarget(null); setVoiceRecordingOpen(false) }} onTranscribe={() => { setDraft((value) => `${value}${value ? '\n' : ''}这是一段语音转文字示例。`); setVoiceRecordingOpen(false) }} />}
      {emojiOpen && <div className="emoji-picker" role="group" aria-label="选择表情">{['😀', '😊', '😂', '👍', '🎮', '🎉', '❤️', '🙌'].map((emoji) => <button type="button" key={emoji} onClick={() => { onSend('emoji', emoji); setEmojiOpen(false) }} aria-label={`发送${emoji}`}>{emoji}</button>)}</div>}
      <textarea ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={handleEnter} placeholder={`发送消息给 ${conversation.title}…`} aria-label={`发送给${conversation.title}的消息内容`} />
      <div className="chat-composer__toolbar"><div className="chat-composer__tools"><button type="button" className="windows-icon-button" aria-label="表情" aria-expanded={emojiOpen} onClick={() => { setEmojiOpen((value) => !value) }}><span className="chat-tool-icon--grayscale"><Smile size={18} /></span><img className="chat-tool-icon--high-fidelity" src={chatEmojiIcon} alt="" /></button><button type="button" className="windows-icon-button" aria-label="发送示例图片" title="发送示例图片" onClick={() => onSend('image', '战绩截图 · 示例图片')}><span className="chat-tool-icon--grayscale"><ImagePlus size={18} /></span><img className="chat-tool-icon--high-fidelity" src={chatImageIcon} alt="" /></button><button type="button" className="windows-icon-button" aria-label="录制语音" title="录制语音" aria-expanded={voiceRecordingOpen} onClick={() => { setEmojiOpen(false); setVoiceRecordingOpen(true) }}><span className="chat-tool-icon--grayscale"><Mic size={18} /></span><img className="chat-tool-icon--high-fidelity" src={chatVoiceIcon} alt="" /></button><button type="button" className="windows-icon-button" aria-label="送礼" title="送礼" onClick={(event) => onOpenGift({ id: memberId ?? conversation.id, name: conversation.title, initials: conversation.initials, profileId: friend?.profileId ?? companion?.id }, event.currentTarget)}><span className="chat-tool-icon--grayscale"><Gift size={17} /></span><img className="chat-tool-icon--high-fidelity" src={chatGiftIcon} alt="" /></button></div><button type="button" className="client-button client-button--primary chat-send-button" onClick={submit} disabled={!draft.trim()}><Send size={15} />发送</button></div>
      {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
    </div>
    {contextMessage && <MessageContextMenu point={contextPoint} canRecall={contextMessage.senderId === (conversation.self?.id ?? currentSocialUser.id)} canReport={contextMessage.senderId !== (conversation.self?.id ?? currentSocialUser.id)} onClose={() => setContextMessage(null)} onReply={() => { setReplyTarget(contextMessage); setContextMessage(null) }} onCopy={() => copyMessage(contextMessage, setFeedback, () => setContextMessage(null))} onRecall={() => { onRecall(contextMessage.id); setContextMessage(null) }} onReport={() => { setReportTarget(contextMessage); setContextMessage(null) }} />}
    {reportTarget && <UserReportDialog overlayId="report-floating-chat-message" onClose={() => setReportTarget(null)} onSubmit={() => { setFeedback('举报已提交（仅演示）'); setReportTarget(null) }} />}
    {orderDialogOpen && <DialogPanel overlayId="send-club-support-order" title="选择订单" width={460} className="chat-order-dialog" onClose={() => setOrderDialogOpen(false)} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setOrderDialogOpen(false)}>取消</button><button type="button" className="client-button client-button--primary" disabled={!orders.some((order) => order.id === selectedOrderId)} onClick={() => { const order = orders.find((item) => item.id === selectedOrderId); if (order) { onSendOrder(order); setOrderDialogOpen(false) } }}>发送订单</button></>}><ChatOrderPicker orders={orders} selectedOrderId={selectedOrderId} onSelect={setSelectedOrderId} radioName="club-support-order" /></DialogPanel>}
  </section>
}

function RoomChatPanel({ sendMode, messages, onSend, onRecallMessage, collapsed = false, onToggleCollapsed, onOpenProfile, onAvatarContextMenu, onOpenGift, members = [], userPerspective = false }: { sendMode: ChatSendMode; messages: SocialMessage[]; onRecallMessage: (messageId: string) => boolean; onSend: (kind: ChatMessageKind, content: string, duration?: number, replyTo?: SocialMessage['replyTo']) => boolean; collapsed?: boolean; onToggleCollapsed?: () => void; onOpenProfile?: (memberId: string) => void; onAvatarContextMenu?: (event: ReactMouseEvent, member: VoiceMember) => void; onOpenGift: (anchor: HTMLButtonElement) => void; members?: VoiceMember[]; userPerspective?: boolean }) {
  const { draft, setDraft, inputRef, reedit } = useChatDraft()
  const [chatWidth, setChatWidth] = useState<number | null>(null)
  const panelRef = useRef<HTMLElement>(null)
  const resizeState = useRef<{ pointerId: number; startX: number; startWidth: number; scale: number; minWidth: number; maxWidth: number } | null>(null)
  const resizeChat = (event: ReactPointerEvent<HTMLDivElement>) => {
    const panel = panelRef.current
    const stage = panel?.parentElement?.querySelector<HTMLElement>('.voice-stage')
    if (!panel || !stage || event.button !== 0) return
    event.preventDefault()
    const handle = event.currentTarget
    handle.setPointerCapture(event.pointerId)
    const scale = panel.getBoundingClientRect().width / panel.offsetWidth
    const startX = event.clientX
    const startWidth = panel.offsetWidth
    const minWidth = parseFloat(getComputedStyle(panel).getPropertyValue('--client-profile-drawer-width')) || 400
    const maxWidth = Math.max(minWidth, startWidth + stage.offsetWidth - 420)
    resizeState.current = { pointerId: event.pointerId, startX, startWidth, scale, minWidth, maxWidth }
  }
  const moveChatResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = resizeState.current
    if (!drag || drag.pointerId !== event.pointerId) return
    if (event.pointerType === 'mouse' && !(event.buttons & 1)) { resizeState.current = null; return }
    setChatWidth(Math.max(drag.minWidth, Math.min(drag.maxWidth, drag.startWidth + (drag.startX - event.clientX) / drag.scale)))
  }
  const endChatResize = () => { resizeState.current = null }
  const messagesRef = useRef<HTMLDivElement>(null)
  useKeepChatAtBottom(messagesRef, !collapsed)
  const latestMessageId = messages.at(-1)?.id
  useEffect(() => {
    const list = messagesRef.current
    if (list && !collapsed) list.scrollTop = list.scrollHeight
  }, [latestMessageId, collapsed])
  const [playingMessage, setPlayingMessage] = useState<string | null>(null)
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [replyTarget, setReplyTarget] = useState<SocialMessage | null>(null)
  const [contextMessage, setContextMessage] = useState<SocialMessage | null>(null)
  const [contextPoint, setContextPoint] = useState({ x: 0, y: 0 })
  const [reportTarget, setReportTarget] = useState<SocialMessage | null>(null)
  const [feedback, setFeedback] = useState('')
  const submitMessage = (kind: ChatMessageKind, content: string, duration?: number, replyTo?: SocialMessage['replyTo']) => {
    const sent = onSend(kind, content, duration, replyTo)
    setFeedback(sent ? '' : '手速太快了～让消息飞一会儿，稍等继续')
    return sent
  }
  const send = () => { if (draft.trim() && submitMessage('text', draft.trim(), undefined, replyTarget ? replySnapshot(replyTarget) : undefined)) { setDraft(''); setReplyTarget(null) } }
  const enter = (event: KeyboardEvent<HTMLTextAreaElement>) => handleChatEnter(event, sendMode, send)
  return <section ref={panelRef} className={`room-chat-panel${collapsed ? ' is-collapsed' : ''}`} style={!collapsed && chatWidth !== null ? { width: chatWidth, flexBasis: chatWidth } : undefined} aria-label="房间聊天">
    {!collapsed && <div className="room-chat-resize" role="separator" aria-label="调整聊天区域宽度" aria-orientation="vertical" onPointerDown={resizeChat} onPointerMove={moveChatResize} onPointerUp={endChatResize} onPointerCancel={endChatResize} onLostPointerCapture={endChatResize} />}
    <header><div><h2><MessageCircle size={16} />房间聊天</h2></div><button type="button" className="windows-icon-button" onClick={onToggleCollapsed} aria-label={collapsed ? "展开聊天面板" : "折叠聊天面板"} title={collapsed ? "展开聊天面板" : "折叠聊天面板"}>{collapsed ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}</button></header>
    <div className="room-chat-panel__announcement" role="note">官方倡导绿色互动，请勿发布违法、低俗、暴力、广告等内容，禁止违规交易，违规者将被封禁帐号。</div>
    <div className="room-chat-panel__messages" ref={messagesRef}><div className="chat-bottom-spacer" aria-hidden="true" />{messages.map((message) => {
      if (message.systemNotice) {
        const selfPosition = message.content.startsWith('你 给 ') ? 0 : message.content.indexOf(' 给 你 赠送了 ') + 3
        const highlightSelf = selfPosition > 2 || message.content.startsWith('你 给 ')
        return <div className="room-chat-system-notice" role="status" key={message.id}>{highlightSelf ? <>{message.content.slice(0, selfPosition)}<strong>你</strong>{message.content.slice(selfPosition + 1)}</> : message.content}</div>
      }
      const member = members.find((item) => item.id === message.senderId) ?? (message.senderId === currentSocialUser.id ? { ...currentSocialUser, role: 'member' as const, micOn: false, muted: false } : socialFriends.find((friend) => friend.id === message.senderId) ? { ...socialFriends.find((friend) => friend.id === message.senderId)!, role: 'member' as const, micOn: false, muted: false } : undefined)
      return <div key={message.id} data-chat-message-id={message.id}><ChatMessage onReedit={reedit} message={message} selfId={currentSocialUser.id} playing={playingMessage === message.id} onTogglePlay={() => setPlayingMessage(playingMessage === message.id ? null : message.id)} onAvatarClick={() => onOpenProfile?.(message.senderId)} onAvatarContextMenu={member && member.id !== currentSocialUser.id ? (event) => onAvatarContextMenu?.(event, member) : undefined} onContextMenu={(event) => openMessageMenu(event, message, setContextMessage, setContextPoint)} /></div>
    })}</div>
    <MentionJump messages={messages} selfId={currentSocialUser.id} selfName={currentSocialUser.name} listRef={messagesRef} />
    <div className={`room-chat-composer${userPerspective ? ' room-chat-composer--user' : ''}`}>{replyTarget && <ReplyPreview message={replyTarget} onCancel={() => setReplyTarget(null)} />}{feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}{emojiOpen && <div className="emoji-picker emoji-picker--library room-emoji-picker" role="group" aria-label="选择表情">{emojiAssets.map((emoji) => <button type="button" key={emoji.id} onClick={() => { if (submitMessage('emoji', emoji.id)) setEmojiOpen(false) }} aria-label={`发送${emojiLabel(emoji.id)}`} title={emojiLabel(emoji.id)}><img src={emoji.url} alt="" /></button>)}</div>}<MentionComposer inputRef={inputRef} value={draft} onChange={setDraft} onKeyDown={enter} members={members} placeholder="发送房间消息…" label="房间消息内容" /><div className="room-chat-composer__tools"><button type="button" className="windows-icon-button" aria-label="表情" aria-expanded={emojiOpen} onClick={() => { setEmojiOpen((value) => !value) }}><span className="chat-tool-icon--grayscale"><Smile size={16} /></span><img className="chat-tool-icon--high-fidelity" src={chatEmojiIcon} alt="" /></button><button type="button" className="windows-icon-button" aria-label="发送示例图片" title="发送示例图片" onClick={() => submitMessage('image', '房间图片 · 示例图片')}><span className="chat-tool-icon--grayscale"><ImagePlus size={16} /></span><img className="chat-tool-icon--high-fidelity" src={chatImageIcon} alt="" /></button><button type="button" className="windows-icon-button" aria-label="送礼" title="送礼" onClick={(event) => onOpenGift(event.currentTarget)}><span className="chat-tool-icon--grayscale"><Gift size={16} /></span><img className="chat-tool-icon--high-fidelity" src={chatGiftIcon} alt="" /></button><button type="button" className="room-chat-send" aria-label="发送消息" onClick={send} disabled={!draft.trim()}><Send size={16} /></button></div></div>
    {contextMessage && <MessageContextMenu point={contextPoint} canRecall={contextMessage.senderId === currentSocialUser.id} canReport={contextMessage.senderId !== currentSocialUser.id} onClose={() => setContextMessage(null)} onReply={() => { setReplyTarget(contextMessage); setContextMessage(null) }} onCopy={() => copyMessage(contextMessage, setFeedback, () => setContextMessage(null))} onRecall={() => { onRecallMessage(contextMessage.id); setContextMessage(null) }} onReport={() => { setReportTarget(contextMessage); setContextMessage(null) }} />}
    {reportTarget && <UserReportDialog overlayId="report-room-message" onClose={() => setReportTarget(null)} onSubmit={() => { setFeedback('举报已提交（仅演示）'); setReportTarget(null) }} />}
  </section>
}

export function ChatMessage({ message, onReedit, selfId = currentSocialUser.id, identityMode = 'all', showInlineTime = true, onReviewChange, playing, onTogglePlay, onAvatarClick, onAvatarContextMenu, onOpenVoiceRoom, onContextMenu }: { message: SocialMessage; onReedit?: (content: string) => void; selfId?: string; identityMode?: 'all' | 'direct' | 'group'; showInlineTime?: boolean; onReviewChange?: (rating: number, submitted: boolean) => void; playing: boolean; onTogglePlay: () => void; onAvatarClick?: () => void; onAvatarContextMenu?: (event: ReactMouseEvent<HTMLButtonElement>) => void; onOpenVoiceRoom?: (roomId: string, channelId: string) => void; onContextMenu?: (event: ReactMouseEvent<HTMLElement>) => void }) {
  const isSelf = message.senderId === selfId
  if (message.recalled) {
    const sender = isSelf ? '你' : identityMode === 'direct' ? '对方' : message.senderName
    return <div className="chat-recall-notice" role="status">
      {sender}撤回了一条消息
      {isSelf && message.kind === 'text' && onReedit && <> <button type="button" onClick={() => onReedit(message.content)}>重新编辑</button></>}
    </div>
  }
  const showIdentity = identityMode === 'all' || (identityMode === 'group' && !isSelf)
  const decoration = message.kind === 'text' ? getMessageDecoration(message.senderId) : undefined
  return <article className={`social-message${isSelf ? ' is-self' : ''}`} onContextMenu={onContextMenu}>
    <button type="button" className="social-message__avatar"
      onClick={onAvatarClick} disabled={!onAvatarClick} aria-label={`查看${message.senderName}资料`}
      onContextMenu={(event) => {
        if (!onAvatarContextMenu) return
        event.preventDefault()
        event.stopPropagation()
        onAvatarContextMenu(event)
      }}>
      <AvatarMark initials={message.initials} identityId={message.senderId} size="sm" isDemoUser={message.senderId === currentSocialUser.id} />
    </button>
    <div className="social-message__body">{(showIdentity || showInlineTime) && <div className="social-message__meta">{showIdentity && <strong><UserNameWithLevel name={message.senderName} identityId={message.senderId} /></strong>}{showInlineTime && <time>{message.time}</time>}</div>}
      {message.replyTo && <div className="social-message__reply"><strong>回复 <UserNameWithLevel name={message.replyTo.senderName} identityId={message.replyTo.senderName} /></strong><span>{message.replyTo.kind === 'image' ? '[图片]' : message.replyTo.kind === 'voice' ? '[语音消息]' : message.replyTo.content}</span></div>}
      {message.kind === 'companion-share' && message.companionShare && <a className="social-message-card companion-share-message" href={`#page=talents&club=${message.companionShare.clubId}&companion=${message.companionShare.id}`} aria-label={`查看${message.companionShare.name}陪玩详情`}><header><AvatarMark initials={message.companionShare.initials} identityId={message.companionShare.id} size="sm" /><strong><UserNameWithLevel name={message.companionShare.name} identityId={message.companionShare.id} /></strong><GenderAgeBadge className="companion-share-message__facts" gender={message.companionShare.gender} age={message.companionShare.age} /></header></a>}
      {message.kind === 'room-share' && message.roomShare && <div className="social-message-card voice-room-share-message" aria-label="房间分享"><header><AvatarMark initials={message.roomShare.avatarInitials} imageUrl={message.roomShare.avatarDataUrl} size="sm" /><div className="voice-room-share-message__identity"><strong>{message.roomShare.name}</strong><span>ID：{message.roomShare.channelId}</span></div><button type="button" className="client-button client-button--secondary client-button--small" onClick={() => onOpenVoiceRoom?.(message.roomShare!.roomId, message.roomShare!.channelId)} disabled={!onOpenVoiceRoom}>进入房间</button></header></div>}
      {message.kind === 'order' && message.order && <div className="social-message-card order-share-card" aria-label="订单消息"><div className="order-share-card__grayscale"><header><ReceiptText size={17} /><strong>订单信息</strong><span>{message.order.status}</span></header><div className="social-message-card__content"><strong>{message.order.service}</strong><p>{message.order.companion} · {message.order.duration}</p><b>{message.order.amount} 金豆</b></div><footer>订单号 {message.order.id}</footer></div><div className="order-share-card__high-fidelity"><div className="order-share-card__header"><AvatarMark initials={message.order.companion.slice(0, 1)} size="sm" /><UserNameWithLevel name={message.order.companion} identityId={message.order.companion} /><span>{message.order.status}</span></div><div className="order-share-card__service"><div className="order-share-card__game" aria-hidden="true">{message.order.service.split(' · ')[0].slice(0, 2)}</div><div><strong>{message.order.service}</strong><small>{message.order.duration.includes('局') ? '按局' : '按小时'}</small></div></div><div className="order-share-card__facts"><span>服务时长</span><span>{message.order.duration}</span><span>实付</span><span><strong>{message.order.amount}</strong> 金豆</span><span>订单号</span><OrderNumberCopy orderId={message.order.id} /></div></div></div>}
      {message.kind === 'support-review' && message.review && <div className={`social-message-card support-review-card${message.review.submitted ? " is-submitted" : ""}`} aria-label="客服评价消息"><header><Star size={17} /><strong>客服评价</strong>{message.review.submitted && <span>已评价</span>}</header><div className="social-message-card__content"><strong>{message.review.support}</strong><div className="social-message-card__stars" role="group" aria-label="客服评分">{Array.from({ length: 5 }, (_, index) => <button type="button" key={index} disabled={message.review!.submitted || !onReviewChange} aria-label={`${index + 1} 星`} aria-pressed={index < message.review!.rating} onClick={() => onReviewChange?.(index + 1, false)}><Star size={22} fill={index < message.review!.rating ? 'currentColor' : 'none'} /></button>)}{message.review.rating > 0 && <span>{message.review.rating} 分</span>}</div>{message.review.submitted ? <p role="status">评价完成，感谢您的反馈</p> : message.review.rating > 0 && <button type="button" className="client-button client-button--primary" onClick={() => onReviewChange?.(message.review!.rating, true)}>确认评价</button>}</div></div>}
      {message.kind === 'text' && <div className="social-message__text-row">
        <p className="social-message__text" data-bubble={decoration?.bubble}>
          <MentionText message={message} selfId={selfId} />
        </p>
        {decoration?.tail && <span className="social-message__tail" data-tail={decoration.tail} aria-hidden="true" />}
      </div>}
      {message.kind === 'gift' && message.gift && <div className="social-message__gift" role="group" aria-label={`${message.gift.name}，${message.gift.quantity} 个`}>
        <GiftArtwork giftId={message.gift.id} size={26} />
        <span>{message.gift.name}</span>
        <span className="social-message__gift-count">×{message.gift.quantity}</span>
      </div>}
      {message.kind === 'emoji' && <p className="social-message__emoji" aria-label="表情消息">{emojiAssetById.has(message.content) ? <img src={emojiAssetById.get(message.content)} alt={emojiLabel(message.content)} /> : message.content}</p>}
      {message.kind === 'image' && <div className="social-message__image"><ImagePlus size={20} /><span>{message.content}</span></div>}
      {message.kind === 'voice' && <button type="button" className="social-message__voice" onClick={onTogglePlay} aria-pressed={playing} aria-label={`${playing ? '暂停' : '播放'}语音消息`}><span>{playing ? <VolumeX size={16} /> : <Play size={15} />}</span><i className={playing ? 'is-playing' : ''} /><b>{message.duration ?? 5}″</b>{playing ? <Pause className="social-message__voice-symbol" size={17} aria-hidden="true" /> : <Volume2 className="social-message__voice-symbol" size={17} aria-hidden="true" />}<small>{playing ? '播放中' : '语音消息'}</small></button>}
    </div>
  </article>
}

function shouldShowChatTimestamp(message: SocialMessage, previous?: SocialMessage) {
  if (!previous) return true
  const current = parseChatMessageTime(message.time)
  const prior = parseChatMessageTime(previous.time)
  if (!current || !prior || current.day !== prior.day) return true
  return current.minutes - prior.minutes >= 5
}

function parseChatMessageTime(value: string) {
  const localizedDate = value.match(/^(\d{1,2})月(\d{1,2})日\s+(\d{1,2}):(\d{2})$/)
  const fullDate = value.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})$/)
  const relativeDate = value.match(/^(昨天)?\s*(\d{1,2}):(\d{2})$/)
  if (localizedDate) {
    const [, month, day, hour, minute] = localizedDate
    return { day: `${new Date().getFullYear()}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`, minutes: Number(hour) * 60 + Number(minute) }
  }
  if (fullDate) {
    const [, year, month, day, hour, minute] = fullDate
    return { day: `${year}-${month}-${day}`, minutes: Number(hour) * 60 + Number(minute) }
  }
  if (relativeDate) {
    const [, yesterday, hour, minute] = relativeDate
    const today = new Date()
    const date = yesterday ? new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1) : today
    return { day: date.toDateString(), minutes: Number(hour) * 60 + Number(minute) }
  }
  if (value === '昨天') return { day: 'yesterday', minutes: 0 }
  return null
}

function formatChatMessageTime(value: string) {
  const now = new Date()
  const localizedDate = value.match(/^(\d{1,2})月(\d{1,2})日\s+(\d{1,2}):(\d{2})$/)
  if (localizedDate) return `${localizedDate[1]}月${localizedDate[2]}日 ${localizedDate[3].padStart(2, '0')}:${localizedDate[4]}`
  const yesterdayMatch = value.match(/^昨天\s+(\d{1,2}):(\d{2})$/)
  if (yesterdayMatch) return `昨天 ${yesterdayMatch[1].padStart(2, '0')}:${yesterdayMatch[2]}`
  const match = value.match(/^(?:(\d{4})-(\d{2})-(\d{2})\s+)?(\d{1,2}):(\d{2})$/)
  if (match) {
    const [, year, month, day, hour, minute] = match
    const date = year ? new Date(Number(year), Number(month) - 1, Number(day)) : new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const isToday = date.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate()).toDateString()
    const isYesterday = date.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString()
    const time = `${hour.padStart(2, '0')}:${minute}`
    if (isToday) return time
    if (isYesterday) return `昨天 ${time}`
    return `${month}-${day} ${time}`
  }
  if (value === '昨天') return value
  if (value === '现在') return now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
  return value
}

function openMessageMenu(event: ReactMouseEvent<HTMLElement>, message: SocialMessage, setMessage: (message: SocialMessage | null) => void, setPoint: (point: { x: number; y: number }) => void) {
  event.preventDefault()
  setPoint(getMessageMenuPoint(event))
  setMessage(message)
}

function getMessageMenuPoint(event: ReactMouseEvent<HTMLElement>, menuWidth = 176, menuHeight = 174) {
  let fixedContainer: HTMLElement | null = event.currentTarget
  while (fixedContainer) {
    const style = window.getComputedStyle(fixedContainer)
    if (style.transform !== 'none' || style.perspective !== 'none' || style.filter !== 'none' || style.contain.includes('paint')) break
    fixedContainer = fixedContainer.parentElement
  }
  const bounds = fixedContainer?.getBoundingClientRect()
  const scaleX = bounds && fixedContainer ? bounds.width / fixedContainer.offsetWidth || 1 : 1
  const scaleY = bounds && fixedContainer ? bounds.height / fixedContainer.offsetHeight || 1 : 1
  const localX = bounds ? (event.clientX - bounds.left) / scaleX : event.clientX
  const localY = bounds ? (event.clientY - bounds.top) / scaleY : event.clientY
  const width = fixedContainer?.offsetWidth ?? window.innerWidth
  const height = fixedContainer?.offsetHeight ?? window.innerHeight
  return { x: Math.max(8, Math.min(localX, width - menuWidth)), y: Math.max(8, Math.min(localY, height - menuHeight)) }
}

function replySnapshot(message: SocialMessage): NonNullable<SocialMessage['replyTo']> {
  return { senderName: message.senderName, content: message.content, kind: message.kind }
}

async function copyMessage(message: SocialMessage, setFeedback: (value: string) => void, close: () => void) {
  try {
    await navigator.clipboard.writeText(message.content)
    setFeedback('消息内容已复制')
  } catch {
    setFeedback('当前环境无法访问剪贴板')
  }
  close()
}

function ReplyPreview({ message, onCancel }: { message: SocialMessage; onCancel: () => void }) {
  const preview = messagePreview(message)
  return <div className="message-reply-preview"><div><span>回复：{preview}</span></div><button type="button" aria-label="取消回复" onClick={onCancel}><X size={15} /></button></div>
}

function MessageContextMenu({ point, canRecall = false, canReport = true, onClose, onReply, onCopy, onRecall, onReport }: { point: { x: number; y: number }; canRecall?: boolean; canReport?: boolean; onClose: () => void; onReply: () => void; onCopy: () => void; onRecall?: () => void; onReport: () => void }) {
  return <><button type="button" className="message-context-backdrop" aria-label="关闭消息菜单" onClick={onClose} /><div className="message-context-menu" role="menu" style={{ left: point.x, top: point.y }} onContextMenu={(event) => event.preventDefault()}>
    <button type="button" role="menuitem" onClick={onReply}><Reply size={15} />回复</button>
    <button type="button" role="menuitem" onClick={onCopy}><Clipboard size={15} />复制</button>
    {canRecall && onRecall && <button type="button" role="menuitem" onClick={onRecall}><Undo2 size={15} />撤回</button>}
    {canReport && <><span className="message-context-menu__divider" /><button type="button" role="menuitem" className="is-danger" onClick={onReport}><Flag size={15} />举报</button></>}
  </div></>
}

function ConversationContextMenu({ conversation, point, onClose, onAction }: { conversation: NonNullable<SocialLogic['selectedConversation']>; point: { x: number; y: number }; onClose: () => void; onAction: (action: ConversationActionType) => void }) {
  return <><button type="button" className="message-context-backdrop" aria-label="关闭会话菜单" onClick={onClose} /><div className="message-context-menu conversation-context-menu" role="menu" aria-label={`${conversation.title}会话操作`} style={{ left: point.x, top: point.y }} onContextMenu={(event) => event.preventDefault()}>
    <button type="button" role="menuitem" onClick={() => onAction('pin')}><Pin size={15} />{conversation.pinned ? '取消置顶' : '置顶'}</button>
    <button type="button" role="menuitem" onClick={() => onAction('mute')}><BellOff size={15} />{conversation.muted ? '关闭免打扰' : '消息免打扰'}</button>
    <button type="button" role="menuitem" onClick={() => onAction('read')}><CheckCheck size={15} />标为已读</button>
    <span className="message-context-menu__divider" />
    <button type="button" role="menuitem" onClick={() => onAction('clear')}><Eraser size={15} />清空消息</button>
    <button type="button" role="menuitem" className="is-danger" onClick={() => onAction('delete')}><Trash2 size={15} />删除聊天</button>
  </div></>
}

function messagePreview(message: SocialMessage) {
  if (message.recalled) return '消息已撤回'
  if (message.kind === 'image') return '[图片]'
  if (message.kind === 'voice') return '[语音消息]'
  if (message.kind === 'emoji' && emojiAssetById.has(message.content)) return `[表情] ${emojiLabel(message.content)}`
  return message.content
}

function roleLabel(role: Exclude<VoiceRole, 'member'>) {
  if (role === 'owner') return '房主'
  return '管理员'
}
