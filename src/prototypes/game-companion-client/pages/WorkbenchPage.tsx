import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { useEffect, useState } from 'react'
import { X, ArrowLeftRight, ArrowUpFromLine } from 'lucide-react'
import type { WorkbenchLogic, WorkOrder } from '../hooks/useWorkbenchLogic'
import { AvatarMark } from '../components/AvatarMark'
import { GenderAgeBadge } from '../components/GenderAgeBadge'
import { getMockWealthLevel } from '../data/personalWealthLevelMockData'
import { games } from '../data/mockData'
import { PageStatePanel } from '../components/PageStatePanel'
import { WorkbenchMatchesPanel } from '../components/WorkbenchMatchesPanel'
import { WorkbenchOrderActions } from '../components/WorkbenchOrderDetailPanel'
import { WorkbenchOrdersPanel } from '../components/WorkbenchOrdersPanel'
import { WorkbenchServicesPanel } from '../components/WorkbenchServicesPanel'
import { BeanWithdrawPanel, WalletLedgerPanel } from './AccountPages'
import type { WalletTransaction } from '../data/accountMockData'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'

type Props = { logic: WorkbenchLogic; pageState: 'normal' | 'loading' | 'empty' | 'error'; onRetry: () => void; balance: number; availableBeanBalance: number; pendingBeanSettlementBalance: number; entries: readonly WalletTransaction[]; onWithdraw: (amount: number) => boolean; onOpenExchange: () => void; onContactMatch: (request: WorkbenchLogic['requests'][number]) => void; onEnterMatchRoom: () => void; initialTab?: '总览' | '匹配请求' | '订单' | '服务管理' | '糖豆钱包'; initialApplicationOpen?: boolean; onTabChange?: (tab: '总览' | '匹配请求' | '订单' | '服务管理' | '糖豆钱包') => void; onApplicationClose?: () => void }
export function WorkbenchPage({ logic: w, pageState, onRetry, balance, availableBeanBalance, pendingBeanSettlementBalance, entries, onWithdraw, onOpenExchange, onContactMatch, onEnterMatchRoom, initialTab = '总览', initialApplicationOpen = false, onTabChange, onApplicationClose }: Props) {
  const [tab, setTab] = useState(initialTab)
  const [matchFilter, setMatchFilter] = useState('全部')
  const [filter, setFilter] = useState('全部')
  const [orderSearch, setOrderSearch] = useState('')
  const [withdraw, setWithdraw] = useState(false)
  const [confirm, setConfirm] = useState<{ id: string; status: string } | null>(null)
  const setSelected = (order: WorkOrder | null) => { w.setSelectedOrderId(order?.id ?? null) }
  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') { setConfirm(null); setWithdraw(false) } }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  const confirmingAutomatic = confirm?.status === '开启自动抢单' || confirm?.status === '关闭自动抢单'
  const serviceOrderCount = w.orders.filter(o => ['服务中', '待玩家确认'].includes(o.status)).length
  const renderOrder = (o: WorkOrder) => <div className="workbench-order" key={o.id}>
    <button type="button" className="workbench-order__identity" onClick={() => setSelected(o)}>
      <AvatarMark initials={o.playerInitials} size="sm" />
      <span className="workbench-order__identity-copy"><strong>{o.player}</strong><GenderAgeBadge gender={o.playerGender} age={o.playerAge} /><span className="client-user-level-badge" aria-label={`财富等级 V${getMockWealthLevel(o.player)}`}>V{getMockWealthLevel(o.player)}</span></span>
    </button>
    <div className="workbench-order__service">{w.serviceLabel(o.serviceId)}</div>
    <div className="workbench-order__quantity"><strong>{o.duration} {o.durationUnit}</strong></div>
    <div className="workbench-order__amount"><strong>{o.amount.toLocaleString()} 金豆</strong></div>
    <span className="workbench-order__status order-item__status order-item__status--active" data-status={o.earlyEndRequested ? '待陪玩确认' : o.status}>{o.earlyEndRequested ? '待陪玩确认' : o.status}</span>
    <WorkbenchOrderActions logic={w} orderId={o.id} />
  </div>
  return <div className="client-content account-page personal-center-page workbench-page">
    <div className="workbench-tab-row">
      <CategoryTabs label="工作台模块" items={(['总览', '匹配请求', '订单', '服务管理', '糖豆钱包'] as const).map(label => ({ id: label, label }))} value={tab} onChange={(label) => { setTab(label); setSelected(null); onTabChange?.(label) }} />
      {tab !== '总览' && <button type="button" className="workbench-auto-grab" role="switch" aria-checked={w.automatic} onClick={() => setConfirm({ id: 'auto-grab', status: w.automatic ? '关闭自动抢单' : '开启自动抢单' })}><span>{w.automatic ? '已开启自动抢单' : '未开启自动抢单'}</span><span className="workbench-auto-grab__track" aria-hidden="true"><span /></span></button>}
    </div>
    {w.feedback && <div className="workbench-feedback" role="status">{w.feedback}<button aria-label="关闭反馈" onClick={() => w.setFeedback('')}><X size={16} /></button></div>}
    {pageState !== 'normal' ? <PageStatePanel state={pageState} title={pageState === 'empty' ? '暂无工作台数据' : '工作台暂不可用'} description={pageState === 'empty' ? '收到匹配请求或订单后会在这里展示。' : '请稍后重试。'} actionLabel="重新加载" onAction={onRetry} /> : <>
      {tab === '总览' && <><div className="client-card workbench-stats">{[['待响应匹配', w.requests.filter(r => r.status === '待响应').length], ['待接单', w.orders.filter(o => o.status === '待接单').length], ['服务中', serviceOrderCount], ['糖豆余额', balance.toLocaleString()]].map(([label, value]) => <section className="account-balance-mini" key={label}><span>{label}</span><strong>{value}</strong></section>)}</div><div className="workbench-overview-columns"><section className="client-card workbench-section"><div className="workbench-overview-header"><h2>匹配请求</h2><button type="button" className="workbench-auto-grab" role="switch" aria-checked={w.automatic} onClick={() => setConfirm({ id: 'auto-grab', status: w.automatic ? '关闭自动抢单' : '开启自动抢单' })}><span>{w.automatic ? '已开启自动抢单' : '未开启自动抢单'}</span><span className="workbench-auto-grab__track" aria-hidden="true"><span /></span></button></div>{w.requests.map(r => <div className="workbench-request" key={r.id}>
        <div className="workbench-request__user"><AvatarMark initials={r.playerInitials} size="sm" /><div className="workbench-request__user-copy"><strong>{r.player}</strong><GenderAgeBadge gender={r.playerGender} age={r.playerAge} /><span className="client-user-level-badge" aria-label={`财富等级 V${getMockWealthLevel(r.player)}`}>V{getMockWealthLevel(r.player)}</span></div></div>
        <div className="workbench-request__game">{games.find(game => game.name === w.serviceLabel(r.serviceId).split(' · ')[0])?.icon && <img src={games.find(game => game.name === w.serviceLabel(r.serviceId).split(' · ')[0])?.icon} alt="" />}<div><strong>{w.serviceLabel(r.serviceId).split(' · ')[0]}</strong><span>{w.serviceLabel(r.serviceId).split(' · ').slice(1).join(' · ')}</span></div><em>{r.audition === '试音' ? '要试音' : '不试音'}</em></div>
        <div className="workbench-request__facts"><div><span>订单总价</span><strong>{(r.matchPrice * r.quantity).toLocaleString()} 金豆</strong></div><div><span>单价</span><span>{r.matchPrice} 金豆 / {r.quantityUnit} × {r.quantity}</span></div><div><span>老板加价</span><span>{r.tipAmount} 金豆</span></div></div>
        <span className="workbench-request__status">{r.status}</span>{r.status === '待响应' ? <div className="workbench-actions"><button className="client-button client-button--primary" disabled={Boolean(w.activeMatch) || !w.enabled.includes(r.serviceId)} title={w.activeMatch ? '请先取消当前匹配' : undefined} onClick={() => w.respond(r.id)}>立即抢单</button></div> : r.status === '已加入候选名单' ? <div className="workbench-actions">{r.audition === '试音' && <button type="button" className="client-button client-button--secondary" onClick={onEnterMatchRoom}>进入房间</button>}<button type="button" className="client-button client-button--secondary" onClick={() => onContactMatch(r)}>联系老板</button><button type="button" className="client-button client-button--secondary" onClick={() => setConfirm({ id: r.id, status: '取消匹配' })}>取消抢单</button></div> : null}
        <div className="workbench-request__note"><strong>备注</strong><span>{r.note || '无'}</span></div>
      </div>)}</section><section className="client-card workbench-section"><h2>待处理订单</h2>{w.orders.filter(o => ['待接单', '待服务', '服务中', '已暂停'].includes(o.status)).map(renderOrder)}</section></div></>}
      {tab === '匹配请求' && <WorkbenchMatchesPanel logic={w} filter={matchFilter} onFilterChange={setMatchFilter} onCancel={id => setConfirm({ id, status: '取消匹配' })} onContactMatch={onContactMatch} onEnterMatchRoom={onEnterMatchRoom} />}
      {tab === '订单' && <WorkbenchOrdersPanel logic={w} onSelectOrder={w.setSelectedOrderId} filter={filter} onFilterChange={value => { setFilter(value); setSelected(null) }} query={orderSearch} onQueryChange={setOrderSearch} />}
      {tab === '服务管理' && <WorkbenchServicesPanel logic={w} initialApplicationOpen={initialApplicationOpen} onApplicationClose={onApplicationClose} />}
      {tab === '糖豆钱包' && <><section className="client-card workbench-wallet"><div><h2>糖豆钱包</h2><strong>{balance.toLocaleString()} <small>糖豆</small></strong><div className="workbench-wallet__breakdown"><span>可提现 <strong>{availableBeanBalance.toLocaleString()}</strong></span><span>待结算 <strong>{pendingBeanSettlementBalance.toLocaleString()}</strong></span></div></div><div className="workbench-wallet__actions"><button type="button" className="client-button client-button--primary" onClick={() => setWithdraw(true)}><ArrowUpFromLine size={15} />提现</button><button type="button" className="client-button client-button--secondary" onClick={onOpenExchange}><ArrowLeftRight size={15} />兑换</button></div></section><section className="client-card workbench-section"><h2>收支明细</h2><WalletLedgerPanel entries={entries} /></section></>}
    </>}
    {withdraw && <BeanWithdrawPanel balance={availableBeanBalance} onWithdraw={onWithdraw} onClose={() => setWithdraw(false)} />}
    {confirm?.status === '取消匹配' && <ConfirmationDialog overlayId="companion-workbench-cancel-match-confirm" illustrationKind="cancelMatch" title="取消抢单" message="需要和老板确认后再取消，否则老板可能会投诉你哦~" confirmLabel="确认取消抢单" onCancel={() => setConfirm(null)} onConfirm={() => { w.cancelMatch(confirm.id); setConfirm(null) }} />}
    {confirmingAutomatic && confirm && <ConfirmationDialog overlayId="companion-workbench-auto-grab-confirm" title={`${confirm.status}？`} message={confirm.status === '开启自动抢单' ? '开启后将自动接受已开启服务的匹配请求，同时只接受一个匹配。正式订单仍需手动接受。' : '关闭后将由你手动接受匹配请求，当前已接受的匹配会保留。'} confirmLabel={`确认${confirm.status}`} onCancel={() => setConfirm(null)} onConfirm={() => { w.toggleAutomatic(confirm.status === '开启自动抢单'); setConfirm(null) }} />}
    {confirm && confirm.status !== '取消匹配' && !confirmingAutomatic && <ConfirmationDialog overlayId="companion-workbench-confirm" illustrationKind={confirm.status === '已取消' ? 'rejectOrder' : 'finishService'} title={confirm.status === '已取消' ? '拒绝订单？' : '完成服务？'} message={confirm.status === '已取消' ? '订单将自动取消并退款，同时通知玩家。' : '将通知玩家确认；24 小时未确认，订单自动完成。'} onCancel={() => setConfirm(null)} onDismiss={() => { setConfirm(null); setSelected(null) }} confirmLabel="确认" onConfirm={() => { w.updateOrder(confirm.id, confirm.status); setConfirm(null) }} />}
  </div>
}
