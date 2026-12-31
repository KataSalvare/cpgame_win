import { type ChatSendMode } from '../../data/systemSettingsMockData'
import { FeedbackToast } from '../FeedbackToast'
import type { ClientOrder } from '../../data/accountMockData'
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { Star, ReceiptText, Gift, ImagePlus, Maximize2, Mic, Send, Smile, X } from 'lucide-react'
import { DialogPanel } from '@/components/WindowsClient'
import { currentSocialUser, socialFriends, type ChatMessageKind, type SocialMessage } from '../../data/socialMockData'
import { companions } from '../../data/mockData'
import { useFloatingPosition } from '../../hooks/useFloatingPosition'
import type { GiftRecipient } from '../GiftPanel'
import { AvatarMark } from '../AvatarMark'
import { UserNameWithLevel } from '../UserNameWithLevel'
import { getCompanionUserTags } from '../../data/userTags'
import { UserTags } from '../UserTags'
import { UserReportDialog } from '../UserReportDialog'
import chatGiftIcon from '../../assets/chat-gift.webp'
import chatVoiceIcon from '../../assets/chat-voice.webp'
import chatImageIcon from '../../assets/chat-image.webp'
import chatEmojiIcon from '../../assets/chat-emoji.webp'
import { type SocialLogic } from './chatTypes'
import { useChatDraft, useKeepChatAtBottom, replySnapshot, handleChatEnter, shouldShowChatTimestamp, formatChatMessageTime, openMessageMenu, copyMessage } from './chatUtils'
import { ChatMessage } from './ChatMessage'
import { ReplyPreview, VoiceRecordingPanel, MessageContextMenu, ChatOrderPicker } from './ChatControls'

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
  const [draggablePanelRef, dragPosition, setDragPosition] = useFloatingPosition<HTMLElement>(Boolean(conversation))
  const dragStartRef = useRef<{ pointerId: number; pointerX: number; pointerY: number; rect: DOMRect; bounds: DOMRect; scaleX: number; scaleY: number } | null>(null)
  useEffect(() => { if (messagesRef.current) messagesRef.current.scrollTop = messagesRef.current.scrollHeight }, [conversation?.messages.length])
  if (!conversation) return null
  const memberId = conversation.members[0]
  const friend = socialFriends.find((item) => item.id === memberId)
  const companion = companions.find((item) => item.id === (friend?.companionId ?? memberId))
  const userTags = friend?.tags ?? getCompanionUserTags(companion?.id)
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
    dragStartRef.current = { pointerId: event.pointerId, pointerX: event.clientX, pointerY: event.clientY, rect, bounds: boundsRect, scaleX: scaleX || 1, scaleY: scaleY || 1 }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }
  const moveDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const start = dragStartRef.current
    if (!start || start.pointerId !== event.pointerId) return
    const left = Math.min(Math.max(start.rect.left + event.clientX - start.pointerX, start.bounds.left), start.bounds.right - start.rect.width)
    const top = Math.min(Math.max(start.rect.top + event.clientY - start.pointerY, start.bounds.top), start.bounds.bottom - start.rect.height)
    setDragPosition({ left: (left - start.bounds.left) / start.scaleX, top: (top - start.bounds.top) / start.scaleY })
  }
  const endDrag = (event: ReactPointerEvent<HTMLElement>) => {
    if (dragStartRef.current?.pointerId !== event.pointerId) return
    dragStartRef.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  return <section ref={draggablePanelRef} className="club-support-chat" style={dragPosition ? { ...dragPosition, right: 'auto', bottom: 'auto' } : undefined} aria-label={`${conversation.title}聊天窗口`} role="region">
    <header className="chat-panel__header is-draggable" onPointerDown={startDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}><div className="chat-panel__identity"><span className="social-avatar-wrap"><AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} identityId={memberId} size="md" />{(friend?.online ?? (companion ? companion.onlineStatus === '在线' : conversation.status === '在线')) && <i className="is-online" aria-label="在线" />}</span><div><div className="chat-panel__titleline"><h2><UserNameWithLevel name={conversation.title} supportLabel={conversation.label === '客服'} identityId={friend?.profileId ?? companion?.id ?? memberId ?? conversation.id} /></h2>{(conversation.status || companion) && conversation.status !== '在线' && <span className="chat-companion-status" data-person-status={conversation.status ?? companion?.status} aria-label="状态">{conversation.status ?? companion?.status}</span>}{conversation.label && conversation.label !== '客服' && <span className={`conversation-group-tag${conversation.label === '客服' ? ' conversation-group-tag--support' : ''}`}>{conversation.label}</span>}</div><UserTags tags={userTags} /></div></div><div className="chat-panel__window-actions"><button type="button" className="windows-icon-button" onClick={onExpand} aria-label="在消息中打开聊天" title="在消息中打开"><Maximize2 size={16} /></button><button type="button" className="windows-icon-button" onClick={onClose} aria-label={`关闭与${conversation.title}的聊天`}><X size={17} /></button></div></header>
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
