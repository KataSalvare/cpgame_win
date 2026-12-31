import type { OnboardingApplication, OnboardingSubmission } from '../../data/onboardingApplicationMockData'
import { type ClientOrder, type PlayerProfile } from '../../data/accountMockData'
import { type BlockedProfile } from '../../data/personalSettingsMockData'
import { type ProfileSection } from '../../profileNavigation'

type PageState = 'normal' | 'loading' | 'empty' | 'error'

export type CenterSection = ProfileSection | 'gifts'

export type VisitTab = 'footprints' | 'visitors' | 'rooms'

export type FavoriteTab = 'clubs' | 'users' | 'rooms' | 'fans'

export type ApplicationKind = 'companion' | 'club'

export type ClubApplicationField = 'entityName' | 'legalPhone' | 'applicationForm' | 'businessLicense' | 'legalIdFront' | 'legalIdBack' | 'authorizationLetter' | 'servicePriceList' | 'afterSalesStandard' | 'clubName' | 'monthlyTurnover' | 'managerName' | 'managerPhone' | 'managerWeChat' | 'managerIdFront' | 'managerIdBack'

export type PersonalCenterProps = {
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

export type SecurityView = 'password' | 'overview' | 'real-name' | 'phone' | 'devices' | 'closure-terms' | 'closure-warning' | 'closure-phone' | 'closure-complete'
