import { useEffect, useState } from 'react'
import { DialogPanel } from '@/components/WindowsClient'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { registerOverlayReveal } from '@/lib/overlayReveal'
import broadcastGift from '../assets/broadcast-gift-ferrari.png'
import { WealthLevelIcon } from './WealthLevelBadge'
import { clubs } from '../data/mockData'
import { AvatarMark } from './AvatarMark'
import { getMockWealthLevel } from '../data/personalWealthLevelMockData'

type BroadcastKind = 'gift' | 'level'
type BroadcastMessage = { id: string; sender: string; senderInitials: string } & (
  | { kind: 'gift'; receiver: string; receiverInitials: string; count: number }
  | { kind: 'level'; level: number; receiverInitials?: never }
)
type BroadcastFilter = 'all' | BroadcastKind

const broadcastMessages: BroadcastMessage[] = [
  { id: 'gift-1', kind: 'gift', sender: '星河与晚风同行', senderInitials: '风', receiver: '小满今天也在线', receiverInitials: '满', count: 10 },
  { id: 'level-1', kind: 'level', sender: '林间晚风慢慢来', senderInitials: '晚风', level: getMockWealthLevel('broadcast-wanfeng') },
  { id: 'gift-2', kind: 'gift', sender: '今晚一起看星星', senderInitials: '星', receiver: '橘子汽水不加冰', receiverInitials: '橘', count: 3 },
  { id: 'level-2', kind: 'level', sender: '云端漫游的旅人', senderInitials: '云', level: 4 },
  { id: 'gift-3', kind: 'gift', sender: '月光洒落的晚上', senderInitials: '月', receiver: '风吹过山海之间', receiverInitials: '风', count: 5 },
  { id: 'level-3', kind: 'level', sender: '山海之间有回声', senderInitials: '山', level: 5 },
]
const broadcastTabs: readonly { id: BroadcastFilter; label: string }[] = [
  { id: 'all', label: '全部' }, { id: 'gift', label: '礼物打赏' }, { id: 'level', label: '等级晋升' },
]

function BroadcastContent({ message }: { message: BroadcastMessage }) {
  return <><span className="home-broadcast__avatars"><AvatarMark initials={message.senderInitials} size="sm" />{message.receiverInitials && <AvatarMark initials={message.receiverInitials} size="sm" />}</span><span className="home-broadcast__copy">{message.kind === 'gift' ? <><span><strong className="home-broadcast__name">{message.sender}</strong> 送给 <strong className="home-broadcast__name">{message.receiver}</strong></span><span className="home-broadcast__gift"><img className="home-broadcast__gift-icon" src={broadcastGift} alt="" /> <strong className="home-broadcast__accent">法拉利</strong> × {message.count}</span></> : <><span>恭喜 <strong className="home-broadcast__name">{message.sender}</strong> 晋升到</span><span className="home-broadcast__level"><strong className="home-broadcast__accent">财富等级 V{message.level}</strong><WealthLevelIcon className="home-broadcast__level-badge" level={message.level} /></span></>}</span></>
}

function ClubHighlights({ title, items, onOpenClub }: { title: string; items: typeof clubs; onOpenClub: (id: string) => void }) {
  return <section className={`home-highlight home-highlight--${title === '热门推荐' ? 'popular' : 'new'}`} aria-label={title}>
    <h2 className="home-highlight__title">{title}</h2>
    <div className="home-highlight__clubs">{items.map((club) => <button type="button" className="home-highlight__club" data-club-id={club.id} key={club.id} onClick={() => onOpenClub(club.id)}>
      <AvatarMark initials={club.initials} size="md" /><span>{club.name}</span>
    </button>)}</div>
  </section>
}

export function HomeHighlights({ onOpenClub }: { onOpenClub: (id: string) => void }) {
  const [broadcastOpen, setBroadcastOpen] = useState(false)
  const [broadcastFilter, setBroadcastFilter] = useState<BroadcastFilter>('all')
  useEffect(() => registerOverlayReveal('home-broadcast-dialog', () => { setBroadcastFilter('all'); setBroadcastOpen(true) }), [])
  useEffect(() => {
    if (!broadcastOpen) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setBroadcastOpen(false) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [broadcastOpen])
  const visibleMessages = broadcastFilter === 'all' ? broadcastMessages : broadcastMessages.filter((message) => message.kind === broadcastFilter)
  const carouselMessages = broadcastMessages.slice(0, 2)
  return <>
    <div className="home-highlights">
      <section className="home-highlight home-highlight--broadcast" aria-label="广播推送">
        <h2 className="home-highlight__title">广播推送</h2>
        <div className="home-broadcast__window" aria-label="广播消息自动滚动">
          <div className="home-broadcast__track">{[...carouselMessages, carouselMessages[0]].map((message, index) => <div className="home-broadcast__message" key={`${message.id}-${index}`} aria-hidden={index === carouselMessages.length ? true : undefined}><BroadcastContent message={message} /></div>)}</div>
        </div>
        <button type="button" className="home-broadcast__open" aria-label="查看全部广播消息" data-overlay-trigger="home-broadcast-dialog" onClick={() => { setBroadcastFilter('all'); setBroadcastOpen(true) }}><span className="home-broadcast__indicator" aria-hidden="true"><i /><i /><i /></span></button>
      </section>
      <ClubHighlights title="热门推荐" items={clubs.slice(0, 3)} onOpenClub={onOpenClub} />
      <ClubHighlights title="新店入驻" items={clubs.slice(3, 6)} onOpenClub={onOpenClub} />
    </div>
    {broadcastOpen && <DialogPanel overlayId="home-broadcast-dialog" title="广播推送" width={680} className="home-broadcast-dialog" onClose={() => setBroadcastOpen(false)}>
      <CategoryTabs label="广播消息类型" items={broadcastTabs} value={broadcastFilter} onChange={setBroadcastFilter} />
      <div className="home-broadcast-dialog__list" role="tabpanel" aria-label={broadcastTabs.find((tab) => tab.id === broadcastFilter)?.label}>
        {visibleMessages.map((message) => <article className="home-broadcast-dialog__item" key={message.id}><BroadcastContent message={message} /></article>)}
      </div>
    </DialogPanel>}
  </>
}
