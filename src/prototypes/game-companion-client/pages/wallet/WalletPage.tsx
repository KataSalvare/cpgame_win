import { CurrencyInfoButton } from '../../components/CurrencyInfoButton'
import { GlassButton } from '@/themes/yellow-black-companion/components'
import { ArrowLeftRight, ArrowUpFromLine, Coins, CreditCard, Gift, History, Ticket, WalletCards } from 'lucide-react'
import { BalanceRefreshButton } from '../../components/BalanceRefreshButton'
import { type StateProps, AccountPageState } from '../../components/AccountPageState'

type WalletPageProps = StateProps & {
  diamondBalance: number
  beanBalance: number
  availableBeanBalance: number
  pendingBeanSettlementBalance: number
  availableCouponCount: number
  ownedPremiumCardCount: number
  onOpenRecharge: () => void
  onOpenDiamondDetails: () => void
  onOpenBeanDetails: () => void
  onWithdrawBeans: () => void
  onExchangeBeans: () => void
  onOpenCoupons: () => void
  onOpenPremiumCards: () => void
}

export function WalletPage({ pageState, onRetry, diamondBalance, beanBalance, availableBeanBalance, pendingBeanSettlementBalance, availableCouponCount, ownedPremiumCardCount, onOpenRecharge, onOpenDiamondDetails, onOpenBeanDetails, onWithdrawBeans, onExchangeBeans, onOpenCoupons, onOpenPremiumCards }: WalletPageProps) {
  if (pageState !== 'normal') return <div className="client-content account-page"><AccountPageState pageState={pageState} onRetry={onRetry} /></div>

  return <div className="client-content account-page wallet-page">
    <div className="wallet-card-grid">
      <WalletBalanceCard
        title="金豆钱包"
        amount={diamondBalance}
        unit="金豆"
        icon={<Coins size={20} />}
        onToggle={onOpenDiamondDetails}
        onRecharge={onOpenRecharge}
        actionLabel="查看明细"
      />
      <WalletBalanceCard
        title="糖豆钱包"
        amount={beanBalance}
        unit="糖豆"
        balanceBreakdown={{ available: availableBeanBalance, pending: pendingBeanSettlementBalance }}
        icon={<WalletCards size={20} />}
        onToggle={onOpenBeanDetails}
        onWithdraw={onWithdrawBeans}
        onExchange={onExchangeBeans}
        actionLabel="查看明细"
      />
      <WalletBalanceCard title="优惠券" amount={availableCouponCount} unit="张可用" icon={<Ticket size={20} />} onToggle={onOpenCoupons} actionLabel="查看优惠券" />
      <WalletBalanceCard title="我的尊享卡" amount={ownedPremiumCardCount} unit="张已拥有" icon={<Gift size={20} />} onToggle={onOpenPremiumCards} actionLabel="查看尊享卡" />
    </div>
  </div>
}

function WalletBalanceCard({ title, description, amount, unit, icon, onToggle, onRecharge, onWithdraw, onExchange, actionLabel = '收支明细', balanceBreakdown }: {
  title: string; description?: string; amount: number; unit: string; icon: React.ReactNode; expanded?: boolean; onToggle: () => void; onRecharge?: () => void; onWithdraw?: () => void; onExchange?: () => void; actionLabel?: string; balanceBreakdown?: { available: number; pending: number }
}) {
  return <section className="client-card wallet-balance-card">
    <div className="wallet-balance-card__heading"><span className="wallet-balance-card__icon">{icon}</span><div><h2>{title}{(title === '金豆钱包' || title === '糖豆钱包') && <CurrencyInfoButton currency={title === '金豆钱包' ? '金豆' : '糖豆'} />}</h2>{description && <p>{description}</p>}</div></div>
    <span className="client-eyebrow">{title === '优惠券' || title === '我的尊享卡' ? '当前数量' : '当前余额'}</span><div className="wallet-balance-card__amount-row"><strong className="wallet-balance-card__amount">{amount.toLocaleString()} <small>{unit}</small></strong>{title === '金豆钱包' || title === '糖豆钱包' ? <BalanceRefreshButton /> : null}</div>
    {balanceBreakdown && <div className="wallet-balance-card__breakdown"><span>可提现 <strong>{balanceBreakdown.available.toLocaleString()}</strong></span><span>待结算 <strong>{balanceBreakdown.pending.toLocaleString()}</strong></span></div>}
    <div className="wallet-balance-card__actions">{onRecharge && <GlassButton variant="primary" onClick={onRecharge}><CreditCard size={15} />购买</GlassButton>}{onWithdraw && <GlassButton variant="primary" onClick={onWithdraw}><ArrowUpFromLine size={15} />提现</GlassButton>}{onExchange && <GlassButton onClick={onExchange}><ArrowLeftRight size={15} />兑换</GlassButton>}<GlassButton variant="secondary" onClick={onToggle}>{(onRecharge || onWithdraw || onExchange) && <History size={15} />}{actionLabel}</GlassButton></div>
  </section>
}
