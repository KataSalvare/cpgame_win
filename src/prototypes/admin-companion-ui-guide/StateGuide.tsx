import { GlassButton } from '@/themes/yellow-black-companion/components'
import loading from './assets/state-loading.webp'
import empty from './assets/state-empty.webp'
import error from './assets/state-error.webp'
import './state-guide.css'

const examples = [
  { title: '加载中', image: loading, message: '正在加载，请稍候' },
  { title: '空数据', image: empty, message: '暂无数据' },
  { title: '异常', image: error, message: '加载失败，请稍后重试', action: '重新加载' },
]

export function StateGuide() {
  return <div className="companion-guide state-guide" data-prototype-palette="high-fidelity"><header className="guide-header"><div><span>黄黑陪玩平台 / UI 说明</span><h1>页面状态</h1></div><div className="guide-header-meta">Windows 客户端组件</div></header><main className="guide-content"><div className="guide-section-title"><h2>页面状态</h2><span>内容区域居中展示</span></div><div className="state-guide__grid">{examples.map(item => <section className="state-guide__card" key={item.title}><h3>{item.title}</h3><div className="state-guide__canvas" role={item.title === '加载中' ? 'status' : undefined}><img src={item.image} alt="" /><p>{item.message}</p>{item.action && <GlassButton onClick={() => {}}>{item.action}</GlassButton>}</div></section>)}</div><p className="state-guide__spec">插图 112 × 112 px · 文字 14 px · 图文间距 12 px · 操作间距 20 px · 按钮高度 48 px。状态置于内容区域中央；异常时提供重试入口。</p></main></div>
}
