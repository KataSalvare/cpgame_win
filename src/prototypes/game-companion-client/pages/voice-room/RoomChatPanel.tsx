import { type ChatSendMode } from '../../data/systemSettingsMockData'
import { FeedbackToast } from '../../components/FeedbackToast'
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { ChevronLeft, ChevronRight, Gift, ImagePlus, MessageCircle, Send, Smile } from 'lucide-react'
import { currentSocialUser, socialFriends, type ChatMessageKind, type SocialMessage, type VoiceMember } from '../../data/socialMockData'
import { UserReportDialog } from '../../components/UserReportDialog'
import chatGiftIcon from '../../assets/chat-gift.webp'
import chatImageIcon from '../../assets/chat-image.webp'
import chatEmojiIcon from '../../assets/chat-emoji.webp'
import { useChatDraft, useKeepChatAtBottom, replySnapshot, handleChatEnter, openMessageMenu, emojiAssets, emojiLabel, copyMessage } from '../../components/chat/chatUtils'
import { ChatMessage } from '../../components/chat/ChatMessage'
import { MentionJump, ReplyPreview, MentionComposer, MessageContextMenu } from '../../components/chat/ChatControls'

export function RoomChatPanel({ sendMode, messages, onSend, onRecallMessage, collapsed = false, onToggleCollapsed, onOpenProfile, onAvatarContextMenu, onOpenGift, members = [], userPerspective = false }: { sendMode: ChatSendMode; messages: SocialMessage[]; onRecallMessage: (messageId: string) => boolean; onSend: (kind: ChatMessageKind, content: string, duration?: number, replyTo?: SocialMessage['replyTo']) => boolean; collapsed?: boolean; onToggleCollapsed?: () => void; onOpenProfile?: (memberId: string) => void; onAvatarContextMenu?: (event: ReactMouseEvent, member: VoiceMember) => void; onOpenGift: (anchor: HTMLButtonElement) => void; members?: VoiceMember[]; userPerspective?: boolean }) {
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
