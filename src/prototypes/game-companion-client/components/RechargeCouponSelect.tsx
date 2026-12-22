import { useEffect, useRef, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import type { RechargeCoupon } from '../data/storeMockData'

export function RechargeCouponSelect({ coupons, amount, selectedCoupon, discount, onChange, currency = '¥', showDiscount = true }: { showDiscount?: boolean; currency?: string; coupons: RechargeCoupon[]; amount: number; selectedCoupon: RechargeCoupon | null; discount: number; onChange: (id: string | null) => void }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => { if (!rootRef.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  const choose = (id: string | null) => { onChange(id); setOpen(false); triggerRef.current?.focus() }
  return <div className="recharge-coupon-select-wrap directory-select" ref={rootRef} onKeyDown={event => {
    if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); triggerRef.current?.focus() }
    if (open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      const options = Array.from(rootRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)') ?? [])
      const index = options.indexOf(document.activeElement as HTMLButtonElement)
      options[index < 0 ? (event.key === 'ArrowDown' ? 0 : options.length - 1) : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length]?.focus()
    }
  }}>
    <button ref={triggerRef} type="button" className="directory-select__trigger recharge-coupon-trigger" aria-label="选择优惠券" aria-haspopup="listbox" aria-expanded={open} disabled={!coupons.length} onClick={() => setOpen(current => !current)}><span>{selectedCoupon ? `${selectedCoupon.title} · 有效期至 ${selectedCoupon.expiresAt}` : coupons.length ? '不使用优惠券' : '暂无可用优惠券'}</span>{selectedCoupon && showDiscount && <strong>{currency === '¥' ? `−¥${discount}` : `−${discount.toLocaleString()} ${currency}`}</strong>}<ChevronDown size={16} aria-hidden="true" /></button>
    {open && <div className="directory-select__menu recharge-coupon-menu" role="listbox" aria-label="优惠券选项">
      <button type="button" role="option" aria-selected={!selectedCoupon} className={`directory-select__option${!selectedCoupon ? ' is-selected' : ''}`} onClick={() => choose(null)}>不使用优惠券</button>
      {coupons.map(coupon => <button type="button" role="option" aria-selected={selectedCoupon?.id === coupon.id} className={`directory-select__option${selectedCoupon?.id === coupon.id ? ' is-selected' : ''}`} disabled={amount < coupon.threshold} key={coupon.id} onClick={() => choose(coupon.id)}>{coupon.title} · 有效期至 {coupon.expiresAt}{amount < coupon.threshold ? '　不可用：未达到使用门槛' : ''}</button>)}
    </div>}
  </div>
}

