import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePrototypeState, type PrototypePreviewProps } from '@/prototypes/previewState'
import { registerOverlayReveal } from '@/lib/overlayReveal'
import { playerProfile, type PlayerProfile } from '../data/accountMockData'
import { maxUserTags, userTagImages } from '../data/userTags'
import { useAccountLogic } from './useAccountLogic'
import { examCandidateOrders as initialExamCandidateOrders, examProctorOrders as initialExamProctorOrders, type ExamOrder } from '../data/examOrderMockData'
import { closeClientOverlay, navigateToClientOverlay } from '../profileNavigation'
import { type GiftRecipient } from '../components/GiftPanel'
import { useSocialLogic, type VoiceSnapshot } from './useSocialLogic'
import { useClientNavigation, type ClientPage, type ClubTab } from '../useClientNavigation'
import { companions, directoryCompanions, type Companion } from '../data/mockData'
import { premiumCards } from '../data/storeMockData'
import type { ClubGroup } from '../data/clubGroupMockData'
import { useMatchLogic } from './useMatchLogic'
import { type GlobalSearchUser } from '../components/GlobalSearchPanel'
import { initialOnboardingApplications, type OnboardingApplication } from '../data/onboardingApplicationMockData'
import { currentSocialUser, initialVoiceCallNotifications, socialFriends, type VoiceCallNotification, type VoiceInvitation } from '../data/socialMockData'
import { companionToProfileCard } from '../components/profileCardData'
import type { ProfileCardData } from '../components/profileCardData'
import type { BlockedProfile } from '../data/personalSettingsMockData'
import { platformAnnouncements } from '../data/announcementMockData'
import { useWorkbenchLogic } from './useWorkbenchLogic'
import { PENDING_SEARCH_USER_KEY, clubNameFor } from '../clientConstants'
import { type ClientPageState } from '../clientTypes'
import { useWindowLogic } from './useWindowLogic'

const clientNoticeCycleStorageKey = 'game-companion-client-notice-cycle'

// Workbench preview routes remount the prototype. Carry room state across just the notification transition.
const voiceTransitions = new Map<string, VoiceSnapshot & { calls: VoiceCallNotification[] }>()

// The workbench remounts the client for drawer and overlay routes.
let clubVoiceSession: (VoiceSnapshot & { clubId: string }) | null = null

const userTagsKey = `game-companion-user-tags-${playerProfile.userId}`

function readPendingSearchUser(): GlobalSearchUser | null {
  try {
    const pendingUser = window.sessionStorage.getItem(PENDING_SEARCH_USER_KEY)
    return pendingUser ? JSON.parse(pendingUser) as GlobalSearchUser : null
  } catch {
    return null
  }
}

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

// The workbench remounts the client when the search route closes.
let returnFocusToSearch = false

export function useClientLogic(props: PrototypePreviewProps<ClientPageState>) {
  const navigate = useNavigate()
  const identityRouteParams = new URLSearchParams(window.location.hash.slice(1))
  const profileIdentityRoute = props.entryView === 'identity-verification' && identityRouteParams.get('page') === 'profile'
  const profileIdentityInfoRoute = profileIdentityRoute && identityRouteParams.get('security') === 'real-name'
  const profileIdentityFlowRoute = profileIdentityRoute && identityRouteParams.get('security') === 'flow'
  const [pageState, setPageState] = usePrototypeState<ClientPageState>('normal', props)
  const windowControls = useWindowLogic(props)
  const { setSettingsTab } = windowControls
  const [pendingVoiceRoomEntry, setPendingVoiceRoomEntry] = useState<{ clubId: string | null; clubName: string } | null>(null)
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
  const closeSearch = () => {
    returnFocusToSearch = true
    setGlobalSearchOpen(false)
    closeClientOverlay('global-search')
  }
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

  return {
    content: {
      props, navigate, profileIdentityInfoRoute, setPageState, profile, saveProfile, boundPhone,
      setBoundPhone, endedDeviceIds, setEndedDeviceIds, selectedOrderId, setSelectedOrderId,
      setSelectedPremiumCardId, setPremiumCardToast, personalCenterRequest, setSelectedSearchUser,
      setSelectedRankingUser, setPlatformSupportOpen, setClubSupportSelectionOpen,
      onboardingApplications, setOnboardingApplications, examCandidateOrderRecords,
      setExamCandidateOrderRecords, examProctorOrderRecords, setExamProctorOrderRecords,
      selectedExamOrder, setSelectedExamOrder, setCompanionChatOpen, setChatCompanionId,
      setChatConversationOverride, setCheckoutRechargeOpen, setRechargeReturnLabel,
      checkoutRechargePromptDismissed, setCheckoutRechargePromptDismissed, setBeanExchangeOpen,
      readAnnouncementIds, setReadAnnouncementIds, markAnnouncementsRead, navigation, clubVoiceId,
      activeVoiceServer, setActiveVoiceServer, setStandaloneMinimized, account, workbench,
      voiceCallNotifications, social, leaveVoiceRoomPage, requestVoiceRoomEntry, selectClubTab,
      exitClubHall, openGiftPanel, openClubSupportChat, openVoiceCallNotification, openRoom,
      blockedProfiles, match, openMatchPanel, orderService, checkoutCompanions, rechargeBackdropPage,
      isWalletPage, backdropState, preferences: windowControls.preferences,
      openSettings: windowControls.openSettings,
    },
    drawer: {
      pageState, setPageState, setSelectedOrderId, setSelectedPremiumCardId, setPremiumCardToast,
      selectedSearchUser, setSelectedSearchUser, selectedRankingUser, setSelectedRankingUser,
      setPlatformSupportOpen, setClubSupportSelectionOpen, setExamCandidateOrderRecords,
      setExamProctorOrderRecords, selectedExamOrder, setSelectedExamOrder, setCompanionChatOpen,
      setChatCompanionId, setChatConversationOverride, setClubGroupApplication, setCheckoutRechargeOpen,
      setRechargeReturnLabel, readAnnouncementIds, setReadAnnouncementIds, markAnnouncementsRead,
      navigation, account, workbench, selectedExamOrderRecord, social, openGiftPanel, selectedOrder,
      selectedPremiumCard, showPremiumCardDetail, selectedSearchProfile,
    },
    overlays: {
      props, navigate, profileIdentityRoute, profileIdentityFlowRoute, pageState, setPageState,
      setSettingsTab, pendingVoiceRoomEntry, setPendingVoiceRoomEntry, premiumCardToast,
      setPremiumCardToast, quickLogoutOpen, setQuickLogoutOpen, giftAnimation, setGiftAnimation,
      giftToast, setGiftToast, matchPanelOpen, setMatchPanelOpen, hideMatchClubSelector, webviewDialog,
      setWebviewDialog, globalSearchOpen, setGlobalSearchOpen, closeSearch, setSelectedSearchUser,
      platformSupportOpen, helpCenterOpen, clubSupportSelectionOpen, setClubSupportSelectionOpen,
      clubSupportChatOpen, setClubSupportChatOpen, companionChatOpen, setCompanionChatOpen,
      setChatCompanionId, setChatConversationOverride, clubAdminPreviewOpen, setClubAdminPreviewOpen,
      clubGroupApplication, setClubGroupApplication, clubGroupApplicationNotice,
      setClubGroupApplicationNotice, closePlatformSupport, closeHelpCenter, closeClientNotifications,
      isMatching, setIsMatching, setMatchCandidatesAvailable, checkoutRechargeOpen,
      setCheckoutRechargeOpen, rechargeReturnLabel, setRechargeReturnLabel, giftPanelOpen,
      setGiftPanelOpen, giftRecipients, fixedGiftRecipient, giftAnchor, giftPanelKey, beanExchangeOpen,
      setBeanExchangeOpen, navigation, closeSettings, clubVoiceId, setClubVoiceId, activeVoiceServer,
      minimizedVoiceLeaveOpen, setMinimizedVoiceLeaveOpen, account, workbench, noticeMode,
      setNotificationsRead, voiceCallNotifications, setVoiceCallNotifications, pendingRoomEntry,
      setPendingRoomEntry, roomEntryError, setRoomEntryError, voiceCallDialogOpen,
      setVoiceCallDialogOpen, selectedVoiceCallId, setSelectedVoiceCallId, social, clearMinimizedVoice,
      confirmVoiceRoomEntry, companionChatConversation, openGiftPanel, expandFloatingChat,
      openVoiceCallNotification, pendingChannel, completeRoomEntry, openRoom, enterVoiceCallRoom, match,
      rechargeBackdropPage, rechargeLabels, isRechargeModalOpen, closeRechargeModal, globalSearchUsers,
      searchableVoiceRooms, appearance: windowControls.appearance,
      changeAppearance: windowControls.changeAppearance,
      updateReminderClosed: windowControls.updateReminderClosed,
      updateStarted: windowControls.updateStarted, updateProgress: windowControls.updateProgress,
      windowCloseDialogOpen: windowControls.windowCloseDialogOpen,
      windowCloseChoice: windowControls.windowCloseChoice,
      setWindowCloseChoice: windowControls.setWindowCloseChoice,
      skipWindowClosePromptToday: windowControls.skipWindowClosePromptToday,
      setSkipWindowClosePromptToday: windowControls.setSkipWindowClosePromptToday,
      preferences: windowControls.preferences, settingsTab: windowControls.settingsTab,
      settingsUpdateOpen: windowControls.settingsUpdateOpen,
      setSettingsUpdateOpen: windowControls.setSettingsUpdateOpen,
      confirmWindowClose: windowControls.confirmWindowClose,
      cancelWindowClose: windowControls.cancelWindowClose, closeUpdate: windowControls.closeUpdate,
      startUpdate: windowControls.startUpdate, installUpdate: windowControls.installUpdate,
    },
    layout: {
      props, profile, setQuickLogoutOpen, matchPanelOpen, setWebviewDialog, setGlobalSearchOpen,
      searchTrigger, setPersonalCenterRequest, setSelectedRankingUser, setHelpCenterOpen,
      setClubAdminPreviewOpen, isMatching, matchCandidatesAvailable, setCheckoutRechargeOpen,
      setRechargeReturnLabel, setBeanExchangeOpen, unreadPlatformAnnouncementCount, navigation,
      clubVoiceId, activeVoiceServer, setMinimizedVoiceLeaveOpen, account, workbench, noticeMode, social,
      voiceRoomMinimized, clearMinimizedVoice, openVoiceDestination, requestVoiceRoomEntry,
      openMatchPanel, pendingNotificationCount, toggleClientNotifications, activeNavId,
      appearance: windowControls.appearance, changeAppearance: windowControls.changeAppearance,
      sidebarCollapsed: windowControls.sidebarCollapsed,
      setSidebarCollapsed: windowControls.setSidebarCollapsed, maximized: windowControls.maximized,
      toggleMaximize: windowControls.toggleMaximize,
      windowSessionState: windowControls.windowSessionState,
      setWindowSessionState: windowControls.setWindowSessionState,
      setUpdateReminderClosed: windowControls.setUpdateReminderClosed,
      preferences: windowControls.preferences, openSettings: windowControls.openSettings,
      requestWindowClose: windowControls.requestWindowClose,
    },
  }
}

export type ClientModel = ReturnType<typeof useClientLogic>
