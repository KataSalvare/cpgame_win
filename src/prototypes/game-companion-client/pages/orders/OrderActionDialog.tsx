import { availableOrderCoupons, orderAmountAfterCoupon } from '../../orderPricing'
import type { RechargeCoupon } from '../../data/storeMockData'
import { useState } from 'react'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { type ClientOrder, type OrderStatus } from '../../data/accountMockData'
import { premiumCards } from '../../data/storeMockData'
import { OrderReviewDialog } from './OrderReviewDialog'
import { OrderCouponField } from './OrderCouponField'

function orderActionMessage(action: string, status: OrderStatus) {
  if (action === '取消订单' && status === '待接单') return '等待陪玩接单中，确认要取消这笔订单吗？'
  if (action === '取消订单' && status === '待服务') return '建议您先和陪玩沟通取消原因，取消后平台将自动为您全额退款。'
  if (action === '取消订单') return '确认取消这笔订单吗？未开始服务的订单将为您全额退款。'
  if (action === '确认完成' || action === '完成订单') return '请确认陪玩服务是否完成？'
  if (action === '暂停') return '确认暂停本次服务吗？确认后会记录本次服务的时长。暂停后您可以联系陪玩继续开启服务。'
  if (action === '提前结束') return '提前结束功能尚未接入；当前仅展示已服务时长，不会更改订单状态或结算金额。'
  if (action === '联系客服') return '在线客服功能尚未接入，本次仅展示操作提示。'
  return '该操作仅作原型演示，不会更改订单状态。'
}

export function OrderActionDialog({ order, action, clubName, diamondBalance, coupons, onClose, onOpenRecharge, onUpdateStatus, onPayPendingOrder, onRequestEarlyEnd, onRenewOrder, onSaveReview }: { order: ClientOrder; action: string; clubName: string; diamondBalance: number; coupons: RechargeCoupon[]; onClose: () => void; onOpenRecharge: () => void; onUpdateStatus: (orderId: string, status: OrderStatus) => void; onPayPendingOrder: (orderId: string) => boolean; onRequestEarlyEnd: (orderId: string, completedQuantity?: number) => void; onRenewOrder: (orderId: string, quantity: number, couponId?: string) => boolean; onSaveReview: (orderId: string, review: ClientOrder['review'] | null) => void }) {
  if (action === '评价' || action === '查看评价') return <OrderReviewDialog order={order} clubName={clubName} onClose={onClose} onSaveReview={onSaveReview} />
  if (action === '续单') return <OrderRenewDialog order={order} diamondBalance={diamondBalance} coupons={coupons} onClose={onClose} onOpenRecharge={onOpenRecharge} onRenewOrder={onRenewOrder} />
  if (action === '支付') return <OrderPaymentConfirmationDialog order={order} onClose={onClose} onPayPendingOrder={onPayPendingOrder} />
  return <OrderActionConfirmationDialog order={order} action={action} onClose={onClose} onUpdateStatus={onUpdateStatus} onPayPendingOrder={onPayPendingOrder} onRequestEarlyEnd={onRequestEarlyEnd} />
}

function OrderPaymentConfirmationDialog({ order, onClose, onPayPendingOrder }: { order: ClientOrder; onClose: () => void; onPayPendingOrder: (orderId: string) => boolean }) {
  const paymentMethod = order.paymentSource === 'premium-card'
    ? premiumCards.find((card) => card.id === order.premiumCardId)?.name ?? '尊享卡'
    : '金豆钱包'
  return <ConfirmationDialog overlayId="order-payment-confirmation" title="支付订单" message={<>本单将使用<strong>{paymentMethod}</strong>支付，支付金额<strong>{order.amount.toLocaleString()}</strong>金豆</>} cancelLabel="返回" confirmLabel="确认支付" onCancel={onClose} onConfirm={() => { if (onPayPendingOrder(order.id)) onClose() }} />
}

function OrderActionConfirmationDialog({ order, action, onClose, onUpdateStatus, onPayPendingOrder, onRequestEarlyEnd }: { order: ClientOrder; action: string; onClose: () => void; onUpdateStatus: (orderId: string, status: OrderStatus) => void; onPayPendingOrder: (orderId: string) => boolean; onRequestEarlyEnd: (orderId: string, completedQuantity?: number) => void }) {
  const [completedQuantity, setCompletedQuantity] = useState('0.5')
  const completedQuantityValue = Number(completedQuantity)
  const validCompletedQuantity = order.durationUnit !== '局' || (completedQuantity !== '' && Number.isFinite(completedQuantityValue) && completedQuantityValue > 0 && completedQuantityValue <= order.duration && Number.isInteger(completedQuantityValue * 2))
  const adjustCompletedQuantity = (change: number) => setCompletedQuantity(current => {
    const currentValue = Number(current) || 0
    const nextValue = Math.min(order.duration, Math.max(0.5, Math.round((currentValue + change) * 2) / 2))
    return String(nextValue)
  })
  const needsConfirmation = action === '支付' || action === '取消订单' || action === '确认完成' || action === '完成订单' || action === '提前结束'
  return <ConfirmationDialog overlayId="order-action-confirmation" illustrationKind={action === '取消订单' ? 'cancelOrder' : action === '确认完成' || action === '完成订单' ? 'confirmComplete' : undefined} title={action} message={action === '支付' ? `确认支付${order.amount.toLocaleString()}金豆嘛？` : action === '提前结束' ? order.durationUnit === '局' ? '确认提前结束吗？陪玩同意后，系统将按已完成局数自动结算。' : '确认提前结束吗？陪玩同意后，系统将按实际服务时长自动结算。' : orderActionMessage(action, order.status)}
    onCancel={needsConfirmation ? onClose : undefined} onDismiss={onClose}
    cancelLabel={action === '提前结束' ? '取消' : '返回'}
    confirmLabel={!needsConfirmation ? '知道了' : action === '支付' ? '确认支付' : action === '取消订单' ? '确认取消' : action === '提前结束' ? '确认' : '确认完成'}
    confirmDisabled={action === '提前结束' && !validCompletedQuantity}
    onConfirm={() => { if (action === '支付') { if (!onPayPendingOrder(order.id)) return } else if (action === '提前结束') onRequestEarlyEnd(order.id, order.durationUnit === '局' ? completedQuantityValue : undefined); else if (needsConfirmation) onUpdateStatus(order.id, action === '取消订单' ? '已取消' : '已完成'); onClose() }}>
      {action === '提前结束' && order.durationUnit === '局' && <div className="order-purchased-quantity"><span>已购数量</span><strong>{order.duration} {order.durationUnit}</strong></div>}
      {action === '提前结束' && order.durationUnit === '局' && <div className="workbench-waiver-field order-early-end-quantity"><span>已完成局数</span><div className="checkout-duration__controls order-early-end-quantity__controls"><button type="button" className="checkout-duration__stepper" aria-label="减少 0.5 局" disabled={completedQuantity === '' || !Number.isFinite(completedQuantityValue) || completedQuantityValue <= 0.5} onClick={() => adjustCompletedQuantity(-0.5)}><span aria-hidden="true">−</span></button><label><input className="order-early-end-quantity__input" type="number" min="0.5" max={order.duration} step="0.5" value={completedQuantity} onChange={event => setCompletedQuantity(event.target.value)} aria-label="已完成局数" aria-invalid={completedQuantity !== '' && !validCompletedQuantity} /></label><button type="button" className="checkout-duration__stepper" aria-label="增加 0.5 局" disabled={Number.isFinite(completedQuantityValue) && completedQuantityValue >= order.duration} onClick={() => adjustCompletedQuantity(0.5)}><span aria-hidden="true">+</span></button></div></div>}
      {action === '提前结束' && order.durationUnit === '小时' && <div className="order-early-end-summary"><span>已服务时长</span><strong>{formatServedClock(order.servedDurationMinutes)}</strong><p>当前订单已服务时长，将退还 <b>{order.earlyEndRefundAmount ?? 50}</b> 金豆</p></div>}
  </ConfirmationDialog>
}

function OrderRenewDialog({ order, diamondBalance, coupons, onClose, onOpenRecharge, onRenewOrder }: { order: ClientOrder; diamondBalance: number; coupons: RechargeCoupon[]; onClose: () => void; onOpenRecharge: () => void; onRenewOrder: (orderId: string, quantity: number, couponId?: string) => boolean }) {
  const [quantity, setQuantity] = useState(1)
  const [result, setResult] = useState<'form' | 'insufficient' | 'success'>('form')
  const [couponId, setCouponId] = useState('')
  const [successSummary, setSuccessSummary] = useState<{ duration: number; amount: number; paid: number } | null>(null)
  const subtotal = order.unitPrice * quantity
  const orderCoupons = availableOrderCoupons(coupons)
  const selectedCoupon = orderCoupons.find(coupon => coupon.id === couponId && subtotal >= coupon.threshold)
  const amount = orderAmountAfterCoupon(subtotal, selectedCoupon)
  const updatedDuration = order.duration + quantity
  const updatedAmount = order.amount + amount

  if (result === 'insufficient') return <ConfirmationDialog overlayId="order-renew-recharge-confirmation"
    title="金豆余额不足" message={<>当前金豆余额 {diamondBalance.toLocaleString()}，续单需要 {amount.toLocaleString()}，还差 <strong>{Math.max(0, amount - diamondBalance).toLocaleString()} 金豆</strong>。打开购买弹窗补充余额吗？</>} cancelLabel="稍后再说" confirmLabel="去购买"
    onCancel={() => setResult('form')} onConfirm={onOpenRecharge} />

  if (result === 'success' && successSummary) return <ConfirmationDialog overlayId="order-renew-success" illustrationKind="paymentSuccess" title="续单成功"
    message={<>已续 {quantity} {order.durationUnit}，支付 {successSummary.paid.toLocaleString()} 金豆。订单总时长更新为 {successSummary.duration} {order.durationUnit}，订单总价为 {successSummary.amount.toLocaleString()} 金豆。</>}
    confirmLabel="完成" onConfirm={onClose} />

  return <ConfirmationDialog overlayId="order-renew" title="续单" cancelLabel="取消" confirmLabel="支付并续单" onCancel={onClose} onConfirm={() => {
    if (onRenewOrder(order.id, quantity, selectedCoupon?.id)) {
      setSuccessSummary({ duration: updatedDuration, amount: updatedAmount, paid: amount })
      setResult('success')
    } else {
      setResult('insufficient')
    }
  }}>
      <label className="order-renew-quantity"><span>续单数量</span><div className="order-renew-quantity__control"><button type="button" className="client-button client-button--secondary" aria-label="减少续单数量" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button><input type="number" min="1" step="1" value={quantity} aria-label={`续单数量，单位${order.durationUnit}`} onChange={(event) => setQuantity(Math.max(1, Math.floor(Number(event.target.value) || 1)))} /><button type="button" className="client-button client-button--secondary" aria-label="增加续单数量" onClick={() => setQuantity((value) => value + 1)}>＋</button></div></label>
      <div className="order-renew-summary">
        <div><span>服务单价</span><strong>{order.unitPrice.toLocaleString()} 金豆 / {order.durationUnit}</strong></div>
        <div><span>支付方式</span><strong>金豆钱包</strong></div>
        <OrderCouponField coupons={orderCoupons} subtotal={subtotal} selectedCoupon={selectedCoupon} onChange={setCouponId} />
        {selectedCoupon && <div><span>优惠券减免</span><strong>−{(subtotal - amount).toLocaleString()} 金豆</strong></div>}
        <div><span>实付</span><strong>{amount.toLocaleString()} 金豆</strong></div>
      </div>
  </ConfirmationDialog>
}

function formatServedClock(minutes = 0) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return [hours, remainingMinutes, 0].map((value) => String(value).padStart(2, '0')).join(':')
}
