import { GenderAgeBadge } from '@/themes/yellow-black-companion/components'
import { type MouseEvent as ReactMouseEvent } from 'react'
import { Star, ReceiptText, ImagePlus, Play, Pause, Volume2, VolumeX } from 'lucide-react'
import { currentSocialUser, type SocialMessage } from '../../data/socialMockData'
import { GiftArtwork } from '../GiftArtwork'
import { getMessageDecoration } from '../../data/messageDecorations'
import { AvatarMark } from '../AvatarMark'
import { OrderNumberCopy } from '../OrderNumberCopy'
import { UserNameWithLevel } from '../UserNameWithLevel'
import { emojiAssetById, emojiLabel } from './chatUtils'

function MentionText({ message, selfId }: { message: SocialMessage; selfId: string }) {
  const isSelf = message.senderId === selfId
  return <>{message.content.split(/(@[^@\s]+)(?=\s|$)/g).map((part, index) => {
    const highlight = part.startsWith('@') && (isSelf || part === `@${currentSocialUser.name}` || part === '@所有人')
    return highlight ? <span className={isSelf ? 'mention-text--sent' : 'mention-text--received'} key={index}>{part}</span> : part
  })}</>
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
