import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { useState } from 'react'
import { History } from 'lucide-react'
import { type PremiumCardTransaction } from '../../data/storeMockData'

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
