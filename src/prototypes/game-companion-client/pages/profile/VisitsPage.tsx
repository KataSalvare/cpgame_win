import { GenderAgeBadge } from '../../components/GenderAgeBadge'
import { MenuIcon } from '../../components/MenuIcon'
import { AvatarMark } from '../../components/AvatarMark'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { companions } from '../../data/mockData'
import { profileFootprints, profileRoomVisits, profileVisitors } from '../../data/personalCenterMockData'
import { type VisitTab } from './profileTypes'
import { EmptyPanel } from './EmptyPanel'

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

export function VisitsPage({ visitTab, setVisitTab, footprints, visitors, roomVisits, setConfirmClearVisitRecords }: {
  visitTab: VisitTab
  setVisitTab: (tab: VisitTab) => void
  footprints: typeof profileFootprints
  visitors: typeof profileVisitors
  roomVisits: typeof profileRoomVisits
  setConfirmClearVisitRecords: (value: boolean) => void
}) {
  return <section className="personal-module">
    <div className="personal-record-tabs-row"><div className="personal-record-tabs" role="tablist" aria-label="访问记录类型">{([{ id: 'footprints', label: '足迹', count: footprints.length }, { id: 'visitors', label: '访客', count: visitors.length }, { id: 'rooms', label: '进房记录', count: roomVisits.length }] as const).map((tab) => <button type="button" role="tab" aria-selected={visitTab === tab.id} className={visitTab === tab.id ? 'is-active' : ''} key={tab.id} onClick={() => setVisitTab(tab.id)}>{tab.label}<span>{tab.count}</span></button>)}</div><button type="button" className="client-button client-button--secondary client-button--small" onClick={() => setConfirmClearVisitRecords(true)} disabled={!footprints.length && !visitors.length && !roomVisits.length}><MenuIcon name="trash" size={14} />一键清除</button></div>
    <VisitList tab={visitTab} records={visitTab === 'footprints' ? footprints : visitTab === 'visitors' ? visitors : roomVisits} />
  </section>
}
