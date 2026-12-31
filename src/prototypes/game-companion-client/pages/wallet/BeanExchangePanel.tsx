import { DialogIllustration } from '../../components/DialogIllustration'
import { useState } from 'react'
import { ArrowLeftRight, X } from 'lucide-react'
import { BalanceRefreshButton } from '../../components/BalanceRefreshButton'

export function BeanExchangePanel({ beanBalance, onExchange, onClose }: { beanBalance: number; onExchange: (amount: number) => boolean; onClose: () => void }) {
  const [amount, setAmount] = useState('')
  const [exchangedAmount, setExchangedAmount] = useState<number | null>(null)
  const parsedAmount = Number(amount)
  const validAmount = Number.isInteger(parsedAmount) && parsedAmount > 0 && parsedAmount <= beanBalance

  return <div className="store-overlay bean-exchange-overlay" data-overlay="bean-exchange-modal" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}><section className={`store-benefit-dialog bean-exchange-dialog${exchangedAmount !== null ? ' transaction-result-dialog' : ''}`} role="dialog" aria-modal="true" aria-labelledby="bean-exchange-title">
    <header><div><h2 id="bean-exchange-title">{exchangedAmount === null ? '兑换金豆' : '兑换完成'}</h2></div><button type="button" className="client-icon-button" aria-label="关闭兑换弹窗" onClick={onClose}><X size={17} /></button></header>
    {exchangedAmount === null ? <>
      <section className="client-card bean-exchange-balance"><div className="bean-balance-heading"><span className="client-eyebrow">可提现糖豆</span><BalanceRefreshButton /></div><strong>{beanBalance.toLocaleString()} <small>糖豆</small></strong></section>
      <section className="bean-exchange-converter" aria-label="糖豆兑换金豆">
        <div className="bean-exchange-converter__heading"><h3>兑换金豆</h3><span>1 糖豆 = 1 金豆</span></div>
        <label className="bean-exchange-converter__row bean-exchange-converter__input"><span>兑换糖豆数</span><input aria-label="兑换糖豆数" inputMode="numeric" type="number" min="1" max={beanBalance} step="1" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="请输入糖豆数" /><small>糖豆</small></label>
        <span className="bean-exchange-converter__icon" aria-hidden="true"><ArrowLeftRight size={16} /></span>
        <div className="bean-exchange-converter__row bean-exchange-converter__output" aria-live="polite"><span>兑换金豆数</span><strong>{parsedAmount > 0 && Number.isFinite(parsedAmount) ? parsedAmount.toLocaleString() : '0'} <small>金豆</small></strong></div>
      </section>
      <section className="client-card bean-exchange-notes"><h3>兑换说明</h3><p>xxxx</p><p>xxxx</p><p>xxxx</p></section>
      <footer><button type="button" className="client-button client-button--primary" disabled={!validAmount} onClick={() => { if (onExchange(parsedAmount)) setExchangedAmount(parsedAmount) }}>确认兑换</button></footer>
    </> : <>
      <div className="bean-exchange-result"><DialogIllustration kind="exchange" /><h3>兑换完成</h3><strong>{exchangedAmount.toLocaleString()} <small>糖豆</small></strong><span>已兑换为 {exchangedAmount.toLocaleString()} 金豆</span></div>
      <footer><button type="button" className="client-button client-button--primary" onClick={onClose}>完成</button></footer>
    </>}
  </section></div>
}
