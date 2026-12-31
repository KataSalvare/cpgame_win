import { ImageCropDialog } from '../components/ImageCropDialog'
import { FeedbackToast } from '../components/FeedbackToast'
import { DialogIllustration } from '../components/DialogIllustration'
import wealthBenefitsEmpty from '../assets/wealth-benefits-empty.webp'
import { UserTagPicker, UserTags } from '../components/UserTags'
import { WealthLevelIcon } from '../components/WealthLevelBadge'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { GenderAgeBadge } from '../components/GenderAgeBadge'
import { demoImageKind } from '../components/demoImage'
import { useRemovalConfirmation } from '../components/RemovalConfirmation'
import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { BadgeCheck, BatteryCharging, Check, Coins, HandHeart, Monitor, Orbit, Sparkles, Star, UsersRound, WalletCards } from 'lucide-react'
import { MenuIcon } from '../components/MenuIcon'
import { DialogPanel } from '@/components/WindowsClient'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { CompanionOnboarding } from '../components/CompanionOnboarding'
import { OnboardingApplicationRecords } from '../components/OnboardingApplicationRecords'
import type { OnboardingApplication, OnboardingSubmission } from '../data/onboardingApplicationMockData'
import { AvatarMark } from '../components/AvatarMark'
import { DirectorySelect } from '../components/DirectorySelect'
import { DatePicker } from '../components/DatePicker'
import { UserNameWithLevel } from '../components/UserNameWithLevel'
import { PageStatePanel } from '../components/PageStatePanel'
import { clubs, companions, games } from '../data/mockData'
import { type ClientOrder, type PlayerProfile } from '../data/accountMockData'
import { favoriteClubs, favoriteUsers, favoriteVoiceRooms, personalFans } from '../data/personalFavoritesMockData'
import { personalGiftInventory, profileFootprints, profileRoomVisits, profileVisitors } from '../data/personalCenterMockData'
import { type BlockedProfile } from '../data/personalSettingsMockData'
import { currentWealthLevel, currentWealthValue, wealthLevels } from '../data/personalWealthLevelMockData'
import { navigateToProfileSection, type ProfileSection } from '../profileNavigation'
import { ImageLightbox } from '../components/ImageLightbox'
import companionOnboardingArt from '../assets/onboarding-companion.webp'
import clubOnboardingArt from '../assets/onboarding-club.webp'
import clubAvatar from '../assets/generated/club-avatar.webp'

type PageState = 'normal' | 'loading' | 'empty' | 'error'
type CenterSection = ProfileSection | 'gifts'
type VisitTab = 'footprints' | 'visitors' | 'rooms'
type FavoriteTab = 'clubs' | 'users' | 'rooms' | 'fans'
type ApplicationKind = 'companion' | 'club'
type ClubApplicationField = 'entityName' | 'legalPhone' | 'applicationForm' | 'businessLicense' | 'legalIdFront' | 'legalIdBack' | 'authorizationLetter' | 'servicePriceList' | 'afterSalesStandard' | 'clubName' | 'monthlyTurnover' | 'managerName' | 'managerPhone' | 'managerWeChat' | 'managerIdFront' | 'managerIdBack'

const emptyClubApplication: Record<ClubApplicationField, string> = {
  entityName: '', legalPhone: '', applicationForm: '', businessLicense: '', legalIdFront: '', legalIdBack: '', authorizationLetter: '', servicePriceList: '', afterSalesStandard: '', clubName: '', monthlyTurnover: '', managerName: '', managerPhone: '', managerWeChat: '', managerIdFront: '', managerIdBack: '',
}

type PersonalCenterProps = {
  pageState: PageState
  initialSection: CenterSection
  initialRecruitmentOpen?: boolean
  initialClubApplicationOpen?: boolean
  initialSecurityView?: SecurityView
  initialSocialTab: FavoriteTab
  onRetry: () => void
  profile: PlayerProfile
  onSaveProfile: (profile: PlayerProfile) => void
  orders: ClientOrder[]
  diamondBalance: number
  beanBalance: number
  onOpenWallet: () => void
  onOpenOrders: () => void
  onOpenFriends: () => void
  onOpenClub: (clubId: string) => void
  boundPhone: string
  onSaveBoundPhone: (phone: string) => void
  endedDeviceIds: string[]
  onEndDevice: (deviceId: string) => void
  blockedProfiles: BlockedProfile[]
  onUnblockProfile: (profileId: string) => void
  onAssessmentChat: (id: string) => void
  onAssessmentRecharge: () => void
  onAssessmentPay: (club: string, game: string) => boolean
  onboardingApplications: OnboardingApplication[]
  onSubmitOnboarding: (submission: OnboardingSubmission) => void
  onNotify: (message: string) => void
  onOpenSupport: () => void
  onLogout: () => void
}

const sectionItems = [
  { id: 'profile', label: '总览', tabIcon: <MenuIcon name="profile" /> },
  { id: 'wealth', label: '财富等级', tabIcon: <MenuIcon name="wealth" /> },
  { id: 'clubs', label: '我的俱乐部', tabIcon: <MenuIcon name="club" /> },
  { id: 'onboarding', label: '入驻中心', tabIcon: <MenuIcon name="onboarding" /> },
  { id: 'gifts', label: '我的礼物', tabIcon: <MenuIcon name="gift" /> },
  { id: 'favorites', label: '我的社交', tabIcon: <MenuIcon name="social" /> },
  { id: 'visits', label: '访问记录', tabIcon: <MenuIcon name="history" /> },
] as const

const personalGiftIcons = [Star, HandHeart, BatteryCharging, UsersRound, Sparkles, Orbit]
const personalGiftArtwork = ['🌟', '👏', '⚡', '🤝', '🎆', '🌌', '⭐', '💖', '🎉', '🍬', '🧸', '👑', '🌹', '🥤', '🎮', '🏆', '🪐', '🎁']

export function PersonalCenterPage({ pageState, initialSection, initialRecruitmentOpen = false, initialClubApplicationOpen = false, initialSecurityView, initialSocialTab, onRetry, profile, onSaveProfile, orders, diamondBalance, beanBalance, onOpenWallet, onOpenOrders, onOpenFriends, onOpenClub, boundPhone, onSaveBoundPhone, endedDeviceIds, onEndDevice, blockedProfiles, onUnblockProfile, onAssessmentChat, onAssessmentRecharge, onAssessmentPay, onboardingApplications, onSubmitOnboarding, onNotify, onOpenSupport, onLogout }: PersonalCenterProps) {
  const { requestRemoval, dialog: removalDialog } = useRemovalConfirmation()
  const [section, setSection] = useState<CenterSection>(() => initialSection === 'wealth' || initialSection === 'favorites' || initialSection === 'clubs' || initialSection === 'onboarding' || initialSection === 'visits' || initialSection === 'gifts' ? initialSection : sessionStorage.getItem('companion-assessment-recharge-draft') ? 'onboarding' : initialSection)
  const [recruitmentOpen, setRecruitmentOpen] = useState(() => initialRecruitmentOpen || Boolean(sessionStorage.getItem('companion-assessment-recharge-draft')))
  const [visitTab, setVisitTab] = useState<VisitTab>('footprints')
  const [footprints, setFootprints] = useState(profileFootprints)
  const [visitors, setVisitors] = useState(profileVisitors)
  const [roomVisits, setRoomVisits] = useState(profileRoomVisits)
  const [confirmClearVisitRecords, setConfirmClearVisitRecords] = useState(false)
  const [favoriteTab, setFavoriteTab] = useState<FavoriteTab>(initialSocialTab)
  const [visibleFavoriteClubs, setVisibleFavoriteClubs] = useState(favoriteClubs)
  const [visibleFavoriteUsers, setVisibleFavoriteUsers] = useState(favoriteUsers)
  const isMutualFollow = (id: string) => personalFans.some((fan) => fan.id === id)
  const removeFollowedUser = (id: string, name: string) => requestRemoval('取消关注', name, () => setVisibleFavoriteUsers((current) => current.filter((item) => item.id !== id)), isMutualFollow(id) ? '取消关注后，你们将不再是好友' : undefined)
  const followFan = (fan: typeof personalFans[number]) => setVisibleFavoriteUsers((current) => [...current, { id: fan.id, userId: fan.userId, name: fan.name, initials: fan.initials, gender: fan.gender, age: fan.age, level: fan.level, status: '' }])
  const [visibleFavoriteVoiceRooms, setVisibleFavoriteVoiceRooms] = useState(favoriteVoiceRooms)
  const [editingProfile, setEditingProfile] = useState(false)
  const [cropRequest, setCropRequest] = useState<{ files: File[]; kind: 'avatar' | 'photo' } | null>(null)
  const [profileDraft, setProfileDraft] = useState(profile)
  const [nicknameEditsRemaining, setNicknameEditsRemaining] = useState(3)
  const [feedback, setFeedback] = useState('')
  const [joinedClubId, setJoinedClubId] = useState<string | null>(null)
  const [clubMembershipStatus, setClubMembershipStatus] = useState<'idle' | 'joining' | 'leave-submitted' | 'leaving'>('idle')
  const [choosingClub, setChoosingClub] = useState(false)
  const [clubSearch, setClubSearch] = useState('')
  const normalizedClubSearch = clubSearch.trim().toLocaleLowerCase()

  const filteredJoiningClubs = clubs.filter(club => club.name.toLocaleLowerCase().includes(normalizedClubSearch))

  const [clubApplicationId, setClubApplicationId] = useState<string | null>(null)
  const [clubJoinReason, setClubJoinReason] = useState('')
  const [confirmCancelClubApplication, setConfirmCancelClubApplication] = useState(false)
  const [confirmLeaveClub, setConfirmLeaveClub] = useState(false)
  const [applicationKind, setApplicationKind] = useState<ApplicationKind | null>(() => initialClubApplicationOpen ? 'club' : null)
  const [applicationName, setApplicationName] = useState('')
  const [applicationGame, setApplicationGame] = useState(games[1]?.id ?? '')
  const [applicationIntro, setApplicationIntro] = useState('')
  const [clubApplication, setClubApplication] = useState(emptyClubApplication)
  const [applicationSubmitted, setApplicationSubmitted] = useState<Record<ApplicationKind, boolean>>({ companion: false, club: false })
  const [activeSetting, setActiveSetting] = useState<'security' | 'blacklist' | 'logout' | null>(() => initialSecurityView ? 'security' : null)
  const [realNameEntryClicks, setRealNameEntryClicks] = useState(() => Number(sessionStorage.getItem('personal-real-name-entry-clicks') ?? '0'))

  const joinedClub = useMemo(() => clubs.find((club) => club.id === joinedClubId) ?? null, [joinedClubId])

  const selectSection = (nextSection: CenterSection) => {
    setSection(nextSection)
    setFeedback('')
    if (nextSection !== 'gifts') navigateToProfileSection(nextSection)
  }

  useEffect(() => {
    if (clubMembershipStatus === 'idle' || clubMembershipStatus === 'leave-submitted' || confirmCancelClubApplication) return
    const timer = window.setTimeout(() => {
      setFeedback('')
      if (clubMembershipStatus === 'leaving') {
        setJoinedClubId(null)
        onNotify('已退出俱乐部')
      } else {
        onNotify('加入申请已通过')
      }
      setClubMembershipStatus('idle')
    }, clubMembershipStatus === 'leaving' ? 5000 : 3000)
    return () => window.clearTimeout(timer)
  }, [clubMembershipStatus, confirmCancelClubApplication, onNotify])

  const closeProfileEditor = () => {
    setEditingProfile(false)
    setProfileDraft(profile)
  }

  const submitProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nickname = profileDraft.nickname.trim()
    if (!nickname) return
    if (nickname !== profile.nickname && nicknameEditsRemaining <= 0) return
    onSaveProfile({ ...profileDraft, nickname, initials: nickname.slice(0, 2) })
    if (nickname !== profile.nickname) setNicknameEditsRemaining((remaining) => Math.max(0, remaining - 1))
    setFeedback('资料已更新（仅保存在本次原型会话）')
    setEditingProfile(false)
  }

  const submitApplication = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (applicationKind === 'club') {
      const labels: Record<ClubApplicationField, string> = { entityName: '经营主体名称', legalPhone: '法人手机号', applicationForm: '入驻申请表', businessLicense: '营业执照', legalIdFront: '法人身份证（人像面）', legalIdBack: '法人身份证（国徽面）', authorizationLetter: '授权委托书', servicePriceList: '服务价目表', afterSalesStandard: '售后服务标准', clubName: '俱乐部名称', monthlyTurnover: '当月流水（元）', managerName: '店长姓名', managerPhone: '店长手机号', managerWeChat: '店长微信', managerIdFront: '店长身份证（人像面）', managerIdBack: '店长身份证（国徽面）' }
      onSubmitOnboarding({ kind: '俱乐部入驻', summary: clubApplication.clubName, status: '审核中', content: (Object.keys(labels) as ClubApplicationField[]).map(key => ({ label: labels[key], value: clubApplication[key] })) })
      setApplicationSubmitted((current) => ({ ...current, club: true }))
      setApplicationKind(null)
      setClubApplication(emptyClubApplication)
      setFeedback('申请已提交（仅演示）')
      return
    }
    if (!applicationKind || !applicationName.trim() || !applicationIntro.trim()) return
    setApplicationSubmitted((current) => ({ ...current, [applicationKind]: true }))
    setApplicationKind(null)
    setFeedback('申请已提交（仅演示）')
  }

  const submitClubJoinApplication = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const club = clubs.find((item) => item.id === clubApplicationId)
    if (!club || !clubJoinReason.trim()) return
    setJoinedClubId(club.id)
    setClubMembershipStatus('joining')
    setClubApplicationId(null)
    setClubJoinReason('')
    setFeedback(`已提交加入「${club.name}」的申请`)
  }

  const cancelClubApplication = () => {
    if (clubMembershipStatus === 'joining') {
      setJoinedClubId(null)
      setFeedback('已取消加入申请')
    }
    setClubMembershipStatus('idle')
    setConfirmCancelClubApplication(false)
  }

  if (pageState !== 'normal') return <div className="client-content account-page"><PageStatePanel state={pageState} title={pageState === 'empty' ? '暂时没有内容' : '页面暂不可用'} description={pageState === 'error' ? '加载遇到问题，请重试。' : '当前没有可展示的内容。'} actionLabel={pageState === 'error' ? '重新加载' : '返回个人中心'} onAction={onRetry} /></div>

  return <div className="client-content account-page personal-center-page">
    <ProfileIdentityCard profile={profile} onEdit={() => { setProfileDraft(profile); setEditingProfile(true) }} onOpenFriends={onOpenFriends} onOpenFollowing={() => { selectSection('favorites'); setFavoriteTab('users') }} onOpenFans={() => { selectSection('favorites'); setFavoriteTab('fans') }} />
    <CategoryTabs className="personal-center-tabs" label="个人中心模块" items={sectionItems} value={section} onChange={selectSection} />
    <main className="personal-center-content" aria-live="polite">
        {section === 'profile' && <ProfileOverview profile={profile} onSaveProfile={onSaveProfile} orders={orders} diamondBalance={diamondBalance} beanBalance={beanBalance} onOpenWallet={onOpenWallet} onOpenOrders={onOpenOrders} feedback={feedback} onFeedback={setFeedback} onOpenSetting={setActiveSetting} />}
        {section === 'clubs' && <section className="personal-module personal-club-module">
          {joinedClub ? <article className="client-card personal-club-card" data-club-id={joinedClub.id}><AvatarMark initials={joinedClub.initials} size="md" /><div className="personal-club-card__body"><div className="personal-card-title"><h3>{joinedClub.name}</h3><span className="personal-status">{clubMembershipStatus === 'idle' && <Check size={12} />}{clubMembershipStatus === 'idle' ? '已加入' : '待审核'}</span></div><p>{joinedClub.intro}</p><div className="personal-card-meta"><span><Star size={13} />{joinedClub.rating.toFixed(1)}</span></div></div><div className="personal-club-card__actions">{clubMembershipStatus === 'idle' ? <><button type="button" className="client-button client-button--secondary" onClick={() => onOpenClub(joinedClub.id)}>查看详情</button><button type="button" className="client-button client-button--secondary personal-club-card__leave" onClick={() => setConfirmLeaveClub(true)}>退出俱乐部</button></> : <><button type="button" className="client-button client-button--secondary" disabled>待审核</button><button type="button" className="client-button client-button--secondary" onClick={() => setConfirmCancelClubApplication(true)}>取消申请</button></>}</div></article> : <EmptyPanel icon={<img className="personal-club-empty-art" src={clubOnboardingArt} alt="" />} title="还没有加入俱乐部" action="加入俱乐部" actionClassName="client-button--primary" onAction={() => { setClubSearch(''); setChoosingClub(true) }} />}
          {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
        </section>}
        {section === 'onboarding' && (recruitmentOpen ? <CompanionOnboarding balance={diamondBalance} onBack={() => setRecruitmentOpen(false)} onChat={onAssessmentChat} onRecharge={onAssessmentRecharge} onPay={onAssessmentPay} onSubmitted={(submission) => { onSubmitOnboarding(submission); setRecruitmentOpen(false); setFeedback('支付成功，入驻申请已提交') }} /> : <section className="personal-module">
          <div className="onboarding-card-grid">
            <OnboardingCard art={companionOnboardingArt} icon={<MenuIcon name="profile" size={20} />} title="陪玩入驻" description="选择俱乐部与游戏，报名入驻考核。" submitted={false} onApply={() => { navigateToProfileSection('onboarding', 'companion'); setRecruitmentOpen(true) }} />
            <OnboardingCard art={clubOnboardingArt} icon={<MenuIcon name="club" size={20} />} title="俱乐部入驻" description="提交俱乐部资料，申请在平台展示和招募成员。" submitted={applicationSubmitted.club} onApply={() => { navigateToProfileSection('onboarding', 'club'); setApplicationKind('club'); setClubApplication(emptyClubApplication) }} />
          </div>
          <OnboardingApplicationRecords records={onboardingApplications} />
          {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
        </section>)}
        {section === 'visits' && <section className="personal-module">
          <div className="personal-record-tabs-row"><div className="personal-record-tabs" role="tablist" aria-label="访问记录类型">{([{ id: 'footprints', label: '足迹', count: footprints.length }, { id: 'visitors', label: '访客', count: visitors.length }, { id: 'rooms', label: '进房记录', count: roomVisits.length }] as const).map((tab) => <button type="button" role="tab" aria-selected={visitTab === tab.id} className={visitTab === tab.id ? 'is-active' : ''} key={tab.id} onClick={() => setVisitTab(tab.id)}>{tab.label}<span>{tab.count}</span></button>)}</div><button type="button" className="client-button client-button--secondary client-button--small" onClick={() => setConfirmClearVisitRecords(true)} disabled={!footprints.length && !visitors.length && !roomVisits.length}><MenuIcon name="trash" size={14} />一键清除</button></div>
          <VisitList tab={visitTab} records={visitTab === 'footprints' ? footprints : visitTab === 'visitors' ? visitors : roomVisits} />
        </section>}
        {section === 'gifts' && <section className="personal-module">
          {personalGiftInventory.length ? <div className="personal-gift-list">{personalGiftInventory.map((gift, index) => {
            const GiftIcon = personalGiftIcons[index % personalGiftIcons.length]
            return <article className={`personal-gift-tile${gift.count === 0 ? ' is-unlit' : ''}`} key={gift.id} aria-label={`${gift.name}，收到 ${gift.count} 个`}>
              <span className="personal-gift-tile__icon"><GiftIcon size={23} strokeWidth={1.8} aria-hidden="true" /><span className="personal-gift-tile__art" aria-hidden="true">{personalGiftArtwork[index % personalGiftArtwork.length]}</span></span>
              <strong>{gift.name}</strong>
              <small>{gift.count > 0 ? `×${gift.count}` : '未点亮'}</small>
            </article>
          })}</div> : <EmptyPanel icon={<MenuIcon name="gift" size={22} />} title="还没有收到礼物" />}
        </section>}
        {section === 'favorites' && <section className="personal-module personal-favorites-module">
          <div className="personal-record-tabs" role="tablist" aria-label="我的社交类型">
            {([{ id: 'clubs', label: '关注的俱乐部', count: visibleFavoriteClubs.length }, { id: 'users', label: '关注的用户', count: visibleFavoriteUsers.length }, { id: 'fans', label: '我的粉丝', count: personalFans.length }, { id: 'rooms', label: '收藏的语音房', count: visibleFavoriteVoiceRooms.length }] as const).map((tab) => <button type="button" role="tab" aria-selected={favoriteTab === tab.id} className={favoriteTab === tab.id ? 'is-active' : ''} key={tab.id} onClick={() => setFavoriteTab(tab.id)}>{tab.label}<span>{tab.count}</span></button>)}
          </div>
          <div className="personal-favorite-panel" role="tabpanel">
            {favoriteTab === 'clubs' && (visibleFavoriteClubs.length ? <div className="personal-favorite-grid personal-favorite-grid--clubs">{visibleFavoriteClubs.map((club) => <article className="client-card personal-favorite-card" key={club.id}><AvatarMark initials={club.initials} imageUrl={clubAvatar} size="md" /><div className="personal-favorite-card__body"><div className="personal-favorite-card__heading"><strong>{club.name}</strong><button type="button" className="personal-favorite-remove" onClick={() => requestRemoval('取消关注', club.name, () => setVisibleFavoriteClubs((current) => current.filter((item) => item.id !== club.id)))}>取消关注</button></div><small><UsersRound size={13} />{club.members} 位成员</small></div></article>)}</div> : <EmptyPanel icon={<MenuIcon name="club" size={22} />} title="暂无关注的俱乐部" />)}
            {favoriteTab === 'users' && (visibleFavoriteUsers.length ? <div className="personal-favorite-grid personal-favorite-grid--users">{visibleFavoriteUsers.map((user) => <article className="client-card personal-favorite-card" key={user.id}><AvatarMark initials={user.initials} identityId={user.userId} size="md" /><div className="personal-favorite-card__body"><div className="personal-favorite-card__heading"><strong><UserNameWithLevel name={user.name} identityId={user.name} /></strong><button type="button" className="personal-favorite-remove" onClick={() => removeFollowedUser(user.id, user.name)}>{isMutualFollow(user.id) ? '互相关注' : '取消关注'}</button></div><div className="personal-favorite-user-meta"><span>ID：{user.userId}</span><GenderAgeBadge gender={user.gender} age={user.age} /></div></div></article>)}</div> : <EmptyPanel icon={<UsersRound size={22} />} title="暂无关注的用户" />)}
            {favoriteTab === 'fans' && (personalFans.length ? <div className="personal-favorite-grid personal-favorite-grid--users">{personalFans.map((fan) => <article className="client-card personal-favorite-card" key={fan.id}><AvatarMark initials={fan.initials} identityId={fan.userId} size="md" /><div className="personal-favorite-card__body"><div className="personal-favorite-card__heading"><strong><UserNameWithLevel name={fan.name} identityId={fan.name} /></strong><button type="button" className="personal-favorite-remove" onClick={() => visibleFavoriteUsers.some((user) => user.id === fan.id) ? removeFollowedUser(fan.id, fan.name) : followFan(fan)}>{visibleFavoriteUsers.some((user) => user.id === fan.id) ? '互相关注' : '回关'}</button></div><div className="personal-favorite-user-meta"><span>ID：{fan.userId}</span><GenderAgeBadge gender={fan.gender} age={fan.age} /></div><small>{fan.followedAt}</small></div></article>)}</div> : <EmptyPanel icon={<UsersRound size={22} />} title="暂无粉丝" />)}
            {favoriteTab === 'rooms' && (visibleFavoriteVoiceRooms.length ? <div className="personal-favorite-grid personal-favorite-grid--rooms">{visibleFavoriteVoiceRooms.map((room) => <article className="client-card personal-favorite-room" key={room.id}><div className="personal-favorite-room__icon"><MenuIcon name="voice-room" size={19} /></div><div className="personal-favorite-card__body"><div className="personal-favorite-card__heading"><strong>{room.name}</strong><button type="button" className="personal-favorite-remove" onClick={() => requestRemoval('取消收藏', room.name, () => setVisibleFavoriteVoiceRooms((current) => current.filter((item) => item.id !== room.id)))}>取消收藏</button></div><small><UserNameWithLevel name={room.owner} identityId={room.owner} /><span>{room.occupants}</span></small></div></article>)}</div> : <EmptyPanel icon={<MenuIcon name="voice-room" size={22} />} title="暂无收藏的语音房" />)}
          </div>
        </section>}
        {section === 'wealth' && <WealthLevelSection />}
    </main>

    {removalDialog}
    {choosingClub && <DialogPanel overlayId="choose-club-dialog" title="加入俱乐部" description="选择想要申请加入的俱乐部。" onClose={() => setChoosingClub(false)} width={620} footer={<button type="button" className="client-button client-button--secondary" onClick={() => setChoosingClub(false)}>关闭</button>}><label className="personal-club-search"><MenuIcon name="search" size={16} /><input type="search" aria-label="搜索俱乐部名称" placeholder="搜索俱乐部名称" value={clubSearch} onChange={event => setClubSearch(event.target.value)} />{clubSearch && <button type="button" aria-label="清空俱乐部搜索" onClick={() => setClubSearch('')}><MenuIcon name="close" size={15} /></button>}</label><div className="personal-club-picker" aria-live="polite">{filteredJoiningClubs.map((club) => <article className="client-card personal-club-card" data-club-id={club.id} key={club.id}><AvatarMark initials={club.initials} size="md" /><div className="personal-club-card__body"><div className="personal-card-title"><h3>{club.name}</h3></div><p>{club.intro}</p><div className="personal-card-meta"><span><Star size={13} />{club.rating.toFixed(1)}</span></div></div><div className="personal-club-card__actions"><button type="button" className="client-button client-button--primary" onClick={() => { setChoosingClub(false); setClubApplicationId(club.id); setClubJoinReason('') }}>加入</button></div></article>)}{!filteredJoiningClubs.length && <p className="personal-setting-empty">未找到匹配的俱乐部</p>}</div></DialogPanel>}
    {clubApplicationId && <DialogPanel overlayId="club-join-application-dialog" title="加入俱乐部申请" description={`申请加入「${clubs.find((club) => club.id === clubApplicationId)?.name ?? ''}」。`} onClose={() => setClubApplicationId(null)} width={560} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => { setClubApplicationId(null); setChoosingClub(true) }}>返回选择</button><button type="submit" form="club-join-application" className="client-button client-button--primary" disabled={!clubJoinReason.trim()}>提交申请</button></>}>
      <form id="club-join-application" className="personal-club-application" onSubmit={submitClubJoinApplication}><label className="personal-field">加入原因<textarea required maxLength={200} rows={5} value={clubJoinReason} onChange={(event) => setClubJoinReason(event.target.value)} placeholder="介绍一下你想加入俱乐部的原因" /></label><small>{clubJoinReason.length}/200</small></form>
    </DialogPanel>}
    {confirmCancelClubApplication && joinedClub && <ConfirmationDialog overlayId="cancel-club-application-dialog" title="取消申请" message={clubMembershipStatus === 'leaving'
      ? `确定取消退出「${joinedClub.name}」的申请吗？取消后，您将继续留在俱乐部。`
      : `确定不加入「${joinedClub.name}」了吗？取消后，本次申请将不再审核。`} cancelLabel="返回" confirmLabel="确认取消申请" onCancel={() => setConfirmCancelClubApplication(false)} onConfirm={cancelClubApplication} />}
    {confirmLeaveClub && joinedClub && <ConfirmationDialog overlayId="leave-club-confirmation" title="退出俱乐部" message={`确定退出「${joinedClub.name}」吗？复核通过后，您将失去俱乐部的所有角色和权限。`} confirmLabel="确认退出" onCancel={() => setConfirmLeaveClub(false)} onConfirm={() => { setConfirmLeaveClub(false); setClubMembershipStatus('leave-submitted') }} />}
    {clubMembershipStatus === 'leave-submitted' && <ConfirmationDialog
      overlayId="leave-club-ticket-submitted"
      title="退出俱乐部"
      message="退出工单已提交，请等待俱乐部复核。"
      confirmLabel="知道了"
      onConfirm={() => setClubMembershipStatus('leaving')}
    />}
    {confirmClearVisitRecords && <ConfirmationDialog overlayId="clear-personal-visit-records-dialog" title="清除访问记录" message="确认清除足迹、访客和进房记录的全部内容吗？清除后所有访问记录将无法恢复哦~" confirmLabel="确认清除" onCancel={() => setConfirmClearVisitRecords(false)} onConfirm={() => { setFootprints([]); setVisitors([]); setRoomVisits([]); setConfirmClearVisitRecords(false); onNotify('访问记录已清除') }} />}
    {cropRequest && <ImageCropDialog files={cropRequest.files} aspect={1} onClose={() => setCropRequest(null)} onSave={(image) => setProfileDraft(current => cropRequest.kind === 'avatar' ? { ...current, avatarDataUrl: image } : { ...current, lifePhotoDataUrls: [...current.lifePhotoDataUrls, image] })} />}
    {editingProfile && <DialogPanel overlayId="edit-player-profile-dialog" title="编辑个人资料" onClose={closeProfileEditor} width={560} footer={<><button type="button" className="client-button client-button--secondary" onClick={closeProfileEditor}>取消</button><button type="submit" form="edit-player-profile" className="client-button client-button--primary" disabled={!profileDraft.nickname.trim()}>保存资料</button></>}>
      <form id="edit-player-profile" className="personal-profile-form" onSubmit={submitProfile}>
        <div className="personal-avatar-editor"><label className="personal-avatar-editor__upload" aria-label="更换头像"><AvatarMark initials={profileDraft.initials} imageUrl={profileDraft.avatarDataUrl} size="lg" isDemoUser /><span className="personal-avatar-editor__edit-icon" aria-hidden="true"><MenuIcon name="edit" size={13} /></span><input type="file" accept="image/*" aria-label="更换头像" onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ''; if (file) setCropRequest({ files: [file], kind: 'avatar' }) }} /></label></div>
        <label className="personal-field">昵称<span className="personal-counted-field"><input required maxLength={16} disabled={nicknameEditsRemaining === 0} value={profileDraft.nickname} onChange={(event) => setProfileDraft((current) => ({ ...current, nickname: event.target.value }))} /><small className="personal-field__counter" aria-live="polite">{Array.from(profileDraft.nickname).length}/16</small></span><small className="personal-field__hint">剩余修改次数 {nicknameEditsRemaining} 次</small></label>
        <label className="personal-field">生日<DatePicker className="personal-date-picker" label="生日" value={profileDraft.birthday} onChange={(birthday) => setProfileDraft((current) => ({ ...current, birthday }))} /></label>
        <label className="personal-field personal-field--full">签名<span className="personal-counted-field personal-counted-field--textarea"><textarea rows={3} maxLength={50} value={profileDraft.signature} onChange={(event) => setProfileDraft((current) => ({ ...current, signature: event.target.value }))} placeholder="写一句介绍自己" /><small className="personal-field__counter" aria-live="polite">{Array.from(profileDraft.signature).length}/50</small></span></label>
        <UserTagPicker tags={profileDraft.tags} onChange={tags => setProfileDraft(current => ({ ...current, tags }))} />
        <section className="personal-life-photo-editor personal-field--full" aria-label="编辑生活照"><div className="personal-life-photo-editor__heading"><strong>生活照</strong><label className="client-button client-button--secondary personal-upload-button"><MenuIcon name="upload" size={14} />添加照片<input type="file" accept="image/*" multiple aria-label="添加生活照，可多选" onChange={(event) => { const files = Array.from(event.currentTarget.files ?? []); event.currentTarget.value = ''; if (files.length) setCropRequest({ files, kind: 'photo' }) }} /></label></div><div className="personal-life-photo-grid">{profileDraft.lifePhotoDataUrls.map((image, index) => <div className="personal-life-photo" key={`${index}-${image.slice(-24)}`}><img data-demo-image={demoImageKind(image)} src={image} alt={`生活照 ${index + 1}`} /><button type="button" aria-label={`移除第 ${index + 1} 张生活照`} onClick={() => setProfileDraft((current) => ({ ...current, lifePhotoDataUrls: current.lifePhotoDataUrls.filter((_, photoIndex) => photoIndex !== index) }))}><MenuIcon name="close" size={13} /></button></div>)}</div></section>
      </form>
    </DialogPanel>}
    {applicationKind && <DialogPanel overlayId="onboarding-application-dialog" className={applicationKind === 'club' ? 'personal-onboarding-dialog' : ''} title={applicationKind === 'companion' ? '陪玩入驻申请' : '俱乐部入驻申请'} description={applicationKind === 'companion' ? '填写基础资料并提交演示申请。' : undefined} onClose={() => setApplicationKind(null)} width={applicationKind === 'club' ? 920 : 560} footer={<>{applicationKind !== 'club' && <button type="button" className="client-button client-button--secondary" onClick={() => setApplicationKind(null)}>取消</button>}<button type="submit" form="onboarding-application" className="client-button client-button--primary" disabled={applicationKind === 'companion' && (!applicationName.trim() || !applicationIntro.trim())}>提交申请</button></>}>
      {applicationKind === 'club' ? <form id="onboarding-application" className="club-onboarding-form" noValidate onSubmit={submitApplication}>
        <ApplicationSection title="经营主体">
          <ApplicationTextField label="经营主体名称" value={clubApplication.entityName} required onChange={(value) => setClubApplication((current) => ({ ...current, entityName: value }))} />
          <ApplicationTextField label="法人手机号" value={clubApplication.legalPhone} required type="tel" onChange={(value) => setClubApplication((current) => ({ ...current, legalPhone: value }))} />
          <ApplicationFileField label="入驻申请表" value={clubApplication.applicationForm} description="仅支持PDF格式，需加盖公章，单个文件大小限制≤20MB" required accept=".pdf" allowedExtensions={['pdf']} maxSizeBytes={20 * 1024 * 1024} onInvalidFile={(message) => onNotify(message)} onChange={(value) => setClubApplication((current) => ({ ...current, applicationForm: value }))} />
          <ApplicationFileField label="营业执照" value={clubApplication.businessLicense} description="上传营业执照原件，需完整展示执照边框，文字、印章等清晰、无遮挡、无反光，支持jpg/jpeg/png" required accept=".jpg,.jpeg,.png" allowedExtensions={['jpg', 'jpeg', 'png']} onChange={(value) => setClubApplication((current) => ({ ...current, businessLicense: value }))} />
          <ApplicationFileField label="法人身份证（人像面）" value={clubApplication.legalIdFront} required accept="image/*" onChange={(value) => setClubApplication((current) => ({ ...current, legalIdFront: value }))} />
          <ApplicationFileField label="法人身份证（国徽面）" value={clubApplication.legalIdBack} required accept="image/*" onChange={(value) => setClubApplication((current) => ({ ...current, legalIdBack: value }))} />
          <ApplicationFileField label="授权委托书" value={clubApplication.authorizationLetter} accept=".pdf,.doc,.docx" onChange={(value) => setClubApplication((current) => ({ ...current, authorizationLetter: value }))} />
          <ApplicationFileField label="服务价目表" value={clubApplication.servicePriceList} accept=".pdf,.xls,.xlsx,.doc,.docx" onChange={(value) => setClubApplication((current) => ({ ...current, servicePriceList: value }))} />
          <ApplicationFileField label="售后服务标准" value={clubApplication.afterSalesStandard} accept=".pdf,.doc,.docx" onChange={(value) => setClubApplication((current) => ({ ...current, afterSalesStandard: value }))} />
        </ApplicationSection>
        <ApplicationSection title="俱乐部信息">
          <ApplicationTextField label="俱乐部名称" value={clubApplication.clubName} required onChange={(value) => setClubApplication((current) => ({ ...current, clubName: value }))} />
          <ApplicationTextField label="当月流水（元）" value={clubApplication.monthlyTurnover} required type="number" min="0" onChange={(value) => setClubApplication((current) => ({ ...current, monthlyTurnover: value }))} />
          <ApplicationTextField label="店长姓名" value={clubApplication.managerName} required onChange={(value) => setClubApplication((current) => ({ ...current, managerName: value }))} />
          <ApplicationTextField label="店长手机号" value={clubApplication.managerPhone} required type="tel" onChange={(value) => setClubApplication((current) => ({ ...current, managerPhone: value }))} />
          <ApplicationTextField label="店长微信" value={clubApplication.managerWeChat} required onChange={(value) => setClubApplication((current) => ({ ...current, managerWeChat: value }))} />
          <ApplicationFileField label="店长身份证（人像面）" value={clubApplication.managerIdFront} required accept="image/*" onChange={(value) => setClubApplication((current) => ({ ...current, managerIdFront: value }))} />
          <ApplicationFileField label="店长身份证（国徽面）" value={clubApplication.managerIdBack} required accept="image/*" onChange={(value) => setClubApplication((current) => ({ ...current, managerIdBack: value }))} />
        </ApplicationSection>
      </form> : <form id="onboarding-application" className="personal-profile-form" onSubmit={submitApplication}>
        <label className="personal-field">申请昵称<input required maxLength={30} value={applicationName} onChange={(event) => setApplicationName(event.target.value)} /></label>
        <div className="personal-field">
          <span>擅长游戏</span>
          <DirectorySelect label="擅长游戏" value={applicationGame} onChange={setApplicationGame}
            scrollContainer=".windows-dialog-panel__content"
            options={games.filter(game => game.id !== 'all').map(game => ({ value: game.id, label: game.name }))} />
        </div>
        <label className="personal-field personal-field--full">个人介绍<textarea required maxLength={200} rows={4} value={applicationIntro} onChange={(event) => setApplicationIntro(event.target.value)} placeholder="填写介绍" /></label>
        <p className="personal-demo-note personal-field--full">申请状态仅在当前原型会话中展示，不代表正式审核结果。</p>
      </form>}
    </DialogPanel>}
    {activeSetting === 'security' && <AccountSecurityDialog onReturnLogin={onLogout} onOpenSupport={onOpenSupport} initialView={initialSecurityView} phone={boundPhone} onSavePhone={onSaveBoundPhone} endedDeviceIds={endedDeviceIds} onEndDevice={onEndDevice} diamondBalance={diamondBalance} beanBalance={beanBalance} realNameEntryClicks={realNameEntryClicks} onRealNameEntryClick={() => { const params = new URLSearchParams(window.location.hash.slice(1)); const wasViewed = realNameEntryClicks > 0 || params.get('realNameVisited') === '1' || Number(sessionStorage.getItem('personal-real-name-entry-clicks') ?? '0') > 0; const isVerified = !wasViewed; const nextClickCount = Math.max(1, realNameEntryClicks + 1); setRealNameEntryClicks(nextClickCount); sessionStorage.setItem('personal-real-name-entry-clicks', String(nextClickCount)); params.set('page', 'profile'); params.set('tool', 'identity-verification'); params.set('realNameVisited', '1'); if (isVerified) params.set('security', 'real-name'); else { params.set('security', 'flow'); setActiveSetting(null) } window.location.hash = params.toString(); return isVerified }} onNavigateClosure={() => navigateToProfileSection('cancel-account')} onBackFromRealName={() => navigateToProfileSection('profile')} onClose={() => { setActiveSetting(null); if (initialSecurityView === 'real-name') navigateToProfileSection('profile') }} />}
    {activeSetting === 'blacklist' && <BlacklistDialog profiles={blockedProfiles} onRemove={onUnblockProfile} onClose={() => setActiveSetting(null)} />}
    {activeSetting === 'logout' && <ConfirmationDialog overlayId="logout-confirmation-dialog" title="退出登录" message="确认退出当前账号并返回登陆页吗？" confirmLabel="确认退出" onCancel={() => setActiveSetting(null)} onConfirm={onLogout} />}
  </div>
}

function ProfileIdentityCard({ profile, onEdit, onOpenFriends, onOpenFollowing, onOpenFans }: {
  profile: PlayerProfile
  onEdit: () => void
  onOpenFriends: () => void
  onOpenFollowing: () => void
  onOpenFans: () => void
}) {
  const [playerIdCopyFeedback, setPlayerIdCopyFeedback] = useState('')
  return <section className="client-card account-profile-card personal-profile-card"><AvatarMark initials={profile.initials} imageUrl={profile.avatarDataUrl} identityId={profile.userId} size="lg" isDemoUser /><div className="account-profile-card__identity"><div className="personal-profile-name"><h2><UserNameWithLevel name={profile.nickname} identityId={profile.userId} /></h2><button type="button" className="client-button client-button--secondary personal-profile-edit" onClick={onEdit}><MenuIcon name="edit" size={14} />编辑资料</button></div><div className="personal-profile-meta"><span className="personal-user-id"><button type="button" className="client-profile-popover__user-id" onClick={() => { void (async () => { try { if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable'); await navigator.clipboard.writeText(profile.userId); setPlayerIdCopyFeedback('复制成功') } catch { setPlayerIdCopyFeedback('复制失败，请重试') } })() }} aria-label={`复制用户 ID ${profile.userId}`} title="点击复制 ID">{profile.userId}<MenuIcon name="copy" size={12} /></button>{playerIdCopyFeedback && <FeedbackToast message={playerIdCopyFeedback} variant={playerIdCopyFeedback === '复制成功' ? 'success' : 'error'} onDismiss={() => setPlayerIdCopyFeedback('')} />}</span><GenderAgeBadge gender={profile.gender} age={calculateAge(profile.birthday)} />{profile.realNameVerified && <span className="client-badge verified-identity-badge" aria-label="已实名">已实名</span>}</div><UserTags tags={profile.tags} /><p className="personal-profile-signature">{profile.signature || '暂无签名'}</p></div><div className="account-social-stats"><Metric label="朋友" value={profile.friends} onClick={onOpenFriends} /><Metric label="关注" value={profile.following} onClick={onOpenFollowing} /><Metric label="粉丝" value={profile.followers} onClick={onOpenFans} /></div></section>
}

function ProfileOverview({ profile, onSaveProfile, orders, diamondBalance, beanBalance, onOpenWallet, onOpenOrders, feedback, onFeedback, onOpenSetting }: {
  profile: PlayerProfile
  onSaveProfile: (profile: PlayerProfile) => void
  orders: ClientOrder[]
  diamondBalance: number
  beanBalance: number
  onOpenWallet: () => void
  onOpenOrders: () => void
  feedback: string
  onFeedback: (feedback: string) => void
  onOpenSetting: (setting: 'security' | 'blacklist' | 'logout') => void
}) {
  const [lifePhotoIndex, setLifePhotoIndex] = useState(0)
  const handleLifePhotoUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    if (!files.length) return
    void Promise.all(files.map(readImageFile)).then((images) => {
      const lifePhotoDataUrls = [...profile.lifePhotoDataUrls, ...images]
      onSaveProfile({ ...profile, lifePhotoDataUrls })
      setLifePhotoIndex(lifePhotoDataUrls.length - 1)
      onFeedback('生活照已添加（仅保存在本次原型会话）')
    }).catch(() => onFeedback('部分生活照无法读取，请重新选择'))
  }
  const lifePhotoCount = profile.lifePhotoDataUrls.length
  const visibleLifePhotoIndex = lifePhotoCount ? lifePhotoIndex % lifePhotoCount : 0
  useEffect(() => {
    if (lifePhotoCount < 2) return
    const timer = window.setTimeout(() => setLifePhotoIndex((index) => (index % lifePhotoCount + 1) % lifePhotoCount), 10000)
    return () => window.clearTimeout(timer)
  }, [lifePhotoCount, visibleLifePhotoIndex])
  const pendingOrderCount = orders.filter((order) => order.status === '待接单' || order.status === '待服务').length
  const activeOrderCount = orders.filter((order) => order.status === '服务中').length
  const settings = [
    { id: 'security', label: '账号安全', icon: 'lock' },
    { id: 'blacklist', label: '黑名单', icon: 'blacklist' },
    { id: 'logout', label: '退出登录', icon: 'logout' },
  ] as const
  return <section className="personal-module personal-profile-module">
    <div className="personal-account-overview">
      <section className="client-card personal-life-photos"><header><h3>生活照</h3><label className="client-button client-button--secondary client-button--small personal-life-photo-upload"><MenuIcon name="upload" size={14} />上传<input type="file" accept="image/*" multiple aria-label="上传生活照，可多选" onChange={handleLifePhotoUpload} /></label></header>{lifePhotoCount ? <ImageLightbox overlayId="personal-life-photos" images={profile.lifePhotoDataUrls} label="生活照">{(openImage) => <><button type="button" className="personal-life-photo-stage" aria-label="查看生活照大图" onClick={() => openImage(visibleLifePhotoIndex)}><img data-demo-image={demoImageKind(profile.lifePhotoDataUrls[visibleLifePhotoIndex])} src={profile.lifePhotoDataUrls[visibleLifePhotoIndex]} alt={`生活照 ${visibleLifePhotoIndex + 1}`} /></button><div className="personal-life-photo-thumbnails" role="group" aria-label="选择生活照">{profile.lifePhotoDataUrls.map((image, index) => <button type="button" key={`${index}-${image.slice(-24)}`} className={index === visibleLifePhotoIndex ? 'is-selected' : ''} aria-label={`查看生活照 ${index + 1}`} aria-pressed={index === visibleLifePhotoIndex} onClick={() => { setLifePhotoIndex(index); openImage(index) }}><img data-demo-image={demoImageKind(image)} src={image} alt="" /></button>)}</div></>}</ImageLightbox> : <p>暂无生活照</p>}</section>
      <div className="personal-summary-stack">
        <section className="client-card personal-summary-card"><div className="client-section-heading"><div><h2>钱包</h2></div><button type="button" className="client-text-button" onClick={onOpenWallet}>钱包总览 <MenuIcon name="chevron-right" size={15} /></button></div><div className="personal-summary-values"><BalanceMini icon={<Coins size={16} />} label="金豆" value={diamondBalance} /><BalanceMini icon={<WalletCards size={16} />} label="糖豆" value={beanBalance} /></div></section>
        <section className="client-card personal-summary-card"><div className="client-section-heading"><div><h2>订单</h2></div><button type="button" className="client-text-button" onClick={onOpenOrders}>全部订单 <MenuIcon name="chevron-right" size={15} /></button></div><div className="personal-order-stats"><button type="button" onClick={onOpenOrders}><span>全部订单</span><strong>{orders.length}</strong></button><button type="button" onClick={onOpenOrders}><span>待处理</span><strong>{pendingOrderCount}</strong></button><button type="button" onClick={onOpenOrders}><span>服务中</span><strong>{activeOrderCount}</strong></button></div></section>
        <section className="client-card account-settings-card"><div className="client-section-heading"><div><h2>常用设置</h2></div><MenuIcon name="settings" size={18} /></div><div className="account-settings-list">{settings.map((item) => <button type="button" key={item.id} onClick={() => onOpenSetting(item.id)}><MenuIcon name={item.icon} size={17} /><span>{item.label}</span><MenuIcon name="chevron-right" size={16} /></button>)}</div>{feedback && <FeedbackToast message={feedback} onDismiss={() => onFeedback('')} />}</section>
      </div>
    </div>
  </section>
}

function WealthLevelSection() {
  const current = wealthLevels.find((item) => item.level === currentWealthLevel) ?? wealthLevels[0]
  const next = wealthLevels.find((item) => item.level === currentWealthLevel + 1)
  const progress = next ? Math.min(100, Math.max(0, ((currentWealthValue - current.requiredWealth) / (next.requiredWealth - current.requiredWealth)) * 100)) : 100
  const benefits = [
    { key: 'profileStyle', label: '资料卡标识' },
    { key: 'entranceEffect', label: '进场效果' },
    { key: 'weeklyGift', label: '每周礼物' },
    { key: 'giftDiscount', label: '赠礼优惠' },
  ] as const
  return <section className="personal-module personal-wealth-module">
    <section className="client-card personal-wealth-current">
      <div className="personal-wealth-current__level"><WealthLevelIcon className="personal-wealth-current__emblem" level={currentWealthLevel} /><span className="personal-wealth-badge personal-wealth-badge--large"><MenuIcon name="wealth" size={19} />V{currentWealthLevel}</span><div><span className="client-eyebrow">当前财富等级</span><h3>V{currentWealthLevel} · {current.profileStyle}</h3></div></div>
      <div className="personal-wealth-current__progress"><div><span>财富值</span><strong>{currentWealthValue.toLocaleString()}</strong></div><div className="personal-wealth-progress" role="progressbar" aria-label="升级进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><span style={{ width: `${progress}%` }} /></div><small>{next ? `再获得 ${(next.requiredWealth - currentWealthValue).toLocaleString()} 财富值升至 V${next.level}` : '已达到最高等级'}</small></div>
    </section>
    <section className="client-card personal-wealth-benefits"><div className="client-section-heading"><div><span className="client-eyebrow">等级对比</span><h2>等级权益</h2></div></div><div className="personal-wealth-table-wrap"><table className="personal-wealth-table"><thead><tr><th scope="col">等级</th><th scope="col">所需财富值</th>{benefits.map((benefit) => <th scope="col" key={benefit.key}>{benefit.label}</th>)}</tr></thead><tbody>{wealthLevels.map((level) => <tr key={level.level} className={level.level === currentWealthLevel ? 'is-current' : undefined}><th scope="row"><span className="personal-wealth-badge"><MenuIcon name="wealth" size={12} />V{level.level}</span>{level.level === currentWealthLevel && <small>当前</small>}</th><td>{level.requiredWealth.toLocaleString()}</td>{benefits.map((benefit) => <td key={benefit.key}>{level[benefit.key]}</td>)}</tr>)}</tbody></table></div><p className="personal-demo-note">财富等级与权益为本地 mock 展示。</p><div className="personal-wealth-benefits__empty"><img src={wealthBenefitsEmpty} alt="" /><span>敬请期待～</span></div></section>
  </section>
}

const mockDevices = [
  { id: 'device-current', name: 'Windows 客户端', detail: '本设备 · 当前登录', current: true },
  { id: 'device-laptop', name: 'Windows 笔记本', detail: '最近登录：今天 09:42', current: false },
  { id: 'device-phone', name: 'Android 设备', detail: '最近登录：10 月 26 日', current: false },
]

function maskPhone(phone: string) {
  return phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
}

let demoLoginPassword = ''

type SecurityView = 'password' | 'overview' | 'real-name' | 'phone' | 'devices' | 'closure-terms' | 'closure-warning' | 'closure-phone' | 'closure-complete'

function AccountSecurityDialog({ initialView = 'overview', phone, onSavePhone, endedDeviceIds, onEndDevice, diamondBalance, beanBalance, realNameEntryClicks, onRealNameEntryClick, onNavigateClosure, onBackFromRealName, onReturnLogin, onOpenSupport, onClose }: {
  initialView?: SecurityView
  phone: string
  onSavePhone: (phone: string) => void
  endedDeviceIds: string[]
  onEndDevice: (deviceId: string) => void
  diamondBalance: number
  beanBalance: number
  realNameEntryClicks: number
  onRealNameEntryClick: () => boolean
  onNavigateClosure: () => void
  onBackFromRealName: () => void
  onReturnLogin: () => void
  onOpenSupport: () => void
  onClose: () => void
}) {
  const [view, setView] = useState<SecurityView>(initialView)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [code, setCode] = useState('')
  const [pendingDeviceId, setPendingDeviceId] = useState<string | null>(null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [warningAccepted, setWarningAccepted] = useState(false)
  const [codeSent, setCodeSent] = useState(false)
  const [codeCountdown, setCodeCountdown] = useState(0)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  useEffect(() => {
    if (view !== 'phone' || codeCountdown <= 0) return
    const timer = window.setTimeout(() => setCodeCountdown((seconds) => seconds - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [codeCountdown, view])
  const backToOverview = () => { setView('overview'); setError(''); setFeedback('') }
  const beginAccountClosure = () => {
    setView('closure-terms')
    setTermsAccepted(false)
    setWarningAccepted(false)
    setNewPhone('')
    setCode('')
    setCodeSent(false)
    setError('')
    setFeedback('')
    onNavigateClosure()
  }
  const changePhone = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!/^1\d{10}$/.test(newPhone)) { setError('请输入正确的 11 位手机号。'); return }
    if (!/^\d{6}$/.test(code)) { setError('请输入 6 位数字验证码。'); return }
    onSavePhone(newPhone)
    setNewPhone('')
    setCode('')
    setView('overview')
    setFeedback('手机号已更新')
  }
  const completeClosure = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!/^1\d{10}$/.test(newPhone)) { setError('请输入正确的 11 位手机号。'); return }
    setView('closure-complete')
  }
  const pendingDevice = mockDevices.find((device) => device.id === pendingDeviceId)
  const activeTitle = view === 'overview' ? '账号安全' : view === 'real-name' ? '实名认证信息' : view === 'password' ? (demoLoginPassword ? '修改登录密码' : '创建登录密码') : view === 'phone' ? '修改手机号' : view === 'devices' ? '登录设备' : view.startsWith('closure') ? '注销账号' : '结束登录'
  const activeDescription = view === 'password' ? '' : view === 'overview' ? '管理账号信息和登录设备。' : view === 'real-name' ? '当前账号已完成实名认证。' : view === 'phone' ? '验证新手机号后更新绑定信息。' : view === 'devices' ? '查看并管理登录中的设备。' : view === 'closure-terms' ? '请阅读注销账号协议。' : view === 'closure-warning' ? '请确认注销后果及账户余额。' : view === 'closure-phone' ? '验证绑定手机号后完成注销。' : view === 'closure-complete' ? '' : '确认结束该设备登录。'
  if (pendingDevice) return <ConfirmationDialog overlayId="account-security-dialog" title="结束登录"
    message={activeDescription} confirmLabel="确认结束登录" onCancel={() => setPendingDeviceId(null)} onDismiss={onClose}
    onConfirm={() => { onEndDevice(pendingDevice.id); setPendingDeviceId(null); setFeedback('已结束该设备的登录') }}>
    <div className="personal-setting-confirm"><strong>结束「{pendingDevice.name}」的登录？</strong></div>
  </ConfirmationDialog>
  const footer = view === 'overview' ? null : view === 'closure-complete'
      ? <><button type="button" className="client-button client-button--secondary" onClick={onOpenSupport}>联系客服</button><button type="button" className="client-button client-button--primary" onClick={onReturnLogin}>返回登录</button></>
      : view === 'devices' || view === 'real-name'
      ? <button type="button" className="client-button client-button--primary personal-security-back" onClick={() => { backToOverview(); if (view === 'real-name') onBackFromRealName() }}>返回</button>
      : view === 'password'
        ? <><button type="button" className="client-button client-button--secondary" onClick={backToOverview}>返回</button><button type="submit" form="personal-password-form" className="client-button client-button--primary">确认</button></>
      : view === 'phone'
        ? <><button type="button" className="client-button client-button--secondary" onClick={backToOverview}>返回</button><button type="submit" form="personal-phone-form" className="client-button client-button--primary">确认更换</button></>
        : view === 'closure-terms'
          ? <><button type="button" className="client-button client-button--secondary" onClick={backToOverview}>返回</button><button type="button" className="client-button client-button--primary" disabled={!termsAccepted} onClick={() => { setView('closure-warning'); setError('') }}>下一步</button></>
          : view === 'closure-warning'
            ? <><button type="button" className="client-button client-button--secondary" onClick={() => setView('closure-terms')}>返回</button><button type="button" className="client-button client-button--primary" disabled={!warningAccepted} onClick={() => { setView('closure-phone'); setError('') }}>下一步</button></>
            : <><button type="button" className="client-button client-button--secondary" onClick={() => setView('closure-warning')}>返回</button><button type="submit" form="account-closure-phone-form" className="client-button client-button--primary">确认注销</button></>
  return <DialogPanel overlayId="account-security-dialog" className={view === 'real-name' ? 'identity-flow-dialog identity-flow-dialog--verified' : view.startsWith('closure-') ? `personal-closure-dialog${view === 'closure-complete' ? ' personal-closure-dialog--complete' : ''}` : undefined} title={activeTitle} description={activeDescription} onClose={onClose} width={480} footer={footer}>
    {view === 'overview' ? <div className="personal-security-menu">
        <button type="button" className="personal-security-menu__row" onClick={() => { if (onRealNameEntryClick()) setView('real-name') }}><span><strong>实名认证</strong><small>{realNameEntryClicks === 0 ? '已实名' : '未实名'}</small></span><MenuIcon name="chevron-right" size={17} /></button>
        <button type="button" className="personal-security-menu__row" onClick={() => { setView('phone'); setError(''); setFeedback(''); setCodeSent(false); setNewPhone(''); setCode('') }}><span><strong>手机号</strong><small>{maskPhone(phone)}</small></span><MenuIcon name="chevron-right" size={17} /></button>
        <button type="button" className="personal-security-menu__row" onClick={() => { setOldPassword(''); setNewPassword(''); setConfirmPassword(''); setError(''); setView('password') }}><span><strong>登录密码</strong><small>{demoLoginPassword ? '已设置' : '未设置'}</small></span><MenuIcon name="chevron-right" size={17} /></button>
        <button type="button" className="personal-security-menu__row" onClick={() => { setView('devices'); setError('') }}><span><strong>登录设备</strong><small>{mockDevices.filter((device) => !endedDeviceIds.includes(device.id)).length} 台设备</small></span><MenuIcon name="chevron-right" size={17} /></button>
        <button type="button" className="personal-security-menu__row is-danger" onClick={beginAccountClosure}><span><strong>注销账号</strong><small>注销后账号相关信息将按协议处理</small></span><MenuIcon name="chevron-right" size={17} /></button>
        {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
      </div>
      : view === 'password' ? <form id="personal-password-form" className="personal-security-form" onSubmit={(event) => { event.preventDefault(); if (demoLoginPassword && oldPassword !== demoLoginPassword) return setError('原密码不正确。'); if (!newPassword) return setError('请输入新密码。'); if (newPassword !== confirmPassword) return setError('两次输入的密码不一致。'); demoLoginPassword = newPassword; setOldPassword(''); setNewPassword(''); setConfirmPassword(''); setError(''); setView('overview'); setFeedback('登录密码已保存') }}>{demoLoginPassword && <label className="personal-setting-field">原密码<input type="password" autoComplete="current-password" value={oldPassword} onChange={(event) => setOldPassword(event.target.value)} placeholder="请输入原密码" /></label>}<label className="personal-setting-field">新密码<input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="请输入新密码" /></label><label className="personal-setting-field">确认新密码<input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="请再次输入新密码" /></label>{error && <p className="personal-setting-error" role="alert">{error}</p>}</form>
      : view === 'phone' ? <form id="personal-phone-form" className="personal-security-form" onSubmit={changePhone}><div className="personal-bound-phone"><span>当前手机号</span><strong>{maskPhone(phone)}</strong></div><label className="personal-setting-field" htmlFor="personal-new-phone">新手机号<input id="personal-new-phone" type="tel" inputMode="numeric" maxLength={11} placeholder="请输入 11 位手机号" value={newPhone} onChange={(event) => { setNewPhone(event.target.value.replace(/\D/g, '').slice(0, 11)); setError('') }} /></label><div className="personal-setting-field"><label htmlFor="personal-phone-code">验证码</label><div className="personal-code-field"><input id="personal-phone-code" inputMode="numeric" maxLength={6} placeholder="输入 6 位验证码" value={code} onChange={(event) => { setCode(event.target.value.replace(/\D/g, '').slice(0, 6)); setError('') }} /><button type="button" className="client-button client-button--secondary" disabled={codeCountdown > 0} onClick={() => { if (!/^1\d{10}$/.test(newPhone)) { setError('请先输入正确的 11 位手机号。'); return } setCodeSent(true); setCodeCountdown(60); setFeedback('验证码已发送（演示：任意 6 位数字均可通过）'); setError('') }}>{codeCountdown > 0 ? `${codeCountdown}秒后重新获取` : codeSent ? '重新获取' : '获取验证码'}</button></div></div>{error && <p className="personal-setting-error" role="alert">{error}</p>}{feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}</form>
      : view === 'real-name' ? <dl className="personal-real-name-details"><div><dt>姓名</dt><dd>张**</dd></div><div><dt>身份证</dt><dd>350***********0014</dd></div></dl>
      : view === 'devices' ? <div className="personal-device-list">{mockDevices.filter((device) => !endedDeviceIds.includes(device.id)).map((device) => <article key={device.id}><span className="personal-device-icon"><Monitor size={17} /></span><div><strong>{device.name}{device.current && <small>当前设备</small>}</strong><span>{device.detail}</span></div>{device.current ? <span className="personal-device-current">当前使用</span> : <button type="button" className="client-button client-button--secondary" onClick={() => setPendingDeviceId(device.id)}>结束登录</button>}</article>)}{mockDevices.every((device) => endedDeviceIds.includes(device.id)) && <p className="personal-setting-empty">暂无其他登录设备</p>}{feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}</div>
      : view === 'closure-terms' ? <div className="personal-closure-content"><div className="personal-closure-terms"><h3>注销账号协议</h3><p>请在继续前仔细阅读。以下内容为原型演示文案，正式协议以平台公布内容为准。</p><h4>一、注销后的影响</h4><p>账号注销完成后，账号资料、历史数据及内容记录将按平台规则处理；注销操作不可撤回。</p><h4>二、注销前请确认</h4><p>请确认账号不存在未完成订单、待处理售后或其他未结束事项。注销后，已产生的权益及服务将无法继续使用。</p><h4>三、账户资产</h4><p>账户中的金豆、糖豆、优惠券及其他权益，请在注销前妥善处理。注销完成后，剩余资产将无法继续使用或找回。</p><h4>四、账号关联</h4><p>注销后，原手机号可按平台规则重新注册；账号历史信息无法恢复。</p></div><label className="personal-closure-check"><input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} /><span>我已阅读并同意《注销账号协议》</span></label></div>
      : view === 'closure-warning' ? <div className="personal-closure-content"><div className="personal-closure-warning"><p>您即将注销账号，<strong>注销操作不可撤回</strong>。</p><ul><li>账号下的资料、历史数据与内容记录将按平台规则处理，无法恢复。</li><li>账号下资产及权益将失效，请提前妥善处理。</li><li>正在进行中的订单、服务或售后可能影响注销，请确认已处理完毕。</li></ul></div><section className="personal-closure-balance"><h3>钱包余额</h3><div><span><Coins size={17} />金豆</span><strong>{diamondBalance.toLocaleString('zh-CN')}</strong></div><div><span><WalletCards size={17} />糖豆</span><strong>{beanBalance.toLocaleString('zh-CN')}</strong></div></section><label className="personal-closure-check"><input type="checkbox" checked={warningAccepted} onChange={(event) => setWarningAccepted(event.target.checked)} /><span>我已阅读并理解注销带来的全部损失。</span></label></div>
      : view === 'closure-phone' ? <form id="account-closure-phone-form" className="personal-security-form" onSubmit={completeClosure}><label className="personal-setting-field" htmlFor="account-closure-phone">手机号<input id="account-closure-phone" type="tel" inputMode="numeric" maxLength={11} placeholder="请输入绑定手机号" value={newPhone} onChange={(event) => setNewPhone(event.target.value.replace(/\D/g, '').slice(0, 11))} /></label><div className="personal-setting-field"><label htmlFor="account-closure-code">验证码</label><div className="personal-code-field"><input id="account-closure-code" inputMode="numeric" maxLength={6} placeholder="输入验证码" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} /><button type="button" className="client-button client-button--secondary" onClick={() => { setCodeSent(true); setFeedback('验证码已发送（本地演示，不校验内容）') }}>{codeSent ? '已获取' : '获取验证码'}</button></div></div>{feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}</form>
      : <div className="personal-closure-complete"><DialogIllustration kind="paymentSuccess" /><h3>注销申请已提交</h3><p>注销申请已提交，正在审核中，预计7个工作日内完成。审核期间账号冻结，暂时无法登录</p></div>}
  </DialogPanel>
}

function BlacklistDialog({ profiles, onRemove, onClose }: { profiles: BlockedProfile[]; onRemove: (profileId: string) => void; onClose: () => void }) {
  const [removedId, setRemovedId] = useState<string | null>(null)
  const [profileToRemove, setProfileToRemove] = useState<BlockedProfile | null>(null)
  const visibleProfiles = profiles.filter((profile) => profile.id !== removedId)
  return <DialogPanel overlayId="profile-blacklist-dialog" title="黑名单" onClose={onClose} width={560}>
    {visibleProfiles.length ? <div className="personal-blacklist-list">{visibleProfiles.map((profile) => <article key={profile.id}><AvatarMark initials={profile.initials} size="sm" /><div><strong><UserNameWithLevel name={profile.name} identityId={profile.profileId} /></strong><small>{profile.profileId}</small></div><button type="button" className="client-button client-button--secondary" onClick={() => setProfileToRemove(profile)}>移除</button></article>)}</div> : <div className="personal-blacklist-empty"><MenuIcon name="blacklist" size={24} /><strong>黑名单为空</strong><span>被拉黑的玩家和陪玩会显示在这里</span></div>}
    {profileToRemove && <ConfirmationDialog overlayId="profile-blacklist-remove-confirm" title="移除黑名单" message={`确定将「${profileToRemove.name}」移出黑名单吗？`} confirmLabel="确认移除" onCancel={() => setProfileToRemove(null)} onConfirm={() => { onRemove(profileToRemove.id); setRemovedId(profileToRemove.id); setProfileToRemove(null) }} />}
  </DialogPanel>
}

function readImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('图片读取失败'))
    reader.onerror = () => reject(reader.error ?? new Error('图片读取失败'))
    reader.readAsDataURL(file)
  })
}

function calculateAge(birthday: string) {
  if (!birthday) return '—'
  const birthDate = new Date(`${birthday}T00:00:00`)
  if (Number.isNaN(birthDate.getTime())) return '—'
  const today = new Date()
  const hasBirthdayPassed = today.getMonth() > birthDate.getMonth() || (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate())
  return today.getFullYear() - birthDate.getFullYear() - (hasBirthdayPassed ? 0 : 1)
}

function Metric({ label, value, onClick }: { label: string; value: number; onClick?: () => void }) {
  const content = <><strong>{value}</strong><span>{label}</span></>
  return onClick ? <button type="button" className="account-metric" aria-label={`查看${label}列表，共 ${value} 人`} onClick={onClick}>{content}</button> : <div className="account-metric">{content}</div>
}

function BalanceMini({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
  return <div className="account-balance-mini"><span>{icon}{label}</span><strong>{value.toLocaleString()}</strong></div>
}

function OnboardingCard({ art, icon, title, description, submitted, onApply }: { art: string; icon: ReactNode; title: string; description: string; submitted: boolean; onApply: () => void }) {
  return <article className="client-card onboarding-card"><img className="onboarding-card__art" src={art} alt="" /><span className="onboarding-card__icon">{icon}</span><div><div className="personal-card-title"><h3>{title}</h3>{submitted && <span className="personal-status"><BadgeCheck size={13} />已提交</span>}</div><p>{description}</p></div><button type="button" className="client-button client-button--secondary" onClick={onApply}>{submitted ? '再次申请' : '开始申请'}<MenuIcon name="chevron-right" size={15} /></button></article>
}

function ApplicationSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="club-onboarding-section"><h3>{title}</h3><div className="club-onboarding-section__fields">{children}</div></section>
}

function ApplicationTextField({ label, value, onChange, type = 'text', required = false, min }: { label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean; min?: string }) {
  return <label className="club-onboarding-field"><span>{label}{required && <span className="club-onboarding-required" aria-hidden="true">*</span>}</span><input type={type} min={min} value={value} placeholder="请输入" onChange={(event) => onChange(event.target.value)} /></label>
}

function ApplicationFileField({ label, value, onChange, accept, required = false, description, allowedExtensions, maxSizeBytes, onInvalidFile }: { label: string; value: string; onChange: (value: string) => void; accept: string; required?: boolean; description?: string; allowedExtensions?: string[]; maxSizeBytes?: number; onInvalidFile?: (message: string) => void }) {
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    if (!file) return
    const extension = file.name.split('.').pop()?.toLocaleLowerCase() ?? ''
    if (allowedExtensions && !allowedExtensions.includes(extension)) {
      input.value = ''
      onInvalidFile?.(`${label}仅支持${allowedExtensions.join('/')}格式。`)
      return
    }
    if (maxSizeBytes !== undefined && file.size > maxSizeBytes) {
      input.value = ''
      onInvalidFile?.(`${label}单个文件大小不能超过20MB。`)
      return
    }
    onChange(file.name)
  }
  return <label className="club-onboarding-field"><span>{label}{required && <span className="club-onboarding-required" aria-hidden="true">*</span>}</span><span className={`club-onboarding-file${value ? ' has-file' : ''}`}><span className="club-onboarding-file__name">{value || '请选择'}</span><span className="club-onboarding-file__action">浏览</span><input type="file" accept={accept} aria-label={label} onChange={handleFileChange} /></span>{description && <small className="club-onboarding-field__description">{description}</small>}</label>
}

function VisitList({ tab, records }: { tab: VisitTab; records: typeof profileFootprints }) {
  const emptyText = tab === 'visitors' ? '还没有访客记录' : tab === 'rooms' ? '还没有进房记录' : '还没有浏览足迹'
  if (!records.length) return <EmptyPanel icon={<MenuIcon name="history" size={22} />} title={emptyText} />
  return <div className={`personal-visit-list personal-visit-list--${tab}`}>
    {records.map((record) => {
      const companion = tab === 'rooms' ? undefined : companions.find((item) => item.name === record.name)
      return <article className="client-card personal-visit-row" key={record.id}>
        <AvatarMark initials={record.initials} identityId={record.userId ?? companion?.id} size="sm" />
        <div className="personal-visit-row__main">
          <strong>
            {tab === 'rooms' ? record.name : <UserNameWithLevel name={record.name} identityId={record.name} />}
            {companion && <GenderAgeBadge gender={companion.gender} age={companion.age} />}
          </strong>
          <small>{tab === 'rooms' ? <UserNameWithLevel name={record.detail} identityId={record.detail} /> : record.detail}</small>
        </div>
        <time>{record.time}</time>
      </article>
    })}
  </div>
}

function EmptyPanel({ icon, title, action, actionClassName = 'client-button--secondary', onAction }: { icon: ReactNode; title: string; action?: string; actionClassName?: string; onAction?: () => void }) {
  return <div className="personal-empty-state"><span>{icon}</span><strong>{title}</strong>{action && onAction && <button type="button" className={`client-button ${actionClassName}`} onClick={onAction}>{action}</button>}</div>
}
