import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { GlassButton } from '@/themes/yellow-black-companion/components'
import { useRemovalConfirmation } from '../components/RemovalConfirmation'
import { useClubDirectoryScroll, useClubPricing } from '../hooks/useClubDetailLogic'
import type { ReactNode } from 'react'
import { ArrowLeft, AudioLines, CreditCard, Headset, List, Megaphone, MessageCircle, Mic, ShieldCheck, ShoppingCart, Star, UsersRound } from 'lucide-react'
import { companions, northernClubCompanionMockData, type Club } from '../data/mockData'
import { AvatarMark } from '../components/AvatarMark'
import { FollowIconButton } from '../components/FollowIconButton'
import { ClubPricing } from '../components/ClubPricing'
import { ClubMoreActions } from '../components/ClubMoreActions'
import { CompanionDirectory } from '../components/CompanionDirectory'
import { PageStatePanel } from '../components/PageStatePanel'
import { PromotionBanner } from '../components/PromotionBanner'
import { BackToTopButton } from '../components/BackToTopButton'
import { CopyableProfileId } from '../components/CopyableProfileId'
import type { ClubTab } from '../useClientNavigation'
import type { useSocialLogic } from '../hooks/useSocialLogic'

type Props = {
  club: Club
  pageState: 'normal' | 'loading' | 'empty' | 'error'
  onBack: () => void
  onOpenCompanion: (companionId: string) => void
  onChatWithCompanion: (companionId: string) => void
  hall: ReactNode
  connected: boolean
  activeTab: ClubTab
  onSelectTab: (tab: ClubTab) => void
  onOpenClubGroups: () => void
  onOpenMatch: () => void
  onOpenClubSupport: () => void
  onOpenPremiumCards: () => void
  onOpenAnnouncements: () => void
  onOpenClubReviews: () => void
  social: ReturnType<typeof useSocialLogic>
  onRetry: () => void
}

export function ClubDetailPage({ club, pageState, onBack, onOpenCompanion, onChatWithCompanion, hall, connected, activeTab, onSelectTab, onOpenClubGroups, onOpenMatch, onOpenClubSupport, onOpenPremiumCards, onOpenAnnouncements, onOpenClubReviews, social, onRetry }: Props) {
  const { requestRemoval, dialog: removalDialog } = useRemovalConfirmation()
  const toggleFollow = () => social.followedClubIds.includes(club.id) ? requestRemoval('取消关注', club.name, () => social.toggleClubFollow(club.id)) : social.toggleClubFollow(club.id)
  const pricing = useClubPricing(club.id)
  const showMembers = activeTab === 'members'
  const { directoryRef, bannerRef, filtersPinned } = useClubDirectoryScroll(club.id, showMembers && pageState === 'normal')
  if (pageState !== 'normal') {
    return <div className="client-content client-content--narrow-state">
      <button type="button" className="client-back-link" onClick={onBack} aria-label="返回首页"><ArrowLeft size={16} /> 首页</button>
      <PageStatePanel
        state={pageState}
        title={pageState === 'empty' ? '暂时没有陪玩成员' : '俱乐部内容暂不可用'}
        description={pageState === 'error' ? '俱乐部信息暂时无法加载，请重试。' : '当前条件下没有符合的成员，清除筛选后再看看。'}
        actionLabel={pageState === 'error' ? '重新加载' : '返回首页'}
        onAction={pageState === 'error' ? onRetry : onBack}
      />
    </div>
  }

  return <div className={`client-content club-detail-page${filtersPinned ? ' has-pinned-filters' : ''}`}>
    <header className="club-profile-card" data-club-id={club.id}>
      <button type="button" className="client-back-link" onClick={onBack} aria-label="返回首页"><ArrowLeft size={18} /></button>
      <div className="club-profile-card__main">
        <AvatarMark initials={club.initials} size="lg" />
        <div className="club-profile-card__body">
          <div className="club-card__name-row"><h1>{club.name}</h1>{club.selfOperated && <span className="client-badge"><ShieldCheck size={13} /> 自营</span>}</div>
          <div className="club-profile-card__subline"><CopyableProfileId value={club.id.replace('club-', 'C-')} entityLabel="俱乐部" /><button type="button" className="rating-mark club-profile-rating-button" onClick={onOpenClubReviews} aria-label={`查看俱乐部评价，评分 ${club.rating.toFixed(1)}`}><Star size={14} />{club.rating.toFixed(1)}</button></div>
        </div>
      </div>
      <CategoryTabs<ClubTab>
        className="club-view-switch"
        label="俱乐部内容"
        value={activeTab}
        items={[
          { id: 'members', label: '陪玩', tabIcon: <UsersRound size={16} /> },
          { id: 'hall', label: '接待大厅', tabIcon: connected && activeTab !== 'hall' ? <AudioLines size={17} aria-label="语音已连接" className="club-view-switch__connected" /> : <Mic size={16} /> },
          { id: 'pricing', label: '价目表', tabIcon: <List size={16} /> },
        ]}
        onChange={onSelectTab}
      />
      <div className="club-profile-card__actions" role="group" aria-label="俱乐部操作">
        <GlassButton className="client-display-action" variant="primary" onClick={onOpenMatch}><ShoppingCart size={16} />自助下单</GlassButton>
        <button type="button" className="club-toolbar-action" onClick={onOpenClubSupport}><Headset size={16} />客服</button>
        <button type="button" className="club-toolbar-action" onClick={onOpenAnnouncements}><Megaphone size={16} />公告</button>
        <button type="button" className="club-toolbar-action" onClick={onOpenPremiumCards}><CreditCard size={16} />尊享卡</button>
        <button type="button" className="club-toolbar-action" onClick={onOpenClubGroups}><MessageCircle size={16} />群聊</button>
        <div className="club-profile-card__tools">
          <FollowIconButton followed={social.followedClubIds.includes(club.id)} name={club.name} onToggle={toggleFollow} />
          <ClubMoreActions club={club} followed={social.followedClubIds.includes(club.id)} onToggleFollow={toggleFollow} />
        </div>
      </div>
    </header>
    <div ref={directoryRef} className="club-directory" hidden={!showMembers}>
      <div ref={bannerRef} className="club-directory__banner"><PromotionBanner /></div>
      <CompanionDirectory clubId={club.id} companionSource={[...companions, ...northernClubCompanionMockData]} pageState="normal" searchable onRetry={onRetry} onOpenCompanion={onOpenCompanion} onChatWithCompanion={onChatWithCompanion} />
      {showMembers && <BackToTopButton scrollRef={directoryRef} />}
    </div>
    {hall}
    {activeTab === 'pricing' && <ClubPricing {...pricing} />}
    {removalDialog}
  </div>
}
