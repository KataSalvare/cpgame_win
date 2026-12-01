import '@/prototypes/game-companion-client/style.css'
import '@/prototypes/game-companion-client/high-fidelity.css'
import '@/prototypes/game-companion-client/order-tables.css'
import './status-tag-guide.css'

const orderGroups = [
  { title: '我的下单', statuses: ['待支付', '待接单', '待服务', '服务中', '已暂停', '待确认', '待陪玩确认', '已完成', '已取消'] },
  { title: '我的接单', statuses: ['待接单', '待服务', '服务中', '已暂停', '待玩家确认', '待陪玩确认', '已完成', '已取消', '退款'] },
  { title: '考生订单', statuses: ['待支付', '待考核', '审核中', '已通过', '未通过', '已取消'] },
  { title: '考官订单', statuses: ['待考核', '审核中', '已通过', '未通过'] },
]
const palette: Record<string, string> = {
  待支付: '#AD650C / #FFF8ED / #F1D8B4', 待接单: '#AD650C / #FFF8ED / #F1D8B4', 待服务: '#AD650C / #FFF8ED / #F1D8B4', 待确认: '#AD650C / #FFF8ED / #F1D8B4', 待陪玩确认: '#AD650C / #FFF8ED / #F1D8B4', 待玩家确认: '#AD650C / #FFF8ED / #F1D8B4', 待考核: '#AD650C / #FFF8ED / #F1D8B4', 审核中: '#AD650C / #FFF8ED / #F1D8B4',
  服务中: '#2F66C5 / #EFF6FF / #C8DDF6', 已完成: '#287A4B / #EFF9F2 / #C8E7D1', 已通过: '#287A4B / #EFF9F2 / #C8E7D1', 退款: '#C9362B / #FFF2F1 / #F2CFCA', 未通过: '#C9362B / #FFF2F1 / #F2CFCA', 已暂停: '#667085 / #F4F5F7 / #D9DFE7', 已取消: '#667085 / #F4F5F7 / #D9DFE7',
}
const profileStatuses = [
  { status: '空闲中', colors: '#237749 / #E8F6EE' },
  { status: '接单中', colors: '#A94B0A / #FFF0DF' },
  { status: '服务中', colors: '#A94B0A / #FFF0DF' },
  { status: '休息中', colors: '#5F6772 / #EDF0F3' },
  { status: '暂不接单', colors: '#4E5969 / transparent / #86909C' },
]
export function StatusTagGuide() {
  return <div className="status-tag-guide" data-prototype-palette="high-fidelity">
    <div className="guide-section-title"><h2>用户主页 · 接单状态</h2><span>文字 / 背景</span></div>
    <section className="status-tag-guide__card"><div className="status-tag-guide__items game-companion-client">{profileStatuses.map(({ status, colors }) => <div className="status-tag-guide__item" key={status}><span className="client-status" data-person-status={status}>{status}</span><code>{colors}</code></div>)}</div><p>标签字号 12 px，内边距 3 × 7 px，圆角 4 px；“暂不接单”沿用当前默认样式。</p></section>
    <div className="guide-section-title"><h2>订单状态</h2><span>文字 / 背景 / 边框</span></div>
    <div className="status-tag-guide__grid">{orderGroups.map(group => <section className="status-tag-guide__card" key={group.title}><h3>{group.title}</h3><div className="game-companion-client"><div className="orders-list status-tag-guide__items">{group.statuses.map(status => <div className="status-tag-guide__item" key={status}><span className="order-item__status" data-status={status}>{status}</span><code>{palette[status]}</code></div>)}</div></div></section>)}</div>
    <p className="status-tag-guide__note">我的下单中，底层“待用户确认”显示为“待确认”；提前结束申请显示“待陪玩确认”。“退款”是我的接单筛选项，沿用现有退款标签颜色。</p>
  </div>
}
