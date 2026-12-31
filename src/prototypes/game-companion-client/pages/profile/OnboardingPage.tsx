import { FeedbackToast } from '../../components/FeedbackToast'
import { type ReactNode } from 'react'
import { BadgeCheck } from 'lucide-react'
import { MenuIcon } from '../../components/MenuIcon'
import { CompanionOnboarding } from '../../components/CompanionOnboarding'
import { OnboardingApplicationRecords } from '../../components/OnboardingApplicationRecords'
import type { OnboardingApplication } from '../../data/onboardingApplicationMockData'
import { navigateToProfileSection } from '../../profileNavigation'
import companionOnboardingArt from '../../assets/onboarding-companion.webp'
import clubOnboardingArt from '../../assets/onboarding-club.webp'
import { type PersonalCenterProps, type ApplicationKind } from './profileTypes'
import { emptyClubApplication } from './profileUtils'

function OnboardingCard({ art, icon, title, description, submitted, onApply }: { art: string; icon: ReactNode; title: string; description: string; submitted: boolean; onApply: () => void }) {
  return <article className="client-card onboarding-card"><img className="onboarding-card__art" src={art} alt="" /><span className="onboarding-card__icon">{icon}</span><div><div className="personal-card-title"><h3>{title}</h3>{submitted && <span className="personal-status"><BadgeCheck size={13} />已提交</span>}</div><p>{description}</p></div><button type="button" className="client-button client-button--secondary" onClick={onApply}>{submitted ? '再次申请' : '开始申请'}<MenuIcon name="chevron-right" size={15} /></button></article>
}

export function OnboardingPage({ recruitmentOpen, setRecruitmentOpen, diamondBalance, onAssessmentChat, onAssessmentRecharge, onAssessmentPay, onSubmitOnboarding, applicationSubmitted, setApplicationKind, setClubApplication, onboardingApplications, feedback, setFeedback }: {
  recruitmentOpen: boolean
  setRecruitmentOpen: (value: boolean) => void
  diamondBalance: number
  onAssessmentChat: PersonalCenterProps['onAssessmentChat']
  onAssessmentRecharge: () => void
  onAssessmentPay: PersonalCenterProps['onAssessmentPay']
  onSubmitOnboarding: PersonalCenterProps['onSubmitOnboarding']
  applicationSubmitted: Record<ApplicationKind, boolean>
  setApplicationKind: (kind: ApplicationKind) => void
  setClubApplication: (data: typeof emptyClubApplication) => void
  onboardingApplications: OnboardingApplication[]
  feedback: string
  setFeedback: (value: string) => void
}) {
  return (recruitmentOpen ? <CompanionOnboarding balance={diamondBalance} onBack={() => setRecruitmentOpen(false)} onChat={onAssessmentChat} onRecharge={onAssessmentRecharge} onPay={onAssessmentPay} onSubmitted={(submission) => { onSubmitOnboarding(submission); setRecruitmentOpen(false); setFeedback('支付成功，入驻申请已提交') }} /> : <section className="personal-module">
    <div className="onboarding-card-grid">
      <OnboardingCard art={companionOnboardingArt} icon={<MenuIcon name="profile" size={20} />} title="陪玩入驻" description="选择俱乐部与游戏，报名入驻考核。" submitted={false} onApply={() => { navigateToProfileSection('onboarding', 'companion'); setRecruitmentOpen(true) }} />
      <OnboardingCard art={clubOnboardingArt} icon={<MenuIcon name="club" size={20} />} title="俱乐部入驻" description="提交俱乐部资料，申请在平台展示和招募成员。" submitted={applicationSubmitted.club} onApply={() => { navigateToProfileSection('onboarding', 'club'); setApplicationKind('club'); setClubApplication(emptyClubApplication) }} />
    </div>
    <OnboardingApplicationRecords records={onboardingApplications} />
    {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
  </section>)
}
