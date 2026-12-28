import { availableOrderCoupons, orderAmountAfterCoupon } from '../orderPricing'
import { RechargeCouponSelect } from '../components/RechargeCouponSelect'
import type { RechargeCoupon } from '../data/storeMockData'
import { CurrencyInfoButton } from '../components/CurrencyInfoButton'
import { OrderServiceRecords } from '../components/OrderServiceRecords'
import { FeedbackToast } from '../components/FeedbackToast'
import { TableActionLabel } from '../components/TableActionLabel'
import alipayIcon from '../assets/payment/alipay.svg'
import { DialogIllustration } from '../components/DialogIllustration'
import { GlassButton } from '@/themes/yellow-black-companion/components'
import { NoticeDialog } from '@/themes/grayscale-prototype/components/NoticeDialog'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { GenderAgeBadge } from '../components/GenderAgeBadge'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowLeftRight, ArrowUpFromLine, ChevronDown, ChevronRight, Clock3, Coins, Copy, CreditCard, Gift, History, ImagePlus, MessageCircle, Search, Star, Ticket, WalletCards, X, Plus, BadgeCheck, Trash2 } from 'lucide-react'
import { BalanceRefreshButton } from '../components/BalanceRefreshButton'
import { AvatarMark } from '../components/AvatarMark'
import { UserNameWithLevel } from '../components/UserNameWithLevel'
import { OrderNumberCopy } from '../components/OrderNumberCopy'
import { OrderAfterSalesRecords } from '../components/OrderAfterSalesRecords'
import { CopyableProfileId } from '../components/CopyableProfileId'
import { PageStatePanel } from '../components/PageStatePanel'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { WorkbenchOrdersPanel } from '../components/WorkbenchOrdersPanel'
import { ExamOrderPayButton, ExamSubmissionDialog, ExamSubmissionViewDialog } from '../components/ExamOrderDetailPanel'
import { mockBeanWithdrawalRecords, type ClientOrder, type OrderStatus, type PendingBeanSettlementEntry, type WalletTransaction } from '../data/accountMockData'
import type { ExamOrder, ExamOrderStatus, ExamSubmission } from '../data/examOrderMockData'
import { premiumCards } from '../data/storeMockData'
import type { WorkbenchLogic } from '../hooks/useWorkbenchLogic'
import { clubs, companions, games, type Companion, type Service } from '../data/mockData'

export { PersonalCenterPage } from './PersonalCenterPage'

type PageState = 'normal' | 'loading' | 'empty' | 'error'
type StateProps = { pageState: PageState; onRetry: () => void }

function PageState({ pageState, onRetry }: StateProps) {
  if (pageState === 'normal') return null
  return <PageStatePanel
    state={pageState}
    title={pageState === 'empty' ? '暂时没有内容' : '页面暂不可用'}
    description={pageState === 'error' ? '加载遇到问题，请重试。' : '当前没有可展示的内容。'}
    actionLabel={pageState === 'error' ? '重新加载' : '返回个人中心'}
    onAction={onRetry}
  />
}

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
  if (pageState !== 'normal') return <div className="client-content account-page"><PageState pageState={pageState} onRetry={onRetry} /></div>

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

type PayoutAccount = { id: string; type: '支付宝' | '银行卡'; holder: string; account: string; bankName?: string }
const mockVerifiedName = '林晚风'
const initialPayoutAccounts: PayoutAccount[] = [
  { id: 'alipay-001', type: '支付宝', holder: mockVerifiedName, account: 'wanfeng***@alipay.com' },
  { id: 'bank-001', type: '银行卡', holder: mockVerifiedName, account: '**** **** **** 3628', bankName: '招商银行' },
]

export function BeanWithdrawPanel({ balance, onWithdraw, onClose }: { balance: number; onWithdraw: (amount: number) => boolean; onClose: () => void }) {
  const [accounts, setAccounts] = useState(initialPayoutAccounts)
  const [accountToDelete, setAccountToDelete] = useState<PayoutAccount | null>(null)
  const [selectedId, setSelectedId] = useState(initialPayoutAccounts[0].id)
  const [amount, setAmount] = useState('')
  const [amountMode, setAmountMode] = useState<'beans' | 'rmb'>('beans')
  const [manageAccounts, setManageAccounts] = useState(false)
  const [view, setView] = useState<'withdraw' | 'accounts' | 'account-form' | 'result'>('withdraw')
  const [editingAccount, setEditingAccount] = useState<PayoutAccount | null>(null)
  const [formType, setFormType] = useState<PayoutAccount['type']>('支付宝')
  const [holder, setHolder] = useState(mockVerifiedName)
  const [accountValue, setAccountValue] = useState('')
  const [bankName, setBankName] = useState('')
  const [feedback, setFeedback] = useState('')
  const [agreementAccepted, setAgreementAccepted] = useState(true)
  const [result, setResult] = useState<{ amount: number; account: PayoutAccount; applicationNo: string } | null>(null)
  const parsedAmount = Number(amount)
  const withdrawBeans = amountMode === 'beans' ? parsedAmount : Math.round(parsedAmount * 10)
  const convertedRmb = amountMode === 'beans' ? parsedAmount / 10 : parsedAmount
  const maskedAccount = (account: PayoutAccount) => account.type === '支付宝' ? `${account.account.slice(0, 3)}****` : account.account
  const selectedAccount = accounts.find((account) => account.id === selectedId)

  const openAccountForm = (account?: PayoutAccount) => {
    if (!account && accounts.length >= 5) {
      setFeedback('最多只能绑定 5 个账户。')
      return
    }
    setEditingAccount(account ?? null)
    setFormType(account?.type ?? '支付宝')
    setHolder(mockVerifiedName)
    setAccountValue('')
    setBankName(account?.bankName ?? '')
    setView('account-form')
  }
  const saveAccount = () => {
    if (!holder.trim() || !accountValue.trim() || (formType === '银行卡' && !bankName.trim())) return
    if (!editingAccount && accounts.length >= 5) {
      setFeedback('最多只能绑定 5 个账户。')
      setView('accounts')
      return
    }
    const saved: PayoutAccount = { id: editingAccount?.id ?? `${formType}-${Date.now()}`, type: formType, holder: holder.trim(), account: accountValue.trim(), ...(formType === '银行卡' ? { bankName: bankName.trim() } : {}) }
    setAccounts((current) => editingAccount ? current.map((item) => item.id === editingAccount.id ? saved : item) : [...current, saved])
    if (!editingAccount) setSelectedId(saved.id)
    setEditingAccount(null)
    setView('accounts')
    setFeedback(editingAccount ? '账户信息已更新。' : '新账户已绑定。')
  }
  const deleteAccount = (account: PayoutAccount) => {
    const remaining = accounts.filter((item) => item.id !== account.id)
    setAccounts(remaining)
    if (selectedId === account.id) setSelectedId(remaining[0]?.id ?? '')
    setFeedback('账户已删除。')
  }

  const activeView = view === 'withdraw' && manageAccounts ? 'accounts' : view
  const closeForm = () => { setEditingAccount(null); setView('accounts') }

  return <div className="store-overlay bean-withdraw-overlay" data-overlay="bean-withdraw-modal" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}><section className={`store-benefit-dialog bean-withdraw-dialog${activeView === 'result' ? ' transaction-result-dialog' : ''}`} role="dialog" aria-modal="true" aria-labelledby="bean-withdraw-title">
    <header><div><h2 id="bean-withdraw-title">{activeView === 'withdraw' ? '提现糖豆' : activeView === 'accounts' ? '提现账户管理' : activeView === 'account-form' ? (editingAccount ? '换绑提现账户' : '绑定提现账户') : '提现结果'}{activeView === 'withdraw' && <CurrencyInfoButton currency="糖豆" />}</h2></div><button type="button" className="client-icon-button" aria-label="关闭提现弹窗" onClick={onClose}><X size={17} /></button></header>
    {activeView === 'accounts' ? <>
      <div className="client-section-heading bean-withdraw-panel__subheading"><div><h2>已绑定账户</h2></div><GlassButton variant="primary" disabled={accounts.length >= 5} title={accounts.length >= 5 ? '最多只能绑定 5 个账户' : undefined} onClick={() => openAccountForm()}><Plus size={15} />绑定账户</GlassButton></div>
      <div className="bean-payout-list">{accounts.map((account) => <article className={`client-card bean-payout-card${selectedId === account.id ? ' is-selected' : ''}`} key={account.id}><span className="bean-payout-card__icon">{account.type === '银行卡' ? <CreditCard size={20} /> : <img src={alipayIcon} alt="" />}</span><button type="button" className="bean-payout-card__select" aria-pressed={selectedId === account.id} aria-label={`选择${account.type} ${maskedAccount(account)}`} onClick={() => { setSelectedId(account.id); setManageAccounts(false); setView('withdraw'); setFeedback('') }}><span className="bean-payout-card__details"><strong>{account.type}{account.bankName ? ` · ${account.bankName}` : ''}</strong><span>{maskedAccount(account)}</span></span></button><button type="button" className="client-icon-button bean-payout-card__delete" aria-label={`删除${account.type} ${maskedAccount(account)}`} onClick={() => setAccountToDelete(account)}><Trash2 size={16} /></button></article>)}</div>
      <footer><button type="button" className="client-button client-button--secondary" onClick={() => { setManageAccounts(false); setView('withdraw') }}>返回提现</button></footer>
    </> : activeView === 'account-form' ? <>
      <div className="bean-account-type" role="group" aria-label="提现账户类型">{(['支付宝', '银行卡'] as const).map((type) => <button type="button" className={`orders-filter-chip${formType === type ? ' is-active' : ''}`} aria-pressed={formType === type} key={type} onClick={() => setFormType(type)}>{type}</button>)}</div><div className="bean-account-name-row"><label className="bean-account-field"><span>账户姓名</span><input value={holder} disabled aria-label={`账户姓名，实名：${mockVerifiedName}`} /></label><span className="bean-realname-status"><BadgeCheck size={14} />已实名</span></div>{formType === '银行卡' && <label className="bean-account-field"><span>开户银行</span><input value={bankName} onChange={(event) => setBankName(event.target.value)} placeholder="请输入银行名称" /></label>}<label className="bean-account-field"><span>{formType === '支付宝' ? '支付宝账号' : '银行卡号'}</span><input value={accountValue} onChange={(event) => setAccountValue(event.target.value)} placeholder={formType === '支付宝' ? `请输入${editingAccount ? '新的' : ''}手机号或支付宝账号` : `请输入${editingAccount ? '新的' : ''}银行卡号`} /></label><footer><button type="button" className="client-button client-button--secondary" onClick={closeForm}>取消</button><button type="button" className="client-button client-button--primary" disabled={!accountValue.trim() || (formType === '银行卡' && !bankName.trim())} onClick={saveAccount}>保存账户</button></footer>
    </> : activeView === 'result' && result ? <>
      <div className="bean-withdraw-result"><DialogIllustration kind="withdrawal" /><h3>提现成功，等待财务打款</h3><strong className="bean-withdraw-result__amount">{result.amount.toLocaleString()} <small>糖豆</small></strong><dl><div><dt>收款方式</dt><dd>{result.account.type}{result.account.bankName ? ` · ${result.account.bankName}` : ''}</dd></div><div><dt>收款账户</dt><dd>{maskedAccount(result.account)}</dd></div><div><dt>申请编号</dt><dd>{result.applicationNo}</dd></div></dl></div><footer><button type="button" className="client-button client-button--primary" onClick={onClose}>完成</button></footer>
    </> : <>
      <section className="client-card bean-withdraw-balance"><div className="bean-balance-heading"><span className="client-eyebrow">可提现糖豆</span><BalanceRefreshButton /></div><strong>{balance.toLocaleString()} <small>糖豆</small><em>= ¥ {(balance / 10).toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</em></strong></section>
      <section className="client-card bean-withdraw-form">
        <div className="client-section-heading"><h2>收款账户</h2></div>
        <div className="bean-payout-choice is-active"><span className="bean-payout-card__icon">{selectedAccount?.type === '银行卡' ? <CreditCard size={20} /> : selectedAccount ? <img src={alipayIcon} alt="" /> : <WalletCards size={20} />}</span><span className="bean-payout-choice__details">{selectedAccount ? <><strong>{selectedAccount.type}{selectedAccount.bankName ? ` · ${selectedAccount.bankName}` : ''}</strong><small>{maskedAccount(selectedAccount)}</small></> : <><strong>还没有提现账户</strong><small>请先绑定支付宝或银行卡。</small></>}</span><button type="button" className="client-text-button" onClick={() => { setManageAccounts(true); setView('accounts'); setFeedback('') }}>{selectedAccount ? '更换' : '绑定'} <ChevronRight size={15} /></button></div>
        <div className="bean-withdraw-amount"><div className="bean-withdraw-amount__heading"><label htmlFor="bean-withdraw-amount">提现{amountMode === 'beans' ? '糖豆数' : '金额（元）'}</label><span className="bean-withdraw-amount__conversion">{amount ? `¥ ${convertedRmb.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} = ${withdrawBeans.toLocaleString()} 糖豆` : '1 元 = 10 糖豆'}</span><div role="group" aria-label="提现金额单位"><button type="button" className={amountMode === 'beans' ? 'is-active' : ''} onClick={() => { setAmount(amount ? String(Math.round(Number(amountMode === 'rmb' ? Number(amount) * 10 : Number(amount)))) : ''); setAmountMode('beans') }}>糖豆</button><button type="button" className={amountMode === 'rmb' ? 'is-active' : ''} onClick={() => { setAmount(amount ? (amountMode === 'beans' ? (Number(amount) / 10).toFixed(1) : amount) : ''); setAmountMode('rmb') }}>人民币</button></div></div><div><input id="bean-withdraw-amount" inputMode="decimal" type="number" min="0.1" step={amountMode === 'beans' ? '1' : '0.1'} value={amount} onChange={(event) => { setAmount(event.target.value); setFeedback('') }} placeholder={amountMode === 'beans' ? '请输入糖豆数' : '请输入人民币金额'} /><button type="button" className="client-text-button" onClick={() => setAmount(amountMode === 'beans' ? String(balance) : (balance / 10).toFixed(1))}>全部提现</button></div></div>
        <div className="bean-withdraw-notes" aria-label="提现说明">{['提现说明：', 'xxxx', 'xxxx', 'xxxx'].map((line, index) => <p key={index}>{line}</p>)}</div>
        <label className="transaction-agreement"><input type="checkbox" checked={agreementAccepted} onChange={(event) => setAgreementAccepted(event.target.checked)} /><span>我已阅读并同意《提现协议》</span></label>
        <button type="button" className="client-button client-button--primary bean-withdraw-submit" disabled={!agreementAccepted || !selectedAccount || !Number.isInteger(withdrawBeans) || withdrawBeans <= 0 || withdrawBeans > balance} onClick={() => { if (agreementAccepted && selectedAccount && onWithdraw(withdrawBeans)) { setResult({ amount: withdrawBeans, account: selectedAccount, applicationNo: `WD${Date.now().toString().slice(-10)}` }); setAmount(''); setView('result') } else setFeedback('请检查提现金额后重试。') }}>提交提现申请</button>
      </section>
    </>}
    {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
  </section>{accountToDelete && <ConfirmationDialog overlayId="bean-withdraw-delete-account" title="删除账户" message="确认删除该账户吗？" confirmLabel="确认删除" onCancel={() => setAccountToDelete(null)} onConfirm={() => { deleteAccount(accountToDelete); setAccountToDelete(null) }} />}</div>
}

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

export function WalletLedgerPanel({ entries, pendingEntries }: { entries: readonly WalletTransaction[]; pendingEntries?: readonly PendingBeanSettlementEntry[] }) {
  const [filter, setFilter] = useState<'全部' | '收入' | '支出'>('全部')
  const [activeTab, setActiveTab] = useState<'available' | 'pending' | 'withdrawals'>('available')
  const filteredEntries = entries.filter((entry) => filter === '全部' || (filter === '收入' ? entry.amount > 0 : entry.amount < 0))
  const hasPendingTab = pendingEntries !== undefined
  return <div className="client-content account-page wallet-ledger-panel">
    {hasPendingTab && <CategoryTabs className="wallet-ledger-category-tabs" label="糖豆明细类型" items={[{ id: 'available', label: '可提现糖豆' }, { id: 'pending', label: '待结算糖豆' }, { id: 'withdrawals', label: '提现记录' }]} value={activeTab} onChange={setActiveTab} />}
    {activeTab === 'available' ? <><CategoryTabs variant="filter" className="wallet-ledger-category-tabs wallet-ledger-filter-tabs" label="收支类型筛选" items={(['全部', '收入', '支出'] as const).map(item => ({ id: item, label: item }))} value={filter} onChange={setFilter} />{filteredEntries.length ? <TransactionList entries={filteredEntries} showSettlement={hasPendingTab} /> : <div className="account-empty-inline"><History size={22} /><strong>{entries.length ? `暂无${filter}记录` : '暂无收支记录'}</strong></div>}</> : activeTab === 'pending' ? <PendingBeanSettlementList entries={pendingEntries ?? []} /> : <BeanWithdrawalList />}
  </div>
}

function BeanWithdrawalList() {
  return mockBeanWithdrawalRecords.length ? <div className="wallet-transaction-list">{mockBeanWithdrawalRecords.map((record) => <article className="wallet-transaction" key={record.applicationNo}>
    <header><span>{record.status}</span><strong>¥ {(record.amount / 10).toFixed(2)}</strong></header>
    <dl><div><dt>提现金额</dt><dd>{record.amount.toLocaleString()} 糖豆（¥ {(record.amount / 10).toFixed(2)}）</dd></div><div><dt>申请编号</dt><dd><WalletNumberCopy value={record.applicationNo} label="申请编号" /></dd></div><div><dt>提现时间</dt><dd>{record.time}</dd></div><div><dt>状态</dt><dd>{record.status}</dd></div><div><dt>提现账户</dt><dd>{record.account}</dd></div>{record.status === '驳回' && <div><dt>驳回原因</dt><dd>{record.rejectionReason ?? '—'}</dd></div>}</dl>
  </article>)}</div> : <div className="account-empty-inline"><History size={22} /><strong>暂无提现记录</strong></div>
}

function PendingBeanSettlementList({ entries }: { entries: readonly PendingBeanSettlementEntry[] }) {
  return entries.length ? <div className="wallet-transaction-list pending-bean-settlement-list">{entries.map((entry) => <article className="wallet-transaction" key={entry.id}>
    <header><span>{entry.type}</span></header>
    <dl><div><dt>订单号</dt><dd><WalletNumberCopy value={entry.orderId} label="订单号" /></dd></div><div><dt>待结算金额</dt><dd>{entry.amount.toLocaleString()} 糖豆</dd></div><div><dt>创建时间</dt><dd>{entry.createdAt}</dd></div><div><dt>预期分账时间</dt><dd>{entry.expectedSettlementAt}</dd></div></dl>
  </article>)}</div> : <div className="account-empty-inline"><History size={22} /><strong>暂无待结算记录</strong></div>
}

type OrdersPageProps = StateProps & {
  initialTab?: '我的下单' | '我的接单' | '考生订单' | '考官订单'
  onTabChange: (tab: '我的下单' | '我的接单' | '考生订单' | '考官订单') => void
  orders: ClientOrder[]
  coupons: RechargeCoupon[]
  selectedOrderId: string | null
  diamondBalance: number
  onSelectOrder: (orderId: string | null) => void
  onReorder: (order: ClientOrder) => void
  onUpdateStatus: (orderId: string, status: OrderStatus) => void
  onPayPendingOrder: (orderId: string) => boolean
  onRequestEarlyEnd: (orderId: string, completedQuantity?: number) => void
  onRenewOrder: (orderId: string, quantity: number, couponId?: string) => boolean
  onOpenRecharge: () => void
  onOpenSupport: () => void
  onSaveReview: (orderId: string, review: ClientOrder['review'] | null) => void
  workbench: WorkbenchLogic
  examCandidateOrders: ExamOrder[]
  examProctorOrders: ExamOrder[]
  selectedExamOrderId: string | null
  onSelectExamOrder: (order: ExamOrder | null, role: '考生订单' | '考官订单' | null) => void
  onCancelExamOrder: (orderId: string) => void
  onSubmitExamMaterials: (orderId: string, submission: ExamSubmission) => void
  onPayExamOrder: (order: ExamOrder) => void
}
const orderStatuses: OrderStatus[] = ['待接单', '待服务', '服务中', '已暂停', '待用户确认', '已完成', '已取消']

export function OrdersPage({ pageState, onRetry, initialTab: tab = '我的下单', onTabChange, orders, selectedOrderId, diamondBalance, coupons, onSelectOrder, onReorder, onUpdateStatus, onPayPendingOrder, onRequestEarlyEnd, onRenewOrder, onOpenRecharge, onOpenSupport, onSaveReview, workbench, examCandidateOrders, examProctorOrders, selectedExamOrderId, onSelectExamOrder, onCancelExamOrder, onSubmitExamMaterials, onPayExamOrder }: OrdersPageProps) {
  const [filter, setFilter] = useState<'全部' | OrderStatus>('全部')
  const [searchByTab, setSearchByTab] = useState<Record<'我的下单' | '考生订单' | '考官订单', string>>({ 我的下单: '', 考生订单: '', 考官订单: '' })
  const [workbenchFilter, setWorkbenchFilter] = useState('全部')
  const [workbenchSearch, setWorkbenchSearch] = useState('')
  const [examFilters, setExamFilters] = useState<Record<'考生订单' | '考官订单', '全部' | ExamOrderStatus>>({ 考生订单: '全部', 考官订单: '全部' })
  const [examCancelOrder, setExamCancelOrder] = useState<ExamOrder | null>(null)
  const [examSubmissionOrder, setExamSubmissionOrder] = useState<ExamOrder | null>(null)
  const [examMaterialsOrder, setExamMaterialsOrder] = useState<ExamOrder | null>(null)
  const orderQuery = searchByTab['我的下单'].trim().toLocaleLowerCase()
  const filteredOrders = useMemo(() => orders.filter(order => (filter === '全部' || order.status === filter) && (!orderQuery || [order.id, order.companionName, order.companionId].some(value => value.toLocaleLowerCase().includes(orderQuery)))), [filter, orderQuery, orders])
  if (pageState !== 'normal') return <div className="client-content account-page"><PageState pageState={pageState} onRetry={onRetry} /></div>

  const examOrders = tab === '考生订单' ? examCandidateOrders : examProctorOrders
  const examStatuses: ExamOrderStatus[] = tab === '考生订单' ? ['待支付', '待考核', '审核中', '已通过', '未通过', '已取消'] : ['待考核', '审核中', '已通过', '未通过']
  const currentExamFilter = tab === '考生订单' || tab === '考官订单' ? examFilters[tab] : '全部'
  const examQuery = (tab === '考生订单' || tab === '考官订单' ? searchByTab[tab] : '').trim().toLocaleLowerCase()
  const filteredExamOrders = examOrders.filter(order => (currentExamFilter === '全部' || order.status === currentExamFilter) && (!examQuery || [order.id, order.person, order.personId].some(value => value.toLocaleLowerCase().includes(examQuery))))
  const renderOrderSearch = (activeTab: '我的下单' | '考生订单' | '考官订单') => <label className="orders-search"><Search size={16} aria-hidden="true" /><span className="sr-only">搜索订单号、用户名称或 ID</span><input type="search" value={searchByTab[activeTab]} onChange={event => setSearchByTab(current => ({ ...current, [activeTab]: event.target.value }))} placeholder="搜索订单号、用户名称或 ID" /></label>
  const renderExamOrders = (items: ExamOrder[]) => items.length ? <div className="orders-list exam-orders-list" role="group" aria-label={`${tab}列表`}>
    <div className="order-list-header"><span>订单号</span><span>{tab === '考生订单' ? '考官' : '考生'}信息</span><span>考试信息</span><span>价格</span><span>状态</span><span>操作</span></div>
    {items.map(order => <ExamOrderRow key={order.id} order={order} role={tab as '考生订单' | '考官订单'} selected={selectedExamOrderId === order.id} onSelect={() => onSelectExamOrder(order, tab as '考生订单' | '考官订单')} onPay={() => onPayExamOrder(order)} onCancel={() => setExamCancelOrder(order)} onSubmit={() => setExamSubmissionOrder(order)} onViewMaterials={() => setExamMaterialsOrder(order)} />)}
  </div> : <div className="account-empty-inline"><History size={22} /><strong>没有符合条件的订单</strong></div>

  return <>
  <div className="client-content account-page orders-page">
    <CategoryTabs className="orders-role-tabs" label="订单类型" items={(['我的下单', '我的接单', '考生订单', '考官订单'] as const).map(item => ({ id: item, label: item }))} value={tab} onChange={(item) => { onTabChange(item); onSelectOrder(null); workbench.setSelectedOrderId(null); onSelectExamOrder(null, null) }} />
    {tab === '我的接单' ? <WorkbenchOrdersPanel logic={workbench} onSelectOrder={orderId => { workbench.setSelectedOrderId(orderId); window.location.hash = `page=orders&detail=receiving&order=${encodeURIComponent(orderId)}` }} filter={workbenchFilter} onFilterChange={value => { setWorkbenchFilter(value); workbench.setSelectedOrderId(null) }} query={workbenchSearch} onQueryChange={setWorkbenchSearch} label="接单" /> : tab === '考生订单' || tab === '考官订单' ? <section className="client-card orders-list-card exam-orders-card">
      <div className="orders-filter-toolbar">
      <div className="orders-filter-bar" role="group" aria-label={`按${tab}状态筛选`}>{(['全部', ...examStatuses] as Array<'全部' | ExamOrderStatus>).map(status => <button type="button" key={status} className={`orders-filter-chip${currentExamFilter === status ? ' is-active' : ''}`} aria-pressed={currentExamFilter === status} onClick={() => setExamFilters(current => ({ ...current, [tab]: status }))}>{status}</button>)}</div>
      {renderOrderSearch(tab)}
      </div>
      {renderExamOrders(filteredExamOrders)}
    </section> : <section className="client-card orders-list-card">
      <div className="orders-filter-toolbar">
      <div className="orders-filter-bar" role="group" aria-label="按订单状态筛选">
        {(['全部', ...orderStatuses] as Array<'全部' | OrderStatus>).map((status) => <button type="button" key={status} className={`orders-filter-chip${filter === status ? ' is-active' : ''}`} aria-pressed={filter === status} onClick={() => { setFilter(status); onSelectOrder(null) }}>{status === '待用户确认' ? '待确认' : status}</button>)}
      </div>
      {renderOrderSearch('我的下单')}
      </div>
      {filteredOrders.length === 0 ? <div className="account-empty-inline"><History size={22} /><strong>没有符合条件的订单</strong><button type="button" className="client-button client-button--secondary" onClick={() => { setFilter('全部'); setSearchByTab(current => ({ ...current, 我的下单: '' })); onSelectOrder(null) }}>查看全部订单</button></div> : <div className="orders-list" role="group" aria-label="订单列表">
        <div className="order-list-header"><span>订单号</span><span>陪玩信息</span><span>服务信息</span><span>时长</span><span className="order-price-columns"><span>单价</span><span>实付</span></span><span className="order-header-grayscale">状态 / 快捷操作</span><span className="order-header-high-fidelity">状态</span><span className="order-header-high-fidelity">操作</span></div>
        {filteredOrders.map((order) => <OrderCard order={order} key={order.id} selected={selectedOrderId === order.id} diamondBalance={diamondBalance} coupons={coupons} onSelect={() => onSelectOrder(order.id)} onReorder={() => onReorder(order)} onUpdateStatus={onUpdateStatus} onPayPendingOrder={onPayPendingOrder} onRequestEarlyEnd={onRequestEarlyEnd} onRenewOrder={onRenewOrder} onOpenRecharge={onOpenRecharge} onOpenSupport={onOpenSupport} onSaveReview={onSaveReview} />)}
      </div>}
    </section>
    }
  </div>
  {examCancelOrder && <ConfirmationDialog overlayId="exam-order-list-cancel-confirm" illustrationKind="cancelOrder" title="取消考核订单" message="确认取消这笔考核订单吗？取消后订单将关闭。" cancelLabel="返回" confirmLabel="确认取消" onCancel={() => setExamCancelOrder(null)} onConfirm={() => { onCancelExamOrder(examCancelOrder.id); setExamCancelOrder(null) }} />}
  {examSubmissionOrder && <ExamSubmissionDialog order={examSubmissionOrder} onClose={() => setExamSubmissionOrder(null)} onSubmit={submission => { onSubmitExamMaterials(examSubmissionOrder.id, submission); setExamSubmissionOrder(null) }} />}
  {examMaterialsOrder && <ExamSubmissionViewDialog order={examMaterialsOrder} onClose={() => setExamMaterialsOrder(null)} />}
  </>
}

function ExamOrderRow({ order, role, selected, onSelect, onPay, onCancel, onSubmit, onViewMaterials }: { order: ExamOrder; role: '考生订单' | '考官订单'; selected: boolean; onSelect: () => void; onPay: () => void; onCancel: () => void; onSubmit: () => void; onViewMaterials: () => void }) {
  const statusClass = order.status === '已通过' ? 'completed' : order.status === '未通过' || order.status === '已取消' ? 'cancelled' : 'active'
  return <article className={`order-item exam-order-row${selected ? ' is-selected' : ''}`}>
    <button type="button" className="exam-order-row__main" aria-label={`查看考核订单 ${order.id}，${order.person}，${order.status}`} onClick={onSelect}>
      <span className="order-item__info"><strong>{order.id}</strong><small>{order.createdAt}</small></span>
      <span className="order-item__companion"><AvatarMark initials={order.initials} size="sm" /><span className="order-item__companion-copy"><strong><UserNameWithLevel name={order.person} identityId={order.personId} /></strong>{role === '考生订单' && <small>{order.clubName}</small>}</span></span>
      <span className="order-item__service"><strong>{order.game} · {order.play}</strong><small>{order.level}</small></span>
      <span className="order-item__price"><strong>500 金豆</strong></span>
      <span className="workbench-order-table-row__status"><span data-status={order.status} className={`order-item__status order-item__status--${statusClass}`}>{order.status}</span></span>
    </button>
    <div className="exam-order-row__actions" aria-label={`订单 ${order.id} 操作`}>
      {role === '考生订单' && order.status === '待支付' && <><ExamOrderPayButton onPay={onPay} /><button type="button" className="client-button client-button--secondary" onClick={onCancel}>取消订单</button></>}
      {role === '考官订单' && order.status === '待考核' && <button type="button" className="client-button client-button--primary" onClick={onSubmit}>提交资料</button>}
      {!['待支付', '待考核'].includes(order.status) && <button type="button" className="client-button client-button--secondary" onClick={onViewMaterials}>查看资料</button>}
    </div>
  </article>
}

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
  if (pageState !== 'normal') return <div className="client-content account-page"><PageState pageState={pageState} onRetry={onRetry} /></div>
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

function WalletNumberCopy({ value, label }: { value: string; label: string }) {
  const [feedback, setFeedback] = useState<'success' | 'error' | null>(null)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setFeedback('success')
    } catch {
      setFeedback('error')
    }
  }
  return <><button type="button" className="wallet-copy" title={`点击复制${label}`} aria-label={`复制${label} ${value}`} onClick={() => void copy()}>{value}<Copy size={12} aria-hidden="true" /></button>{feedback && <FeedbackToast message={feedback === 'success' ? '复制成功' : '复制失败，请重试'} variant={feedback} onDismiss={() => setFeedback(null)} />}</>
}

function TransactionList({ entries, showSettlement = false }: { entries: readonly WalletTransaction[]; showSettlement?: boolean }) {
  return <div className="wallet-transaction-list">{entries.map((entry) => <article className="wallet-transaction" key={entry.id}>
    <header><span className="wallet-transaction__type">{entry.type}{showSettlement && entry.settlementAmount != null && <small>糖豆结算 {entry.settlementAmount.toLocaleString()} · 预扣税 {(entry.settlementAmount * 0.1).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}</small>}</span><strong className={entry.amount > 0 ? 'is-income' : ''}>{entry.amount > 0 ? '+' : ''}{(showSettlement && entry.settlementAmount != null ? entry.settlementAmount * 0.9 : entry.amount).toLocaleString('zh-CN', { maximumFractionDigits: 2 })}</strong></header>
    <dl><div><dt>流水号</dt><dd><WalletNumberCopy value={entry.id} label="流水号" /></dd></div><div><dt>关联订单号</dt><dd>{entry.relatedOrderId ? <WalletNumberCopy value={entry.relatedOrderId} label="关联订单号" /> : '—'}</dd></div><div><dt>时间</dt><dd>{entry.date}</dd></div></dl>
  </article>)}</div>
}

function OrderCard({ order, selected, diamondBalance, coupons, onSelect, onReorder, onUpdateStatus, onPayPendingOrder, onRequestEarlyEnd, onRenewOrder, onOpenRecharge, onOpenSupport, onSaveReview }: { order: ClientOrder; selected: boolean; diamondBalance: number; coupons: RechargeCoupon[]; onSelect: () => void; onReorder: () => void; onUpdateStatus: (orderId: string, status: OrderStatus) => void; onPayPendingOrder: (orderId: string) => boolean; onRequestEarlyEnd: (orderId: string, completedQuantity?: number) => void; onRenewOrder: (orderId: string, quantity: number, couponId?: string) => boolean; onOpenRecharge: () => void; onOpenSupport: () => void; onSaveReview: (orderId: string, review: ClientOrder['review'] | null) => void }) {
  const [activeAction, setActiveAction] = useState<string | null>(null)
  const displayedStatus = order.earlyEndPending ? '待陪玩确认' : order.status === '待用户确认' ? '待确认' : order.status
  const quickActions = order.earlyEndPending ? []
    : order.status === '待支付' ? ['支付', '取消订单']
    : order.status === '待用户确认' ? ['联系客服', '完成订单']
    : order.status === '待接单' || order.status === '待服务' ? ['取消订单']
    : order.status === '已暂停' ? (order.isTransferred ? [] : ['提前结束'])
    : order.status === '服务中' && !order.earlyEndPending ? ['确认完成', '续单', '提前结束']
    : order.status === '已完成' ? ['联系客服', '再次下单', order.review ? '查看评价' : '评价']
    : []
  return <article className={`order-item${selected ? ' is-selected' : ''}`}>
    <button type="button" className="order-item__main" aria-pressed={selected} aria-label={`查看订单 ${order.id}，${order.companionName}，所属俱乐部 ${getOrderClubName(order)}，${order.gameName} ${order.serviceName}，${order.duration} ${order.durationUnit}，${order.amount.toLocaleString()} 金豆，${displayedStatus}`} onClick={onSelect}>
      <span className="order-item__info"><strong className="order-number">{order.isTransferred && <span className="order-transfer-tag" aria-label="转单">转</span>}{order.id}</strong><small>{order.createdAt}</small></span>
      <span className="order-item__companion"><AvatarMark initials={order.companionInitials} size="sm" /><span className="order-item__companion-copy"><strong><UserNameWithLevel name={order.companionName} identityId={order.companionId} /></strong><small>{getOrderClubName(order)}</small></span></span>
      <span className="order-item__service"><strong>{order.gameName} · {order.serviceName}</strong><small>{order.levelName} · {order.durationUnit}服务</small></span>
      <span className="order-item__duration">{order.duration} {order.durationUnit}</span>
      <span className="order-item__price order-price-columns"><strong>{order.unitPrice.toLocaleString()} 金豆 / {order.durationUnit}</strong><strong>{order.amount.toLocaleString()} 金豆</strong></span>
      <span data-status={displayedStatus} className={`order-item__status order-item__status--${order.status === '已取消' ? 'cancelled' : order.status === '已完成' ? 'completed' : 'active'}`}>{displayedStatus}</span>
    </button>
    <div className={`order-item__actions${order.status === '服务中' ? ' order-item__actions--service' : ''}`} role="group" aria-label={`订单 ${order.id} 快捷操作`}>{quickActions.map((action) => <button type="button" key={action} className={`client-button ${action === '确认完成' || action === '支付' ? 'client-button--primary' : 'client-button--secondary'}`} onClick={() => action === '再次下单' ? onReorder() : action === '联系客服' ? onOpenSupport() : setActiveAction(action)}><TableActionLabel action={action} /></button>)}</div>
    {activeAction && <OrderActionDialog order={order} action={activeAction} clubName={getOrderClubName(order)} diamondBalance={diamondBalance} coupons={coupons} onClose={() => setActiveAction(null)} onOpenRecharge={() => { setActiveAction(null); onOpenRecharge() }} onUpdateStatus={onUpdateStatus} onPayPendingOrder={onPayPendingOrder} onRequestEarlyEnd={onRequestEarlyEnd} onRenewOrder={onRenewOrder} onSaveReview={onSaveReview} />}
  </article>
}

const orderActions: Record<OrderStatus, string[]> = {
  '待支付': ['支付', '取消订单'],
  '待接单': ['取消订单'],
  '待服务': ['取消订单'],
  '服务中': ['确认完成', '续单', '提前结束'],
  '已暂停': ['提前结束'],
  '待用户确认': ['联系客服', '完成订单'],
  '已完成': ['联系客服', '再次下单', '评价'],
  '已取消': [],
}

function getOrderClubName(order: ClientOrder) {
  const companion = companions.find((item) => item.id === order.companionId)
  return clubs.find((club) => club.id === companion?.clubId)?.name ?? '所属俱乐部'
}

function orderActionMessage(action: string, status: OrderStatus) {
  if (action === '取消订单' && status === '待接单') return '等待陪玩接单中，确认要取消这笔订单吗？'
  if (action === '取消订单' && status === '待服务') return '建议您先和陪玩沟通取消原因，取消后平台将自动为您全额退款。'
  if (action === '取消订单') return '确认取消这笔订单吗？未开始服务的订单将为您全额退款。'
  if (action === '确认完成' || action === '完成订单') return '请确认陪玩服务是否完成？'
  if (action === '暂停') return '确认暂停本次服务吗？确认后会记录本次服务的时长。暂停后您可以联系陪玩继续开启服务。'
  if (action === '提前结束') return '提前结束功能尚未接入；当前仅展示已服务时长，不会更改订单状态或结算金额。'
  if (action === '联系客服') return '在线客服功能尚未接入，本次仅展示操作提示。'
  return '该操作仅作原型演示，不会更改订单状态。'
}

function useOrderDialogFocus(onClose: () => void) {
  const dialogRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousActionGroup = previousFocus?.closest<HTMLElement>('.order-item, .order-detail-actions')
    const getFocusableElements = () => Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
    ) ?? []).filter((element) => element.getClientRects().length > 0)
    getFocusableElements()[0]?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
        return
      }
      const dialog = dialogRef.current
      if (event.key !== 'Tab' || !dialog) return

      const focusableElements = getFocusableElements()
      const first = focusableElements[0]
      const last = focusableElements.at(-1)
      if (!first || !last) {
        event.preventDefault()
        dialog.focus()
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      const focusTarget = previousFocus?.isConnected
        ? previousFocus
        : previousActionGroup?.querySelector<HTMLElement>('.order-item__main, button:not(:disabled)')
      focusTarget?.focus()
    }
  }, [])

  return dialogRef
}

function OrderActionDialog({ order, action, clubName, diamondBalance, coupons, onClose, onOpenRecharge, onUpdateStatus, onPayPendingOrder, onRequestEarlyEnd, onRenewOrder, onSaveReview }: { order: ClientOrder; action: string; clubName: string; diamondBalance: number; coupons: RechargeCoupon[]; onClose: () => void; onOpenRecharge: () => void; onUpdateStatus: (orderId: string, status: OrderStatus) => void; onPayPendingOrder: (orderId: string) => boolean; onRequestEarlyEnd: (orderId: string, completedQuantity?: number) => void; onRenewOrder: (orderId: string, quantity: number, couponId?: string) => boolean; onSaveReview: (orderId: string, review: ClientOrder['review'] | null) => void }) {
  if (action === '评价' || action === '查看评价') return <OrderReviewDialog order={order} clubName={clubName} onClose={onClose} onSaveReview={onSaveReview} />
  if (action === '续单') return <OrderRenewDialog order={order} diamondBalance={diamondBalance} coupons={coupons} onClose={onClose} onOpenRecharge={onOpenRecharge} onRenewOrder={onRenewOrder} />
  if (action === '支付') return <OrderPaymentConfirmationDialog order={order} onClose={onClose} onPayPendingOrder={onPayPendingOrder} />
  return <OrderActionConfirmationDialog order={order} action={action} onClose={onClose} onUpdateStatus={onUpdateStatus} onPayPendingOrder={onPayPendingOrder} onRequestEarlyEnd={onRequestEarlyEnd} />
}

function OrderPaymentConfirmationDialog({ order, onClose, onPayPendingOrder }: { order: ClientOrder; onClose: () => void; onPayPendingOrder: (orderId: string) => boolean }) {
  const paymentMethod = order.paymentSource === 'premium-card'
    ? premiumCards.find((card) => card.id === order.premiumCardId)?.name ?? '尊享卡'
    : '金豆钱包'
  return <ConfirmationDialog overlayId="order-payment-confirmation" title="支付订单" message={<>本单将使用<strong>{paymentMethod}</strong>支付，支付金额<strong>{order.amount.toLocaleString()}</strong>金豆</>} cancelLabel="返回" confirmLabel="确认支付" onCancel={onClose} onConfirm={() => { if (onPayPendingOrder(order.id)) onClose() }} />
}

function OrderActionConfirmationDialog({ order, action, onClose, onUpdateStatus, onPayPendingOrder, onRequestEarlyEnd }: { order: ClientOrder; action: string; onClose: () => void; onUpdateStatus: (orderId: string, status: OrderStatus) => void; onPayPendingOrder: (orderId: string) => boolean; onRequestEarlyEnd: (orderId: string, completedQuantity?: number) => void }) {
  const [completedQuantity, setCompletedQuantity] = useState('0.5')
  const completedQuantityValue = Number(completedQuantity)
  const validCompletedQuantity = order.durationUnit !== '局' || (completedQuantity !== '' && Number.isFinite(completedQuantityValue) && completedQuantityValue > 0 && completedQuantityValue <= order.duration && Number.isInteger(completedQuantityValue * 2))
  const adjustCompletedQuantity = (change: number) => setCompletedQuantity(current => {
    const currentValue = Number(current) || 0
    const nextValue = Math.min(order.duration, Math.max(0.5, Math.round((currentValue + change) * 2) / 2))
    return String(nextValue)
  })
  const needsConfirmation = action === '支付' || action === '取消订单' || action === '确认完成' || action === '完成订单' || action === '提前结束'
  return <ConfirmationDialog overlayId="order-action-confirmation" illustrationKind={action === '取消订单' ? 'cancelOrder' : action === '确认完成' || action === '完成订单' ? 'confirmComplete' : undefined} title={action} message={action === '支付' ? `确认支付${order.amount.toLocaleString()}金豆嘛？` : action === '提前结束' ? order.durationUnit === '局' ? '确认提前结束吗？陪玩同意后，系统将按已完成局数自动结算。' : '确认提前结束吗？陪玩同意后，系统将按实际服务时长自动结算。' : orderActionMessage(action, order.status)}
    onCancel={needsConfirmation ? onClose : undefined} onDismiss={onClose}
    cancelLabel={action === '提前结束' ? '取消' : '返回'}
    confirmLabel={!needsConfirmation ? '知道了' : action === '支付' ? '确认支付' : action === '取消订单' ? '确认取消' : action === '提前结束' ? '确认' : '确认完成'}
    confirmDisabled={action === '提前结束' && !validCompletedQuantity}
    onConfirm={() => { if (action === '支付') { if (!onPayPendingOrder(order.id)) return } else if (action === '提前结束') onRequestEarlyEnd(order.id, order.durationUnit === '局' ? completedQuantityValue : undefined); else if (needsConfirmation) onUpdateStatus(order.id, action === '取消订单' ? '已取消' : '已完成'); onClose() }}>
      {action === '提前结束' && order.durationUnit === '局' && <div className="order-purchased-quantity"><span>已购数量</span><strong>{order.duration} {order.durationUnit}</strong></div>}
      {action === '提前结束' && order.durationUnit === '局' && <div className="workbench-waiver-field order-early-end-quantity"><span>已完成局数</span><div className="checkout-duration__controls order-early-end-quantity__controls"><button type="button" className="checkout-duration__stepper" aria-label="减少 0.5 局" disabled={completedQuantity === '' || !Number.isFinite(completedQuantityValue) || completedQuantityValue <= 0.5} onClick={() => adjustCompletedQuantity(-0.5)}><span aria-hidden="true">−</span></button><label><input className="order-early-end-quantity__input" type="number" min="0.5" max={order.duration} step="0.5" value={completedQuantity} onChange={event => setCompletedQuantity(event.target.value)} aria-label="已完成局数" aria-invalid={completedQuantity !== '' && !validCompletedQuantity} /></label><button type="button" className="checkout-duration__stepper" aria-label="增加 0.5 局" disabled={Number.isFinite(completedQuantityValue) && completedQuantityValue >= order.duration} onClick={() => adjustCompletedQuantity(0.5)}><span aria-hidden="true">+</span></button></div></div>}
      {action === '提前结束' && order.durationUnit === '小时' && <div className="order-early-end-summary"><span>已服务时长</span><strong>{formatServedClock(order.servedDurationMinutes)}</strong><p>当前订单已服务时长，将退还 <b>{order.earlyEndRefundAmount ?? 50}</b> 金豆</p></div>}
  </ConfirmationDialog>
}

function OrderCouponField({ coupons, subtotal, selectedCoupon, onChange }: {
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

function OrderRenewDialog({ order, diamondBalance, coupons, onClose, onOpenRecharge, onRenewOrder }: { order: ClientOrder; diamondBalance: number; coupons: RechargeCoupon[]; onClose: () => void; onOpenRecharge: () => void; onRenewOrder: (orderId: string, quantity: number, couponId?: string) => boolean }) {
  const [quantity, setQuantity] = useState(1)
  const [result, setResult] = useState<'form' | 'insufficient' | 'success'>('form')
  const [couponId, setCouponId] = useState('')
  const [successSummary, setSuccessSummary] = useState<{ duration: number; amount: number; paid: number } | null>(null)
  const subtotal = order.unitPrice * quantity
  const orderCoupons = availableOrderCoupons(coupons)
  const selectedCoupon = orderCoupons.find(coupon => coupon.id === couponId && subtotal >= coupon.threshold)
  const amount = orderAmountAfterCoupon(subtotal, selectedCoupon)
  const updatedDuration = order.duration + quantity
  const updatedAmount = order.amount + amount

  if (result === 'insufficient') return <ConfirmationDialog overlayId="order-renew-recharge-confirmation"
    title="金豆余额不足" message={<>当前金豆余额 {diamondBalance.toLocaleString()}，续单需要 {amount.toLocaleString()}，还差 <strong>{Math.max(0, amount - diamondBalance).toLocaleString()} 金豆</strong>。打开购买弹窗补充余额吗？</>} cancelLabel="稍后再说" confirmLabel="去购买"
    onCancel={() => setResult('form')} onConfirm={onOpenRecharge} />

  if (result === 'success' && successSummary) return <ConfirmationDialog overlayId="order-renew-success" illustrationKind="paymentSuccess" title="续单成功"
    message={<>已续 {quantity} {order.durationUnit}，支付 {successSummary.paid.toLocaleString()} 金豆。订单总时长更新为 {successSummary.duration} {order.durationUnit}，订单总价为 {successSummary.amount.toLocaleString()} 金豆。</>}
    confirmLabel="完成" onConfirm={onClose} />

  return <ConfirmationDialog overlayId="order-renew" title="续单" cancelLabel="取消" confirmLabel="支付并续单" onCancel={onClose} onConfirm={() => {
    if (onRenewOrder(order.id, quantity, selectedCoupon?.id)) {
      setSuccessSummary({ duration: updatedDuration, amount: updatedAmount, paid: amount })
      setResult('success')
    } else {
      setResult('insufficient')
    }
  }}>
      <label className="order-renew-quantity"><span>续单数量</span><div className="order-renew-quantity__control"><button type="button" className="client-button client-button--secondary" aria-label="减少续单数量" disabled={quantity <= 1} onClick={() => setQuantity((value) => Math.max(1, value - 1))}>−</button><input type="number" min="1" step="1" value={quantity} aria-label={`续单数量，单位${order.durationUnit}`} onChange={(event) => setQuantity(Math.max(1, Math.floor(Number(event.target.value) || 1)))} /><button type="button" className="client-button client-button--secondary" aria-label="增加续单数量" onClick={() => setQuantity((value) => value + 1)}>＋</button></div></label>
      <div className="order-renew-summary">
        <div><span>服务单价</span><strong>{order.unitPrice.toLocaleString()} 金豆 / {order.durationUnit}</strong></div>
        <div><span>支付方式</span><strong>金豆钱包</strong></div>
        <OrderCouponField coupons={orderCoupons} subtotal={subtotal} selectedCoupon={selectedCoupon} onChange={setCouponId} />
        {selectedCoupon && <div><span>优惠券减免</span><strong>−{(subtotal - amount).toLocaleString()} 金豆</strong></div>}
        <div><span>实付</span><strong>{amount.toLocaleString()} 金豆</strong></div>
      </div>
  </ConfirmationDialog>
}

type ReviewTarget = 'companion' | 'club'
type ReviewImage = { id: string; url: string }
type ReviewDraft = { rating: number; content: string; images: ReviewImage[]; submitted: boolean; deleted?: boolean }
const emptyReviewDraft = (): ReviewDraft => ({ rating: 5, content: '', images: [], submitted: false })

function formatServedClock(minutes = 0) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return [hours, remainingMinutes, 0].map((value) => String(value).padStart(2, '0')).join(':')
}

function OrderReviewDialog({ order, clubName, onClose, onSaveReview }: { order: ClientOrder; clubName: string; onClose: () => void; onSaveReview: (orderId: string, review: ClientOrder['review'] | null) => void }) {
  const dialogRef = useOrderDialogFocus(onClose)
  const [drafts, setDrafts] = useState<Record<ReviewTarget, ReviewDraft>>(order.review ? { companion: order.review.companion, club: order.review.club } : { companion: emptyReviewDraft(), club: emptyReviewDraft() })
  const [clubRatings, setClubRatings] = useState(order.review?.clubRatings ?? { attitude: order.review?.club.rating ?? 5, experience: order.review?.club.rating ?? 5, efficiency: order.review?.club.rating ?? 5 })
  const [anonymous, setAnonymous] = useState(order.review?.anonymous ?? false)
  const [confirmDelete, setConfirmDelete] = useState<ReviewTarget | null>(null)
  const companion = companions.find((item) => item.id === order.companionId)
  const club = clubs.find((item) => item.id === companion?.clubId)

  useEffect(() => {
    if (drafts.companion.submitted && drafts.club.submitted) dialogRef.current?.querySelector<HTMLElement>('footer button:not(:disabled)')?.focus()
  }, [dialogRef, drafts.companion.submitted, drafts.club.submitted])

  const updateDraft = (target: ReviewTarget, update: Partial<ReviewDraft>) => setDrafts((current) => ({
    ...current,
    [target]: { ...current[target], ...update },
  }))
  const addImages = async (target: ReviewTarget, event: React.ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const files = Array.from(input.files ?? []).filter(file => file.type.startsWith('image/'))
    input.value = ''
    const images = await Promise.all(files.map((file, index) => new Promise<ReviewImage>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve({ id: `${Date.now()}-${index}-${file.name}`, url: String(reader.result) })
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(file)
    })))
    setDrafts(current => ({ ...current, [target]: { ...current[target], images: [...current[target].images, ...images] } }))
  }
  const removeImage = (target: ReviewTarget, image: ReviewImage) => updateDraft(target, { images: drafts[target].images.filter(item => item.id !== image.id) })
  const submitted = drafts.companion.submitted && drafts.club.submitted
  const canSubmit = (['companion', 'club'] as const).every((target) => drafts[target].rating > 0 && drafts[target].content.trim().length > 0) && Object.values(clubRatings).every((score) => score > 0)
  const reviewTargets: { id: ReviewTarget; label: string; name: string; initials: string; identityId: string }[] = [
    { id: 'companion', label: '陪玩', name: order.companionName, initials: companion?.initials ?? order.companionInitials, identityId: order.companionId },
    { id: 'club', label: '俱乐部', name: club?.name ?? clubName, initials: club?.initials ?? clubName.slice(0, 2), identityId: '' },
  ]

  const renderReviewImages = (target: ReviewTarget) => <div className="order-review-images"><span>评价图片</span><div className="order-review-image-list">{drafts[target].images.map((image, index) => <div className="order-review-image" key={image.id}><img src={image.url} alt={`待提交图片 ${index + 1}`} /><button type="button" aria-label={`移除图片 ${index + 1}`} onClick={() => removeImage(target, image)} hidden={submitted}><X size={14} /></button></div>)}{!submitted && <label className="order-review-upload"><input type="file" accept="image/*" multiple aria-label={`选择${reviewTargets.find((item) => item.id === target)?.label}评价图片`} onChange={(event) => addImages(target, event)} /><ImagePlus size={20} /><span>添加图片</span></label>}</div></div>

  return <><div className="order-action-overlay" data-overlay="order-review" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialogRef} className="order-action-dialog order-review-dialog" tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="order-review-title">
      <header><h2 id="order-review-title">服务评价</h2><button type="button" className="order-action-dialog__close" aria-label="关闭服务评价" onClick={onClose}><X size={17} /></button></header>
      <div className="order-review-form">
        {reviewTargets.map(({ id, label, name, initials, identityId }) => {
          const draft = drafts[id]
          return <section className="order-review-section" key={id} aria-label={`${label}评价`}>
            <div className="order-review-subject" data-review-companion-id={id === 'companion' ? order.companionId : undefined} data-review-club-id={id === 'club' ? club?.id : undefined}><AvatarMark initials={initials} size="md" /><div><strong>{id === 'companion' ? <UserNameWithLevel name={name} identityId={identityId} /> : name}</strong>{id === 'companion' && companion && <GenderAgeBadge gender={companion.gender} age={companion.age} />}</div>{submitted && <button type="button" className="order-review-delete" disabled={draft.deleted} aria-label={`${label}评价${draft.deleted ? '已删除' : '删除'}`} onClick={() => setConfirmDelete(id)}>{draft.deleted ? '已删除' : '删除评价'}</button>}</div>
            {id === 'companion' ? <fieldset className="order-review-rating" aria-required="true"><legend>陪玩评分</legend><div>{[1, 2, 3, 4, 5].map((score) => <button type="button" key={score} aria-label={`陪玩${score}分`} aria-pressed={draft.rating === score} className={draft.rating >= score ? 'is-selected' : ''} disabled={submitted} onClick={() => updateDraft(id, { rating: score })}><Star size={22} fill={draft.rating >= score ? 'currentColor' : 'none'} /></button>)}</div><span>{draft.rating} 分</span></fieldset> : (Object.entries({ attitude: '服务态度', experience: '游戏体验', efficiency: '接单效率' }) as [keyof typeof clubRatings, string][]).map(([key, dimension]) => <fieldset className="order-review-rating order-review-rating--dimension" aria-required="true" key={key}><legend>{dimension}</legend><span className="order-review-rating__label" aria-hidden="true">{dimension}</span><div>{[1, 2, 3, 4, 5].map((score) => <button type="button" key={score} aria-label={`${dimension}${score}分`} aria-pressed={clubRatings[key] === score} className={clubRatings[key] >= score ? 'is-selected' : ''} disabled={submitted} onClick={() => setClubRatings(current => ({ ...current, [key]: score }))}><Star size={22} fill={clubRatings[key] >= score ? 'currentColor' : 'none'} /></button>)}</div><span>{clubRatings[key]} 分</span></fieldset>)}
            <label className="order-review-content"><span>{label}评价内容</span><span className="order-review-textarea-wrap"><textarea readOnly={submitted} maxLength={100} value={draft.content} onChange={(event) => updateDraft(id, { content: event.target.value })} placeholder={`分享你对${label}服务的感受`} rows={3} /><small aria-live="polite">{Array.from(draft.content).length}/100</small></span></label>
            {renderReviewImages(id)}
          </section>
        })}
        <label className="order-review-anonymous"><span><strong>匿名评价</strong><small>开启后将隐藏你的昵称和头像</small></span><input type="checkbox" role="switch" checked={anonymous} disabled={submitted} onChange={event => setAnonymous(event.target.checked)} /></label>
      </div>
      <footer>{submitted ? <button type="button" className="client-button client-button--primary" onClick={onClose}>完成</button> : <button type="button" className="client-button client-button--primary" disabled={!canSubmit} onClick={() => { const review = { companion: { ...drafts.companion, submitted: true }, club: { ...drafts.club, rating: (clubRatings.attitude + clubRatings.experience + clubRatings.efficiency) / 3, submitted: true }, clubRatings, anonymous }; onSaveReview(order.id, review); onClose() }}>提交</button>}</footer>
    </section>
  </div>{confirmDelete && <ConfirmationDialog overlayId="order-review-delete-confirm" title="删除评价" message={`确认删除${confirmDelete === 'companion' ? '陪玩' : '俱乐部'}评价吗？`} confirmLabel="确认删除" onCancel={() => setConfirmDelete(null)} onConfirm={() => { if (order.review) { const review = { ...order.review, [confirmDelete]: { ...order.review[confirmDelete], deleted: true } }; onSaveReview(order.id, review); setDrafts(current => ({ ...current, [confirmDelete]: review[confirmDelete] })) } setConfirmDelete(null) }} />}</>
}

export function OrderDetailPanel({ order, companion, diamondBalance, coupons, onContact, onReorder, onOpenRecharge, onUpdateStatus, onPayPendingOrder, onRequestEarlyEnd, onRenewOrder, onOpenSupport, onSaveReview }: { order: ClientOrder; companion: Companion | undefined; diamondBalance: number; coupons: RechargeCoupon[]; onContact: () => void; onReorder: () => void; onOpenRecharge: () => void; onUpdateStatus: (orderId: string, status: OrderStatus) => void; onPayPendingOrder: (orderId: string) => boolean; onRequestEarlyEnd: (orderId: string, completedQuantity?: number) => void; onRenewOrder: (orderId: string, quantity: number, couponId?: string) => boolean; onOpenSupport: () => void; onSaveReview: (orderId: string, review: ClientOrder['review'] | null) => void }) {
  const [activeAction, setActiveAction] = useState<string | null>(null)
  const game = games.find((item) => item.name === order.gameName)
  const countdownDuration = order.status === '待支付' ? 5 * 60 : order.status === '待用户确认' ? 24 * 60 * 60 : null
  const [remainingSeconds, setRemainingSeconds] = useState(countdownDuration ?? 0)

  useEffect(() => {
    if (countdownDuration === null) return
    const timer = window.setInterval(() => setRemainingSeconds((seconds) => Math.max(0, seconds - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [countdownDuration])

  return <div className="order-detail-panel">
    <div className="order-detail-scroll">
      <section className="order-detail-status-card">
        <strong className="order-detail-status-card__status">{order.earlyEndPending ? '待陪玩确认' : order.status === '待用户确认' ? '待确认' : order.status}</strong>
        <OrderNumberCopy orderId={order.id} isTransferred={order.isTransferred} />
        <span className="order-detail-status-card__created">创建时间 {order.createdAt}</span>
        {countdownDuration !== null && <span className="order-detail-countdown" role="timer" aria-label={`${order.status === '待支付' ? '支付' : '确认'}倒计时 ${formatOrderCountdown(remainingSeconds, order.status === '待用户确认')}`}><Clock3 size={13} />{order.status === '待支付' ? '支付倒计时' : '确认倒计时'}<strong>{formatOrderCountdown(remainingSeconds, order.status === '待用户确认')}</strong></span>}
      </section>

      <section className="order-detail-section order-detail-person">
        <div className="order-detail-companion"><AvatarMark initials={order.companionInitials} size="md" /><div><div className="order-detail-companion__name"><strong><UserNameWithLevel name={order.companionName} identityId={order.companionId} /></strong>{companion && <GenderAgeBadge gender={companion.gender} age={companion.age} />}</div><div className="order-detail-companion__identity"><CopyableProfileId value={companion?.id ?? order.companionId} entityLabel="用户" showLabel={false} /></div>{!companion && <span>陪玩资料</span>}<span>{getOrderClubName(order)}</span></div></div>
        {!order.earlyEndPending && <button type="button" className="client-button client-button--secondary" onClick={onContact}><MessageCircle size={15} />聊一聊</button>}
      </section>

      <section className="order-detail-section">
        <div className="order-detail-section__heading"><span className="client-eyebrow">订单信息</span></div>
        <div className="order-detail-game">{game?.icon ? <img src={game.icon} alt="" /> : <span className="order-detail-game__fallback" aria-hidden="true">{order.gameName.slice(0, 1)}</span>}<div><strong>{order.gameName} · {order.serviceName} · {order.levelName} · {order.durationUnit}服务</strong><span>按{order.durationUnit}</span></div></div>
        <div className="order-detail-facts order-detail-facts--aligned"><span>服务单价</span><strong>{order.unitPrice.toLocaleString()} 金豆 / {order.durationUnit}</strong><span>服务时长</span><strong>{order.duration} {order.durationUnit}</strong><span>加价</span><strong>{(order.tipAmount ?? 0).toLocaleString()} 金豆</strong><span>优惠金额</span><strong>{(order.discountAmount ?? 0).toLocaleString()} 金豆</strong><span>支付方式</span><strong>{order.paymentSource === 'premium-card' ? '尊享卡' : '金豆钱包'}</strong><span>订单金额</span><strong>{order.amount.toLocaleString()} 金豆</strong></div>
      </section>
      <section className="order-detail-section order-detail-remark"><div className="order-detail-section__heading"><span className="client-eyebrow">订单备注</span></div><p>{order.remark || '无'}</p></section>

      <OrderServiceRecords records={order.serviceSegments.map(segment => ({ ...segment, companionName: segment.companionName ?? order.companionName, companionId: segment.companionId ?? order.companionId }))} />
      <OrderAfterSalesRecords records={order.afterSalesSegments.flatMap(segment => {
        const time = segment.endAt ?? segment.startAt
        return time ? [{ id: segment.id, time, category: segment.category ?? '售后' as const, amount: segment.amount ?? null }] : []
      })} />
    </div>

    <div className="order-detail-actions" aria-label="订单操作">
      {!order.earlyEndPending && orderActions[order.status].filter(item => !order.isTransferred || item !== '提前结束').map((item) => { const action = item === '评价' && order.review ? '查看评价' : item; return <button type="button" key={action} className={`client-button ${action === '确认完成' || action === '支付' ? 'client-button--primary' : 'client-button--secondary'}`} onClick={() => action === '再次下单' ? onReorder() : action === '联系客服' ? onOpenSupport() : setActiveAction(action)}><TableActionLabel action={action} /></button> })}
    </div>

    {activeAction && <OrderActionDialog order={order} action={activeAction} clubName={getOrderClubName(order)} diamondBalance={diamondBalance} coupons={coupons} onClose={() => setActiveAction(null)} onOpenRecharge={() => { setActiveAction(null); onOpenRecharge() }} onUpdateStatus={onUpdateStatus} onPayPendingOrder={onPayPendingOrder} onRequestEarlyEnd={onRequestEarlyEnd} onRenewOrder={onRenewOrder} onSaveReview={onSaveReview} />}
  </div>
}

function formatOrderCountdown(seconds: number, showHours: boolean) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60
  return showHours
    ? [hours, minutes, remainingSeconds].map((value) => String(value).padStart(2, '0')).join(':')
    : [minutes, remainingSeconds].map((value) => String(value).padStart(2, '0')).join(':')
}
