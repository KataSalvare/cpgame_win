import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { companions, provinces, type Companion } from '../data/mockData'
import { useCompanionDirectoryLogic } from '../hooks/useClubDetailLogic'
import { CompanionCard } from './CompanionCard'
import { PageStatePanel } from './PageStatePanel'
import { DirectorySelect } from './DirectorySelect'
import { GameFilter } from './GameFilter'
import { MenuIcon } from './MenuIcon'
import { useEffect, useRef, useState, type ReactNode } from 'react'

type PageState = 'normal' | 'loading' | 'empty' | 'error'

type Props = {
  clubId?: string
  pageState: PageState
  onRetry: () => void
  onOpenCompanion: (companionId: string) => void
  onChatWithCompanion: (companionId: string) => void
  searchable?: boolean
  showTalentCategoryFilter?: boolean
  companionSource?: Companion[]
  stickyHeader?: ReactNode
}

const ages = ['全部年龄', '18-25岁', '26-30岁', '31-35岁', '36-40岁', '40岁以上']
const sortLabels: Record<string, string> = {
  recommended: '综合排序',
  'price-asc': '价格从低到高',
  'price-desc': '价格从高到低',
  'orders-asc': '单数从低到高',
  'orders-desc': '单数从高到低',
  'rating-desc': '好评从高到低',
  'rating-asc': '好评从低到高',
}

const talentCategories = [
  { id: 'all', label: '推荐', tabIcon: <MenuIcon name="recommend" size={16} /> },
  { id: 'popular', label: '人气陪玩', tabIcon: <MenuIcon name="popular" size={16} /> },
  { id: 'star', label: '明星大神', tabIcon: <MenuIcon name="talents" size={16} /> },
] as const

export function CompanionDirectory({ clubId, pageState, onRetry, onOpenCompanion, onChatWithCompanion, searchable = false, showTalentCategoryFilter = false, companionSource = companions, stickyHeader }: Props) {
  const logic = useCompanionDirectoryLogic(clubId, companionSource)
  const [headerCompact, setHeaderCompact] = useState(false)
  const stickySentinelRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const sentinel = stickySentinelRef.current
    const scrollRoot = sentinel?.closest('.windows-client-frame__main')
    if (!sentinel || !scrollRoot || !stickyHeader) return
    const observer = new IntersectionObserver(([entry]) => {
      setHeaderCompact(!entry.isIntersecting && entry.boundingClientRect.top < (entry.rootBounds?.top ?? 0))
    }, { root: scrollRoot, rootMargin: '-48px 0px 0px 0px', threshold: 0 })
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [stickyHeader, pageState])
  const [talentCategory, setTalentCategory] = useState<(typeof talentCategories)[number]['id']>('all')
  const visibleCompanions = showTalentCategoryFilter && talentCategory !== 'all'
    ? logic.visibleCompanions.filter(person => person.talentCategories?.includes(talentCategory))
    : logic.visibleCompanions
  const resetFilters = () => { logic.resetFilters(); setTalentCategory('all') }

  if (pageState !== 'normal') {
    return <PageStatePanel
      state={pageState}
      title={pageState === 'empty' ? '暂时没有陪玩' : '陪玩列表暂不可用'}
      description={pageState === 'error' ? '陪玩列表暂时无法加载，请重试。' : '当前筛选条件下没有陪玩，清除筛选后再看看。'}
      actionLabel={pageState === 'error' ? '重新加载' : '清除筛选'}
      onAction={pageState === 'error' ? onRetry : resetFilters}
    />
  }

  return <section className="club-members-section" aria-label="陪玩列表">
    {stickyHeader && <div ref={stickySentinelRef} className="companion-directory-sentinel" aria-hidden="true" />}
    <div className={stickyHeader || showTalentCategoryFilter ? `companion-directory-sticky${headerCompact ? ' is-compact' : ''}` : undefined}>
    {stickyHeader}
    <div className={`companion-directory-filters${showTalentCategoryFilter ? ' companion-directory-filters--talents' : ''}`}>
    {showTalentCategoryFilter && <CategoryTabs variant="filter" label="陪玩分类筛选" items={talentCategories} value={talentCategory} onChange={setTalentCategory} className="talent-category-filter" />}
    <div className="club-game-filter"><GameFilter gameId={logic.gameId} onSelect={logic.setGameId} layout={showTalentCategoryFilter ? 'home' : 'club'} includeHomeExtraGames={false} /></div>
    <div className={`club-filter-panel${searchable ? ' club-filter-panel--with-search' : ''}`}>
      {searchable && <label className="companion-directory-search"><MenuIcon name="search" size={15} /><input type="search" value={logic.searchQuery} onChange={(event) => logic.setSearchQuery(event.target.value)} placeholder="搜索陪玩名称或 ID" aria-label="搜索陪玩名称或 ID" />{logic.searchQuery && <button type="button" className="windows-icon-button" aria-label="清空陪玩搜索" onClick={() => logic.setSearchQuery('')}><MenuIcon name="close" size={14} /></button>}</label>}
      <DirectorySelect label="排序" value={logic.sort} onChange={(value) => logic.setSort(value as typeof logic.sort)} options={Object.entries(sortLabels).map(([value, label]) => ({ value, label }))} />
      <DirectorySelect label="在线状态" value={logic.onlineStatus} onChange={logic.setOnlineStatus} options={['全部在线状态', '在线', '离线'].map((value) => ({ value, label: value }))} />
      <DirectorySelect label="接单状态" value={logic.status} onChange={logic.setStatus} options={['全部接单状态', '接单中', '服务中', '暂不接单'].map((value) => ({ value, label: value }))} />
      <DirectorySelect label="性别" value={logic.gender} onChange={logic.setGender} options={['全部性别', '女', '男'].map((value) => ({ value, label: value }))} />
      <DirectorySelect label="年龄" value={logic.age} onChange={logic.setAge} options={ages.map((value) => ({ value, label: value }))} />
      <DirectorySelect label="地区" value={logic.region} onChange={logic.setRegion} options={['全部地区', ...provinces].map((value) => ({ value, label: value }))} variant="region" />
      <button type="button" className="client-button client-button--secondary companion-directory-reset" onClick={resetFilters} aria-label="重置陪玩搜索和筛选"><MenuIcon name="reset" size={14} />重置</button>
    </div>
    </div>
    </div>

    {visibleCompanions.length > 0 ? <div className="client-card-grid client-card-grid--companions">
      {visibleCompanions.map((person) => <CompanionCard
        key={person.id}
        companion={person}
        onOpen={() => onOpenCompanion(person.id)}
        onChat={() => onChatWithCompanion(person.id)}
      />)}
    </div> : <div className="client-inline-empty"><p>没有符合筛选条件的陪玩</p><button type="button" className="client-button client-button--secondary" onClick={resetFilters}>清除筛选</button></div>}
  </section>
}
