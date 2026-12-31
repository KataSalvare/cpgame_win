import { GlassButton } from '@/themes/yellow-black-companion/components'
import { useState } from 'react'
import { DialogPanel } from '@/components/WindowsClient'
import { AvatarMark } from '../AvatarMark'

const clubPresaleStaff = [
  { id: 'presale-1', name: '客服1号', initials: '客', hours: '13:00–22:00', available: true },
  { id: 'presale-2', name: '客服2号', initials: '服', hours: '13:00–22:00', available: true },
  { id: 'presale-3', name: '客服3号', initials: '3', hours: '13:00–22:00', available: false },
]

const clubAftersaleStaff = [
  { id: 'aftersale-1', name: '售后客服1号', initials: '售', hours: '09:00–18:00', available: true },
  { id: 'aftersale-2', name: '售后客服2号', initials: '后', hours: '09:00–18:00', available: false },
]

export function ClubSupportSelectionDialog({ onClose, onConsult }: { onClose: () => void; onConsult: () => void }) {
  const [tab, setTab] = useState<'presale' | 'aftersale'>('presale')
  const [messageSentTo, setMessageSentTo] = useState<string | null>(null)
  const staffList = tab === 'presale' ? clubPresaleStaff : clubAftersaleStaff
  return <DialogPanel overlayId="club-support-selection" title="咨询客服" onClose={onClose} width={520} className="club-support-selection-dialog">
    <div className="club-support-tabs" role="tablist" aria-label="客服类型">
      <button type="button" role="tab" aria-selected={tab === 'presale'} className={tab === 'presale' ? 'is-active' : ''} onClick={() => setTab('presale')}>售前客服</button>
      <button type="button" role="tab" aria-selected={tab === 'aftersale'} className={tab === 'aftersale' ? 'is-active' : ''} onClick={() => setTab('aftersale')}>售后客服</button>
    </div>
    <div className="club-support-list" role="tabpanel" aria-label={tab === 'presale' ? '售前客服列表' : '售后客服列表'}>
        {staffList.map((staff) => <article className="club-support-staff" key={staff.id}>
        <AvatarMark initials={staff.initials} size="md" />
        <div className="club-support-staff__info"><strong>{staff.name}</strong><span>工作时间：{staff.hours}</span></div>
        {staff.available
          ? <GlassButton variant="primary" onClick={onConsult}>咨询</GlassButton>
          : <GlassButton disabled={messageSentTo === staff.id} onClick={() => setMessageSentTo(staff.id)}>{messageSentTo === staff.id ? '已留言' : '留言'}</GlassButton>}
      </article>)}
      {messageSentTo && <p className="club-support-message-status" role="status">已留言（仅演示）</p>}
    </div>
  </DialogPanel>
}
