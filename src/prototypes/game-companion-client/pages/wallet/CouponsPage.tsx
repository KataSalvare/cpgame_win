import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { useState } from 'react'
import { ArrowLeft, Ticket } from 'lucide-react'
import { type RechargeCoupon } from '../../data/storeMockData'
import { type StateProps, StorePageState } from './StorePageState'

export function CouponsPage({ pageState, onRetry, coupons, onBack }: StateProps & { coupons: RechargeCoupon[]; onBack: () => void }) {
  const [tab, setTab] = useState<RechargeCoupon['status']>('可用')
  if (pageState !== 'normal') return <div className="client-content account-page"><StorePageState pageState={pageState} onRetry={onRetry} /></div>
  const visibleCoupons = coupons.filter((coupon) => coupon.status === tab)
  return <div className="client-content account-page store-page"><button type="button" className="client-back-link" onClick={onBack}><ArrowLeft size={15} />返回钱包</button><section className="client-card coupon-page-card"><CategoryTabs variant="filter" className="wallet-ledger-category-tabs wallet-ledger-filter-tabs" label="优惠券状态" items={(['可用', '已过期', '已使用'] as const).map(item => ({ id: item, label: `${item} ${coupons.filter(coupon => coupon.status === item).length}` }))} value={tab} onChange={setTab} />{visibleCoupons.length ? <div className="wallet-coupon-list">{visibleCoupons.map((coupon) => <CouponTile coupon={coupon} key={coupon.id} />)}</div> : <div className="account-empty-inline"><Ticket size={22} /><strong>暂无{tab}优惠券</strong></div>}</section></div>
}

function CouponTile({ coupon }: { coupon: RechargeCoupon }) {
  return <article className={`wallet-coupon wallet-coupon--${coupon.status === '可用' ? 'available' : 'inactive'}`}>
    <div className="wallet-coupon__value"><strong>{coupon.kind === 'order-free' ? '免单' : coupon.discountRate ? `${coupon.discountRate * 10}折` : `¥${coupon.discount}`}</strong></div>
    <div className="wallet-coupon__detail"><strong>{coupon.title}</strong><span>{coupon.description}</span><small>有效期至 {coupon.expiresAt}</small></div>
    <span className="wallet-coupon__separator" aria-hidden="true" />
    <span className="wallet-coupon__notch wallet-coupon__notch--top" aria-hidden="true" />
    <span className="wallet-coupon__notch wallet-coupon__notch--bottom" aria-hidden="true" />
    {coupon.status !== '可用' && <span className="wallet-coupon__status">{coupon.status}</span>}
  </article>
}
