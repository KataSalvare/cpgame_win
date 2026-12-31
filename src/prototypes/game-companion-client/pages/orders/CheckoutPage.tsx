import { availableOrderCoupons, orderAmountAfterCoupon } from '../../orderPricing'
import type { RechargeCoupon } from '../../data/storeMockData'
import { DialogIllustration } from '../../components/DialogIllustration'
import { NoticeDialog } from '@/themes/grayscale-prototype/components/NoticeDialog'
import { GenderAgeBadge } from '@/themes/yellow-black-companion/components'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronDown, ChevronRight, Coins, MessageCircle } from 'lucide-react'
import { AvatarMark } from '../../components/AvatarMark'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { PageStatePanel } from '../../components/PageStatePanel'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { clubs, games, type Companion, type Service } from '../../data/mockData'
import { type StateProps, AccountPageState } from '../../components/AccountPageState'
import { OrderCouponField } from './OrderCouponField'

type CheckoutPageProps = StateProps & {
  orderService: { companion: Companion; service: Service; gameName: string } | null
  orderSelectionMode: 'locked' | 'service' | 'cascade'
  selectedCompanions: Companion[]
  availableServices: Service[]
  diamondBalance: number
  coupons: RechargeCoupon[]
  onUseCoupon: (id: string) => void
  paymentCards: { id: string; name: string; balance: number; serviceDiscountRate: number }[]
  onBack: () => void
  onOpenWallet: () => void
  hideRechargePrompt: boolean
  onResetRechargePrompt: () => void
  onSelectService: (serviceId: string) => void
  onCommunicate: (companionId: string) => void
  onComplete: (quantity: number, amount: number, remark: string, selectedCompanions: Companion[], tipAmount: number, paymentSource: 'wallet' | 'premium-card', premiumCardId?: string, couponId?: string) => string | null
  onOpenOrders: () => void
}

export function CheckoutPage({ pageState, onRetry, orderService, orderSelectionMode, selectedCompanions, availableServices, diamondBalance, coupons, onUseCoupon, paymentCards, onBack, onOpenWallet, hideRechargePrompt, onResetRechargePrompt, onSelectService, onCommunicate, onComplete, onOpenOrders }: CheckoutPageProps) {
  const [couponId, setCouponId] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [remark, setRemark] = useState('')
  const [tipInput, setTipInput] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('wallet')
  const serviceTrigger = useRef<HTMLButtonElement>(null)
  const payTrigger = useRef<HTMLButtonElement>(null)
  const restorePayFocus = useRef(false)
  const [servicePickerOpen, setServicePickerOpen] = useState(false)
  const [selectedGameId, setSelectedGameId] = useState('')
  const [selectedPlayName, setSelectedPlayName] = useState('')
  const [selectedLevelName, setSelectedLevelName] = useState('')
  const [completedOrderId, setCompletedOrderId] = useState<string | null>(null)
  const [checkoutDialog, setCheckoutDialog] = useState<'notice' | 'payment' | 'recharge' | null>(null)
  const dismissCheckout = () => {
    restorePayFocus.current = true
    setCheckoutDialog(null)
  }
  useLayoutEffect(() => {
    if (checkoutDialog || !restorePayFocus.current) return
    restorePayFocus.current = false
    payTrigger.current?.focus({ preventScroll: true })
  }, [checkoutDialog])
  const [noticeTab, setNoticeTab] = useState<'club' | 'service'>('club')
  const [skipNoticeForSession, setSkipNoticeForSession] = useState(false)
  const [noticeSkipped, setNoticeSkipped] = useState(() => sessionStorage.getItem('checkout-order-notice-skipped') === 'true')
  if (pageState !== 'normal') return <div className="client-content account-page"><AccountPageState pageState={pageState} onRetry={onRetry} /></div>
  if (!orderService) return <div className="client-content account-page"><PageStatePanel state="error" title="找不到这项服务" description="请返回陪玩详情重新选择服务。" actionLabel="返回陪玩详情" onAction={onBack} /></div>

  const { companion, service } = orderService
  const checkoutCompanions = selectedCompanions.length ? selectedCompanions : [companion]
  const parsedTipAmount = tipInput === '' ? 0 : Number(tipInput)
  const tipPerCompanion = Number.isFinite(parsedTipAmount) && parsedTipAmount >= 0 ? parsedTipAmount : 0
  const tipAmount = tipPerCompanion * checkoutCompanions.length
  const serviceAmount = service.price * quantity * checkoutCompanions.length
  const selectedPaymentCard = paymentCards.find((card) => card.id === paymentMethod)
  const discountRate = selectedPaymentCard?.serviceDiscountRate ?? 1
  const discountedServiceAmount = Math.round(serviceAmount * discountRate)
  const orderCoupons = availableOrderCoupons(coupons)
  const selectedCoupon = orderCoupons.find(coupon => coupon.id === couponId)
  const beforeCoupon = discountedServiceAmount + tipAmount
  const amount = orderAmountAfterCoupon(beforeCoupon, selectedCoupon)
  const selectedPaymentBalance = selectedPaymentCard?.balance ?? diamondBalance
  const validTip = tipInput === '' || (Number.isInteger(parsedTipAmount) && parsedTipAmount >= 10 && parsedTipAmount <= 1_000_000)
  const beginPayment = () => {
    onResetRechargePrompt()
    if (selectedPaymentBalance < amount) {
      setCheckoutDialog('recharge')
      return
    }
    setCheckoutDialog(noticeSkipped ? 'payment' : 'notice')
  }
  const orderableServices = availableServices.filter((item) => item.canAcceptOrders)
  const serviceTree = [...new Set(orderableServices.map((item) => item.gameId))].map((gameId) => {
    const gameServices = orderableServices.filter((item) => item.gameId === gameId)
    return {
      gameId,
      gameName: games.find((game) => game.id === gameId)?.name ?? gameId,
      plays: [...new Set(gameServices.map((item) => item.playName))].map((playName) => {
        const playServices = gameServices.filter((item) => item.playName === playName)
        return {
          playName,
          levels: [...new Set(playServices.map((item) => item.levelName))].map((levelName) => ({
            levelName,
            services: playServices.filter((item) => item.levelName === levelName),
          })),
        }
      }),
    }
  })
  const serviceOnlyOptions = orderableServices.filter((item) => item.gameId === service.gameId && item.playName === service.playName && item.levelName === service.levelName)
  const openServicePicker = () => {
    if (orderSelectionMode === 'locked') return
    setSelectedGameId('')
    setSelectedPlayName('')
    setSelectedLevelName('')
    setServicePickerOpen(true)
  }
  const selectService = (serviceId: string) => {
    setQuantity(1)
    setServicePickerOpen(false)
    serviceTrigger.current?.focus()
    onSelectService(serviceId)
  }
  const selectedGame = serviceTree.find((node) => node.gameId === selectedGameId)
  const selectedPlay = selectedGame?.plays.find((node) => node.playName === selectedPlayName)
  const selectedLevel = selectedPlay?.levels.find((node) => node.levelName === selectedLevelName)
  if (completedOrderId) return <div className="client-content account-page">
    <section className="client-card checkout-success-card checkout-order-success"><DialogIllustration kind="paymentSuccess" /><h1>订单已提交</h1><p>订单编号：{completedOrderId}</p><div className="checkout-success-card__actions"><button type="button" className="client-button client-button--primary" onClick={onOpenOrders}>查看我的订单</button><button type="button" className="client-button client-button--secondary" onClick={onBack}>返回陪玩详情</button></div></section>
  </div>

  return <div className="client-content account-page checkout-order-page">
    <div className="club-detail-page__heading"><button type="button" className="client-back-link" onClick={onBack} aria-label="返回陪玩详情"><ArrowLeft size={16} /></button><h1>确认订单</h1></div>
    <div className="checkout-grid">
      <section className="client-card checkout-service-card">
        <div className="client-section-heading"><div><h2>服务信息</h2></div><span className="client-badge">{checkoutCompanions.length === 1 ? '单陪服务' : `${checkoutCompanions.length} 人服务`}</span></div>
        <div className="checkout-companion-list">{checkoutCompanions.map((item) => <div className="checkout-companion" key={item.id}><div className="checkout-companion__avatars"><AvatarMark initials={item.initials} size="md" /></div><div className="checkout-companion__details"><div className="checkout-companion__person"><UserNameWithLevel name={item.name} identityId={item.id} /><GenderAgeBadge gender={item.gender} age={item.age} /></div><small className="checkout-companion__club">{clubs.find((club) => club.id === item.clubId)?.name}</small></div><button type="button" className="client-button client-button--primary client-button--small checkout-companion__communicate" onClick={() => onCommunicate(item.id)}><MessageCircle size={14} />马上沟通</button></div>)}</div>
        <div className="checkout-service-facts"><span>选择服务</span><div className="checkout-service-picker"
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setServicePickerOpen(false)
          }}
          onKeyDown={event => {
            if (!servicePickerOpen || event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            setServicePickerOpen(false)
            serviceTrigger.current?.focus()
          }}>
          <button ref={serviceTrigger} type="button" aria-haspopup="dialog" className="checkout-service-picker__trigger" disabled={orderSelectionMode === 'locked'} aria-expanded={servicePickerOpen} onClick={() => servicePickerOpen ? setServicePickerOpen(false) : openServicePicker()}><span><strong>{games.find((game) => game.id === service.gameId)?.name} · {service.playName} · {service.levelName}{orderSelectionMode === 'locked' ? ` · ${service.unit}服务` : ''}</strong></span>{orderSelectionMode === 'locked' ? <span className="checkout-service-picker__locked">已锁定</span> : <ChevronDown size={16} />}</button>
          {servicePickerOpen && <div className="checkout-service-picker__panel" role="dialog" aria-label="选择服务">
            {orderSelectionMode === 'service' ? <>
              <div className="checkout-cascader-results" role="listbox" aria-label="可选的具体服务">
                {serviceOnlyOptions.map((item) => <button type="button" role="option" aria-selected={item.id === service.id} key={item.id} className={`checkout-cascader-result${item.id === service.id ? ' is-selected' : ''}`} onClick={() => selectService(item.id)}><span>{item.unit}服务</span><strong>{item.price.toLocaleString()} 金豆 / {item.unit}</strong></button>)}
                {serviceOnlyOptions.length === 0 && <p className="checkout-cascader-empty">没有其他可选服务</p>}
              </div>
            </> : <>
            <div className="checkout-cascader" aria-label="按游戏、玩法、等级和服务选择">
              <div className="checkout-cascader__column" role="listbox" aria-label="游戏">{serviceTree.map((gameNode) => <button type="button" role="option" aria-selected={selectedGameId === gameNode.gameId} key={gameNode.gameId} className={`checkout-cascader__option${selectedGameId === gameNode.gameId ? ' is-selected' : ''}`} onClick={() => { setSelectedGameId(gameNode.gameId); setSelectedPlayName(''); setSelectedLevelName('') }}><span>{gameNode.gameName}</span><ChevronRight size={14} /></button>)}</div>
              <div className="checkout-cascader__column" role="listbox" aria-label="玩法">{selectedGame?.plays.map((playNode) => <button type="button" role="option" aria-selected={selectedPlayName === playNode.playName} key={playNode.playName} className={`checkout-cascader__option${selectedPlayName === playNode.playName ? ' is-selected' : ''}`} onClick={() => { setSelectedPlayName(playNode.playName); setSelectedLevelName('') }}><span>{playNode.playName}</span><ChevronRight size={14} /></button>)}</div>
              <div className="checkout-cascader__column" role="listbox" aria-label="等级">{selectedPlay?.levels.map((levelNode) => <button type="button" role="option" aria-selected={selectedLevelName === levelNode.levelName} key={levelNode.levelName} className={`checkout-cascader__option${selectedLevelName === levelNode.levelName ? ' is-selected' : ''}`} onClick={() => setSelectedLevelName(levelNode.levelName)}><span>{levelNode.levelName}</span><ChevronRight size={14} /></button>)}</div>
              <div className="checkout-cascader__column" role="listbox" aria-label="服务">{selectedLevel?.services.map((item) => <button type="button" role="option" aria-selected={item.id === service.id} key={item.id} className={`checkout-cascader__option checkout-cascader__option--service${item.id === service.id ? ' is-selected' : ''}`} onClick={() => selectService(item.id)}><span>服务</span><strong>{item.price.toLocaleString()} 金豆 / {item.unit}</strong></button>)}</div>
            </div>
            </>}
          </div>}
        </div></div>
        <div className="checkout-service-unit-price"><span>服务单价</span><strong>{service.price} 金豆 / {service.unit}</strong></div>
        <div className="checkout-order-parameters"><fieldset className="checkout-duration"><legend>服务时长</legend><div className="checkout-duration__controls"><button type="button" className="checkout-duration__stepper" aria-label="减少服务时长" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}><span aria-hidden="true">−</span></button><label><input type="number" min="1" step="1" value={quantity} aria-label={`服务时长，${service.unit}`} onChange={(event) => { const value = Number(event.target.value); if (Number.isInteger(value) && value >= 1) setQuantity(value) }} /><span>{service.unit}</span></label><button type="button" className="checkout-duration__stepper" aria-label="增加服务时长" onClick={() => setQuantity((value) => value + 1)}><span aria-hidden="true">+</span></button></div>{service.unit === '小时' && <div className="checkout-duration__shortcuts">{[3, 6, 12].map((value) => <button type="button" key={value} className={`client-choice-button${quantity === value ? ' is-active' : ''}`} aria-pressed={quantity === value} onClick={() => setQuantity(value)}>{value} 小时</button>)}</div>}</fieldset>
          <label className="checkout-tip"><span>加价 <small>选填</small></span><div><input aria-label="加价金额，金豆" aria-invalid={!validTip} type="number" min="10" max="1000000" step="1" inputMode="numeric" value={tipInput} onChange={(event) => setTipInput(event.target.value)} placeholder="加价范围10～100万" /><span>金豆 / 人</span></div>{!validTip && <small className="checkout-tip-error" role="alert">加价需为 10～1,000,000 的整数金豆。</small>}</label>
        </div>
        <label className="checkout-remark"><span>订单备注 <small>选填</small></span><textarea value={remark} maxLength={100} onChange={(event) => setRemark(event.target.value)} placeholder="告诉陪玩你的需求，最多100字" rows={3} /><small className="checkout-remark__count">{remark.length}/100</small></label>
      </section>
      <aside className="client-card checkout-summary-card">
        <h2>支付信息</h2>
        <fieldset className="checkout-payment-options"><legend>支付方式</legend>
          <label className={`checkout-payment-option${paymentMethod === 'wallet' ? ' is-active' : ''}`}><input type="radio" name="checkout-payment-source" aria-label="金豆钱包" checked={paymentMethod === 'wallet'} onChange={() => setPaymentMethod('wallet')} /><span><strong>金豆钱包</strong><small>{diamondBalance.toLocaleString()} 金豆</small></span></label>
          {paymentCards.map((card) => { const cardTotal = Math.round(serviceAmount * card.serviceDiscountRate) + tipAmount; const cardAmount = orderAmountAfterCoupon(cardTotal, selectedCoupon); const enough = card.balance >= cardAmount; return <label className={`checkout-payment-option${paymentMethod === card.id ? ' is-active' : ''}${enough ? '' : ' is-disabled'}`} key={card.id}><input type="radio" name="checkout-payment-source" aria-label={`尊享卡 ${card.name}，服务 ${Math.round(card.serviceDiscountRate * 100)} 折，余额 ${card.balance} 金豆${enough ? '' : '，余额不足'}`} checked={paymentMethod === card.id} disabled={!enough} onChange={() => setPaymentMethod(card.id)} /><span><strong>{card.name} · 服务 {Math.round(card.serviceDiscountRate * 100)} 折</strong><small>{card.balance.toLocaleString()} 金豆{enough ? '' : ' · 余额不足'}</small></span></label> })}
        </fieldset>
        <OrderCouponField coupons={orderCoupons} subtotal={beforeCoupon} selectedCoupon={selectedCoupon} onChange={setCouponId} />
        <div className="checkout-summary-line"><span>服务小计</span><strong>{serviceAmount.toLocaleString()} 金豆</strong></div>
        {selectedPaymentCard && discountRate < 1 && <div className="checkout-summary-line"><span>尊享卡优惠（{Math.round(discountRate * 100)} 折）</span><strong>−{(serviceAmount - discountedServiceAmount).toLocaleString()} 金豆</strong></div>}
        {selectedCoupon && <div className="checkout-summary-line"><span>优惠券减免</span><strong>−{(beforeCoupon - amount).toLocaleString()} 金豆</strong></div>}
        <div className="checkout-summary-line"><span>加价</span><strong>{tipAmount.toLocaleString()} 金豆</strong></div>
        <div className="checkout-summary-line checkout-summary-line--balance"><span>{selectedPaymentCard ? '尊享卡余额' : '金豆余额'}</span><strong>{selectedPaymentBalance.toLocaleString()} 金豆</strong></div>
        <div className="checkout-total"><span>应付金额</span><strong>{amount.toLocaleString()} <small>金豆</small></strong></div>
        {!service.canAcceptOrders ? <div className="checkout-insufficient" role="status"><strong>暂不可接单</strong><button type="button" className="client-button client-button--secondary" onClick={openServicePicker}>选择其他服务</button></div> : <button ref={payTrigger} type="button" className="client-button client-button--primary checkout-pay-button" disabled={!validTip || (selectedPaymentCard !== undefined && selectedPaymentBalance < amount)} onClick={beginPayment}><Coins size={16} />确认支付</button>}
      </aside>
    </div>
    {checkoutDialog === 'recharge' && !hideRechargePrompt && <ConfirmationDialog overlayId="checkout-recharge-confirmation" title="金豆余额不足" message={<>当前金豆余额不足，还差 <strong>{(amount - diamondBalance).toLocaleString()}</strong> 金豆，是否前去购买？</>} cancelLabel="稍后再说" confirmLabel="去购买" onCancel={dismissCheckout} onConfirm={() => { setCheckoutDialog(null); onOpenWallet() }} />}
    {checkoutDialog === 'payment' && <ConfirmationDialog overlayId="checkout-payment-confirmation" title="确认支付" message={<>应付金额 <strong>{amount.toLocaleString()}</strong> 金豆</>} cancelLabel="再想想" confirmLabel="确认支付" onCancel={dismissCheckout} onConfirm={() => { const id = onComplete(quantity, amount, remark, checkoutCompanions, tipAmount, selectedPaymentCard ? 'premium-card' : 'wallet', selectedPaymentCard?.id, selectedCoupon?.id); if (id && selectedCoupon) onUseCoupon(selectedCoupon.id); setCompletedOrderId(id); setCheckoutDialog(null) }} />}
    {checkoutDialog === 'notice' && <NoticeDialog overlayId="checkout-order-notice" title="点单须知" onClose={dismissCheckout} confirmLabel="同意并继续" reminder={{ checked: skipNoticeForSession, onChange: setSkipNoticeForSession }} onConfirm={() => { if (skipNoticeForSession) { sessionStorage.setItem('checkout-order-notice-skipped', 'true'); setNoticeSkipped(true) } setCheckoutDialog('payment') }}>
          <div className="checkout-notice__tabs" role="tablist" aria-label="点单须知分类">
            <button type="button" role="tab" aria-selected={noticeTab === 'club'} className={noticeTab === 'club' ? 'is-active' : ''} onClick={() => setNoticeTab('club')}>俱乐部介绍</button>
            <button type="button" role="tab" aria-selected={noticeTab === 'service'} className={noticeTab === 'service' ? 'is-active' : ''} onClick={() => setNoticeTab('service')}>服务说明</button>
          </div>
          <div className="checkout-notice__content" role="tabpanel">
            <p>{noticeTab === 'club' ? '俱乐部介绍内容待补充。' : '服务项目与实际价格请以陪玩资料为准。'}</p>
            <div className="checkout-notice__placeholder" role="img" aria-label="内容图片占位"><span /><i /><b /></div>
          </div>
    </NoticeDialog>}
  </div>
}
