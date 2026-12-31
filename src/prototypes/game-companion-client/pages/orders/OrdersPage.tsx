import type { RechargeCoupon } from '../../data/storeMockData'
import { TableActionLabel } from '../../components/TableActionLabel'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { useMemo, useState } from 'react'
import { History, Search } from 'lucide-react'
import { AvatarMark } from '../../components/AvatarMark'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { WorkbenchOrdersPanel } from '../../components/WorkbenchOrdersPanel'
import { ExamOrderPayButton, ExamSubmissionDialog, ExamSubmissionViewDialog } from '../../components/ExamOrderDetailPanel'
import { type ClientOrder, type OrderStatus } from '../../data/accountMockData'
import type { ExamOrder, ExamOrderStatus, ExamSubmission } from '../../data/examOrderMockData'
import type { WorkbenchLogic } from '../../hooks/useWorkbenchLogic'
import { type StateProps, AccountPageState } from '../../components/AccountPageState'
import { getOrderClubName } from './orderUtils'
import { OrderActionDialog } from './OrderActionDialog'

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
  if (pageState !== 'normal') return <div className="client-content account-page"><AccountPageState pageState={pageState} onRetry={onRetry} /></div>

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
