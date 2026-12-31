import { useState } from 'react'
import { DialogPanel } from '@/components/WindowsClient'
import type { ClubGroup } from '../data/clubGroupMockData'

export function ClubGroupApplicationDialog({ group, onClose, onApply }: { group: ClubGroup | null; onClose: () => void; onApply: (group: ClubGroup, reason: string) => void }) {
  const [reason, setReason] = useState('')
  if (!group) return null
  const close = () => { setReason(''); onClose() }
  return <DialogPanel overlayId="club-group-application" title="申请加入群聊" description={`申请加入「${group.name}」，请填写加入理由。`} onClose={close} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={close}>取消</button><button type="button" className="client-button client-button--primary" onClick={() => { if (reason.trim()) onApply(group, reason.trim()); close() }} disabled={!reason.trim()}>提交申请</button></>}>
    <label className="club-group-application-field">加入理由<textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={120} rows={4} placeholder="介绍一下你自己，或说明想加入群聊的原因" /></label>
    <div className="club-group-application-count">{reason.length}/120</div>
  </DialogPanel>
}
