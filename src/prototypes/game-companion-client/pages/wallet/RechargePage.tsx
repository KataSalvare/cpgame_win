import { RechargeCouponSelect } from '../../components/RechargeCouponSelect'
import { CurrencyInfoButton } from '../../components/CurrencyInfoButton'
import { DialogIllustration } from '../../components/DialogIllustration'
import { useEffect, useState } from 'react'
import { ArrowLeft, Coins, TriangleAlert, X } from 'lucide-react'
import wechatIcon from '../../assets/payment/wechat.svg'
import alipayIcon from '../../assets/payment/alipay.svg'
import applePayIcon from '../../assets/payment/applepay.svg'
import { rechargePackages, type RechargeCoupon } from '../../data/storeMockData'
import { BalanceRefreshButton } from '../../components/BalanceRefreshButton'
import { type StateProps, StorePageState } from './StorePageState'

function Heading({ eyebrow, title, description, children }: { eyebrow: string; title: string; description?: string; children?: React.ReactNode }) {
  return <header className="client-page-heading account-page-heading"><div><span className="client-eyebrow">{eyebrow}</span><h1>{title}{title === '购买金豆' && <CurrencyInfoButton currency="金豆" />}</h1>{description && <p>{description}</p>}</div>{children}</header>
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
  const availableCoupons = coupons.filter((coupon) => coupon.status === '可用' && !coupon.kind)
  const selectedCoupon = availableCoupons.find((coupon) => coupon.id === couponId && parsedRechargeAmount >= coupon.threshold) ?? null
  const couponDiscount = selectedCoupon?.discountRate ? Math.min(selectedCoupon.maxDiscount ?? Infinity, Math.round(parsedRechargeAmount * (1 - selectedCoupon.discountRate) * 100) / 100) : selectedCoupon?.discount ?? 0
  const amount = Math.max(0, Math.round((parsedRechargeAmount - couponDiscount) * 100) / 100)
  const updateCustomAmount = (value: string) => {
    setSelectedPackageId(null)
    setCustomAmount(value)
  }

  if (pageState !== 'normal') {
    const stateContent = <div className="client-content account-page store-page"><StorePageState pageState={pageState} onRetry={onRetry} /></div>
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
      <h1>请扫码支付</h1>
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
