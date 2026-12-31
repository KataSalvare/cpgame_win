import type { RechargeCoupon } from '../../data/storeMockData'
import { OrderServiceRecords } from '../../components/OrderServiceRecords'
import { TableActionLabel } from '../../components/TableActionLabel'
import { GenderAgeBadge } from '@/themes/yellow-black-companion/components'
import { useEffect, useState } from 'react'
import { Clock3, MessageCircle } from 'lucide-react'
import { AvatarMark } from '../../components/AvatarMark'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { OrderNumberCopy } from '../../components/OrderNumberCopy'
import { OrderAfterSalesRecords } from '../../components/OrderAfterSalesRecords'
import { CopyableProfileId } from '../../components/CopyableProfileId'
import { type ClientOrder, type OrderStatus } from '../../data/accountMockData'
import { games, type Companion } from '../../data/mockData'
import { getOrderClubName } from './orderUtils'
import { OrderActionDialog } from './OrderActionDialog'

const orderActions: Record<OrderStatus, string[]> = {
  '待支付': ['支付', '取消订单'],
  '待接单': ['取消订单'],
  '待服务': ['取消订单'],
  '服务中': ['确认完成', '续单', '提前结束'],
  '已暂停': ['提前结束'],
  '待用户确认': ['联系客服', '完成订单'],
  '已完成': ['联系客服', '再次下单', '评价'],
  '已取消': [],
}

export function OrderDetailPanel({ order, companion, diamondBalance, coupons, onContact, onReorder, onOpenRecharge, onUpdateStatus, onPayPendingOrder, onRequestEarlyEnd, onRenewOrder, onOpenSupport, onSaveReview }: { order: ClientOrder; companion: Companion | undefined; diamondBalance: number; coupons: RechargeCoupon[]; onContact: () => void; onReorder: () => void; onOpenRecharge: () => void; onUpdateStatus: (orderId: string, status: OrderStatus) => void; onPayPendingOrder: (orderId: string) => boolean; onRequestEarlyEnd: (orderId: string, completedQuantity?: number) => void; onRenewOrder: (orderId: string, quantity: number, couponId?: string) => boolean; onOpenSupport: () => void; onSaveReview: (orderId: string, review: ClientOrder['review'] | null) => void }) {
  const [activeAction, setActiveAction] = useState<string | null>(null)
  const game = games.find((item) => item.name === order.gameName)
  const countdownDuration = order.status === '待支付' ? 5 * 60 : order.status === '待用户确认' ? 24 * 60 * 60 : null
  const [remainingSeconds, setRemainingSeconds] = useState(countdownDuration ?? 0)

  useEffect(() => {
    if (countdownDuration === null) return
    const timer = window.setInterval(() => setRemainingSeconds((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [countdownDuration])

  return <div className="order-detail-panel">
    <div className="order-detail-scroll">
      <section className="order-detail-status-card">
        <strong className="order-detail-status-card__status">{order.earlyEndPending ? '待陪玩确认' : order.status === '待用户确认' ? '待确认' : order.status}</strong>
        <OrderNumberCopy orderId={order.id} isTransferred={order.isTransferred} />
        <span className="order-detail-status-card__created">创建时间 {order.createdAt}</span>
        {countdownDuration !== null && <span className="order-detail-countdown" role="timer" aria-label={`${order.status === '待支付' ? '支付' : '确认'}倒计时 ${formatOrderCountdown(remainingSeconds, order.status === '待用户确认')}`}><Clock3 size={13} />{order.status === '待支付' ? '支付倒计时' : '确认倒计时'}<strong>{formatOrderCountdown(remainingSeconds, order.status === '待用户确认')}</strong></span>}
      </section>

      <section className="order-detail-section order-detail-person">
        <div className="order-detail-companion"><AvatarMark initials={order.companionInitials} size="md" /><div><div className="order-detail-companion__name"><strong><UserNameWithLevel name={order.companionName} identityId={order.companionId} /></strong>{companion && <GenderAgeBadge gender={companion.gender} age={companion.age} />}</div><div className="order-detail-companion__identity"><CopyableProfileId value={companion?.id ?? order.companionId} entityLabel="用户" showLabel={false} /></div>{!companion && <span>陪玩资料</span>}<span>{getOrderClubName(order)}</span></div></div>
        {!order.earlyEndPending && <button type="button" className="client-button client-button--secondary" onClick={onContact}><MessageCircle size={15} />聊一聊</button>}
      </section>

      <section className="order-detail-section">
        <div className="order-detail-section__heading"><span className="client-eyebrow">订单信息</span></div>
        <div className="order-detail-game">{game?.icon ? <img src={game.icon} alt="" /> : <span className="order-detail-game__fallback" aria-hidden="true">{order.gameName.slice(0, 1)}</span>}<div><strong>{order.gameName} · {order.serviceName} · {order.levelName} · {order.durationUnit}服务</strong><span>按{order.durationUnit}</span></div></div>
        <div className="order-detail-facts order-detail-facts--aligned"><span>服务单价</span><strong>{order.unitPrice.toLocaleString()} 金豆 / {order.durationUnit}</strong><span>服务时长</span><strong>{order.duration} {order.durationUnit}</strong><span>加价</span><strong>{(order.tipAmount ?? 0).toLocaleString()} 金豆</strong><span>优惠金额</span><strong>{(order.discountAmount ?? 0).toLocaleString()} 金豆</strong><span>支付方式</span><strong>{order.paymentSource === 'premium-card' ? '尊享卡' : '金豆钱包'}</strong><span>订单金额</span><strong>{order.amount.toLocaleString()} 金豆</strong></div>
      </section>
      <section className="order-detail-section order-detail-remark"><div className="order-detail-section__heading"><span className="client-eyebrow">订单备注</span></div><p>{order.remark || '无'}</p></section>

      <OrderServiceRecords records={order.serviceSegments.map(segment => ({ ...segment, companionName: segment.companionName ?? order.companionName, companionId: segment.companionId ?? order.companionId }))} />
      <OrderAfterSalesRecords records={order.afterSalesSegments.flatMap(segment => {
        const time = segment.endAt ?? segment.startAt
        return time ? [{ id: segment.id, time, category: segment.category ?? '售后' as const, amount: segment.amount ?? null }] : []
      })} />
    </div>

    <div className="order-detail-actions" aria-label="订单操作">
      {!order.earlyEndPending && orderActions[order.status].filter(item => !order.isTransferred || item !== '提前结束').map((item) => { const action = item === '评价' && order.review ? '查看评价' : item; return <button type="button" key={action} className={`client-button ${action === '确认完成' || action === '支付' ? 'client-button--primary' : 'client-button--secondary'}`} onClick={() => action === '再次下单' ? onReorder() : action === '联系客服' ? onOpenSupport() : setActiveAction(action)}><TableActionLabel action={action} /></button> })}
    </div>

    {activeAction && <OrderActionDialog order={order} action={activeAction} clubName={getOrderClubName(order)} diamondBalance={diamondBalance} coupons={coupons} onClose={() => setActiveAction(null)} onOpenRecharge={() => { setActiveAction(null); onOpenRecharge() }} onUpdateStatus={onUpdateStatus} onPayPendingOrder={onPayPendingOrder} onRequestEarlyEnd={onRequestEarlyEnd} onRenewOrder={onRenewOrder} onSaveReview={onSaveReview} />}
  </div>
}

function formatOrderCountdown(seconds: number, showHours: boolean) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60
  return showHours
    ? [hours, minutes, remainingSeconds].map((value) => String(value).padStart(2, '0')).join(':')
    : [minutes, remainingSeconds].map((value) => String(value).padStart(2, '0')).join(':')
}
