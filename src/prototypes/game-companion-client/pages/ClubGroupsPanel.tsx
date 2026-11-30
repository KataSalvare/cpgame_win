import { useState } from 'react'
import { Check, ChevronRight, MessageCircle, UsersRound } from 'lucide-react'
import { DialogPanel } from '@/components/WindowsClient'
import type { ClubGroup, ClubGroupMembership } from '../data/clubGroupMockData'
import { AvatarMark } from '../components/AvatarMark'

type Props = {
  groups: ClubGroup[]
  onRequestJoin: (group: ClubGroup) => void
  onOpenChat: (groupId: string) => void
}

const membershipLabel: Record<ClubGroupMembership, string> = {
  joined: '已加入',
  'not-joined': '未加入',
  pending: '待审核',
}

export function ClubGroupsPanel({ groups, onRequestJoin, onOpenChat }: Props) {
  return <div className="club-groups-panel">
    <div className="club-group-list">
      {groups.map((group) => <article className="club-group-card" key={group.id}>
        <div className="club-group-card__identity">
          <AvatarMark initials={group.initials} size="md" />
          <div className="club-group-card__body">
            <div className="club-group-card__title"><h3>{group.name}</h3><span className={`client-badge club-group-card__status club-group-card__status--${group.membership}`}>{membershipLabel[group.membership]}</span></div>
            <span className="club-group-card__meta"><UsersRound size={13} />{group.memberCount} 人</span>
          </div>
        </div>
        {group.membership === 'joined' ? <button type="button" className="client-button client-button--primary yb-glass-button yb-glass-button--primary club-group-card__action" onClick={() => onOpenChat(group.id)}><MessageCircle size={14} />进入<ChevronRight size={14} /></button>
          : group.membership === 'pending' ? <button type="button" className="client-button client-button--secondary club-group-card__action" disabled><Check size={14} />等待审核</button>
          : <button type="button" className="client-button client-button--secondary club-group-card__action" onClick={() => onRequestJoin(group)}>申请加入</button>}
      </article>)}
      {groups.length === 0 && <div className="client-inline-empty"><p>这个俱乐部暂时没有群聊</p></div>}
    </div>
  </div>
}

export function ClubGroupApplicationDialog({ group, onClose, onApply }: { group: ClubGroup | null; onClose: () => void; onApply: (group: ClubGroup, reason: string) => void }) {
  const [reason, setReason] = useState('')
  if (!group) return null
  const close = () => { setReason(''); onClose() }
  return <DialogPanel overlayId="club-group-application" title="申请加入群聊" description={`申请加入「${group.name}」，请填写加入理由。`} onClose={close} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={close}>取消</button><button type="button" className="client-button client-button--primary" onClick={() => { if (reason.trim()) onApply(group, reason.trim()); close() }} disabled={!reason.trim()}>提交申请</button></>}>
    <label className="club-group-application-field">加入理由<textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={120} rows={4} placeholder="介绍一下你自己，或说明想加入群聊的原因" /></label>
    <div className="club-group-application-count">{reason.length}/120</div>
  </DialogPanel>
}
