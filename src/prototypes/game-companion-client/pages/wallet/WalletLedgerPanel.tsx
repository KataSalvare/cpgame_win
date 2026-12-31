import { FeedbackToast } from '../../components/FeedbackToast'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { useState } from 'react'
import { Copy, History } from 'lucide-react'
import { mockBeanWithdrawalRecords, type PendingBeanSettlementEntry, type WalletTransaction } from '../../data/accountMockData'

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
