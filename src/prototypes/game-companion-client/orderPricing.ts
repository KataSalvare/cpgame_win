import type { RechargeCoupon } from './data/storeMockData'

export function availableOrderCoupons(coupons: RechargeCoupon[]) {
  return coupons.filter(coupon => coupon.kind && coupon.status === '可用')
}

export function orderAmountAfterCoupon(subtotal: number, coupon?: RechargeCoupon) {
  if (coupon?.kind === 'order-free') return 0
  if (coupon?.kind === 'order-discount') return Math.round(subtotal * (coupon.discountRate ?? 1))
  return subtotal
}
