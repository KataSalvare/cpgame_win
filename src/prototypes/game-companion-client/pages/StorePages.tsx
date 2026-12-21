import { CurrencyInfoButton } from '../components/CurrencyInfoButton'
import { FeedbackToast } from '../components/FeedbackToast'
import { DialogIllustration } from '../components/DialogIllustration'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronDown, Coins, Gift, History, Ticket, TriangleAlert, X } from 'lucide-react'
import wechatIcon from '../assets/payment/wechat.svg'
import alipayIcon from '../assets/payment/alipay.svg'
import applePayIcon from '../assets/payment/applepay.svg'
import type { Club } from '../data/mockData'
import { clubs as allClubs } from '../data/mockData'
import { premiumCards, rechargePackages, type PremiumCard, type PremiumCardTransaction, type RechargeCoupon } from '../data/storeMockData'
import { PageStatePanel } from '../components/PageStatePanel'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { BalanceRefreshButton } from '../components/BalanceRefreshButton'

type PageState = 'normal' | 'loading' | 'empty' | 'error'
type StateProps = { pageState: PageState; onRetry: () => void }

function Heading({ eyebrow, title, description, children }: { eyebrow: string; title: string; description?: string; children?: React.ReactNode }) {
  return <header className="client-page-heading account-page-heading"><div><span className="client-eyebrow">{eyebrow}</span><h1>{title}{title === '购买金豆' && <CurrencyInfoButton currency="金豆" />}</h1>{description && <p>{description}</p>}</div>{children}</header>
}

function StateView({ pageState, onRetry }: StateProps) {
  if (pageState === 'normal') return null
  return <PageStatePanel state={pageState} title={pageState === 'empty' ? '暂时没有内容' : '页面暂不可用'} description={pageState === 'error' ? '加载遇到问题，请重试。' : '当前没有可展示的内容。'} actionLabel={pageState === 'error' ? '重新加载' : '返回钱包'} onAction={onRetry} />
}

type RechargePageProps = StateProps & {
  diamondBalance: number
  coupons: RechargeCoupon[]
  onBack: () => void
  backLabel: string
  onComplete: (diamonds: number, amount: number, couponId: string | null) => void
  presentation?: 'page' | 'modal'
}

export function RechargePage({ pageState, onRetry, diamondBalance, coupons, onBack, backLabel, onComplete, presentation = 'page' }: RechargePageProps) {
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(rechargePackages[1].id)
  const [customAmount, setCustomAmount] = useState('')
  const [couponId, setCouponId] = useState<string | null>(null)
  const [payMethod, setPayMethod] = useState('微信支付')
  const [paymentPending, setPaymentPending] = useState(false)
  const [paymentDeadline, setPaymentDeadline] = useState(0)
  const [paymentSeconds, setPaymentSeconds] = useState(300)
  useEffect(() => {
    if (!paymentPending || !paymentDeadline) return
    const update = () => setPaymentSeconds(Math.max(0, Math.ceil((paymentDeadline - Date.now()) / 1000)))
    const timer = window.setInterval(update, 250)
    return () => window.clearInterval(timer)
  }, [paymentPending, paymentDeadline])
  const [agreementAccepted, setAgreementAccepted] = useState(true)
  const [completed, setCompleted] = useState(false)
  const selectedPackage = rechargePackages.find((item) => item.id === selectedPackageId)
  const parsedRechargeAmount = selectedPackage?.price ?? Number(customAmount)
  const rechargeDiamonds = Number.isInteger(parsedRechargeAmount) && parsedRechargeAmount > 0 ? parsedRechargeAmount * 10 : 0
  const validRechargeAmount = Number.isInteger(parsedRechargeAmount) && parsedRechargeAmount > 0
  const availableCoupons = coupons.filter((coupon) => coupon.status === '可用')
  const selectedCoupon = availableCoupons.find((coupon) => coupon.id === couponId && parsedRechargeAmount >= coupon.threshold) ?? null
  const couponDiscount = selectedCoupon?.discountRate ? Math.min(selectedCoupon.maxDiscount ?? Infinity, Math.round(parsedRechargeAmount * (1 - selectedCoupon.discountRate) * 100) / 100) : selectedCoupon?.discount ?? 0
  const amount = Math.max(0, Math.round((parsedRechargeAmount - couponDiscount) * 100) / 100)
  const updateCustomAmount = (value: string) => {
    setSelectedPackageId(null)
    setCustomAmount(value)
  }

  if (pageState !== 'normal') {
    const stateContent = <div className="client-content account-page store-page"><StateView pageState={pageState} onRetry={onRetry} /></div>
    return presentation === 'modal' ? <div className="store-overlay wallet-recharge-overlay" data-overlay="wallet-recharge-modal" role="presentation"><section className="store-benefit-dialog wallet-recharge-dialog" role="dialog" aria-modal="true" aria-label="购买金豆"><header><h2>购买金豆</h2><button type="button" className="client-icon-button" aria-label="关闭购买弹窗" onClick={onBack}><X size={17} /></button></header>{stateContent}</section></div> : stateContent
  }
  if (completed) {
    const successCard = <section className="client-card checkout-success-card"><DialogIllustration kind="purchase" /><h1>购买已完成</h1><p>{rechargeDiamonds.toLocaleString()} 金豆已加入钱包 · {payMethod}</p><div className="checkout-success-card__actions"><button type="button" className="client-button client-button--secondary" onClick={() => setCompleted(false)}>继续购买</button><button type="button" className="client-button client-button--primary" onClick={onBack}>{backLabel}</button></div></section>
    const success = <div className={`client-content account-page store-page${presentation === 'modal' ? ' wallet-recharge-success-content' : ''}`}><div className="wallet-recharge-result">{successCard}</div></div>
    return presentation === 'modal' ? <div className="store-overlay wallet-recharge-overlay" data-overlay="wallet-recharge-modal" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onBack() }}><section className="store-benefit-dialog wallet-recharge-dialog is-completed transaction-result-dialog" role="dialog" aria-modal="true" aria-label="购买结果"><header><div><h2>购买结果</h2></div><button type="button" className="client-icon-button" aria-label="关闭购买弹窗" onClick={onBack}><X size={17} /></button></header>{success}</section></div> : <div className="client-content account-page store-page"><div className="wallet-recharge-result">{successCard}</div></div>
  }

  const paymentMethods = <div className="recharge-payment-methods">
        <div className="client-section-heading store-subheading"><div><h2>支付方式</h2></div></div>
        <div className="payment-method-list" role="group" aria-label="支付方式">{[{ name: '微信支付', icon: wechatIcon }, { name: '支付宝', icon: alipayIcon }, { name: '苹果支付', icon: applePayIcon }].map(({ name, icon }) => <button type="button" key={name} className={`payment-method${payMethod === name ? ' is-active' : ''}`} aria-pressed={payMethod === name} onClick={() => setPayMethod(name)}><span className="payment-method__mark"><img src={icon} alt="" /></span><strong>{name}</strong><span className="payment-method__radio" /></button>)}</div>
  </div>

  const content = paymentPending ? <div className="client-content account-page store-page">
    {presentation === 'page' && <button type="button" className="client-back-link" onClick={() => setPaymentPending(false)}><ArrowLeft size={15} />返回修改</button>}
    <section className="client-card wallet-recharge-payment">
      <h1>请使用微信扫码支付</h1>
      <strong className="wallet-recharge-payment__amount">¥{amount}</strong>
      <div className={`wallet-recharge-payment__code${paymentSeconds === 0 ? ' is-expired' : ''}`}><DemoPaymentQr />{paymentSeconds === 0 && <span>二维码已过期</span>}</div>
      <span className="wallet-recharge-payment__countdown">{paymentSeconds > 0 ? <>支付剩余时间 <strong>{String(Math.floor(paymentSeconds / 60)).padStart(2, '0')}:{String(paymentSeconds % 60).padStart(2, '0')}</strong></> : '支付已超时，请返回重新购买'}</span>
      <span className="wallet-recharge-payment__status"><TriangleAlert size={15} aria-hidden="true" />严禁使用收款码进行诈骗，发现后会立即通知公安机关</span>
      <div className="wallet-recharge-payment__actions">
        <button type="button" className="client-button client-button--secondary" onClick={() => setPaymentPending(false)}>返回修改</button>
        <button type="button" className="client-button client-button--primary" disabled={paymentSeconds === 0} onClick={() => { if (Date.now() >= paymentDeadline) { setPaymentSeconds(0); return } onComplete(rechargeDiamonds, amount, selectedCoupon?.id ?? null); setPaymentPending(false); setCompleted(true) }}>我已支付</button>
      </div>
    </section>
  </div> : <div className="client-content account-page store-page">
    {presentation === 'page' && <button type="button" className="client-back-link" onClick={onBack}><ArrowLeft size={15} />{backLabel}</button>}
    {presentation === 'page' && <Heading eyebrow="账户资产" title="购买金豆"><span className="store-balance-chip"><Coins size={15} /><span>金豆钱包</span><strong>{diamondBalance.toLocaleString()} 金豆</strong><BalanceRefreshButton /></span></Heading>}
    <div className="store-checkout-grid">
      <section className="client-card store-main-card">
        <div className="client-section-heading recharge-package-heading"><div><h2>购买数量</h2></div></div>
        <div className="recharge-package-grid">{rechargePackages.map((item) => <button type="button" key={item.id} className={`recharge-package${selectedPackage?.id === item.id ? ' is-active' : ''}`} aria-pressed={selectedPackage?.id === item.id} onClick={() => { setSelectedPackageId(item.id); setCustomAmount('') }}><strong>{item.diamonds.toLocaleString()} <small>金豆</small></strong><b>¥{item.price}</b></button>)}</div>
        <label className="recharge-amount-field"><span>自定义金额</span><div><span aria-hidden="true">¥</span><input aria-label="自定义金额，人民币元" inputMode="numeric" type="number" min="1" step="1" value={customAmount} onChange={(event) => updateCustomAmount(event.target.value)} placeholder="请输入自定义购买金额" /></div></label>
        <div className="store-section-divider" />
        <div className="client-section-heading store-subheading"><div><h2>优惠券</h2></div></div>
        <RechargeCouponSelect coupons={availableCoupons} amount={parsedRechargeAmount} selectedCoupon={selectedCoupon} discount={couponDiscount} onChange={setCouponId} />
        {presentation === 'page' && paymentMethods}
      </section>
      <aside className="client-card store-summary-card"><h2>订单摘要</h2><div className="checkout-summary-line"><span>购买金豆</span><strong>{rechargeDiamonds.toLocaleString()} 金豆</strong></div><div className="checkout-summary-line"><span>购买金额</span><strong>¥{validRechargeAmount ? parsedRechargeAmount : 0}</strong></div><div className="checkout-summary-line"><span>优惠券</span><strong>{selectedCoupon ? `-¥${couponDiscount}` : '未使用'}</strong></div>{presentation === 'modal' && paymentMethods}<div className="checkout-total"><span>实付金额</span><strong>¥{amount}</strong></div><label className="transaction-agreement"><input type="checkbox" checked={agreementAccepted} onChange={(event) => setAgreementAccepted(event.target.checked)} /><span>我已阅读并同意《金豆购买协议》《金豆退款协议》</span></label><button type="button" className="client-button client-button--primary store-submit-button" disabled={!validRechargeAmount || !agreementAccepted} onClick={() => { setPaymentSeconds(300); setPaymentDeadline(Date.now() + 300000); setPaymentPending(true) }}>确认购买</button></aside>
    </div>
  </div>
  return presentation === 'modal' ? <div className="store-overlay wallet-recharge-overlay" data-overlay="wallet-recharge-modal" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onBack() }}><section className={`store-benefit-dialog wallet-recharge-dialog${completed ? ' is-completed' : paymentPending ? ' is-payment' : ''}`} role="dialog" aria-modal="true" aria-label={completed ? '购买结果' : paymentPending ? '扫码支付' : '购买金豆'}><header><div><h2>{completed ? '购买结果' : paymentPending ? '扫码支付' : '购买金豆'}{!paymentPending && <CurrencyInfoButton currency="金豆" />}</h2></div><button type="button" className="client-icon-button" aria-label="关闭购买弹窗" onClick={onBack}><X size={17} /></button></header>{content}</section></div> : content
}

function RechargeCouponSelect({ coupons, amount, selectedCoupon, discount, onChange }: { coupons: RechargeCoupon[]; amount: number; selectedCoupon: RechargeCoupon | null; discount: number; onChange: (id: string | null) => void }) {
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
    <button ref={triggerRef} type="button" className="directory-select__trigger recharge-coupon-trigger" aria-label="选择优惠券" aria-haspopup="listbox" aria-expanded={open} disabled={!coupons.length} onClick={() => setOpen(current => !current)}><span>{selectedCoupon ? `${selectedCoupon.title} · 有效期至 ${selectedCoupon.expiresAt}` : coupons.length ? '不使用优惠券' : '暂无可用优惠券'}</span>{selectedCoupon && <strong>-¥{discount}</strong>}<ChevronDown size={16} aria-hidden="true" /></button>
    {open && <div className="directory-select__menu recharge-coupon-menu" role="listbox" aria-label="优惠券选项">
      <button type="button" role="option" aria-selected={!selectedCoupon} className={`directory-select__option${!selectedCoupon ? ' is-selected' : ''}`} onClick={() => choose(null)}>不使用优惠券</button>
      {coupons.map(coupon => <button type="button" role="option" aria-selected={selectedCoupon?.id === coupon.id} className={`directory-select__option${selectedCoupon?.id === coupon.id ? ' is-selected' : ''}`} disabled={amount < coupon.threshold} key={coupon.id} onClick={() => choose(coupon.id)}>{coupon.title} · 有效期至 {coupon.expiresAt}{amount < coupon.threshold ? '　不可用：未达到使用门槛' : ''}</button>)}
    </div>}
  </div>
}

function DemoPaymentQr() {
  const size = 29
  const finders = [[0, 0], [22, 0], [0, 22]] as const
  const cells = Array.from({ length: size * size }, (_, index) => {
    const x = index % size
    const y = Math.floor(index / size)
    const finder = finders.find(([left, top]) => x >= left && x < left + 7 && y >= top && y < top + 7)
    if (finder) {
      const [left, top] = finder
      const edge = x === left || x === left + 6 || y === top || y === top + 6
      const center = x >= left + 2 && x <= left + 4 && y >= top + 2 && y <= top + 4
      return { x, y, active: edge || center }
    }
    return { x, y, active: ((x * 11 + y * 7 + x * y * 3 + x * x + y * y) % 9) < 4 }
  })
  return <div className="wallet-recharge-payment__qr"><svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="扫码支付二维码">{cells.filter((cell) => cell.active).map((cell) => <rect key={`${cell.x}-${cell.y}`} x={cell.x} y={cell.y} width="1" height="1" fill="#1f2937" />)}</svg></div>
}

export function CouponsPage({ pageState, onRetry, coupons, onBack }: StateProps & { coupons: RechargeCoupon[]; onBack: () => void }) {
  const [tab, setTab] = useState<RechargeCoupon['status']>('可用')
  if (pageState !== 'normal') return <div className="client-content account-page"><StateView pageState={pageState} onRetry={onRetry} /></div>
  const visibleCoupons = coupons.filter((coupon) => coupon.status === tab)
  return <div className="client-content account-page store-page"><button type="button" className="client-back-link" onClick={onBack}><ArrowLeft size={15} />返回钱包</button><section className="client-card coupon-page-card"><CategoryTabs variant="filter" className="wallet-ledger-category-tabs wallet-ledger-filter-tabs" label="优惠券状态" items={(['可用', '已过期', '已使用'] as const).map(item => ({ id: item, label: `${item} ${coupons.filter(coupon => coupon.status === item).length}` }))} value={tab} onChange={setTab} />{visibleCoupons.length ? <div className="wallet-coupon-list">{visibleCoupons.map((coupon) => <CouponTile coupon={coupon} key={coupon.id} />)}</div> : <div className="account-empty-inline"><Ticket size={22} /><strong>暂无{tab}优惠券</strong></div>}</section></div>
}

function CouponTile({ coupon }: { coupon: RechargeCoupon }) {
  return <article className={`wallet-coupon wallet-coupon--${coupon.status === '可用' ? 'available' : 'inactive'}`}>
    <div className="wallet-coupon__value"><strong>{coupon.discountRate ? `${coupon.discountRate * 10}折` : `¥${coupon.discount}`}</strong></div>
    <div className="wallet-coupon__detail"><strong>{coupon.title}</strong><span>{coupon.description}</span><small>有效期至 {coupon.expiresAt}</small></div>
    <span className="wallet-coupon__separator" aria-hidden="true" />
    <span className="wallet-coupon__notch wallet-coupon__notch--top" aria-hidden="true" />
    <span className="wallet-coupon__notch wallet-coupon__notch--bottom" aria-hidden="true" />
    {coupon.status !== '可用' && <span className="wallet-coupon__status">{coupon.status}</span>}
  </article>
}

type PremiumCardsPageProps = StateProps & {
  clubId: string
  ownedOnly?: boolean
  balance: number
  ownedIds: string[]
  cardBalances: Record<string, number>
  onBack: () => void
  onRecharge: () => void
  onPurchase: (cardId: string) => boolean
  onTopUp: (cardId: string, amount: number) => boolean
  onOpenDetails: (cardId: string) => void
  onNotify: (message: string) => void
}

export function PremiumCardsPage({ pageState, onRetry, clubId, ownedOnly = false, balance, ownedIds, cardBalances, onBack, onRecharge, onPurchase, onTopUp, onOpenDetails, onNotify }: PremiumCardsPageProps) {
  const [feedback, setFeedback] = useState<{ cardId: string; message: string } | null>(null)
  const [purchaseDialog, setPurchaseDialog] = useState<PremiumCard | null>(null)
  const [purchaseAgreementAccepted, setPurchaseAgreementAccepted] = useState(true)
  const [topUpDialog, setTopUpDialog] = useState<PremiumCard | null>(null)
  const [topUpAgreementAccepted, setTopUpAgreementAccepted] = useState(true)
  const [topUpAmount, setTopUpAmount] = useState('')
  const [topUpInsufficient, setTopUpInsufficient] = useState(false)
  const club = allClubs.find((item) => item.id === clubId) ?? allClubs[0]
  const visibleCards = premiumCards.filter((card) => ownedOnly ? ownedIds.includes(card.id) : card.clubId === club.id)
  const cardGroups = ownedOnly
    ? [{ title: '', cards: visibleCards }]
    : [
        { title: '我的尊享卡', cards: visibleCards.filter((card) => ownedIds.includes(card.id)) },
        { title: '未拥有', cards: visibleCards.filter((card) => !ownedIds.includes(card.id)) },
      ]
  const parsedTopUpAmount = Number(topUpAmount) || 0
  const validTopUpAmount = Number.isInteger(parsedTopUpAmount) && Boolean(topUpDialog && parsedTopUpAmount >= topUpDialog.minimumRechargeAmount)
  if (pageState !== 'normal') return <div className="client-content account-page"><StateView pageState={pageState} onRetry={onRetry} /></div>

  return <div className="client-content account-page store-page">
    <button type="button" className="client-back-link" onClick={onBack}><ArrowLeft size={15} />{ownedOnly ? '返回钱包' : '返回俱乐部详情'}</button>
    {visibleCards.length ? <div className="premium-card-groups">{cardGroups.filter((group) => group.cards.length > 0).map((group) => <section className="premium-card-group" key={group.title}>{group.title && <h2 className="premium-card-group__title">{group.title}</h2>}<div className="premium-card-grid">{group.cards.map((card) => { const owned = ownedIds.includes(card.id); const clubForCard: Club | undefined = allClubs.find((item) => item.id === card.clubId); return <article className="client-card premium-card" data-card-id={card.id} key={card.id}><div className="premium-card__cover"><div className="premium-card__heading"><h2>{card.name}</h2><p className="premium-card__discount">下单享受9.5折优惠</p><span className="premium-card__club">{clubForCard?.name ?? club.name}</span></div></div><div className="premium-card__footer">{!ownedOnly && !owned && <div className="premium-card__price"><span>购买价格</span><strong>{card.price.toLocaleString()} <small>金豆</small></strong></div>}{owned && <div className="premium-card__balance"><span>卡内余额</span><strong>{(cardBalances[card.id] ?? 0).toLocaleString()} 金豆</strong></div>}<div className="premium-card__actions">{owned ? <><button type="button" className="client-button client-button--secondary" onClick={() => onOpenDetails(card.id)}>查看明细</button><button type="button" className="client-button client-button--primary" onClick={() => { setFeedback(null); setTopUpDialog(card); setTopUpAmount(String(card.minimumRechargeAmount)); setTopUpInsufficient(false); setTopUpAgreementAccepted(true) }}><Coins size={15} />续充</button></> : <button type="button" className="client-button client-button--primary" onClick={() => { setPurchaseAgreementAccepted(true); setPurchaseDialog(card) }}>购买尊享卡</button>}</div></div>{feedback?.cardId === card.id && <FeedbackToast message={feedback.message} onDismiss={() => setFeedback(null)} />}</article> })}</div></section>)}</div> : <div className="client-card account-empty-inline premium-empty"><Gift size={22} /><strong>{ownedOnly ? '还没有已购尊享卡' : '该俱乐部暂无尊享卡'}</strong></div>}
    {purchaseDialog && balance < purchaseDialog.price && <ConfirmationDialog overlayId="premium-card-purchase-insufficient-confirm" title="金豆余额不足" message={<>当前金豆余额不足，还差 <strong>{(purchaseDialog.price - balance).toLocaleString()}</strong> 金豆，是否前去购买？</>} cancelLabel="稍后再说" confirmLabel="去购买" onCancel={() => setPurchaseDialog(null)} onConfirm={onRecharge} />}
    {purchaseDialog && balance >= purchaseDialog.price && <ConfirmationDialog overlayId="premium-card-purchase-confirm" title="确认购买尊享卡" message={<>本单将使用<strong>金豆钱包</strong>支付，支付金额<strong>{purchaseDialog.price.toLocaleString()}</strong>金豆</>} confirmDisabled={!purchaseAgreementAccepted} confirmLabel="确认购买" onCancel={() => setPurchaseDialog(null)} onConfirm={() => { const card = purchaseDialog; const result = onPurchase(card.id); setPurchaseDialog(null); setFeedback({ cardId: card.id, message: result ? `已购买「${card.name}」，仅更新本地演示数据。` : '金豆余额不足，请重新确认。' }) }}><label className="transaction-agreement"><input type="checkbox" checked={purchaseAgreementAccepted} onChange={(event) => setPurchaseAgreementAccepted(event.target.checked)} /><span>我已阅读并同意《尊享卡服务协议》</span></label></ConfirmationDialog>}
    {topUpDialog && topUpInsufficient && <ConfirmationDialog overlayId="premium-card-top-up-insufficient-confirm" title="金豆余额不足" message={<>当前金豆余额不足，还差 <strong>{(parsedTopUpAmount - balance).toLocaleString()}</strong> 金豆，是否前去购买？</>} cancelLabel="稍后再说" confirmLabel="去购买" onCancel={() => setTopUpDialog(null)} onConfirm={onRecharge} />}
    {topUpDialog && !topUpInsufficient && <div className="store-overlay" data-overlay="premium-card-top-up" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setTopUpDialog(null) }}><section className="store-benefit-dialog premium-topup-dialog" role="dialog" aria-modal="true" aria-labelledby="premium-topup-title"><header><div><h2 id="premium-topup-title">尊享卡续充</h2></div><button type="button" className="client-icon-button" aria-label="关闭续充弹窗" onClick={() => setTopUpDialog(null)}><X size={17} /></button></header><div className="premium-topup-summary"><span>卡内余额</span><strong>{(cardBalances[topUpDialog.id] ?? 0).toLocaleString()} 金豆</strong><span>金豆钱包余额</span><strong>{balance.toLocaleString()} 金豆</strong></div><label className="premium-topup-field">续充金额（金豆）<input type="number" min={topUpDialog.minimumRechargeAmount} step="1" value={topUpAmount} onChange={(event) => setTopUpAmount(event.target.value)} aria-describedby="premium-topup-minimum" /></label><p id="premium-topup-minimum" className="premium-topup-hint">最低续充 {topUpDialog.minimumRechargeAmount.toLocaleString()} 金豆</p>{parsedTopUpAmount > 0 && parsedTopUpAmount < topUpDialog.minimumRechargeAmount && <p className="premium-topup-error" role="alert">续充金额不能低于最低金额。</p>}{!Number.isInteger(parsedTopUpAmount) && parsedTopUpAmount > 0 && <p className="premium-topup-error" role="alert">请输入整数金豆数量。</p>}<label className="transaction-agreement"><input type="checkbox" checked={topUpAgreementAccepted} onChange={(event) => setTopUpAgreementAccepted(event.target.checked)} /><span>我已阅读并同意《尊享卡服务协议》</span></label><footer><button type="button" className="client-button client-button--secondary" onClick={() => setTopUpDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" disabled={!validTopUpAmount || !topUpAgreementAccepted} onClick={() => { if (parsedTopUpAmount > balance) { setTopUpInsufficient(true); return } const card = topUpDialog; const success = onTopUp(card.id, parsedTopUpAmount); if (success) { setTopUpDialog(null); onNotify(`已为「${card.name}」续充 ${parsedTopUpAmount.toLocaleString()} 金豆。`) } }}>确认续充</button></footer></section></div>}
  </div>
}

export function PremiumCardDetailPage({ transactions }: { transactions: PremiumCardTransaction[] }) {
  const [filter, setFilter] = useState<'全部' | '收入' | '支出'>('全部')
  const filteredTransactions = transactions.filter((entry) => filter === '全部' || (filter === '收入' ? entry.amount > 0 : entry.amount < 0))
  return <div className="client-content account-page store-page premium-card-detail-page">
    <section className="client-card premium-card-detail-transactions">
      <CategoryTabs variant="filter" className="wallet-ledger-category-tabs wallet-ledger-filter-tabs" label="收支类型筛选" items={(['全部', '收入', '支出'] as const).map(item => ({ id: item, label: item }))} value={filter} onChange={setFilter} />
      {filteredTransactions.length ? <div className="premium-card-transaction-list">{filteredTransactions.map((entry) => <article className="premium-card-transaction" key={entry.id}><span className="premium-card-transaction__icon"><History size={15} /></span><div><strong>{entry.title}</strong><small>{entry.date}</small></div><strong className={entry.amount > 0 ? 'is-income' : ''}>{entry.amount > 0 ? '+' : ''}{entry.amount.toLocaleString()} 金豆</strong></article>)}</div> : <div className="account-empty-inline"><History size={20} /><strong>{transactions.length ? `暂无${filter}记录` : '暂无交易明细'}</strong></div>}
    </section>
  </div>
}

