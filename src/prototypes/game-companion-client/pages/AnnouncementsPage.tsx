import platformMockCover from '../assets/generated/home-banner.webp'
import clubMockCover from '../assets/generated/club-banner.webp'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Bell, BrushCleaning, CalendarDays, CheckCheck } from 'lucide-react'
import { DialogPanel } from '@/components/WindowsClient'
import { PageStatePanel } from '../components/PageStatePanel'
import type { Announcement, AnnouncementCategory } from '../data/announcementMockData'

type Props = {
  kind: 'platform' | 'club'
  clubName?: string
  announcements: Announcement[]
  categories: AnnouncementCategory[]
  pageState: 'normal' | 'loading' | 'empty' | 'error'
  presentation?: 'page' | 'panel'
  readIds: string[]
  onRead: (id: string) => void
  onReadAll: () => void
  onRetry: () => void
  onBack?: () => void
}

function announcementCategoryTone(category: AnnouncementCategory) {
  if (category === '平台活动' || category === '俱乐部活动') return 'event'
  if (category === '规则更新') return 'rules'
  if (category === '紧急通知') return 'urgent'
  return 'penalty'
}

export function AnnouncementsPage({ kind, clubName, announcements, categories, pageState, readIds, onRead, onReadAll, onRetry, onBack, presentation = 'page' }: Props) {
  const [activeCategory, setActiveCategory] = useState<AnnouncementCategory | '全部'>('全部')
  const [selected, setSelected] = useState<Announcement | null>(null)
  const dialogHost = document.querySelector('.windows-client-frame.game-companion-client')
  const title = kind === 'platform' ? '平台公告' : '俱乐部公告'
  const visibleAnnouncements = useMemo(() => {
    const filtered = activeCategory === '全部' ? announcements : announcements.filter((item) => item.category === activeCategory)
    return [...filtered].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
  }, [activeCategory, announcements])

  if (pageState !== 'normal') return <div className="client-content announcement-state"><PageStatePanel state={pageState} title={pageState === 'empty' ? '暂无公告' : '公告暂不可用'} description={pageState === 'error' ? '公告暂时无法加载，请重试。' : pageState === 'loading' ? '正在加载公告…' : '当前分类下暂时没有公告。'} actionLabel={pageState === 'error' ? '重新加载' : '查看全部'} onAction={pageState === 'error' ? onRetry : () => setActiveCategory('全部')} /></div>

  return <div className={`client-content announcement-page${presentation === 'panel' ? ' announcement-page--panel' : ''}`}>
    {presentation === 'page' && onBack && <button type="button" className="client-back-link" onClick={onBack}>返回俱乐部</button>}
    {presentation === 'page' && kind === 'club' && <header className="client-page-heading"><div><span className="client-eyebrow">{clubName}</span><h1>{title}</h1></div></header>}
    <div className="announcement-tabs-row workbench-tab-row"><CategoryTabs variant="filter" className="announcement-filters" label="公告分类" items={(['全部', ...categories] as const).map((category) => ({ id: category, label: category }))} value={activeCategory} onChange={setActiveCategory} />{presentation === 'page' && kind === 'platform' && <button type="button" className="client-button client-button--secondary announcement-read-all" onClick={onReadAll} disabled={announcements.every((item) => readIds.includes(item.id))}><CheckCheck className="announcement-read-all__grayscale-icon" size={15} /><BrushCleaning className="announcement-read-all__color-icon" size={15} />一键已读</button>}</div>
    <section className="announcement-card client-card" aria-label={`${title}列表`}>
      {visibleAnnouncements.length ? <ul className="announcement-list">
        {visibleAnnouncements.map((announcement) => {
          const isRead = readIds.includes(announcement.id)
          return <li key={announcement.id}>
            <button type="button" className={`announcement-row${isRead ? '' : ' is-unread'} has-cover`} onClick={() => { onRead(announcement.id); setSelected(announcement) }}>
              <img className="announcement-row__cover" src={kind === 'club' ? clubMockCover : platformMockCover} alt="" />
              <span className="announcement-row__main"><span className="announcement-row__copy"><span className="announcement-row__title-line">{!isRead && <span className="announcement-row__status" role="img" aria-label="未读" />}<span className={`announcement-category announcement-category--${announcementCategoryTone(announcement.category)}`}>{announcement.category}</span><strong>{announcement.title}</strong></span><span className="announcement-row__summary">{announcement.summary}</span></span></span>
              <time className="announcement-row__time" dateTime={announcement.publishedAt.replace(' ', 'T')}><CalendarDays size={14} />{announcement.publishedAt}</time>
            </button>
          </li>
        })}
      </ul> : <div className="announcement-empty"><Bell size={24} /><strong>暂无{activeCategory}公告</strong><span>选择其他分类查看公告</span></div>}
    </section>
    {selected && createPortal(<DialogPanel overlayId={`${kind}-announcement-detail`} title={selected.title} description={`${selected.category} · ${selected.publishedAt}`} onClose={() => setSelected(null)} width={620} className="announcement-detail-dialog" footer={<button type="button" className="client-button client-button--primary" onClick={() => setSelected(null)}>关闭</button>}>
      {selected.coverImage && <img className="announcement-detail__cover" src={selected.coverImage} alt={selected.coverAlt ?? ''} />}
      <article className="announcement-detail">{selected.content.map((paragraph, index) => <p key={`${selected.id}-${index}`}>{paragraph}</p>)}</article>
    </DialogPanel>, dialogHost ?? document.body)}
  </div>
}
