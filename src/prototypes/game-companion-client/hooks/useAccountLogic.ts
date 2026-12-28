import { useCallback, useEffect, useState } from 'react'
import { availableOrderCoupons, orderAmountAfterCoupon } from '../orderPricing'
import { games, companions, servicesByCompanion, type Companion, type Service } from '../data/mockData'
import {
  initialBeanBalance,
  initialDiamondBalance,
  initialPendingBeanSettlementBalance,
  initialOrders,
  makeClientOrder,
  walletEntries,
  type ClientOrder,
  type WalletTransaction,
} from '../data/accountMockData'
import { initialCoupons, initialOwnedPremiumCardIds, initialPremiumCardBalances, initialPremiumCardTransactions, premiumCards, type PremiumCardTransaction } from '../data/storeMockData'

const orderReviewsSessionKey = 'game-companion-client-order-reviews'

const diamondBalanceSessionKey = 'game-companion-client-diamond-balance'

function readDiamondBalance() {
  try {
    const storedBalance = Number(window.sessionStorage.getItem(diamondBalanceSessionKey))
    return Number.isInteger(storedBalance) && storedBalance >= 0 ? storedBalance : initialDiamondBalance
  } catch {
    return initialDiamondBalance
  }
}

export function useAccountLogic() {
  const [diamondBalance, setDiamondBalance] = useState(readDiamondBalance)
  const [beanBalance, setBeanBalance] = useState(initialBeanBalance)
  const availableBeanBalance = beanBalance - initialPendingBeanSettlementBalance
  const [orders, setOrders] = useState(() => {
    try {
      const reviews = JSON.parse(window.sessionStorage.getItem(orderReviewsSessionKey) ?? '{}') as Record<string, ClientOrder['review'] | null>
      return initialOrders.map(order => Object.hasOwn(reviews, order.id) ? { ...order, review: reviews[order.id] ?? undefined } : order)
    } catch { return initialOrders }
  })
  const [diamondTransactions, setDiamondTransactions] = useState<WalletTransaction[]>(walletEntries.diamonds)
  const [beanTransactions, setBeanTransactions] = useState<WalletTransaction[]>(walletEntries.beans)
  const [coupons, setCoupons] = useState(initialCoupons)
  const [ownedPremiumCardIds, setOwnedPremiumCardIds] = useState(initialOwnedPremiumCardIds)
  const [premiumCardBalances, setPremiumCardBalances] = useState(initialPremiumCardBalances)
  const [premiumCardTransactions, setPremiumCardTransactions] = useState<PremiumCardTransaction[]>(initialPremiumCardTransactions)

  useEffect(() => {
    try {
      window.sessionStorage.setItem(diamondBalanceSessionKey, String(diamondBalance))
    } catch {
      // Keep the in-memory prototype usable when browser storage is unavailable.
    }
  }, [diamondBalance])

  const findOrderService = useCallback((companionId: string | null, serviceId: string | null): { companion: Companion; service: Service } | null => {
    if (!companionId || !serviceId) return null
    const companion = companions.find((item) => item.id === companionId)
    const service = servicesByCompanion[companionId]?.find((item) => item.id === serviceId)
    return companion && service ? { companion, service } : null
  }, [])

  const getGameName = useCallback((gameId: string) => games.find((game) => game.id === gameId)?.name ?? '游戏服务', [])

  const updateOrderStatus = useCallback((orderId: string, status: ClientOrder['status']) => {
    setOrders((current) => current.map((order) => order.id === orderId ? { ...order, status } : order))
  }, [])

  const payPendingOrder = useCallback((orderId: string) => {
    const order = orders.find((item) => item.id === orderId)
    if (!order || order.status !== '待支付' || order.amount <= 0) return false
    const paymentSource = order.paymentSource ?? 'wallet'
    const paymentCard = paymentSource === 'premium-card' ? premiumCards.find((card) => card.id === order.premiumCardId) : undefined
    const availableBalance = paymentSource === 'wallet' ? diamondBalance : paymentCard ? premiumCardBalances[paymentCard.id] ?? 0 : 0
    if (order.amount > availableBalance || (paymentSource === 'premium-card' && !paymentCard)) return false
    const paidAt = new Date().toLocaleString('zh-CN', { hour12: false })
    if (paymentSource === 'wallet') {
      setDiamondBalance((balance) => balance - order.amount)
      setDiamondTransactions((current) => [{ id: `D-${Date.now()}`, title: `订单消费 · ${order.serviceName}`, type: '订单支付', relatedOrderId: order.id, date: paidAt, amount: -order.amount }, ...current])
    } else if (paymentCard) {
      setPremiumCardBalances((current) => ({ ...current, [paymentCard.id]: (current[paymentCard.id] ?? 0) - order.amount }))
      setPremiumCardTransactions((current) => [{ id: `order-payment-${order.id}`, cardId: paymentCard.id, title: `服务订单支付 · ${order.serviceName}`, date: paidAt, amount: -order.amount }, ...current])
    }
    setOrders((current) => current.map((item) => item.id === orderId && item.status === '待支付' ? { ...item, status: '待接单', paymentSource } : item))
    return true
  }, [diamondBalance, orders, premiumCardBalances])

  const requestEarlyEnd = useCallback((orderId: string, completedQuantity?: number) => {
    setOrders((current) => current.map((order) => order.id === orderId && ['待接单', '待服务', '服务中', '已暂停'].includes(order.status) && !order.earlyEndPending ? { ...order, earlyEndPending: true, ...(order.durationUnit === '局' ? { earlyEndCompletedQuantity: completedQuantity } : {}) } : order))
  }, [])

  const renewOrder = useCallback((orderId: string, quantity: number, couponId?: string) => {
    const order = orders.find((item) => item.id === orderId)
    if (!order || order.status !== '服务中' || !Number.isInteger(quantity) || quantity <= 0) return false
    const subtotal = order.unitPrice * quantity
    if (!Number.isInteger(subtotal) || subtotal <= 0) return false
    const coupon = availableOrderCoupons(coupons).find(item => item.id === couponId)
    if (couponId && (!coupon || subtotal < coupon.threshold)) return false
    const renewalAmount = orderAmountAfterCoupon(subtotal, coupon)
    if (renewalAmount > diamondBalance) return false
    const renewedAt = new Date().toLocaleString('zh-CN', { hour12: false })
    setDiamondBalance((balance) => balance - renewalAmount)
    setDiamondTransactions((current) => [{ id: `D-${Date.now()}`, title: `订单续单 · ${order.serviceName}`, type: '订单续单', relatedOrderId: order.id, date: renewedAt, amount: -renewalAmount }, ...current])
    setOrders((current) => current.map((item) => item.id === orderId
      ? {
          ...item,
          duration: item.duration + quantity,
          amount: item.amount + renewalAmount,
          discountAmount: (item.discountAmount ?? 0) + (subtotal - renewalAmount),
        }
      : item))
    if (coupon) setCoupons(current => current.map(item => item.id === coupon.id ? { ...item, status: '已使用' } : item))
    return true
  }, [coupons, diamondBalance, orders])

  const completePayment = useCallback((service: Service, companion: Companion, gameName: string, quantity: number, amount: number, remark: string, selectedCompanions: Companion[] = [], tipAmount = 0, paymentSource: 'wallet' | 'premium-card' = 'wallet', premiumCardId?: string, couponId?: string): ClientOrder | null => {
    const paymentCard = paymentSource === 'premium-card' ? premiumCards.find((card) => card.id === premiumCardId && card.clubId === companion.clubId && ownedPremiumCardIds.includes(card.id)) : undefined
    const availableBalance = paymentSource === 'wallet' ? diamondBalance : paymentCard ? premiumCardBalances[paymentCard.id] ?? 0 : 0
    const companionCount = Math.max(1, selectedCompanions.length)
    const serviceSubtotal = service.price * quantity * companionCount
    const discountedSubtotal = Math.round(serviceSubtotal * (paymentCard?.serviceDiscountRate ?? 1))
    const beforeCoupon = discountedSubtotal + tipAmount
    const coupon = availableOrderCoupons(coupons).find(item => item.id === couponId)
    if (couponId && !coupon) return null
    const expectedAmount = orderAmountAfterCoupon(beforeCoupon, coupon)
    if (!Number.isInteger(quantity) || quantity <= 0 || !Number.isInteger(tipAmount) || tipAmount < 0 || !Number.isInteger(amount) || amount !== expectedAmount || amount > availableBalance || (paymentSource === 'premium-card' && !paymentCard)) return null
    const order = makeClientOrder(service, companion, gameName, quantity, amount, remark, selectedCompanions.filter((item) => item.id !== companion.id), tipAmount, paymentSource, paymentCard?.id, serviceSubtotal + tipAmount - expectedAmount)
    if (paymentSource === 'wallet') {
      setDiamondBalance((balance) => balance - amount)
      setDiamondTransactions((current) => [{ id: `D-${Date.now()}`, title: `订单消费 · ${service.playName}${tipAmount > 0 ? `（含加价 ${tipAmount}）` : ''}`, type: '订单支付', relatedOrderId: order.id, date: order.createdAt, amount: -amount }, ...current])
    } else if (paymentCard) {
      setPremiumCardBalances((current) => ({ ...current, [paymentCard.id]: (current[paymentCard.id] ?? 0) - amount }))
      setPremiumCardTransactions((current) => [{ id: order.id, cardId: paymentCard.id, title: `服务订单支付 · ${service.playName}${tipAmount > 0 ? `（含加价 ${tipAmount}）` : ''}`, date: order.createdAt, amount: -amount }, ...current])
    }
    setOrders((current) => [order, ...current])
    return order
  }, [coupons, diamondBalance, ownedPremiumCardIds, premiumCardBalances])

  const completeRecharge = useCallback((diamonds: number, amount: number, couponId: string | null) => {
    setDiamondBalance((balance) => balance + diamonds)
    setDiamondTransactions((current) => [{ id: `D-${Date.now()}`, title: `购买金豆 · ¥${amount}`, type: '购买', date: new Date().toLocaleString('zh-CN', { hour12: false }), amount: diamonds }, ...current])
    if (couponId) setCoupons((current) => current.map((coupon) => coupon.id === couponId ? { ...coupon, status: '已使用' } : coupon))
  }, [])

  const payAssessment = useCallback((clubName: string, gameName: string) => {
    if (diamondBalance < 500) return false
    setDiamondBalance(balance => balance - 500)
    setDiamondTransactions(current => [{ id: `D-${Date.now()}`, title: `入驻考核 · ${clubName} · ${gameName}`, type: '入驻考核', date: new Date().toLocaleString('zh-CN', { hour12: false }), amount: -500 }, ...current])
    return true
  }, [diamondBalance])

  const payGift = useCallback((giftName: string, recipientName: string, amount: number) => {
    if (!Number.isInteger(amount) || amount <= 0 || amount > diamondBalance) return false
    setDiamondBalance((balance) => balance - amount)
    setDiamondTransactions((current) => [{ id: `D-${Date.now()}`, title: `赠送礼物 · ${giftName}（送给${recipientName}）`, type: '礼物赠送', date: new Date().toLocaleString('zh-CN', { hour12: false }), amount: -amount }, ...current])
    return true
  }, [diamondBalance])

  const purchasePremiumCard = useCallback((cardId: string) => {
    const card = premiumCards.find((item) => item.id === cardId)
    if (!card || ownedPremiumCardIds.includes(cardId) || diamondBalance < card.price) return false
    setDiamondBalance((balance) => balance - card.price)
    setDiamondTransactions((current) => [{ id: `D-${Date.now()}`, title: `尊享卡购买 · ${card.name}`, type: '购买尊享卡', date: new Date().toLocaleString('zh-CN', { hour12: false }), amount: -card.price }, ...current])
    setOwnedPremiumCardIds((current) => [...current, cardId])
    setPremiumCardTransactions((current) => [{ id: `premium-tx-${Date.now()}`, cardId, title: '尊享卡购买', date: new Date().toLocaleString('zh-CN', { hour12: false }), amount: -card.price }, ...current])
    return true
  }, [diamondBalance, ownedPremiumCardIds])

  const rechargePremiumCard = useCallback((cardId: string, amount: number) => {
    const card = premiumCards.find((item) => item.id === cardId)
    if (!card || !ownedPremiumCardIds.includes(cardId) || !Number.isInteger(amount) || amount < card.minimumRechargeAmount || amount > diamondBalance) return false
    setDiamondBalance((balance) => balance - amount)
    setPremiumCardBalances((current) => ({ ...current, [cardId]: (current[cardId] ?? 0) + amount }))
    setDiamondTransactions((current) => [{ id: `D-${Date.now()}`, title: `尊享卡续充 · ${card.name}`, type: '尊享卡续充', date: new Date().toLocaleString('zh-CN', { hour12: false }), amount: -amount }, ...current])
    setPremiumCardTransactions((current) => [{ id: `premium-topup-tx-${Date.now()}`, cardId, title: '卡内余额续充', date: new Date().toLocaleString('zh-CN', { hour12: false }), amount }, ...current])
    return true
  }, [diamondBalance, ownedPremiumCardIds])

  return {
    diamondBalance,
    beanBalance,
    availableBeanBalance,
    pendingBeanSettlementBalance: initialPendingBeanSettlementBalance,
    orders,
    diamondTransactions,
    coupons,
    useCoupon: (id: string) => setCoupons(current => current.map(coupon => coupon.id === id ? { ...coupon, status: '已使用' } : coupon)),
    ownedPremiumCardIds,
    premiumCardBalances,
    premiumCardTransactions,
    withdrawBeans: (amount: number) => {
      if (!Number.isInteger(amount) || amount <= 0 || amount > availableBeanBalance) return false
      setBeanBalance((balance) => balance - amount)
      setBeanTransactions((current) => [{ id: `B-${Date.now()}`, title: '糖豆提现申请', type: '提现', date: new Date().toLocaleString('zh-CN', { hour12: false }), amount: -amount }, ...current])
      return true
    },
    exchangeBeans: (amount: number) => {
      if (!Number.isInteger(amount) || amount <= 0 || amount > availableBeanBalance) return false
      const date = new Date().toLocaleString('zh-CN', { hour12: false })
      setBeanBalance((balance) => balance - amount)
      setDiamondBalance((balance) => balance + amount)
      setBeanTransactions((current) => [{ id: `B-${Date.now()}`, title: '兑换金豆', type: '兑换金豆', date, amount: -amount }, ...current])
      setDiamondTransactions((current) => [{ id: `D-${Date.now()}`, title: '糖豆兑换', type: '糖豆兑换', date, amount }, ...current])
      return true
    },
    beanTransactions,
    findOrderService,
    getGameName,
    completePayment,
    completeRecharge,
    payGift,
    payAssessment,
    requestEarlyEnd,
    renewOrder,
    purchasePremiumCard,
    rechargePremiumCard,
    saveOrderReview: (orderId: string, review: ClientOrder['review'] | null) => {
      setOrders(current => current.map(order => order.id === orderId ? { ...order, review: review ?? undefined } : order))
      try {
        const reviews = JSON.parse(window.sessionStorage.getItem(orderReviewsSessionKey) ?? '{}') as Record<string, ClientOrder['review'] | null>
        window.sessionStorage.setItem(orderReviewsSessionKey, JSON.stringify({ ...reviews, [orderId]: review }))
      } catch { /* 当前页面内仍可查看评价 */ }
    },
    updateOrderStatus,
    payPendingOrder,
  }
}
