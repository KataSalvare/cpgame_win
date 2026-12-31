import { orderAmountAfterCoupon } from '../../orderPricing'
import { RechargeCouponSelect } from '../../components/RechargeCouponSelect'
import type { RechargeCoupon } from '../../data/storeMockData'

export function OrderCouponField({ coupons, subtotal, selectedCoupon, onChange }: {
  coupons: RechargeCoupon[]
  subtotal: number
  selectedCoupon?: RechargeCoupon
  onChange: (id: string) => void
}) {
  return <div className="checkout-coupon">
    <span>优惠券</span>
    <RechargeCouponSelect coupons={coupons} amount={subtotal} selectedCoupon={selectedCoupon ?? null}
      discount={subtotal - orderAmountAfterCoupon(subtotal, selectedCoupon)} currency="金豆" showDiscount={false}
      onChange={id => onChange(id ?? '')} />
  </div>
}
