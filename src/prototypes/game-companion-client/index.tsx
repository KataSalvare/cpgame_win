import '@/themes/grayscale-prototype/components/standard-dialog.css'
import { SideDrawer as RightDrawer } from '@/themes/grayscale-prototype/components/SideDrawer'
/**
 * @name 游戏陪玩平台客户端
 * 玩家端 Windows 客户端原型，包含发现、下单、个人中心、钱包和订单页面。
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronsLeft, ChevronsRight, Gamepad2, Headphones, Search, X } from 'lucide-react'
import voiceActiveHeadphones from './assets/voice-active-headphones.webp'
import { MenuIcon, TITLEBAR_ICON_SIZE } from './components/MenuIcon'
import { DialogPanel, NotificationToast, WindowsClientFrame, WindowsSidebar, WindowsTitleBar } from '@/components/WindowsClient'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { usePrototypeState, type PrototypePreviewProps } from '@/prototypes/previewState'
import { registerOverlayReveal } from '@/lib/overlayReveal'
import { playerProfile, walletEntries, type PlayerProfile } from './data/accountMockData'
import { maxUserTags, userTagImages } from './data/userTags'
import { useAccountLogic } from './hooks/useAccountLogic'
import { BeanExchangePanel, BeanWithdrawPanel, CheckoutPage, OrderDetailPanel, OrdersPage, PersonalCenterPage, WalletLedgerPanel, WalletPage } from './pages/AccountPages'
import { examCandidateOrders as initialExamCandidateOrders, examProctorOrders as initialExamProctorOrders, type ExamOrder } from './data/examOrderMockData'
import { closeClientOverlay, navigateToClientOverlay, navigateToProfileSection } from './profileNavigation'
import { CompanionDetailPage } from './pages/CompanionDetailPage'
import { ClubDetailPage } from './pages/ClubDetailPage'
import { RankingPage } from './pages/RankingPage'
import { TalentsPage } from './pages/TalentsPage'
import { HomePage } from './pages/HomePage'
import { AvatarMark } from './components/AvatarMark'
import { ProfileQuickPanel } from './components/ProfileQuickPanel'
import { GiftPanel, type GiftRecipient } from './components/GiftPanel'
import { GiftAnimation } from './components/GiftAnimation'
import { ClubSupportChatPanel, ClubSupportSelectionDialog, MessagesPage, VoiceRoomPasswordDialog, VoiceRoomsPage } from './pages/SocialPages'
import { useSocialLogic, type VoiceSnapshot } from './hooks/useSocialLogic'
import { useClientNavigation, type ClientPage, type ClubTab } from './useClientNavigation'
import { clubs, homepageClubs, companions, directoryCompanions, servicesByCompanion, type Companion } from './data/mockData'
import { CouponsPage, PremiumCardDetailPage, PremiumCardsPage, RechargePage } from './pages/StorePages'
import { premiumCards } from './data/storeMockData'
import { ClubGroupApplicationDialog, ClubGroupsPanel } from './pages/ClubGroupsPanel'
import { FeedbackToast } from './components/FeedbackToast'
import type { ClubGroup } from './data/clubGroupMockData'
import { ClubReviewsPanel } from './pages/ClubReviewsPanel'
import { MatchPanel } from './pages/MatchPanel'
import { useMatchLogic } from './hooks/useMatchLogic'
import { GlobalSearchPanel, type GlobalSearchUser } from './components/GlobalSearchPanel'
import { UserNameWithLevel } from './components/UserNameWithLevel'
import { initialOnboardingApplications, type OnboardingApplication } from './data/onboardingApplicationMockData'
import { currentSocialUser, initialVoiceCallNotifications, socialFriends, type VoiceCallNotification, type VoiceInvitation } from './data/socialMockData'
import { LoginPage } from './pages/LoginPage'
import { IdentityVerificationFlow } from './pages/IdentityVerificationFlow'
import { AnnouncementsPage } from './pages/AnnouncementsPage'
import { WoodpeckerPage } from './pages/WoodpeckerPage'
import { PlatformSupportDialog } from './components/PlatformSupportDialog'
import { HelpCenterDialog } from './components/HelpCenterDialog'
import { ScreenRecordingFeature } from './components/ScreenRecordingFeature'
import { UpdateEntry } from './components/UpdateEntry'
import { SystemSettingsDialog } from './components/SystemSettingsDialog'
import { useSystemSettings } from './hooks/useSystemSettings'
import { latestVersion, settingsTabs, type Appearance, type SettingsTab } from './data/systemSettingsMockData'
import { companionToProfileCard } from './components/profileCardData'
import { CompanionProfileCard } from './components/CompanionProfileCard'
import type { ProfileCardData } from './components/profileCardData'
import type { BlockedProfile } from './data/personalSettingsMockData'
import { clubAnnouncementCategories, clubAnnouncements, platformAnnouncementCategories, platformAnnouncements } from './data/announcementMockData'
import { WorkbenchNotifications } from './components/WorkbenchNotifications'
import { WorkbenchOrderActionDialog } from './components/WorkbenchOrderActionDialog'
import { WorkbenchOrderDetailPanel } from './components/WorkbenchOrderDetailPanel'
import { ExamOrderDetailPanel } from './components/ExamOrderDetailPanel'
import { WorkbenchPage } from './pages/WorkbenchPage'
import { useWorkbenchLogic } from './hooks/useWorkbenchLogic'
import clubAdminDashboardReference from './assets/club-admin-dashboard-reference.webp'
import quickMatchGamepad from './assets/quick-match-gamepad.webp'
import platformLogo from './assets/platform-logo.webp'
import bossTransferEntry from './assets/boss-transfer.webp'
import inviteEntry from './assets/invite-entry.webp'
import inviteEntryStatic from './assets/invite-entry-static.webp'

const clientAppearanceStorageKey = 'game-companion-client-appearance'

const clientNoticeCycleStorageKey = 'game-companion-client-notice-cycle'

// Workbench preview routes remount the prototype. Carry room state across just the notification transition.
const voiceTransitions = new Map<string, VoiceSnapshot & { calls: VoiceCallNotification[] }>()

// The workbench remounts the client for drawer and overlay routes.
let clubVoiceSession: (VoiceSnapshot & { clubId: string }) | null = null
const clubNameFor = (id: string) => homepageClubs.find(club => club.id === id)?.name

const updateNotes = [
  '优化首页浏览体验', '优化游戏筛选体验', '优化俱乐部信息展示', '优化陪玩资料展示', '优化搜索体验',
  '优化消息展示', '优化好友列表体验', '优化语音房体验', '优化订单信息展示', '优化个人中心体验',
  '优化钱包页面展示', '优化通知提醒', '优化设置页面体验', '提升客户端运行稳定性', '修复部分已知问题',
]

const PENDING_SEARCH_USER_KEY = 'game-companion-pending-search-user'
const userTagsKey = `game-companion-user-tags-${playerProfile.userId}`

function readPendingSearchUser(): GlobalSearchUser | null {
  try {
    const pendingUser = window.sessionStorage.getItem(PENDING_SEARCH_USER_KEY)
    return pendingUser ? JSON.parse(pendingUser) as GlobalSearchUser : null
  } catch {
    return null
  }
}
import './workbench.css'
import './style.css'
import './high-fidelity.css'
import './sidebar-glass.css'
import './order-tables.css'
import './dark-appearance.css'

type ClientPageState = 'normal' | 'loading' | 'empty' | 'error'
type WindowCloseChoice = 'minimize' | 'exit'

const restoredWindowKey = 'game-companion-window-restored'
const closePromptDateKey = 'game-companion-close-prompt-date'

type PersonalCenterRequestSection = 'profile' | 'wealth' | 'favorites' | 'clubs' | 'onboarding' | 'visits'

function getProfileSectionForEntry(entryView?: string): PersonalCenterRequestSection {
  const entrySections: Record<string, PersonalCenterRequestSection> = {
    'profile-wealth': 'wealth', 'profile-visits': 'visits', 'profile-social': 'favorites',
    'profile-clubs': 'clubs', 'profile-onboarding': 'onboarding',
    'profile-onboarding-center': 'onboarding', 'profile-club-onboarding': 'onboarding',
  }
  if (entryView && entrySections[entryView]) return entrySections[entryView]
  const params = new URLSearchParams(window.location.hash.slice(1))
  if (params.get('page') !== 'profile') return 'profile'
  const section = params.get('section')
  return section === 'wealth' || section === 'visits' || section === 'favorites' || section === 'clubs' || section === 'onboarding' ? section : 'profile'
}

function getInitialSocialTab() {
  const params = new URLSearchParams(window.location.hash.slice(1))
  const tab = params.get('socialTab')
  return params.get('section') === 'favorites' && (tab === 'users' || tab === 'fans') ? tab : 'clubs'
}

function isCompanionOnboardingEntry(entryView?: string) {
  return entryView === 'profile-onboarding'
}

function isAccountClosureEntry(entryView?: string) {
  const params = new URLSearchParams(window.location.hash.slice(1))
  return entryView === 'profile-cancel-account' || params.get('page') === 'profile' && params.get('section') === 'cancel-account'
}

function getLocalDateKey() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

// The workbench remounts the client when the search route closes.
let returnFocusToSearch = false

export default function GameCompanionClient(props: PrototypePreviewProps<ClientPageState>) {
  const navigate = useNavigate()
  const identityRouteParams = new URLSearchParams(window.location.hash.slice(1))
  const profileIdentityRoute = props.entryView === 'identity-verification' && identityRouteParams.get('page') === 'profile'
  const profileIdentityInfoRoute = profileIdentityRoute && identityRouteParams.get('security') === 'real-name'
  const profileIdentityFlowRoute = profileIdentityRoute && identityRouteParams.get('security') === 'flow'
  const [pageState, setPageState] = usePrototypeState<ClientPageState>('normal', props)
  const closePromptSkippedToday = window.localStorage.getItem(closePromptDateKey) === getLocalDateKey()
  const [appearance, setAppearance] = useState<Appearance>(() => {
    try {
      return window.localStorage.getItem(clientAppearanceStorageKey) === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const changeAppearance = (next: Appearance) => {
    setAppearance(next)
    try {
      window.localStorage.setItem(clientAppearanceStorageKey, next)
    } catch { /* Keep the selected appearance for this session. */ }
  }
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [maximized, setMaximized] = useState(() => {
    try { return sessionStorage.getItem(restoredWindowKey) !== 'true' } catch { return true }
  })
  const toggleMaximize = () => {
    const next = !maximized
    setMaximized(next)
    try { sessionStorage.setItem(restoredWindowKey, String(!next)) } catch { /* Keep the current window mode in memory. */ }
  }
  const [windowSessionState, setWindowSessionState] = useState<'open' | 'minimized' | 'exited'>(() => props.entryView === 'close-app' && closePromptSkippedToday ? 'minimized' : 'open')
  const [updateReminderClosed, setUpdateReminderClosed] = useState(false)
  const [updateStarted, setUpdateStarted] = useState(() => {
    try { return Number(sessionStorage.getItem('game-companion-update-download-start')) || 0 } catch { return 0 }
  })
  const [updateProgress, setUpdateProgress] = useState(() => updateStarted ? Math.min(100, Math.max(0, Math.floor((Date.now() - updateStarted) / 50))) : 0)
  useEffect(() => {
    if (!updateStarted) return
    const tick = () => setUpdateProgress(Math.min(100, Math.max(0, Math.floor((Date.now() - updateStarted) / 50))))
    tick()
    const timer = window.setInterval(() => {
      tick()
      if (Date.now() - updateStarted >= 5000) window.clearInterval(timer)
    }, 100)
    return () => window.clearInterval(timer)
  }, [updateStarted])
  const [windowCloseDialogOpen, setWindowCloseDialogOpen] = useState(() => props.entryView === 'close-app' && !closePromptSkippedToday)
  const [pendingVoiceRoomEntry, setPendingVoiceRoomEntry] = useState<{ clubId: string | null; clubName: string } | null>(null)
  const [windowCloseChoice, setWindowCloseChoice] = useState<WindowCloseChoice>('minimize')
  const [skipWindowClosePromptToday, setSkipWindowClosePromptToday] = useState(false)
  const preferences = useSystemSettings()
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(props.entryView === 'system-settings' ? 'voice' : null)
  const [settingsUpdateOpen, setSettingsUpdateOpen] = useState(false)
  useEffect(() => {
    const unregister = settingsTabs.map(({ id }) => registerOverlayReveal(
      'client-system-settings-' + id, () => setSettingsTab(id),
      { hints: ['system-settings-' + id] },
    ))
    return () => unregister.forEach(remove => remove())
  }, [])
  const openSettings = () => setSettingsTab('voice')
  const [profile, setProfile] = useState<PlayerProfile>(() => {
    try {
      const onboardingProfile = sessionStorage.getItem('gc-new-user-profile')
      if (onboardingProfile) {
        sessionStorage.removeItem('gc-new-user-profile')
        sessionStorage.removeItem(userTagsKey)
        return { ...playerProfile, ...JSON.parse(onboardingProfile) as Partial<PlayerProfile> }
      }
      const tags = JSON.parse(sessionStorage.getItem(userTagsKey) ?? 'null')
      if (Array.isArray(tags) && tags.every(tag => typeof tag === 'string' && Object.hasOwn(userTagImages, tag))) {
        return { ...playerProfile, tags: [...new Set(tags)].slice(0, maxUserTags) }
      }
    } catch {
      // Keep the local sample profile if browser storage is unavailable or invalid.
    }
    return playerProfile
  })
  const saveProfile = (next: PlayerProfile) => {
    setProfile(next)
    try { sessionStorage.setItem(userTagsKey, JSON.stringify(next.tags)) } catch { /* Keep the selection in memory. */ }
  }
  const [boundPhone, setBoundPhone] = useState('13800138600')
  const [endedDeviceIds, setEndedDeviceIds] = useState<string[]>([])
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(() => props.entryView === 'order-detail' ? new URLSearchParams(window.location.hash.slice(1)).get('order') ?? 'GC-20261029-0001' : null)
  const [selectedPremiumCardId, setSelectedPremiumCardId] = useState<string | null>(null)
  const [premiumCardToast, setPremiumCardToast] = useState<string | null>(null)
  const [quickLogoutOpen, setQuickLogoutOpen] = useState(false)
  const [giftAnimation, setGiftAnimation] = useState(0)
  const [giftToast, setGiftToast] = useState(0)
  useEffect(() => { if (!giftToast) return; const timer = window.setTimeout(() => setGiftToast(0), 3000); return () => window.clearTimeout(timer) }, [giftToast])
  const [matchPanelOpen, setMatchPanelOpen] = useState(() => props.entryView === 'quick-match' || props.entryView === 'quick-match-in-progress')
  const [hideMatchClubSelector, setHideMatchClubSelector] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('matchSource') === 'club')
  const [webviewDialog, setWebviewDialog] = useState<'邀请' | '老板平移' | null>(null)
  const [globalSearchOpen, setGlobalSearchOpen] = useState(() => props.entryView === 'global-search')
  const searchTrigger = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (globalSearchOpen || !returnFocusToSearch || !searchTrigger.current) return
    searchTrigger.current.focus({ preventScroll: true })
    if (props.entryView !== 'global-search') returnFocusToSearch = false
  }, [globalSearchOpen, props.entryView])
  const [personalCenterRequest, setPersonalCenterRequest] = useState<{
    entryView: string | undefined
    section: PersonalCenterRequestSection
    recruitmentOpen: boolean
    securityView?: 'closure-terms' | 'real-name'
    socialTab: 'clubs' | 'users' | 'rooms' | 'fans'
    version: number
  }>(() => ({
    entryView: props.entryView,
    section: getProfileSectionForEntry(props.entryView),
    recruitmentOpen: isCompanionOnboardingEntry(props.entryView),
    securityView: isAccountClosureEntry(props.entryView) ? 'closure-terms' as const : profileIdentityInfoRoute ? 'real-name' as const : undefined,
    socialTab: getInitialSocialTab(),
    version: 0,
  }))
  if (personalCenterRequest.entryView !== props.entryView && !(profileIdentityRoute && personalCenterRequest.entryView === 'profile')) setPersonalCenterRequest({
    entryView: props.entryView,
    section: getProfileSectionForEntry(props.entryView),
    recruitmentOpen: isCompanionOnboardingEntry(props.entryView),
    securityView: isAccountClosureEntry(props.entryView) ? 'closure-terms' : undefined,
    socialTab: getInitialSocialTab(),
    version: personalCenterRequest.version + 1,
  })
  const [selectedSearchUser, setSelectedSearchUser] = useState<GlobalSearchUser | null>(readPendingSearchUser)
  const [selectedRankingUser, setSelectedRankingUser] = useState<string | null>(null)
  const [platformSupportOpen, setPlatformSupportOpen] = useState(() => props.entryView === 'platform-support')
  const [helpCenterOpen, setHelpCenterOpen] = useState(() => props.entryView === 'help-center')
  const [clubSupportSelectionOpen, setClubSupportSelectionOpen] = useState(() => props.entryView === 'club-support')
  const [clubSupportChatOpen, setClubSupportChatOpen] = useState(false)
  const [onboardingApplications, setOnboardingApplications] = useState<OnboardingApplication[]>(initialOnboardingApplications)
  const [examCandidateOrderRecords, setExamCandidateOrderRecords] = useState<ExamOrder[]>(initialExamCandidateOrders)
  const [examProctorOrderRecords, setExamProctorOrderRecords] = useState<ExamOrder[]>(initialExamProctorOrders)
  const [selectedExamOrder, setSelectedExamOrder] = useState<{ id: string; role: '考生订单' | '考官订单' } | null>(null)
  const [companionChatOpen, setCompanionChatOpen] = useState(false)
  const [chatCompanionId, setChatCompanionId] = useState<string | null>(null)
  const [chatConversationOverride, setChatConversationOverride] = useState<{ title: string; initials: string } | null>(null)
  const [clubAdminPreviewOpen, setClubAdminPreviewOpen] = useState(false)
  const [clubGroupApplication, setClubGroupApplication] = useState<ClubGroup | null>(null)
  const [clubGroupApplicationNotice, setClubGroupApplicationNotice] = useState('')
  const closePlatformSupport = useCallback(() => {
    setPlatformSupportOpen(false)
    if (new URLSearchParams(window.location.hash.slice(1)).get('support') === 'platform') closeClientOverlay('platform-support')
  }, [])
  const closeHelpCenter = useCallback(() => {
    setHelpCenterOpen(false)
    closeClientOverlay('help-center')
  }, [])
  const closeClientNotifications = () => {
    if (props.entryView === 'client-notifications' && navigation.page === 'voice-room') {
      const target = activeVoiceServer === 'club' ? 'club-voice-room' : 'voice-room'
      voiceTransitions.set(target, {
        rooms: social.voiceRooms,
        roomId: social.activeVoiceRoomId,
        channelId: social.activeSubchannelId,
        calls: voiceCallNotifications,
        invitations: social.voiceInvitations,
      })
    }
    setNoticeMode('closed')
    window.sessionStorage.removeItem(`${clientNoticeCycleStorageKey}-open`)
    window.sessionStorage.setItem(`${clientNoticeCycleStorageKey}-next`, nextNoticeMode)
    closeClientOverlay('client-notifications')
  }
  const requestWindowClose = () => {
    const { closeBehavior } = preferences.settings
    if (closeBehavior !== 'ask') {
      setWindowSessionState(closeBehavior === 'exit' ? 'exited' : 'minimized')
      return
    }
    navigateToClientOverlay('close-app')
    if (window.localStorage.getItem(closePromptDateKey) === getLocalDateKey()) {
      setWindowSessionState('minimized')
      return
    }
    setWindowCloseChoice('minimize')
    setSkipWindowClosePromptToday(false)
    setWindowCloseDialogOpen(true)
  }
  const confirmWindowClose = () => {
    if (skipWindowClosePromptToday) window.localStorage.setItem(closePromptDateKey, getLocalDateKey())
    setWindowCloseDialogOpen(false)
    setWindowSessionState(windowCloseChoice === 'minimize' ? 'minimized' : 'exited')
  }
  const cancelWindowClose = () => {
    setWindowCloseDialogOpen(false)
    closeClientOverlay('close-app')
  }
  const [isMatching, setIsMatching] = useState(() => props.entryView === 'quick-match-in-progress')
  const [matchCandidatesAvailable, setMatchCandidatesAvailable] = useState(false)
  const [checkoutRechargeOpen, setCheckoutRechargeOpen] = useState(false)
  const [rechargeReturnLabel, setRechargeReturnLabel] = useState('返回钱包')
  const [checkoutRechargePromptDismissed, setCheckoutRechargePromptDismissed] = useState(false)
  const [giftPanelOpen, setGiftPanelOpen] = useState(false)
  const [giftRecipients, setGiftRecipients] = useState<GiftRecipient[]>([])
  const [fixedGiftRecipient, setFixedGiftRecipient] = useState<GiftRecipient | undefined>()
  const [giftAnchor, setGiftAnchor] = useState<HTMLButtonElement | null>(null)
  const [giftPanelKey, setGiftPanelKey] = useState(0)
  const [beanExchangeState, setBeanExchangeState] = useState(() => ({ entryView: props.entryView, open: props.entryView === 'bean-exchange' }))
  if (beanExchangeState.entryView !== props.entryView) setBeanExchangeState({ entryView: props.entryView, open: props.entryView === 'bean-exchange' })
  const beanExchangeOpen = beanExchangeState.open
  const setBeanExchangeOpen = (open: boolean) => setBeanExchangeState({ entryView: props.entryView, open })
  const [readAnnouncementIds, setReadAnnouncementIds] = useState<string[]>([])
  const unreadPlatformAnnouncementCount = platformAnnouncements.filter((announcement) => !readAnnouncementIds.includes(announcement.id)).length
  const markAnnouncementsRead = (announcements: typeof platformAnnouncements) => setReadAnnouncementIds((ids) => [...new Set([...ids, ...announcements.map((announcement) => announcement.id)])])
  const [rechargeMenuState, setRechargeMenuState] = useState({ entryView: props.entryView, open: props.entryView === 'wallet-recharge' })
  if (rechargeMenuState.entryView !== props.entryView) setRechargeMenuState({ entryView: props.entryView, open: props.entryView === 'wallet-recharge' })
  const navigation = useClientNavigation(props.entryView)
  const closeSettings = () => {
    setSettingsTab(null)
    if (props.entryView === 'system-settings') {
      const previous = new URLSearchParams(window.location.hash.slice(1)).get('returnHash')
      if (previous) window.location.hash = previous
      else navigation.goHome()
    }
  }
  const closeUpdate = () => {
    if (settingsUpdateOpen) setSettingsUpdateOpen(false)
    else {
      setUpdateReminderClosed(true)
      closeClientOverlay('update-reminder')
    }
  }

  const startUpdate = () => {
    const started = Date.now()
    try { sessionStorage.setItem('game-companion-update-download-start', String(started)) } catch { /* Use the in-memory progress. */ }
    setUpdateProgress(0)
    setUpdateStarted(started)
    preferences.logEvent('开始下载新版本 ' + latestVersion)
  }

  const installUpdate = () => {
    try { sessionStorage.removeItem('game-companion-update-download-start') } catch { /* Use the in-memory progress. */ }
    setUpdateStarted(0)
    setUpdateProgress(0)
    preferences.install(latestVersion)
    closeUpdate()
  }

  const [restoredHall] = useState(() => navigation.page === 'voice-room' || (navigation.inClubHall && navigation.clubId !== clubVoiceSession?.clubId) ? null : clubVoiceSession)
  const [clubVoiceId, setClubVoiceId] = useState(() => navigation.inClubHall ? navigation.clubId : restoredHall?.clubId ?? null)
  const [activeVoiceServer, setActiveVoiceServer] = useState(clubVoiceId ? 'club' : navigation.voiceRoomSource)
  const rechargeMenuOpen = rechargeMenuState.open
  const voiceReturnPage = useRef<ClientPage>(navigation.page === 'voice-room' ? (window.sessionStorage.getItem('voice-room-return-page') as ClientPage | null) ?? 'home' : navigation.page)
  const [minimizedVoiceLeaveOpen, setMinimizedVoiceLeaveOpen] = useState(false)
  const [standaloneMinimized, setStandaloneMinimized] = useState(() => props.entryView === 'voice-room-minimized' || window.sessionStorage.getItem('voice-room-minimized') === 'true')
  const account = useAccountLogic()
  const workbench = useWorkbenchLogic(props.entryView === 'receiving-order-detail' ? new URLSearchParams(window.location.hash.slice(1)).get('order') ?? 'CW-1028-100' : null)
  const selectedExamOrderRecord = selectedExamOrder ? (selectedExamOrder.role === '考生订单' ? examCandidateOrderRecords : examProctorOrderRecords).find(order => order.id === selectedExamOrder.id) ?? null : null
  const [noticeMode, setNoticeMode] = useState<'closed' | 'panel' | 'all'>(() => {
    if (props.entryView !== 'client-notifications') return 'closed'
    return window.sessionStorage.getItem(`${clientNoticeCycleStorageKey}-open`) === 'all' ? 'all' : 'panel'
  })
  const [nextNoticeMode, setNextNoticeMode] = useState<'panel' | 'all'>(() => {
    if (props.entryView === 'client-notifications' && !window.sessionStorage.getItem(`${clientNoticeCycleStorageKey}-open`)) return 'all'
    const savedNextMode = window.sessionStorage.getItem(`${clientNoticeCycleStorageKey}-next`)
    if (savedNextMode === 'panel' || savedNextMode === 'all') return savedNextMode
    return props.entryView === 'client-notifications' ? 'all' : 'panel'
  })
  const [notificationsRead, setNotificationsRead] = useState(false)
  const [voiceSnapshot] = useState(() => voiceTransitions.get(props.entryView ?? ''))
  useEffect(() => {
    if (props.entryView) voiceTransitions.delete(props.entryView)
  }, [props.entryView])
  const [voiceCallNotifications, setVoiceCallNotifications] = useState(voiceSnapshot?.calls ?? initialVoiceCallNotifications)
  const [pendingRoomEntry, setPendingRoomEntry] = useState<{
    roomId: string
    channelId: string
    callId?: string
    invitation?: VoiceInvitation
  } | null>(null)
  const [roomEntryError, setRoomEntryError] = useState('')
  const [voiceCallDialogOpen, setVoiceCallDialogOpen] = useState(false)
  const [selectedVoiceCallId, setSelectedVoiceCallId] = useState(initialVoiceCallNotifications[0]?.id ?? '')
  const messagePreviewConversationId: Record<string, string> = {
    'im-user-support-view': 'direct-club-support',
    'im-user-message-view': 'direct-user-message-view',
    'im-support-view': 'direct-customer-kata',
    'im-companion-view': 'direct-companion-view',
    'im-group-owner-view': 'group-squad',
    'im-group-user-view': 'group-ordinary',
  }
  const social = useSocialLogic(profile.tags, messagePreviewConversationId[props.entryView ?? ''], activeVoiceServer, voiceSnapshot ?? restoredHall ?? undefined, clubVoiceId)
  const voiceRoomMinimized = !navigation.inClubHall && (standaloneMinimized || Boolean(clubVoiceId && social.isInVoice))
  useEffect(() => {
    if (props.entryView !== 'voice-room-minimized') return
    window.sessionStorage.setItem('voice-room-minimized', 'true')
  }, [props.entryView])
  useEffect(() => {
    if (navigation.page !== 'voice-room' && !voiceRoomMinimized) {
      voiceReturnPage.current = navigation.page
      window.sessionStorage.setItem('voice-room-return-page', navigation.page)
    }
  }, [navigation.page, voiceRoomMinimized])
  const leaveVoiceRoomPage = () => {
    setStandaloneMinimized(false)
    window.sessionStorage.removeItem('voice-room-minimized')
    navigation.goToPage(voiceReturnPage.current)
  }
  useLayoutEffect(() => {
    clubVoiceSession = clubVoiceId ? {
      clubId: clubVoiceId,
      rooms: social.voiceRooms,
      roomId: social.activeVoiceRoomId,
      channelId: social.activeSubchannelId,
      messages: social.roomMessagesByRoom,
      invitations: social.voiceInvitations,
    } : null
  }, [clubVoiceId, social.voiceRooms, social.activeVoiceRoomId, social.activeSubchannelId, social.roomMessagesByRoom, social.voiceInvitations])
  useEffect(() => {
    if (navigation.page !== 'messages') return
    try {
      const pendingUser = window.sessionStorage.getItem(PENDING_SEARCH_USER_KEY)
      if (!pendingUser) return
      const user = JSON.parse(pendingUser) as GlobalSearchUser
      window.sessionStorage.removeItem(PENDING_SEARCH_USER_KEY)
      if (user.companionId) social.startDirectMessageWithCompanion(user.companionId)
      else social.startDirectMessageToUser(user.id, user.name, user.initials)
    } catch {
      window.sessionStorage.removeItem(PENDING_SEARCH_USER_KEY)
    }
  }, [navigation.page, social])
  const clearMinimizedVoice = () => {
    setStandaloneMinimized(false)
    window.sessionStorage.removeItem('voice-room-minimized')
  }
  const openVoiceDestination = (clubId: string | null) => {
    clearMinimizedVoice()
    setClubVoiceId(clubId)
    if (clubId) {
      if (clubId !== clubVoiceId) {
        social.switchVoiceServer('club', clubId)
        setActiveVoiceServer('club')
      }
      navigation.openClubHall(clubId)
    } else {
      social.switchVoiceServer('personal')
      setActiveVoiceServer('personal')
      navigation.goToVoiceRoom('personal')
    }
  }
  const requestVoiceRoomEntry = (clubId: string | null = null) => {
    if ((voiceRoomMinimized || (navigation.inClubHall && social.isInVoice)) && !(clubId && clubId === clubVoiceId)) {
      setPendingVoiceRoomEntry({ clubId, clubName: clubId ? clubNameFor(clubId) ?? navigation.club.name : '我的房间' })
      return
    }
    openVoiceDestination(clubId)
  }
  const confirmVoiceRoomEntry = () => {
    if (!pendingVoiceRoomEntry) return
    setPendingVoiceRoomEntry(null)
    openVoiceDestination(pendingVoiceRoomEntry.clubId)
  }
  const selectClubTab = (tab: ClubTab) => {
    if (tab === navigation.clubTab) return
    if (tab === 'hall') return requestVoiceRoomEntry(navigation.clubId)
    if (navigation.inClubHall && !social.isInVoice) setClubVoiceId(null)
    navigation.selectClubTab(tab)
  }
  const exitClubHall = () => {
    setClubVoiceId(null)
    clearMinimizedVoice()
    navigation.openClub(navigation.clubId)
  }
  const chatCompanion = companions.find((item) => item.id === chatCompanionId)
  const companionChatConversation = social.selectedConversation?.kind === 'direct' && (chatCompanion || chatConversationOverride)
    ? { ...social.selectedConversation, title: chatCompanion?.name ?? chatConversationOverride!.title, initials: chatCompanion?.initials ?? chatConversationOverride!.initials }
    : null
  const openGiftPanel = (recipients: GiftRecipient[], fixedRecipient?: GiftRecipient, anchor?: HTMLButtonElement) => {
    if (giftPanelOpen && giftAnchor === (anchor ?? null)) {
      setGiftPanelOpen(false)
      return
    }
    setGiftPanelKey((key) => key + 1)
    setGiftRecipients(recipients)
    setFixedGiftRecipient(fixedRecipient)
    setGiftAnchor(anchor ?? null)
    setGiftPanelOpen(true)
  }
  const expandFloatingChat = () => {
    setClubSupportChatOpen(false)
    setCompanionChatOpen(false)
    setChatCompanionId(null)
    setChatConversationOverride(null)
    const conversation = social.conversations.find((item) => item.id === 'direct-friend-1')
    if (conversation) { social.openConversation(conversation); social.setActiveMessagesTab('messages') }
    else social.startDirectMessage('friend-1')
    social.setSelectedProfileId('friend-1')
    navigation.goToPage('messages')
  }
  const openClubSupportChat = () => {
    social.markConversationRead('direct-club-support')
    setClubSupportChatOpen(true)
    navigateToClientOverlay('club-support')
  }
  const openVoiceCallNotification = () => {
    if (!voiceCallNotifications.length) return
    if (!voiceCallNotifications.some((notification) => notification.id === selectedVoiceCallId)) setSelectedVoiceCallId(voiceCallNotifications[0].id)
    setVoiceCallDialogOpen(true)
  }
  const pendingChannel = social.voiceRooms.find(room => room.id === pendingRoomEntry?.roomId)
    ?.channels.find(channel => channel.id === pendingRoomEntry?.channelId)
  const completeRoomEntry = (entry: NonNullable<typeof pendingRoomEntry>) => {
    const { roomId, channelId, callId, invitation } = entry
    setPendingRoomEntry(null)
    if (callId && !voiceCallNotifications.some(call => call.id === callId && call.roomId === roomId && call.channelId === channelId)) return
    if (invitation && !social.voiceInvitations.some(item => item.id === invitation.id)) return
    if (callId || invitation) {
      const joined = social.joinNotifiedRoom({ roomId, channelId }, Boolean(callId))
      if (!joined) {
        setRoomEntryError('房间已满或不可用，请重新选择。')
        return
      }
      const calls = voiceCallNotifications.filter(item => item.id !== callId)
      if (callId) setVoiceCallNotifications(calls)
      if (invitation) social.ignoreVoiceInvitation(invitation.id)
      if (props.entryView === 'client-notifications') {
        const target = activeVoiceServer === 'club' ? 'club-voice-room' : 'voice-room'
        voiceTransitions.set(target, {
          ...joined,
          calls,
          invitations: social.voiceInvitations.filter(item => item.id !== invitation?.id),
        })
        navigation.goToVoiceRoom(activeVoiceServer)
      }
      setVoiceCallDialogOpen(false)
      setNoticeMode('closed')
      window.sessionStorage.removeItem(`${clientNoticeCycleStorageKey}-open`)
    } else {
      social.selectVoiceSubchannel(roomId, channelId)
    }
    if (!navigation.inClubHall && navigation.page !== 'voice-room' && props.entryView !== 'client-notifications') {
      if (clubVoiceId) navigation.openClubHall(clubVoiceId)
      else navigation.goToVoiceRoom(activeVoiceServer)
    }
  }
  const openRoom = (roomId: string, channelId: string, source: { callId?: string; invitation?: VoiceInvitation } = {}) => {
    const channel = social.voiceRooms.find(room => room.id === roomId)?.channels.find(item => item.id === channelId)
    if (!channel) {
      setRoomEntryError('房间已不存在。')
      return
    }
    const entry = { roomId, channelId, ...source }
    const alreadyJoined = channel.members.some(member => member.id === currentSocialUser.id)
    const serviceCall = source.callId && props.entryView === 'club-voice-room-customer-service'
    if (channel.privacy === '私密' && channel.password && !alreadyJoined && !serviceCall) {
      setPendingRoomEntry(entry)
      return
    }
    completeRoomEntry(entry)
  }
  const enterVoiceCallRoom = (notificationId: string) => {
    const notification = voiceCallNotifications.find(item => item.id === notificationId)
    if (notification) openRoom(notification.roomId, notification.channelId, { callId: notification.id })
  }
  const blockedProfiles = useMemo<BlockedProfile[]>(() => social.blockedProfileIds.map((id) => {
    const companion = companions.find((item) => item.id === id)
    if (companion) {
      const card = companionToProfileCard(companion)
      return { id, name: card.name, initials: card.initials, profileId: card.userId, kind: '陪玩' }
    }
    const friend = socialFriends.find((item) => item.id === id || item.profileId === id)
    return { id, name: friend?.name ?? '未知用户', initials: friend?.initials ?? '用', profileId: friend?.profileId ?? id, kind: friend?.companionId ? '陪玩' : '玩家' }
  }), [social.blockedProfileIds])
  const match = useMatchLogic()
  const openMatchPanel = useCallback((hideClubSelector = false) => {
    setHideMatchClubSelector(hideClubSelector)
    setMatchPanelOpen(true)
    const params = new URLSearchParams(window.location.hash.slice(1))
    params.delete('panel')
    params.delete('support')
    if (hideClubSelector) params.set('matchSource', 'club')
    else params.delete('matchSource')
    params.set('tool', 'quick-match')
    window.location.hash = params.toString()
  }, [])
  // 批注定位：从工具层「标注说明」点击批注时，恢复到标注当时的自助下单浮层状态
  useEffect(() => {
    const unregister = registerOverlayReveal('quick-match', () => {
      setIsMatching(false)
      openMatchPanel()
    }, { hints: ['match-panel__form'] })
    return unregister
  }, [openMatchPanel])
  const selectedOrder = account.orders.find((order) => order.id === selectedOrderId) ?? null
  const orderService = account.findOrderService(navigation.companionId, navigation.serviceId)
  const selectedPremiumCard = premiumCards.find((card) => card.id === selectedPremiumCardId && account.ownedPremiumCardIds.includes(card.id)) ?? null
  const showPremiumCardDetail = Boolean(selectedPremiumCard && (navigation.panel === 'club-cards' || navigation.panel === 'my-cards'))
  const pendingNotificationCount = notificationsRead ? 0 : workbench.pending + voiceCallNotifications.length + social.voiceInvitations.length + 1
  const toggleClientNotifications = () => {
    if (noticeMode !== 'closed') {
      setNoticeMode('closed')
      window.sessionStorage.removeItem(`${clientNoticeCycleStorageKey}-open`)
      window.sessionStorage.setItem(`${clientNoticeCycleStorageKey}-next`, nextNoticeMode)
      closeClientOverlay('client-notifications')
      return
    }
    setNoticeMode(nextNoticeMode)
    const followingMode = nextNoticeMode === 'panel' ? 'all' : 'panel'
    setNextNoticeMode(followingMode)
    window.sessionStorage.setItem(`${clientNoticeCycleStorageKey}-open`, nextNoticeMode)
    window.sessionStorage.setItem(`${clientNoticeCycleStorageKey}-next`, followingMode)
    if (navigation.page === 'voice-room') {
      voiceTransitions.set('client-notifications', {
        rooms: social.voiceRooms,
        roomId: social.activeVoiceRoomId,
        channelId: social.activeSubchannelId,
        calls: voiceCallNotifications,
        invitations: social.voiceInvitations,
      })
    }
    navigateToClientOverlay('client-notifications')
  }
  const premiumCardsDrawer = navigation.panel === 'club-cards' || navigation.panel === 'my-cards'
    ? <RightDrawer mode="inline" title={showPremiumCardDetail ? '尊享卡明细' : navigation.panel === 'club-cards' ? '尊享卡' : '我的尊享卡'} onBack={showPremiumCardDetail ? () => setSelectedPremiumCardId(null) : undefined} onClose={() => { setSelectedPremiumCardId(null); navigation.closePanel() }} className="game-companion-drawer" width="100%">{showPremiumCardDetail && selectedPremiumCard ? <PremiumCardDetailPage transactions={account.premiumCardTransactions.filter((entry) => entry.cardId === selectedPremiumCard.id)} /> : <PremiumCardsPage pageState={pageState} onRetry={() => setPageState('normal')} clubId={navigation.clubId} ownedOnly={navigation.panel === 'my-cards'} balance={account.diamondBalance} ownedIds={account.ownedPremiumCardIds} cardBalances={account.premiumCardBalances} onBack={navigation.closePanel} onRecharge={() => navigation.goToPage('recharge', navigation.panel === 'my-cards' ? 'my-cards' : 'club-cards')} onPurchase={account.purchasePremiumCard} onTopUp={account.rechargePremiumCard} onOpenDetails={setSelectedPremiumCardId} onNotify={setPremiumCardToast} />}</RightDrawer>
    : null
  const checkoutCompanions = navigation.companionIds.map((id) => companions.find((companion) => companion.id === id)).filter((companion): companion is Companion => Boolean(companion))
  const rechargeRouteOpen = navigation.page === 'recharge'
  const rechargeBackdropPage = rechargeRouteOpen ? navigation.returnTo ?? 'wallet' : navigation.page
  const isWalletPage = rechargeBackdropPage === 'wallet' || (props.entryView === 'wallet-recharge' && !rechargeRouteOpen)
  const rechargeLabels: Partial<Record<ClientPage, string>> = {
    checkout: '返回结算', profile: '返回考核', 'my-cards': '返回尊享卡', 'club-cards': '返回尊享卡',
  }
  const isRechargeModalOpen = navigation.panel === 'diamond-recharge' || rechargeMenuOpen || checkoutRechargeOpen || rechargeRouteOpen
  // A previewed drawer or purchase dialog owns its state; keep the page behind it intact.
  const backdropState = isRechargeModalOpen || ((navigation.page === 'club-detail' || navigation.page === 'talents') && navigation.companion) || ['club-announcements', 'club-cards', 'my-cards', 'coupons'].includes(navigation.panel ?? '') ? 'normal' : pageState
  const closeRechargeModal = () => {
    setRechargeMenuState({ entryView: props.entryView, open: false })
    setCheckoutRechargeOpen(false)
    if (navigation.panel === 'diamond-recharge') navigation.closePanel()
    if (rechargeRouteOpen) {
      if (navigation.returnTo === 'checkout' && navigation.companionId && navigation.serviceId) {
        navigation.beginOrder(navigation.serviceId, navigation.companionId, navigation.orderSelectionMode)
      } else {
        navigation.goToPage(navigation.returnTo ?? 'wallet')
      }
    }
  }
  const globalSearchUsers: GlobalSearchUser[] = [
    ...directoryCompanions.map((companion) => ({
        id: companion.id,
        name: companion.name,
        initials: companion.initials,
        profileId: companion.id.replace('companion-', 'P-'),
        kind: '陪玩' as const,
        gender: companion.gender,
        age: companion.age,
        companionId: companion.id,
    })),
    ...socialFriends.map((friend) => ({
      id: friend.id,
      name: friend.name,
      initials: friend.initials,
      profileId: friend.profileId,
      kind: '玩家' as const,
      gender: friend.gender,
      age: friend.age,
      friendId: friend.id,
    })),
    { id: currentSocialUser.id, name: currentSocialUser.name, initials: currentSocialUser.initials, profileId: currentSocialUser.profileId, kind: '玩家' as const, gender: currentSocialUser.gender, age: currentSocialUser.age },
  ]
  const searchableVoiceRooms = social.voiceRooms.filter((room) => room.channels.some((channel) => channel.privacy === '公开')
    || room.channels.some((channel) => channel.members.some((member) => member.id === currentSocialUser.id))
    || social.voiceInvitations.some((invitation) => invitation.roomId === room.id))
  const selectedSearchFriend = selectedSearchUser?.friendId ? socialFriends.find((friend) => friend.id === selectedSearchUser.friendId) : undefined
  const selectedSearchProfile: ProfileCardData | null = selectedSearchUser ? selectedSearchFriend ? {
    name: selectedSearchFriend.name,
    initials: selectedSearchFriend.initials,
    status: selectedSearchFriend.status,
    gender: selectedSearchFriend.gender,
    age: selectedSearchFriend.age,
    userId: selectedSearchFriend.profileId,
    rating: selectedSearchFriend.rating,
    tags: selectedSearchFriend.tags,
    intro: selectedSearchFriend.intro,
  } : selectedSearchUser.id === currentSocialUser.id ? {
    name: currentSocialUser.name,
    initials: currentSocialUser.initials,
    status: currentSocialUser.status,
    gender: currentSocialUser.gender,
    age: currentSocialUser.age,
    userId: currentSocialUser.profileId,
    rating: currentSocialUser.rating,
    tags: profile.tags,
    intro: currentSocialUser.intro,
  } : null : null
  const activeNavId = navigation.page === 'recharge' ? '' : navigation.page === 'woodpecker' ? 'woodpecker' : navigation.page === 'workbench' ? 'workbench' : navigation.page === 'ranking' ? 'ranking' : navigation.page === 'talents' ? 'talents'
    : navigation.page === 'profile' || navigation.page === 'wallet' || navigation.page === 'orders' || props.entryView === 'wallet-recharge'
    ? navigation.page
    : navigation.page === 'voice-room' && activeVoiceServer === 'club' ? ''
      : navigation.page === 'messages' || navigation.page === 'voice-room'
        ? navigation.page
      : navigation.page === 'announcements' ? 'announcements'
        : navigation.page === 'club-announcements' ? '' : 'home'

  if (props.entryView === 'login') return <LoginPage {...props} appearance={appearance} />
  if (windowSessionState === 'exited') return <div className={`game-client-session-surface game-client-session-surface--exited client-appearance--${appearance}`} aria-label="超速电竞已退出">
    <button type="button" className="game-client-session-launcher" onClick={() => setWindowSessionState('open')}><Gamepad2 size={22} /><span>超速电竞</span></button>
  </div>

  const voiceRoom = <VoiceRoomsPage
    embedded={navigation.inClubHall}
    onOpenVoiceRoom={openRoom}
    onSwitchServer={(source) => { social.switchVoiceServer(source); setActiveVoiceServer(source) }}
    settings={preferences.settings}
    onChangeSettings={preferences.changeSettings}
    onOpenSettings={openSettings}
    logic={social}
    ownerSource={activeVoiceServer}
    userPerspective={props.entryView === 'club-voice-room-user'}
    customerServicePerspective={props.entryView === 'club-voice-room-customer-service'}
    callNotificationCount={voiceCallNotifications.length}
    onOpenCallNotifications={openVoiceCallNotification}
    pageState={backdropState}
    onRetry={() => setPageState('normal')}
    onOrder={navigation.beginOrder}
    onExitVoice={navigation.inClubHall ? exitClubHall : leaveVoiceRoomPage}
    onOpenClubSupport={openClubSupportChat}
    onChatWithCompanion={(id) => {
      social.startDirectMessageWithCompanion(id)
      if (!navigation.inClubHall) {
        setStandaloneMinimized(true)
        window.sessionStorage.setItem('voice-room-minimized', 'true')
      }
      navigation.goToPage('messages')
    }}
    onOpenGift={openGiftPanel}
  />
  const clientWindow = <WindowsClientFrame
    className={`game-companion-client client-appearance--${appearance}${navigation.page === 'talents' ? ' client-view--talents' : ''}${isMatching ? ' is-matching' : ''}${sidebarCollapsed ? ' is-sidebar-collapsed' : ''}`}
    titleBar={<WindowsTitleBar title="超速电竞" leading={<img className="client-platform-logo" src={platformLogo} alt="" />} onClose={requestWindowClose}
      onMinimize={() => setWindowSessionState('minimized')}
      maximized={maximized}
      onToggleMaximize={toggleMaximize}
      controlIcons={{
        minimize: <MenuIcon name="minimize" size={TITLEBAR_ICON_SIZE} />,
        maximize: <MenuIcon name={maximized ? 'restore' : 'maximize'} size={TITLEBAR_ICON_SIZE} />,
        close: <MenuIcon name="close" size={TITLEBAR_ICON_SIZE} />,
      }}
      actions={<><button type="button" ref={searchTrigger} className="client-titlebar-search" onClick={() => { setGlobalSearchOpen(true); navigateToClientOverlay('global-search') }} aria-label="全局搜索" title="搜索语音房、俱乐部和用户"><Search size={15} /><span>搜索语音房、俱乐部或用户</span></button><button type="button" className="client-titlebar-invite" aria-label="邀请" onClick={() => setWebviewDialog('邀请')}><picture><source srcSet={inviteEntryStatic} media="(prefers-reduced-motion: reduce)" /><img src={inviteEntry} alt="" /></picture></button>
      <button type="button" className="client-titlebar-transfer" aria-label="老板平移" data-overlay-trigger="client-boss-transfer" onClick={() => setWebviewDialog('老板平移')}>
        <img src={bossTransferEntry} alt="" />
      </button>
      {preferences.version !== latestVersion && <UpdateEntry onOpen={() => { setUpdateReminderClosed(false); navigateToClientOverlay('update-reminder') }} />}<ScreenRecordingFeature autoOpen={props.entryView === 'screen-recording'} onOpen={() => navigateToClientOverlay('screen-recording')} onClose={() => closeClientOverlay('screen-recording')} /><button type="button" className="client-titlebar-support" onClick={() => { setHelpCenterOpen(true); navigateToClientOverlay('help-center') }} aria-label="帮助中心" data-tooltip="帮助中心"><MenuIcon name="help" size={TITLEBAR_ICON_SIZE} /></button><button type="button" className="client-titlebar-support client-appearance-toggle" aria-label="黑夜模式" aria-pressed={appearance === 'dark'} data-tooltip={appearance === 'dark' ? '切换为浅色模式' : '切换为黑夜模式'} onClick={() => changeAppearance(appearance === 'dark' ? 'light' : 'dark')}>{<MenuIcon name={appearance === 'dark' ? 'sun' : 'moon'} size={TITLEBAR_ICON_SIZE} />}</button><button type="button" className="client-titlebar-support" onClick={openSettings} data-overlay-trigger="client-system-settings" aria-label="系统设置" data-tooltip="系统设置"><MenuIcon name="settings" size={TITLEBAR_ICON_SIZE} /></button><button type="button" className="client-titlebar-support" onClick={social.openPlatformSupport} aria-label="平台客服" data-tooltip="平台客服"><MenuIcon name="support" size={TITLEBAR_ICON_SIZE} /></button><button type="button" className="workbench-notice-button" aria-label="客户端通知" data-tooltip="客户端通知" aria-expanded={noticeMode !== 'closed'} aria-controls="workbench-notifications" onClick={toggleClientNotifications}><MenuIcon name="notification" size={TITLEBAR_ICON_SIZE} /><span className="workbench-notice-count">{pendingNotificationCount}</span></button></>} />}
    sidebar={<WindowsSidebar
      collapsed={sidebarCollapsed}
      toggle={<button type="button" className="client-sidebar-toggle" aria-label={sidebarCollapsed ? '展开菜单' : '折叠菜单'} title={sidebarCollapsed ? '展开菜单' : '折叠菜单'} aria-expanded={!sidebarCollapsed} onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}>{sidebarCollapsed ? <ChevronsRight size={20} strokeWidth={1.7} /> : <ChevronsLeft size={20} strokeWidth={1.7} />}</button>}
      items={[
        { id: 'quick-match', label: isMatching ? (matchCandidatesAvailable ? '等待选人' : '匹配中') : '自助下单', icon: <img className="client-quick-match-icon" src={quickMatchGamepad} alt="" />, group: 'quick-match', groupTitle: '', variant: 'primary' },
        { id: 'home', label: '首页', icon: <MenuIcon name="home" />, group: 'main', groupTitle: '' },
        { id: 'talents', label: '大神', icon: <MenuIcon name="talents" />, group: 'main' },
        { id: 'ranking', label: '排行榜', icon: <MenuIcon name="ranking" />, group: 'main' },
        { id: 'announcements', label: '公告', icon: <MenuIcon name="announcements" />, group: 'main', badge: unreadPlatformAnnouncementCount },
        { id: 'woodpecker', label: '鹰眼大厅', icon: <MenuIcon name="woodpecker" />, group: 'main' },
        { id: 'messages', label: '消息', icon: <MenuIcon name="messages" />, group: 'main', badge: social.totalUnread },
        { id: 'voice-room', label: '我的房间', icon: <MenuIcon name="voice-room" />, group: 'main' },
        { id: 'profile', label: '个人中心', icon: <MenuIcon name="profile" />, group: 'account', groupTitle: '' },
        { id: 'wallet', label: '我的钱包', icon: <MenuIcon name="wallet" />, group: 'account' },
        { id: 'orders', label: '我的订单', icon: <MenuIcon name="orders" />, group: 'account' },
        { id: 'workbench', label: '陪玩工作台', icon: <MenuIcon name="workbench" />, group: 'workbench', groupTitle: '', badge: workbench.pending },
        { id: 'club-admin', label: '俱乐部后台', icon: <MenuIcon name="club-admin" />, group: 'workbench' },
      ]}
      activeId={matchPanelOpen || isMatching ? 'quick-match' : activeNavId}
      onSelect={(id) => { setSelectedRankingUser(null); return id === 'club-admin' ? setClubAdminPreviewOpen(true) : id === 'quick-match' ? openMatchPanel() : id === 'home' ? navigation.goHome() : id === 'voice-room' ? requestVoiceRoomEntry() : navigation.goToPage(id as 'workbench' | 'ranking' | 'talents' | 'profile' | 'wallet' | 'orders' | 'messages' | 'announcements' | 'woodpecker') }}
      footer={<>{voiceRoomMinimized && <div className="voice-minimized-wrapper"><button type="button" className="voice-minimized-float" aria-label="返回语音房" title={sidebarCollapsed ? "返回语音房" : undefined} onClick={() => { if (clubVoiceId) openVoiceDestination(clubVoiceId); else { clearMinimizedVoice(); navigation.goToVoiceRoom(activeVoiceServer) } }}><Headphones size={17} /><img className="voice-minimized-float__icon" src={voiceActiveHeadphones} alt="" /><span>语音聊天中</span><small>点击返回语音房</small></button><button type="button" className="voice-minimized-close" aria-label="退出语音房" title="退出语音房" onClick={() => setMinimizedVoiceLeaveOpen(true)}><X size={14} /></button></div>}<ProfileQuickPanel initialOpen={props.entryView === 'quick-panel'} profile={profile} diamondBalance={account.diamondBalance} beanBalance={account.beanBalance} onNavigate={(action) => { if (action === 'logout') { setQuickLogoutOpen(true) } else if (action === 'friends') { navigation.goToPage('messages'); window.setTimeout(() => { window.location.hash = 'page=messages&tab=friends' }, 100) } else if (action === 'fans' || action === 'following') { setPersonalCenterRequest((current) => ({ ...current, entryView: 'profile-social', section: 'favorites', socialTab: action === 'fans' ? 'fans' : 'users', version: current.version + 1 })); navigateToProfileSection('favorites', undefined, action === 'fans' ? 'fans' : 'users') } else if (action === 'wealth') { setPersonalCenterRequest((current) => ({ ...current, entryView: 'profile-wealth', section: 'wealth', socialTab: 'clubs', version: current.version + 1 })); navigateToProfileSection('wealth') } else if (action === 'profile') { setPersonalCenterRequest((current) => ({ ...current, entryView: 'profile', section: 'profile', socialTab: 'clubs', version: current.version + 1 })); navigation.goToPage('profile') } else if (action === 'recharge') { setRechargeReturnLabel('返回'); setCheckoutRechargeOpen(true) } else if (action === 'withdraw') navigation.openBeanWithdraw(); else setBeanExchangeOpen(true) }}>{profile.avatarDataUrl ? <img src={profile.avatarDataUrl} alt="" /> : <AvatarMark initials={profile.initials} size="md" isDemoUser />}</ProfileQuickPanel></>}
    />}
    rightPanel={selectedSearchUser?.companionId ? (() => {
      const companion = directoryCompanions.find((item) => item.id === selectedSearchUser.companionId)
      return companion ? <RightDrawer mode="inline" className="game-companion-drawer game-companion-drawer--immersive" width="100%"><CompanionDetailPage
        companion={companion}
        pageState={pageState}
        presentation="panel"
        onClose={() => setSelectedSearchUser(null)}
        onBack={() => setSelectedSearchUser(null)}
        onRetry={() => setPageState('normal')}
        onOrder={navigation.beginOrder}
        followed={social.followedProfileIds.includes(companion.id)}
        blocked={social.blockedProfileIds.includes(companion.id)}
        note={social.profileNotes[companion.id] ?? ''}
        onSaveNote={(note) => social.setProfileNote(companion.id, note)}
        onShare={(friendIds) => social.shareCompanionToFriends(companion.id, friendIds)}
        onToggleFollow={() => social.toggleProfileFollow(companion.id)}
        onBlock={() => social.blockProfile(companion.id)}
        onGift={(anchor) => openGiftPanel([], { id: companion.id, name: companion.name, initials: companion.initials, profileId: companion.id.replace('companion-', 'P-') }, anchor)}
        onChat={() => { setSelectedSearchUser(null); setChatCompanionId(companion.id); setChatConversationOverride(null); social.startDirectMessageWithCompanion(companion.id) }}
      /></RightDrawer> : null
    })() : selectedSearchProfile ? <RightDrawer mode="inline" className="game-companion-drawer game-companion-drawer--immersive" width="100%"><div className="client-content companion-detail-page companion-detail-page--panel"><CompanionProfileCard profile={selectedSearchProfile} immersive onClose={() => setSelectedSearchUser(null)} /></div></RightDrawer> : navigation.page === 'ranking' && selectedRankingUser ? (() => {
      const companion = companions.find((item) => item.name === selectedRankingUser)
      return <RightDrawer mode="inline" className="game-companion-drawer game-companion-drawer--immersive" width="100%">{companion ? <CompanionDetailPage
        key={companion.id}
        companion={companion}
        pageState={pageState}
        presentation="panel"
        onClose={() => setSelectedRankingUser(null)}
        onBack={() => setSelectedRankingUser(null)}
        onRetry={() => setPageState('normal')}
        onOrder={navigation.beginOrder}
        followed={social.followedProfileIds.includes(companion.id)}
        blocked={social.blockedProfileIds.includes(companion.id)}
        note={social.profileNotes[companion.id] ?? ''}
        onSaveNote={(note) => social.setProfileNote(companion.id, note)}
        onShare={(friendIds) => social.shareCompanionToFriends(companion.id, friendIds)}
        onToggleFollow={() => social.toggleProfileFollow(companion.id)}
        onBlock={() => social.blockProfile(companion.id)}
        onGift={(anchor) => openGiftPanel([], { id: companion.id, name: companion.name, initials: companion.initials, profileId: companion.id.replace('companion-', 'P-') }, anchor)}
        onChat={() => { social.startDirectMessageWithCompanion(companion.id); navigation.goToPage('messages') }}
      /> : <div className="client-content companion-detail-page companion-detail-page--panel"><CompanionProfileCard key={selectedRankingUser} profile={{ name: selectedRankingUser, initials: selectedRankingUser, status: '在线', gender: '未知', age: 0, userId: `ranking-${selectedRankingUser}`, rating: 0, tags: [], intro: '暂无简介' }} immersive onClose={() => setSelectedRankingUser(null)} /></div>}</RightDrawer>
    })() : navigation.page === 'orders' && pageState === 'normal' && selectedExamOrderRecord && selectedExamOrder ? <RightDrawer mode="inline" title="考核订单详情" onClose={() => setSelectedExamOrder(null)} className="game-order-drawer" width="100%"><ExamOrderDetailPanel order={selectedExamOrderRecord} role={selectedExamOrder.role} onPay={() => navigation.goToPage('checkout')} onCancel={() => setExamCandidateOrderRecords(current => current.map(order => order.id === selectedExamOrderRecord.id ? { ...order, status: '已取消' } : order))} onContact={() => setPlatformSupportOpen(true)} onChat={() => { setChatCompanionId(null); setChatConversationOverride({ title: selectedExamOrderRecord.person, initials: selectedExamOrderRecord.initials }); social.startDirectMessageToUser(`exam-person-${selectedExamOrderRecord.personId}`, selectedExamOrderRecord.person, selectedExamOrderRecord.initials, `你好，关于考核订单 ${selectedExamOrderRecord.id}，我们可以在这里沟通。`); setCompanionChatOpen(true) }} onSubmit={(submission) => setExamProctorOrderRecords(current => current.map(order => order.id === selectedExamOrderRecord.id ? { ...order, status: '审核中', submission } : order))} /></RightDrawer> : (navigation.page === 'workbench' || navigation.page === 'orders') && pageState === 'normal' && workbench.selectedOrder ? <RightDrawer mode="inline" title="订单详情" onClose={() => { workbench.setSelectedOrderId(null); if (navigation.page === 'orders') window.location.hash = 'page=orders&orderTab=receiving' }} className="game-order-drawer" width="100%"><WorkbenchOrderDetailPanel logic={workbench} onChat={(order) => { setChatCompanionId(null); setChatConversationOverride({ title: order.player, initials: order.playerInitials }); social.startDirectMessageToUser(`workbench-player-${order.player}`, order.player, order.playerInitials); setCompanionChatOpen(true) }} /></RightDrawer> : navigation.panel === 'club-reviews' && navigation.page === 'club-detail' ? <RightDrawer mode="inline" title="俱乐部评价" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><ClubReviewsPanel /></RightDrawer> : navigation.panel === 'club-announcements' && navigation.page === 'club-detail' ? <RightDrawer mode="inline" title="俱乐部公告" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><AnnouncementsPage kind="club" clubName={navigation.club.name} announcements={clubAnnouncements.filter((item) => !item.clubId || item.clubId === navigation.clubId)} categories={clubAnnouncementCategories} pageState={pageState} readIds={readAnnouncementIds} onRead={(id) => setReadAnnouncementIds((ids) => ids.includes(id) ? ids : [...ids, id])} onReadAll={() => markAnnouncementsRead(clubAnnouncements.filter((item) => !item.clubId || item.clubId === navigation.clubId))} onRetry={() => setPageState('normal')} presentation="panel" /></RightDrawer> : navigation.panel === 'club-groups' && navigation.page === 'club-detail' ? <RightDrawer mode="inline" title="俱乐部群聊" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><ClubGroupsPanel groups={social.clubGroups.filter((group) => group.clubId === navigation.clubId)} onRequestJoin={setClubGroupApplication} onOpenChat={(groupId) => { social.openClubGroupChat(groupId); navigation.goToPage('messages') }} /></RightDrawer> : navigation.panel === 'diamond-ledger' ? <RightDrawer mode="inline" title="金豆明细" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><WalletLedgerPanel entries={account.diamondTransactions} /></RightDrawer> : navigation.panel === 'bean-ledger' ? <RightDrawer mode="inline" title="糖豆明细" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><WalletLedgerPanel entries={account.beanTransactions} pendingEntries={walletEntries.pendingBeans} /></RightDrawer> : premiumCardsDrawer ? premiumCardsDrawer : navigation.panel === 'coupons' ? <RightDrawer mode="inline" title="我的优惠券" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><CouponsPage pageState={pageState} onRetry={() => setPageState('normal')} coupons={account.coupons} onBack={navigation.closePanel} /></RightDrawer> : (navigation.page === 'club-detail' || navigation.page === 'talents') && navigation.companion ? <RightDrawer
      mode="inline"
      className="game-companion-drawer game-companion-drawer--immersive"
      width="100%"
    ><CompanionDetailPage
        companion={navigation.companion}
        pageState={pageState}
        presentation="panel"
        onClose={navigation.closeCompanion}
        onBack={navigation.closeCompanion}
        onRetry={() => setPageState('normal')}
        onOrder={navigation.beginOrder}
        followed={social.followedProfileIds.includes(navigation.companion.id)}
        blocked={social.blockedProfileIds.includes(navigation.companion.id)}
        note={social.profileNotes[navigation.companion.id] ?? ''}
        onSaveNote={(note) => social.setProfileNote(navigation.companion!.id, note)}
        onShare={(friendIds) => social.shareCompanionToFriends(navigation.companion!.id, friendIds)}
        onToggleFollow={() => social.toggleProfileFollow(navigation.companion!.id)}
        onBlock={() => social.blockProfile(navigation.companion!.id)}
        onGift={(anchor) => openGiftPanel([], { id: navigation.companion!.id, name: navigation.companion!.name, initials: navigation.companion!.initials, profileId: navigation.companion!.id.replace('companion-', 'P-') }, anchor)}
        onChat={() => {
          social.startDirectMessageWithCompanion(navigation.companion!.id)
          navigation.goToPage('messages')
        }}
      /></RightDrawer> : navigation.page === 'orders' && pageState === 'normal' && selectedOrder ? <RightDrawer
        mode="inline"
        title="订单详情"
        onClose={() => { setSelectedOrderId(null); window.location.hash = 'page=orders' }}
        className="game-order-drawer game-order-drawer--client"
        width="100%"
      ><OrderDetailPanel coupons={account.coupons} onOpenSupport={() => setClubSupportSelectionOpen(true)} onSaveReview={account.saveOrderReview} key={selectedOrder.id} order={selectedOrder} companion={companions.find((item) => item.id === selectedOrder.companionId)} diamondBalance={account.diamondBalance} onContact={() => { setChatCompanionId(selectedOrder.companionId); setChatConversationOverride(null); social.startDirectMessageWithCompanion(selectedOrder.companionId); setCompanionChatOpen(true) }} onOpenRecharge={() => { setRechargeReturnLabel('返回订单'); setCheckoutRechargeOpen(true) }} onRequestEarlyEnd={account.requestEarlyEnd} onRenewOrder={account.renewOrder} onReorder={() => {
        const services = servicesByCompanion[selectedOrder.companionId] ?? []
        const matchingService = services.find((service) => service.playName === selectedOrder.serviceName && account.getGameName(service.gameId) === selectedOrder.gameName)
          ?? services.find((service) => service.playName === selectedOrder.serviceName)
          ?? services[0]
        if (matchingService) navigation.beginOrder(matchingService.id, selectedOrder.companionId, 'cascade')
      }} onUpdateStatus={account.updateOrderStatus} onPayPendingOrder={account.payPendingOrder} /></RightDrawer> : undefined}
    rightPanelWidth="var(--client-profile-drawer-width)"
    overlayLayer={<>
      {webviewDialog && <DialogPanel
        overlayId={webviewDialog === '邀请' ? 'client-invite' : 'client-boss-transfer'}
        title={webviewDialog}
        className="client-webview-dialog"
        onClose={() => setWebviewDialog(null)}
        onEscape={() => setWebviewDialog(null)}
      >
        <div className="client-webview-placeholder">webview加载H5页面</div>
      </DialogPanel>}
      <ClubGroupApplicationDialog group={clubGroupApplication} onClose={() => setClubGroupApplication(null)} onApply={(group, reason) => { social.applyToClubGroup(group.id, reason); setClubGroupApplicationNotice(`已提交加入「${group.name}」的申请`) }} />
      {clubGroupApplicationNotice && <FeedbackToast message={clubGroupApplicationNotice} variant="success" onDismiss={() => setClubGroupApplicationNotice('')} />}
      {settingsTab && <SystemSettingsDialog session={preferences} tab={settingsTab}
        appearance={appearance} onChangeAppearance={changeAppearance}
        onTabChange={setSettingsTab} onClose={closeSettings}
        onLogout={() => navigate('/game-companion-login')} onUpdate={() => setSettingsUpdateOpen(true)} />}
      {(settingsUpdateOpen || props.entryView === 'update-reminder' && !updateReminderClosed) && <DialogPanel
        overlayId="client-update-reminder" className="client-update-reminder-dialog" title="更新提醒"
        onClose={closeUpdate} onEscape={closeUpdate} width={440}
        footer={(!updateStarted || updateProgress >= 100) && <>
          <button type="button" className="client-button client-button--secondary" onClick={closeUpdate}>{updateStarted ? '稍后安装' : '稍后提醒'}</button>
          <button type="button" className="client-button client-button--primary" onClick={updateStarted ? installUpdate : startUpdate}>{updateStarted ? '立即安装' : '立即更新'}</button>
        </>}>
        <p className="client-update-version">发现新版本 {latestVersion}</p>
        <div className="client-update-notes" role="region" aria-label="更新内容" tabIndex={0}>{updateNotes.map((note, index) => <p key={note}>{index + 1}. {note}</p>)}</div>
        {updateStarted > 0 && (updateProgress >= 100 ? <p className="client-update-download" role="status">下载完成，请安装新版本。</p> : <div className="client-update-download"><div className="client-update-download__label"><span>正在下载更新</span><span>{updateProgress}%</span></div><div className="client-update-download__track" role="progressbar" aria-label="下载更新" aria-valuemin={0} aria-valuemax={100} aria-valuenow={updateProgress}><span style={{ width: `${updateProgress}%` }} /></div></div>)}
      </DialogPanel>}
      {windowCloseDialogOpen && <ConfirmationDialog overlayId="client-window-close" title="关闭超速电竞" onCancel={cancelWindowClose} onConfirm={confirmWindowClose} confirmLabel="确定">
        <div className="window-close-options" role="radiogroup" aria-label="关闭方式">
          <label className={`window-close-option${windowCloseChoice === 'minimize' ? ' is-selected' : ''}`}><input type="radio" name="window-close-choice" value="minimize" checked={windowCloseChoice === 'minimize'} onChange={() => setWindowCloseChoice('minimize')} /><span>最小化到托盘</span></label>
          <label className={`window-close-option${windowCloseChoice === 'exit' ? ' is-selected' : ''}`}><input type="radio" name="window-close-choice" value="exit" checked={windowCloseChoice === 'exit'} onChange={() => setWindowCloseChoice('exit')} /><span>退出超速电竞</span></label>
        </div>
        <label className="window-close-skip"><input type="checkbox" checked={skipWindowClosePromptToday} onChange={(event) => setSkipWindowClosePromptToday(event.target.checked)} /><span>今日不再提示</span></label>
      </ConfirmationDialog>}
      {minimizedVoiceLeaveOpen && <ConfirmationDialog overlayId="voice-minimized-leave" title="退出语音房" message="退出房间后将断开语音连接，确定退出吗？" confirmLabel="退出房间" onCancel={() => setMinimizedVoiceLeaveOpen(false)} onConfirm={() => { social.leaveVoice(); setMinimizedVoiceLeaveOpen(false); setClubVoiceId(null); clearMinimizedVoice() }} />}
      {pendingVoiceRoomEntry && <ConfirmationDialog overlayId="voice-room-entry-confirm" title="切换语音房" message={<>你当前正在 <strong>{clubVoiceId ? clubNameFor(clubVoiceId) : activeVoiceServer === 'personal' ? '我的房间' : navigation.club.name}</strong> 的语音房，切换至 <strong>{pendingVoiceRoomEntry.clubName}</strong> 会<strong>离开当前语音房、断开语音连接</strong>，是否确认切换？</>} confirmLabel="确认" onCancel={() => setPendingVoiceRoomEntry(null)} onConfirm={confirmVoiceRoomEntry} />}
      {quickLogoutOpen && <ConfirmationDialog overlayId="quick-logout-confirmation" title="退出登录" message="确认退出当前账号并返回登陆页吗？" confirmLabel="确认退出" onCancel={() => setQuickLogoutOpen(false)} onConfirm={() => navigate('/game-companion-login')} />}
      {giftAnimation > 0 && <GiftAnimation key={`gift-animation-${giftAnimation}`} onFinished={() => setGiftAnimation(0)} />}
      {giftToast > 0 && <NotificationToast variant="success" message="赠送成功！" />}
      {premiumCardToast && <NotificationToast variant="success" message={premiumCardToast} onDismiss={() => setPremiumCardToast(null)} />}
      {workbench.orderAction && <WorkbenchOrderActionDialog key={`${workbench.orderAction.id}-${workbench.orderAction.action}`} logic={workbench} />}
      {clubAdminPreviewOpen && <DialogPanel overlayId="club-admin-dashboard-preview" title="俱乐部后台" onClose={() => setClubAdminPreviewOpen(false)} width={1680} className="club-admin-preview-dialog">
        <div className="club-admin-preview-dialog__image-wrap">
          <img src={clubAdminDashboardReference} alt="俱乐部后台工作台示例" />
          <span className="club-admin-preview-dialog__watermark">使用webview直接加载俱乐部后台，并带入用户登录token。需要持久化，关闭弹窗再次打开，能停留在原有菜单上</span>
        </div>
      </DialogPanel>}
      <PlatformSupportDialog open={platformSupportOpen} onClose={closePlatformSupport} />
      <HelpCenterDialog open={helpCenterOpen} onClose={closeHelpCenter} />
      {globalSearchOpen && <GlobalSearchPanel
        clubs={clubs}
        rooms={searchableVoiceRooms}
        users={globalSearchUsers}
        onClose={() => {
          returnFocusToSearch = true
          setGlobalSearchOpen(false)
          closeClientOverlay('global-search')
        }}
        onOpenClub={(clubId) => { setSelectedSearchUser(null); setGlobalSearchOpen(false); navigation.openClub(clubId) }}
        onOpenRoom={(roomId) => { setSelectedSearchUser(null); setGlobalSearchOpen(false); social.selectVoiceRoom(roomId); navigation.goToPage('voice-room') }}
        onOpenUser={(user) => {
          setGlobalSearchOpen(false)
          setSelectedSearchUser(user)
          window.sessionStorage.setItem(PENDING_SEARCH_USER_KEY, JSON.stringify(user))
          navigation.goToPage('messages')
        }}
      />}
      {clubSupportSelectionOpen && <ClubSupportSelectionDialog onClose={() => { setClubSupportSelectionOpen(false); if (props.entryView === 'club-support') window.location.hash = 'page=messages' }} onConsult={() => { setClubSupportSelectionOpen(false); social.markConversationRead('direct-club-support'); setClubSupportChatOpen(true) }} />}
      {clubSupportChatOpen && <ClubSupportChatPanel sendMode={preferences.settings.chatSendMode} onOpenGift={(recipient, anchor) => openGiftPanel([], recipient, anchor)} onExpand={expandFloatingChat} onRecall={(messageId) => social.recallChatMessage('direct-club-support', messageId)} conversation={social.conversations.find((item) => item.id === 'direct-club-support')} orders={account.orders} onClose={() => { setClubSupportChatOpen(false); closeClientOverlay('club-support') }} onSend={(kind, content, duration, replyTo) => social.sendChatMessageToConversation('direct-club-support', kind, content, duration, replyTo)} onSendOrder={(order) => social.sendSupportCardToConversation('direct-club-support', order)} onReview={(messageId, rating, submitted) => social.updateSupportReviewInConversation('direct-club-support', messageId, rating, submitted)} />}
      {companionChatOpen && companionChatConversation && <ClubSupportChatPanel sendMode={preferences.settings.chatSendMode} onOpenGift={(recipient, anchor) => openGiftPanel([], recipient, anchor)} onExpand={expandFloatingChat} onRecall={(messageId) => social.recallChatMessage(companionChatConversation.id, messageId)} conversation={companionChatConversation} orders={account.orders} onClose={() => { setCompanionChatOpen(false); setChatCompanionId(null); setChatConversationOverride(null) }} onSend={(kind, content, duration, replyTo) => social.sendChatMessageToConversation(companionChatConversation.id, kind, content, duration, replyTo)} onSendOrder={(order) => social.sendSupportCardToConversation(companionChatConversation.id, order)} onReview={(messageId, rating, submitted) => social.updateSupportReviewInConversation(companionChatConversation.id, messageId, rating, submitted)} />}
      <MatchPanel
      open={matchPanelOpen}
      hideClubSelector={hideMatchClubSelector}
      matching={isMatching}
      onCandidatesAvailable={setMatchCandidatesAvailable}
      logic={match}
      onMinimize={() => setMatchPanelOpen(false)}
      onRestore={() => setMatchPanelOpen(true)}
      onStartMatching={() => setIsMatching(true)}
      onGoToVoiceRoom={() => { setIsMatching(true); setMatchPanelOpen(false); navigation.goToPage('voice-room'); const params = new URLSearchParams(window.location.hash.slice(1)); params.set('tool', 'quick-match'); window.location.hash = params.toString() }}
      onCancel={() => { setIsMatching(false); setMatchPanelOpen(false); navigation.goHome() }}
      onContactCompanion={(companion) => {
        setChatCompanionId(null)
        setChatConversationOverride({ title: companion.name, initials: companion.initials })
        social.startDirectMessageToUser(companion.id, companion.name, companion.initials, `你好，我想和你聊聊本次匹配的服务。`)
        setCompanionChatOpen(true)
      }}
      onChooseCompanions={(companionIds) => {
        const selected = match.selectedService
        const servicesFor = (id: string) => servicesByCompanion[id] ?? []
        const serviceFor = (id: string) => {
          const services = servicesFor(id)
          return services.find((item) => item.gameId === match.gameId && item.playName === selected?.playName && item.levelName === selected?.levelName && item.unit === selected?.unit)
            ?? services.find((item) => item.gameId === match.gameId && item.playName === selected?.playName)
            ?? services.find((item) => item.gameId === match.gameId)
            ?? services[0]
        }
        const primaryId = companionIds.find((id) => serviceFor(id)) ?? companionIds[0]
        const service = serviceFor(primaryId) ?? selected
        if (!service) return
        setMatchPanelOpen(false)
        setIsMatching(false)
        navigation.beginMatchOrder(service.id, [primaryId, ...companionIds.filter((id) => id !== primaryId)])
      }}
      />
      {navigation.page === 'wallet' && navigation.panel === 'bean-withdraw' && <BeanWithdrawPanel balance={account.availableBeanBalance} onWithdraw={account.withdrawBeans} onClose={navigation.closePanel} />}
      {(beanExchangeOpen || navigation.panel === 'bean-exchange') && <BeanExchangePanel beanBalance={account.availableBeanBalance} onExchange={account.exchangeBeans} onClose={() => { setBeanExchangeOpen(false); if (navigation.page === 'wallet' && navigation.panel === 'bean-exchange') window.location.hash = 'page=wallet' }} />}
      {isRechargeModalOpen && <RechargePage presentation="modal" pageState={pageState} onRetry={() => setPageState('normal')} diamondBalance={account.diamondBalance} coupons={account.coupons} onBack={closeRechargeModal} backLabel={checkoutRechargeOpen ? rechargeReturnLabel : rechargeLabels[rechargeBackdropPage] ?? '返回钱包'} onComplete={account.completeRecharge} />}
      <GiftPanel onSuccess={(gift, quantity, recipient) => {
        setGiftToast((value) => value + 1)
        setGiftAnimation((value) => value + 1)
        if (giftAnchor?.closest('.chat-composer') && social.selectedConversation?.kind === 'direct') {
          social.sendChatGiftMessage({ id: gift.id, name: gift.name, quantity })
        } else if (giftAnchor?.closest('.room-chat-composer')) {
          social.sendRoomGiftMessage(`你 给 ${recipient.name} 赠送了 ${gift.name} ×${quantity}`)
        }
      }} key={giftPanelKey} open={giftPanelOpen} recipients={giftRecipients} fixedRecipient={fixedGiftRecipient} anchor={giftAnchor} balance={account.diamondBalance} onClose={() => setGiftPanelOpen(false)} onPay={(gift, quantity, recipient, amount) => account.payGift(`${gift.name} × ${quantity}`, recipient.name, amount)} onRecharge={() => { setGiftPanelOpen(false); setRechargeReturnLabel('返回送礼'); setCheckoutRechargeOpen(true) }} />
      {pendingRoomEntry && pendingChannel && <VoiceRoomPasswordDialog
        key={pendingChannel.id}
        channel={pendingChannel}
        onClose={() => setPendingRoomEntry(null)}
        onConfirm={() => completeRoomEntry(pendingRoomEntry)}
      />}
      {roomEntryError && <NotificationToast message={roomEntryError} onDismiss={() => setRoomEntryError('')} />}
      <WorkbenchNotifications logic={workbench} mode={pendingRoomEntry ? 'closed' : noticeMode} voiceCallNotifications={voiceCallNotifications} voiceInvitations={social.voiceInvitations} onMarkAllRead={() => setNotificationsRead(true)} onClose={closeClientNotifications} onOpenVoiceCall={openVoiceCallNotification} onIgnoreVoiceCall={() => setVoiceCallNotifications([])} onIgnoreVoiceInvitation={social.ignoreVoiceInvitation} onAcceptVoiceInvitation={invitation => openRoom(invitation.roomId, invitation.channelId ?? social.voiceRooms.find(room => room.id === invitation.roomId)?.channels[0]?.id ?? '', { invitation })} />
      {!pendingRoomEntry && voiceCallDialogOpen && voiceCallNotifications.length > 0 && <DialogPanel overlayId="voice-call-notification" title="呼叫通知" onClose={() => setVoiceCallDialogOpen(false)} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setVoiceCallDialogOpen(false)}>稍后</button><button type="button" className="client-button client-button--primary" onClick={() => enterVoiceCallRoom(selectedVoiceCallId)}>加入房间</button></>}>
        <div className="support-queue-summary"><Headphones size={18} /><strong>{voiceCallNotifications.length} 位好友邀请你加入语音房</strong></div>
        <div className="voice-call-invite-list" role="radiogroup" aria-label="选择要加入的用户房间">{voiceCallNotifications.map((invite) => <label className={`voice-call-invite${selectedVoiceCallId === invite.id ? ' is-selected' : ''}`} key={invite.id}>
          <input type="radio" name="voice-call-invite" value={invite.id} checked={selectedVoiceCallId === invite.id} onChange={() => setSelectedVoiceCallId(invite.id)} />
          <AvatarMark initials={invite.callerInitials} size="sm" />
          <span className="voice-call-invite__content"><strong><UserNameWithLevel name={invite.callerName} identityId={invite.callerName} /></strong><small>{invite.roomName} · {invite.channelName}</small></span>
          <span className="voice-call-invite__action">加入</span>
        </label>)}</div>
      </DialogPanel>}
      {props.entryView === 'identity-verification' && (!profileIdentityRoute || profileIdentityFlowRoute) && <IdentityVerificationFlow onClose={profileIdentityFlowRoute ? () => window.location.hash = 'page=profile' : undefined} />}
    </>}
  >
    <>
    {rechargeBackdropPage === 'ranking' ? <RankingPage profile={profile} pageState={backdropState} onRetry={() => setPageState('normal')} onOpenUser={(name) => { setSelectedSearchUser(null); setSelectedRankingUser(name) }} /> : rechargeBackdropPage === 'workbench' ? <WorkbenchPage onEnterMatchRoom={() => requestVoiceRoomEntry()} logic={workbench} pageState={backdropState} onRetry={() => setPageState('normal')} balance={account.beanBalance} availableBeanBalance={account.availableBeanBalance} pendingBeanSettlementBalance={account.pendingBeanSettlementBalance} entries={account.beanTransactions} onWithdraw={account.withdrawBeans} onOpenExchange={() => setBeanExchangeOpen(true)} onContactMatch={(request) => { setChatCompanionId(null); setChatConversationOverride({ title: request.player, initials: request.playerInitials }); social.startDirectMessageToUser(`workbench-match-${request.id}`, request.player, request.playerInitials, `你好，关于匹配请求 ${request.id}，我们可以在这里沟通。`); setCompanionChatOpen(true) }} initialTab={navigation.applyService ? '服务管理' : props.entryView === 'workbench-matches' ? '匹配请求' : props.entryView === 'workbench-orders' ? '订单' : props.entryView === 'workbench-services' || props.entryView === 'workbench-apply-service' ? '服务管理' : '总览'} initialApplicationOpen={navigation.applyService} onTabChange={(tab) => { const tabValue = tab === '匹配请求' ? 'matches' : tab === '订单' ? 'orders' : tab === '服务管理' ? 'services' : tab === '总览' ? '' : null; if (tabValue === null) return; window.location.hash = tabValue ? `page=workbench&workbenchTab=${tabValue}` : 'page=workbench' }} onApplicationClose={() => { window.location.hash = 'page=workbench&workbenchTab=services' }} /> : rechargeBackdropPage === 'woodpecker' ? <WoodpeckerPage profile={profile} pageState={backdropState} onRetry={() => setPageState('normal')} /> : rechargeBackdropPage === 'announcements' ? <AnnouncementsPage kind="platform" announcements={platformAnnouncements} categories={platformAnnouncementCategories} pageState={backdropState} readIds={readAnnouncementIds} onRead={(id) => setReadAnnouncementIds((ids) => ids.includes(id) ? ids : [...ids, id])} onReadAll={() => markAnnouncementsRead(platformAnnouncements)} onRetry={() => setPageState('normal')} /> : rechargeBackdropPage === 'club-announcements' ? <AnnouncementsPage kind="club" clubName={navigation.club.name} announcements={clubAnnouncements.filter((item) => !item.clubId || item.clubId === navigation.clubId)} categories={clubAnnouncementCategories} pageState={backdropState} readIds={readAnnouncementIds} onRead={(id) => setReadAnnouncementIds((ids) => ids.includes(id) ? ids : [...ids, id])} onReadAll={() => markAnnouncementsRead(clubAnnouncements.filter((item) => !item.clubId || item.clubId === navigation.clubId))} onRetry={() => setPageState('normal')} onBack={() => navigation.goToPage('club-detail')} /> : rechargeBackdropPage === 'messages' ? <MessagesPage sendMode={preferences.settings.chatSendMode} onOpenVoiceRoom={openRoom} orders={account.orders} logic={social} pageState={backdropState} onRetry={() => setPageState('normal')} onOrder={navigation.beginOrder} onOpenGift={openGiftPanel} /> : rechargeBackdropPage === 'voice-room' ? voiceRoom : rechargeBackdropPage === 'profile' ? <PersonalCenterPage
      key={personalCenterRequest.version}
      initialSection={personalCenterRequest.section}
      initialRecruitmentOpen={personalCenterRequest.recruitmentOpen}
      initialClubApplicationOpen={props.entryView === 'profile-club-onboarding'}
      initialSecurityView={profileIdentityInfoRoute ? 'real-name' : personalCenterRequest.securityView}
      initialSocialTab={personalCenterRequest.socialTab}
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      profile={profile}
      onSaveProfile={saveProfile}
      orders={account.orders}
      diamondBalance={account.diamondBalance}
      beanBalance={account.beanBalance}
      onOpenWallet={() => navigation.goToPage('wallet')}
      onOpenOrders={() => navigation.goToPage('orders')}
      onOpenFriends={() => { navigation.goToPage('messages'); window.setTimeout(() => { window.location.hash = 'page=messages&tab=friends' }, 100) }}
      onOpenClub={navigation.openClub}
      boundPhone={boundPhone}
      onSaveBoundPhone={setBoundPhone}
      endedDeviceIds={endedDeviceIds}
      onEndDevice={(deviceId) => setEndedDeviceIds((ids) => ids.includes(deviceId) ? ids : [...ids, deviceId])}
      blockedProfiles={blockedProfiles}
      onUnblockProfile={social.unblockProfile}
      onAssessmentChat={(id) => { setChatCompanionId(id); social.startDirectMessageWithCompanion(id); setCompanionChatOpen(true) }}
      onAssessmentRecharge={() => navigation.goToPage('recharge', 'profile')}
      onAssessmentPay={account.payAssessment}
      onboardingApplications={onboardingApplications}
      onSubmitOnboarding={(submission) => setOnboardingApplications(records => [{ ...submission, id: `application-${Date.now()}`, submittedAt: new Date().toISOString() }, ...records])}
      onNotify={setPremiumCardToast}
      onOpenSupport={() => { setPlatformSupportOpen(true); navigateToClientOverlay('platform-support') }}
      onLogout={() => navigate('/game-companion-login')}
    /> : isWalletPage ? <WalletPage
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      diamondBalance={account.diamondBalance}
      beanBalance={account.beanBalance}
      availableBeanBalance={account.availableBeanBalance}
      pendingBeanSettlementBalance={account.pendingBeanSettlementBalance}
      availableCouponCount={account.coupons.filter((coupon) => coupon.status === '可用').length}
      ownedPremiumCardCount={account.ownedPremiumCardIds.length}
      onOpenRecharge={navigation.openDiamondRecharge}
      onOpenDiamondDetails={() => navigation.openWalletLedger('diamond')}
      onOpenBeanDetails={() => navigation.openWalletLedger('bean')}
      onWithdrawBeans={navigation.openBeanWithdraw}
      onExchangeBeans={() => { window.location.hash = 'page=wallet&panel=bean-exchange' }}
      onOpenCoupons={() => navigation.goToPage('coupons')}
      onOpenPremiumCards={() => navigation.goToPage('my-cards')}
    /> : rechargeBackdropPage === 'coupons' ? <CouponsPage
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      coupons={account.coupons}
      onBack={() => navigation.goToPage('wallet')}
    /> : rechargeBackdropPage === 'club-cards' || rechargeBackdropPage === 'my-cards' ? <PremiumCardsPage
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      clubId={navigation.clubId}
      ownedOnly={rechargeBackdropPage === 'my-cards'}
      balance={account.diamondBalance}
      ownedIds={account.ownedPremiumCardIds}
      cardBalances={account.premiumCardBalances}
      onBack={() => navigation.goToPage(rechargeBackdropPage === 'my-cards' ? 'wallet' : 'club-detail')}
      onRecharge={() => navigation.goToPage('recharge', navigation.panel === 'my-cards' ? 'my-cards' : 'club-cards')}
      onPurchase={account.purchasePremiumCard}
      onTopUp={account.rechargePremiumCard}
      onOpenDetails={setSelectedPremiumCardId}
      onNotify={setPremiumCardToast}
    /> : rechargeBackdropPage === 'orders' ? <OrdersPage coupons={account.coupons} onOpenSupport={() => setClubSupportSelectionOpen(true)} onSaveReview={account.saveOrderReview}
      pageState={backdropState}
      initialTab={props.entryView === 'orders-receiving' || props.entryView === 'receiving-order-detail' ? '我的接单' : props.entryView === 'orders-exam-candidate' ? '考生订单' : props.entryView === 'orders-exam-proctor' ? '考官订单' : '我的下单'}
      onTabChange={(tab) => { const value = tab === '我的接单' ? 'receiving' : tab === '考生订单' ? 'exam-candidate' : tab === '考官订单' ? 'exam-proctor' : ''; window.location.hash = value ? `page=orders&orderTab=${value}` : 'page=orders' }}
      onRetry={() => setPageState('normal')}
      orders={account.orders}
      selectedOrderId={selectedOrderId}
      diamondBalance={account.diamondBalance}
      onSelectOrder={(orderId) => { setSelectedOrderId(orderId); if (orderId) window.location.hash = `page=orders&detail=client&order=${encodeURIComponent(orderId)}` }}
      onRequestEarlyEnd={account.requestEarlyEnd}
      onRenewOrder={account.renewOrder}
      onOpenRecharge={() => { setRechargeReturnLabel('返回订单'); setCheckoutRechargeOpen(true) }}
      workbench={workbench}
      examCandidateOrders={examCandidateOrderRecords}
      examProctorOrders={examProctorOrderRecords}
      selectedExamOrderId={selectedExamOrder?.id ?? null}
      onSelectExamOrder={(order, role) => { setSelectedExamOrder(order && role ? { id: order.id, role } : null); setSelectedOrderId(null); workbench.setSelectedOrderId(null) }}
      onCancelExamOrder={(orderId) => setExamCandidateOrderRecords(current => current.map(order => order.id === orderId ? { ...order, status: '已取消' } : order))}
      onSubmitExamMaterials={(orderId, submission) => setExamProctorOrderRecords(current => current.map(order => order.id === orderId ? { ...order, status: '审核中', submission } : order))}
      onPayExamOrder={() => navigation.goToPage('checkout')}
      onReorder={(order) => {
        const services = servicesByCompanion[order.companionId] ?? []
        const matchingService = services.find((service) => service.playName === order.serviceName && service.levelName === order.levelName && account.getGameName(service.gameId) === order.gameName)
          ?? services.find((service) => service.playName === order.serviceName && account.getGameName(service.gameId) === order.gameName)
          ?? services.find((service) => service.playName === order.serviceName)
          ?? services[0]
        if (matchingService) navigation.beginOrder(matchingService.id, order.companionId, 'cascade')
      }}
      onUpdateStatus={account.updateOrderStatus}
      onPayPendingOrder={account.payPendingOrder}
    /> : rechargeBackdropPage === 'checkout' ? <CheckoutPage
      key={orderService?.service.id ?? 'missing-service'}
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      orderService={orderService ? { ...orderService, gameName: account.getGameName(orderService.service.gameId) } : null}
      orderSelectionMode={navigation.orderSelectionMode}
      availableServices={servicesByCompanion[navigation.companionId ?? ''] ?? []}
      selectedCompanions={checkoutCompanions}
      diamondBalance={account.diamondBalance}
      coupons={account.coupons}
      onUseCoupon={account.useCoupon}
      paymentCards={premiumCards.filter((card) => card.clubId === orderService?.companion.clubId && account.ownedPremiumCardIds.includes(card.id)).map((card) => ({ id: card.id, name: card.name, balance: account.premiumCardBalances[card.id] ?? 0, serviceDiscountRate: card.serviceDiscountRate }))}
      onBack={() => navigation.goToPage(navigation.returnTo === 'talents' ? 'talents' : 'club-detail')}
      hideRechargePrompt={checkoutRechargePromptDismissed}
      onResetRechargePrompt={() => setCheckoutRechargePromptDismissed(false)}
      onOpenWallet={() => { setCheckoutRechargePromptDismissed(true); navigation.goToPage('recharge', 'checkout') }}
      onSelectService={(serviceId) => navigation.beginOrder(serviceId, navigation.companionId ?? '', navigation.orderSelectionMode)}
      onCommunicate={(companionId) => { setChatCompanionId(companionId); social.startDirectMessageWithCompanion(companionId); setCompanionChatOpen(true) }}
      onComplete={(quantity, amount, remark, _selectedCompanions, tipAmount, paymentSource, premiumCardId, couponId) => {
        if (!orderService) return null
        return account.completePayment(orderService.service, orderService.companion, account.getGameName(orderService.service.gameId), quantity, amount, remark, checkoutCompanions, tipAmount, paymentSource, premiumCardId, couponId)?.id ?? null
      }}
      onOpenOrders={() => navigation.goToPage('orders')}
    /> : rechargeBackdropPage === 'talents' ? <TalentsPage
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      onOpenCompanion={navigation.openCompanion}
      onChatWithCompanion={(companionId) => {
        social.startDirectMessageWithCompanion(companionId)
        navigation.goToPage('messages')
      }}
    /> : rechargeBackdropPage === 'club-detail' ? <ClubDetailPage
      key={navigation.clubId}
      club={navigation.club}
      pageState={backdropState}
      onBack={navigation.goHome}
      onOpenCompanion={navigation.openCompanion}
      onChatWithCompanion={(companionId) => {
        social.startDirectMessageWithCompanion(companionId)
        navigation.goToPage('messages')
      }}
      hall={navigation.inClubHall ? voiceRoom : null}
      connected={clubVoiceId === navigation.clubId && social.isInVoice}
      activeTab={navigation.clubTab}
      onSelectTab={selectClubTab}
      onOpenClubGroups={navigation.openClubGroups}
      onOpenMatch={() => { match.chooseClub(navigation.clubId); openMatchPanel(true) }}
      onOpenClubSupport={() => { setClubSupportSelectionOpen(true); navigateToClientOverlay('club-support') }}
      onOpenPremiumCards={() => navigation.goToPage('club-cards')}
      onOpenAnnouncements={navigation.openClubAnnouncements}
      onOpenClubReviews={navigation.openClubReviews}
      social={social}
      onRetry={() => setPageState('normal')}
    /> : <HomePage
      followedClubIds={social.followedClubIds}
      pageState={backdropState}
      onOpenClub={navigation.openClub}
      onBrowseClub={requestVoiceRoomEntry}
      onSelfOrderClub={(clubId) => { match.chooseClub(clubId); openMatchPanel(true) }}
      onRetry={() => setPageState('normal')}
    />}
    </>
  </WindowsClientFrame>

  const minimized = windowSessionState === 'minimized'
  return <div className={`game-client-session-surface client-appearance--${appearance}`}>
    <div className={`game-client-window${maximized ? ' is-maximized' : ''}`} hidden={minimized}>
      {clientWindow}
    </div>
    {minimized && <div className="game-client-session-taskbar" aria-label="超速电竞已最小化到托盘">
      <button type="button" className="game-client-session-app" aria-label="从托盘恢复超速电竞" title="超速电竞" onClick={() => setWindowSessionState('open')}><Gamepad2 size={18} /></button>
    </div>}
  </div>
}
