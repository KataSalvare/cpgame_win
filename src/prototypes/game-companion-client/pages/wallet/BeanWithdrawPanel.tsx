import { CurrencyInfoButton } from '../../components/CurrencyInfoButton'
import { FeedbackToast } from '../../components/FeedbackToast'
import alipayIcon from '../../assets/payment/alipay.svg'
import { DialogIllustration } from '../../components/DialogIllustration'
import { GlassButton } from '@/themes/yellow-black-companion/components'
import { useState } from 'react'
import { ChevronRight, CreditCard, WalletCards, X, Plus, BadgeCheck, Trash2 } from 'lucide-react'
import { BalanceRefreshButton } from '../../components/BalanceRefreshButton'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'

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
