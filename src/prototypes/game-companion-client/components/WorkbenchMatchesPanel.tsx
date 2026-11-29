import type { WorkbenchLogic } from '../hooks/useWorkbenchLogic'
import { AvatarMark } from './AvatarMark'
import { UserNameWithLevel } from './UserNameWithLevel'

type Props = {
  logic: WorkbenchLogic
  filter: string
  onFilterChange: (status: string) => void
  onCancel: (id: string) => void
  onContactMatch: (request: WorkbenchLogic['requests'][number]) => void
  onEnterMatchRoom: () => void
}

export function WorkbenchMatchesPanel({ logic: w, filter, onFilterChange, onCancel, onContactMatch, onEnterMatchRoom }: Props) {
  const requests = w.requests.filter(r => filter === '全部' || r.status === filter)
  return <section className="client-card orders-list-card workbench-matches-table">
    <div className="orders-filter-bar" role="group" aria-label="按匹配请求状态筛选">
      {['全部', '待响应', '已加入候选名单', '已取消匹配'].map(status => <button type="button" key={status} className={`orders-filter-chip${filter === status ? ' is-active' : ''}`} aria-pressed={filter === status} onClick={() => onFilterChange(status)}>{status}</button>)}
    </div>
    {requests.length ? <div className="orders-list" role="group" aria-label="全部匹配请求列表">
      <div className="order-list-header workbench-match-grid"><span>用户</span><span>游戏服务</span><span>总价 / 数量 / 加价</span><span>状态</span><span>操作</span></div>
      {requests.map(request => {
        const unavailable = !w.enabled.includes(request.serviceId)
        return <article className="order-item workbench-match-grid" key={request.id} aria-label={`匹配请求 ${request.id} ${request.player}`}>
          <div className="order-item__companion"><AvatarMark initials={request.playerInitials} size="sm" /><div className="order-item__info"><strong><UserNameWithLevel name={request.player} identityId={request.player} /></strong><small>{request.id}</small></div></div>
          <div className="order-item__service"><strong>{w.serviceLabel(request.serviceId)}</strong></div>
          <div className="order-item__price workbench-match-price"><strong>{(request.matchPrice * request.quantity).toLocaleString()} 金豆</strong><small>{request.quantity} {request.quantityUnit}</small><small aria-label={`加价 ${request.tipAmount} 金豆`}>+{request.tipAmount.toLocaleString()} 金豆</small></div>
          <span className="order-item__status" data-status={request.status}>{request.status}</span>
          <div className="workbench-match-actions">
            {request.audition === '试音' && request.status === '已加入候选名单' && <button type="button" className="client-button client-button--secondary" onClick={onEnterMatchRoom}>进入房间</button>}
            {request.status === '待响应' ? <button type="button" className="client-button client-button--primary" disabled={Boolean(w.activeMatch) || unavailable} title={w.activeMatch ? '请先取消当前匹配' : unavailable ? '请先开启该等级和服务的接单' : undefined} onClick={() => w.respond(request.id)}>立即抢单</button> : request.status === '已加入候选名单' ? <><button type="button" className="client-button client-button--secondary" onClick={() => onContactMatch(request)}>联系老板</button><button type="button" className="client-button client-button--secondary" onClick={() => onCancel(request.id)}>取消抢单</button></> : <span className="client-muted">—</span>}
          </div>
          <div className="workbench-match-note"><strong>备注</strong><span>{request.note || '无'}</span></div>
        </article>
      })}
    </div> : <div className="account-empty-inline"><strong>{filter === '全部' ? '暂无收到的匹配请求' : '没有符合条件的匹配请求'}</strong></div>}
  </section>
}
