import { FeedbackToast } from '../../components/FeedbackToast'
import { useState } from 'react'
import { ArrowLeft, Info, Coins, Gift, X } from 'lucide-react'
import type { Club } from '../../data/mockData'
import { clubs as allClubs } from '../../data/mockData'
import { premiumCards, type PremiumCard } from '../../data/storeMockData'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { type StateProps, StorePageState } from './StorePageState'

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
  const [infoCard, setInfoCard] = useState<PremiumCard | null>(null)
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
  if (pageState !== 'normal') return <div className="client-content account-page"><StorePageState pageState={pageState} onRetry={onRetry} /></div>

  return <div className="client-content account-page store-page">
    <button type="button" className="client-back-link" onClick={onBack}><ArrowLeft size={15} />{ownedOnly ? '返回钱包' : '返回俱乐部详情'}</button>
    {visibleCards.length ? <div className="premium-card-groups">
      {cardGroups.filter((group) => group.cards.length > 0).map((group) => <section className="premium-card-group" key={group.title}>
        {group.title && <h2 className="premium-card-group__title">{group.title}</h2>}
        <div className="premium-card-grid">
          {group.cards.map((card) => {
            const owned = ownedIds.includes(card.id)
            const clubForCard: Club | undefined = allClubs.find((item) => item.id === card.clubId)
            return <article className="client-card premium-card" data-card-id={card.id} key={card.id}>
              <div className="premium-card__cover">
                <div className="premium-card__heading">
                  <h2>
                    {card.name}
                    <button type="button" className="premium-card__info"
                      aria-label={`${card.name}说明`} data-overlay-trigger={`${card.id}-info`} onClick={() => setInfoCard(card)}>
                      <Info size={16} strokeWidth={1.7} aria-hidden="true" />
                      说明
                    </button>
                  </h2>
                  <p className="premium-card__discount">下单享受9.5折优惠</p>
                  <span className="premium-card__club">{clubForCard?.name ?? club.name}</span>
                </div>
              </div>
              <div className="premium-card__footer">
                {!ownedOnly && !owned && <div className="premium-card__price"><span>购买价格</span><strong>{card.price.toLocaleString()} <small>金豆</small></strong></div>}
                {owned && <div className="premium-card__balance"><span>卡内余额</span><strong>{(cardBalances[card.id] ?? 0).toLocaleString()} 金豆</strong></div>}
                <div className="premium-card__actions">
                  {owned ? <>
                    <button type="button" className="client-button client-button--secondary" onClick={() => onOpenDetails(card.id)}>查看明细</button>
                    <button type="button" className="client-button client-button--primary" onClick={() => {
                      setFeedback(null)
                      setTopUpDialog(card)
                      setTopUpAmount(String(card.minimumRechargeAmount))
                      setTopUpInsufficient(false)
                      setTopUpAgreementAccepted(true)
                    }}><Coins size={15} />续充</button>
                  </> : <button type="button" className="client-button client-button--primary" onClick={() => {
                    setPurchaseAgreementAccepted(true)
                    setPurchaseDialog(card)
                  }}>购买尊享卡</button>}
                </div>
              </div>
              {feedback?.cardId === card.id && <FeedbackToast message={feedback.message} onDismiss={() => setFeedback(null)} />}
            </article>
          })}
        </div>
      </section>)}
    </div> : <div className="client-card account-empty-inline premium-empty"><Gift size={22} /><strong>{ownedOnly ? '还没有已购尊享卡' : '该俱乐部暂无尊享卡'}</strong></div>}
    {infoCard && <ConfirmationDialog
      overlayId={`${infoCard.id}-info`}
      title={`${infoCard.name}说明`}
      message={`此卡可用于支付所属俱乐部的订单。卡片权益包括${infoCard.benefits.join('、')}。加价部分按原价支付。每次最低续充 ${infoCard.minimumRechargeAmount.toLocaleString()} 金豆。`}
      confirmLabel="知道了"
      onConfirm={() => setInfoCard(null)}
    />}
    {purchaseDialog && balance < purchaseDialog.price && <ConfirmationDialog overlayId="premium-card-purchase-insufficient-confirm" title="金豆余额不足" message={<>当前金豆余额不足，还差 <strong>{(purchaseDialog.price - balance).toLocaleString()}</strong> 金豆，是否前去购买？</>} cancelLabel="稍后再说" confirmLabel="去购买" onCancel={() => setPurchaseDialog(null)} onConfirm={onRecharge} />}
    {purchaseDialog && balance >= purchaseDialog.price && <ConfirmationDialog overlayId="premium-card-purchase-confirm" title="确认购买尊享卡" message={<>本单将使用<strong>金豆钱包</strong>支付，支付金额<strong>{purchaseDialog.price.toLocaleString()}</strong>金豆</>} confirmDisabled={!purchaseAgreementAccepted} confirmLabel="确认购买" onCancel={() => setPurchaseDialog(null)} onConfirm={() => { const card = purchaseDialog; const result = onPurchase(card.id); setPurchaseDialog(null); setFeedback({ cardId: card.id, message: result ? `已购买「${card.name}」，仅更新本地演示数据。` : '金豆余额不足，请重新确认。' }) }}><label className="transaction-agreement"><input type="checkbox" checked={purchaseAgreementAccepted} onChange={(event) => setPurchaseAgreementAccepted(event.target.checked)} /><span>我已阅读并同意《尊享卡服务协议》</span></label></ConfirmationDialog>}
    {topUpDialog && topUpInsufficient && <ConfirmationDialog overlayId="premium-card-top-up-insufficient-confirm" title="金豆余额不足" message={<>当前金豆余额不足，还差 <strong>{(parsedTopUpAmount - balance).toLocaleString()}</strong> 金豆，是否前去购买？</>} cancelLabel="稍后再说" confirmLabel="去购买" onCancel={() => setTopUpDialog(null)} onConfirm={onRecharge} />}
    {topUpDialog && !topUpInsufficient && <div className="store-overlay" data-overlay="premium-card-top-up" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setTopUpDialog(null) }}><section className="store-benefit-dialog premium-topup-dialog" role="dialog" aria-modal="true" aria-labelledby="premium-topup-title"><header><div><h2 id="premium-topup-title">尊享卡续充</h2></div><button type="button" className="client-icon-button" aria-label="关闭续充弹窗" onClick={() => setTopUpDialog(null)}><X size={17} /></button></header><div className="premium-topup-summary"><span>卡内余额</span><strong>{(cardBalances[topUpDialog.id] ?? 0).toLocaleString()} 金豆</strong><span>金豆钱包余额</span><strong>{balance.toLocaleString()} 金豆</strong></div><label className="premium-topup-field">续充金额（金豆）<input type="number" min={topUpDialog.minimumRechargeAmount} step="1" value={topUpAmount} onChange={(event) => setTopUpAmount(event.target.value)} aria-describedby="premium-topup-minimum" /></label><p id="premium-topup-minimum" className="premium-topup-hint">最低续充 {topUpDialog.minimumRechargeAmount.toLocaleString()} 金豆</p>{parsedTopUpAmount > 0 && parsedTopUpAmount < topUpDialog.minimumRechargeAmount && <p className="premium-topup-error" role="alert">续充金额不能低于最低金额。</p>}{!Number.isInteger(parsedTopUpAmount) && parsedTopUpAmount > 0 && <p className="premium-topup-error" role="alert">请输入整数金豆数量。</p>}<label className="transaction-agreement"><input type="checkbox" checked={topUpAgreementAccepted} onChange={(event) => setTopUpAgreementAccepted(event.target.checked)} /><span>我已阅读并同意《尊享卡服务协议》</span></label><footer><button type="button" className="client-button client-button--secondary" onClick={() => setTopUpDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" disabled={!validTopUpAmount || !topUpAgreementAccepted} onClick={() => { if (parsedTopUpAmount > balance) { setTopUpInsufficient(true); return } const card = topUpDialog; const success = onTopUp(card.id, parsedTopUpAmount); if (success) { setTopUpDialog(null); onNotify(`已为「${card.name}」续充 ${parsedTopUpAmount.toLocaleString()} 金豆。`) } }}>确认续充</button></footer></section></div>}
  </div>
}
