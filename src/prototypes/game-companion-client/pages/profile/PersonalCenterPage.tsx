import { ImageCropDialog } from '../../components/ImageCropDialog'
import { FeedbackToast } from '../../components/FeedbackToast'
import { UserTagPicker, UserTags } from '../../components/UserTags'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { GenderAgeBadge, IdentityBadge } from '@/themes/yellow-black-companion/components'
import { demoImageKind } from '../../components/demoImage'
import { useRemovalConfirmation } from '../../components/RemovalConfirmation'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Star } from 'lucide-react'
import { MenuIcon } from '../../components/MenuIcon'
import { DialogPanel } from '@/components/WindowsClient'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { AvatarMark } from '../../components/AvatarMark'
import { DirectorySelect } from '../../components/DirectorySelect'
import { DatePicker } from '../../components/DatePicker'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { PageStatePanel } from '../../components/PageStatePanel'
import { clubs, games } from '../../data/mockData'
import { type PlayerProfile } from '../../data/accountMockData'
import { favoriteClubs, favoriteUsers, favoriteVoiceRooms, personalFans } from '../../data/personalFavoritesMockData'
import { profileFootprints, profileRoomVisits, profileVisitors } from '../../data/personalCenterMockData'
import { navigateToProfileSection } from '../../profileNavigation'
import { type PersonalCenterProps, type CenterSection, type VisitTab, type FavoriteTab, type ApplicationKind, type ClubApplicationField } from './profileTypes'
import { emptyClubApplication } from './profileUtils'
import { ProfileOverview } from './ProfileOverview'
import { MyClubsPage } from './MyClubsPage'
import { OnboardingPage } from './OnboardingPage'
import { VisitsPage } from './VisitsPage'
import { GiftsPage } from './GiftsPage'
import { ProfileSocialPage } from './ProfileSocialPage'
import { WealthPage } from './WealthPage'
import { ClubApplicationForm } from './ClubApplicationForm'
import { AccountSecurityDialog } from './AccountSecurityDialog'
import { BlacklistDialog } from './BlacklistDialog'

const sectionItems = [
  { id: 'profile', label: '总览', tabIcon: <MenuIcon name="profile" /> },
  { id: 'wealth', label: '财富等级', tabIcon: <MenuIcon name="wealth" /> },
  { id: 'clubs', label: '我的俱乐部', tabIcon: <MenuIcon name="club" /> },
  { id: 'onboarding', label: '入驻中心', tabIcon: <MenuIcon name="onboarding" /> },
  { id: 'gifts', label: '我的礼物', tabIcon: <MenuIcon name="gift" /> },
  { id: 'favorites', label: '我的社交', tabIcon: <MenuIcon name="social" /> },
  { id: 'visits', label: '访问记录', tabIcon: <MenuIcon name="history" /> },
] as const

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
        {section === 'clubs' && <MyClubsPage joinedClub={joinedClub}  clubMembershipStatus={clubMembershipStatus}  onOpenClub={onOpenClub}  setConfirmLeaveClub={setConfirmLeaveClub}  setConfirmCancelClubApplication={setConfirmCancelClubApplication}  setClubSearch={setClubSearch}  setChoosingClub={setChoosingClub}  feedback={feedback}  setFeedback={setFeedback} />}
        {section === 'onboarding' && <OnboardingPage recruitmentOpen={recruitmentOpen}  setRecruitmentOpen={setRecruitmentOpen}  diamondBalance={diamondBalance}  onAssessmentChat={onAssessmentChat}  onAssessmentRecharge={onAssessmentRecharge}  onAssessmentPay={onAssessmentPay}  onSubmitOnboarding={onSubmitOnboarding}  applicationSubmitted={applicationSubmitted}  setApplicationKind={setApplicationKind}  setClubApplication={setClubApplication}  onboardingApplications={onboardingApplications}  feedback={feedback}  setFeedback={setFeedback} />}
        {section === 'visits' && <VisitsPage visitTab={visitTab}  setVisitTab={setVisitTab}  footprints={footprints}  visitors={visitors}  roomVisits={roomVisits}  setConfirmClearVisitRecords={setConfirmClearVisitRecords} />}
        {section === 'gifts' && <GiftsPage />}
        {section === 'favorites' && <ProfileSocialPage favoriteTab={favoriteTab}  setFavoriteTab={setFavoriteTab}  visibleFavoriteClubs={visibleFavoriteClubs}  visibleFavoriteUsers={visibleFavoriteUsers}  visibleFavoriteVoiceRooms={visibleFavoriteVoiceRooms}  requestRemoval={requestRemoval}  setVisibleFavoriteClubs={setVisibleFavoriteClubs}  setVisibleFavoriteVoiceRooms={setVisibleFavoriteVoiceRooms}  removeFollowedUser={removeFollowedUser}  isMutualFollow={isMutualFollow}  followFan={followFan} />}
        {section === 'wealth' && <WealthPage />}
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
      {applicationKind === 'club' ? <ClubApplicationForm submitApplication={submitApplication} clubApplication={clubApplication} setClubApplication={setClubApplication} onNotify={onNotify} /> : <form id="onboarding-application" className="personal-profile-form" onSubmit={submitApplication}>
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
  return <section className="client-card account-profile-card personal-profile-card"><AvatarMark initials={profile.initials} imageUrl={profile.avatarDataUrl} identityId={profile.userId} size="lg" isDemoUser /><div className="account-profile-card__identity"><div className="personal-profile-name"><h2><UserNameWithLevel name={profile.nickname} identityId={profile.userId} /></h2><button type="button" className="client-button client-button--secondary personal-profile-edit" onClick={onEdit}><MenuIcon name="edit" size={14} />编辑资料</button></div><div className="personal-profile-meta"><span className="personal-user-id"><button type="button" className="client-profile-popover__user-id" onClick={() => { void (async () => { try { if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable'); await navigator.clipboard.writeText(profile.userId); setPlayerIdCopyFeedback('复制成功') } catch { setPlayerIdCopyFeedback('复制失败，请重试') } })() }} aria-label={`复制用户 ID ${profile.userId}`} title="点击复制 ID">{profile.userId}<MenuIcon name="copy" size={12} /></button>{playerIdCopyFeedback && <FeedbackToast message={playerIdCopyFeedback} variant={playerIdCopyFeedback === '复制成功' ? 'success' : 'error'} onDismiss={() => setPlayerIdCopyFeedback('')} />}</span><GenderAgeBadge gender={profile.gender} age={calculateAge(profile.birthday)} />{profile.realNameVerified && <IdentityBadge kind="verified" className="client-badge" />}</div><UserTags tags={profile.tags} /><p className="personal-profile-signature">{profile.signature || '暂无签名'}</p></div><div className="account-social-stats"><Metric label="朋友" value={profile.friends} onClick={onOpenFriends} /><Metric label="关注" value={profile.following} onClick={onOpenFollowing} /><Metric label="粉丝" value={profile.followers} onClick={onOpenFans} /></div></section>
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
