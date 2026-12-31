import { FeedbackToast } from '../../components/FeedbackToast'
import { Check, Star } from 'lucide-react'
import { AvatarMark } from '../../components/AvatarMark'
import { clubs } from '../../data/mockData'
import clubOnboardingArt from '../../assets/onboarding-club.webp'
import { EmptyPanel } from './EmptyPanel'

export function MyClubsPage({ joinedClub, clubMembershipStatus, onOpenClub, setConfirmLeaveClub, setConfirmCancelClubApplication, setClubSearch, setChoosingClub, feedback, setFeedback }: {
  joinedClub: typeof clubs[number] | null
  clubMembershipStatus: 'idle' | 'joining' | 'leave-submitted' | 'leaving'
  onOpenClub: (id: string) => void
  setConfirmLeaveClub: (value: boolean) => void
  setConfirmCancelClubApplication: (value: boolean) => void
  setClubSearch: (value: string) => void
  setChoosingClub: (value: boolean) => void
  feedback: string
  setFeedback: (value: string) => void
}) {
  return <section className="personal-module personal-club-module">
    {joinedClub ? <article className="client-card personal-club-card" data-club-id={joinedClub.id}><AvatarMark initials={joinedClub.initials} size="md" /><div className="personal-club-card__body"><div className="personal-card-title"><h3>{joinedClub.name}</h3><span className="personal-status">{clubMembershipStatus === 'idle' && <Check size={12} />}{clubMembershipStatus === 'idle' ? '已加入' : '待审核'}</span></div><p>{joinedClub.intro}</p><div className="personal-card-meta"><span><Star size={13} />{joinedClub.rating.toFixed(1)}</span></div></div><div className="personal-club-card__actions">{clubMembershipStatus === 'idle' ? <><button type="button" className="client-button client-button--secondary" onClick={() => onOpenClub(joinedClub.id)}>查看详情</button><button type="button" className="client-button client-button--secondary personal-club-card__leave" onClick={() => setConfirmLeaveClub(true)}>退出俱乐部</button></> : <><button type="button" className="client-button client-button--secondary" disabled>待审核</button><button type="button" className="client-button client-button--secondary" onClick={() => setConfirmCancelClubApplication(true)}>取消申请</button></>}</div></article> : <EmptyPanel icon={<img className="personal-club-empty-art" src={clubOnboardingArt} alt="" />} title="还没有加入俱乐部" action="加入俱乐部" actionClassName="client-button--primary" onAction={() => { setClubSearch(''); setChoosingClub(true) }} />}
    {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
  </section>
}
