import './glass-specs.css'

const buttonCss = `.glass-button {
  min-height: 48px; padding: 0 16px;
  border: 0; border-radius: 9999px;
  color: #35322a; font-weight: 600;
  background: linear-gradient(155deg,
    rgb(255 255 255 / 85%),
    rgb(255 255 255 / 38%) 48%,
    rgb(220 216 205 / 32%));
  box-shadow: inset 0 1px 2px rgb(255 255 255 / 95%),
    inset 0 -2px 5px rgb(112 105 86 / 10%),
    0 3px 9px rgb(62 55 38 / 11%);
  backdrop-filter: blur(12px);
  transition: filter 160ms ease, transform 160ms ease;
}`
const primaryCss = `.glass-button--primary {
  color: #332800;
  background: linear-gradient(155deg,
    rgb(255 239 139 / 94%),
    rgb(255 214 10 / 78%) 52%,
    rgb(243 190 0 / 72%));
  box-shadow: inset 0 1px 2px rgb(255 255 255 / 85%),
    inset 0 -2px 5px rgb(157 112 0 / 12%),
    0 3px 9px rgb(165 124 0 / 16%);
}
.glass-button:hover:not(:disabled) { filter: brightness(1.05); }
.glass-button:active:not(:disabled) { transform: translateY(1px); }
.glass-button:focus-visible { outline: 2px solid #5b4a00; outline-offset: 2px; }
.glass-button:disabled { background: #e5e6eb; color: #69717e; box-shadow: none; }
.glass-button--primary:disabled {
  background: linear-gradient(155deg, rgb(255 239 139 / 94%),
    rgb(255 214 10 / 78%) 52%, rgb(243 190 0 / 72%));
  box-shadow: inset 0 1px 2px rgb(255 255 255 / 85%),
    inset 0 -2px 5px rgb(157 112 0 / 12%), 0 3px 9px rgb(165 124 0 / 16%);
}
@media (prefers-reduced-motion: reduce) {
  .glass-button { transition: none; }
}`
const profileCss = `.profile-glass {
  border: 1px solid rgb(255 255 255 / 80%);
  border-radius: 24px;
  background:
    radial-gradient(ellipse at 18% 100%, rgb(225 213 255 / 65%), transparent 48%),
    radial-gradient(ellipse at 95% 86%, rgb(255 224 131 / 65%), transparent 44%),
    linear-gradient(145deg, rgb(255 255 255 / 94%), rgb(247 248 252 / 88%));
  box-shadow: 0 16px 40px rgb(40 43 61 / 16%),
    inset 0 1px 1px rgb(255 255 255 / 95%);
  backdrop-filter: blur(20px);
}`
const floatCss = `.floating-glass {
  border: 0; border-radius: 16px;
  background:
    radial-gradient(ellipse at 10% 110%, rgb(221 211 255 / 76%), transparent 58%),
    radial-gradient(ellipse at 100% 90%, rgb(255 226 151 / 62%), transparent 54%),
    linear-gradient(145deg, rgb(255 255 255 / 94%), rgb(242 244 250 / 88%));
  box-shadow: 0 8px 24px rgb(40 43 61 / 16%),
    inset 0 1px 1px rgb(255 255 255 / 90%);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
}`
const matchCss = `.match-mini-glass {
  border: 2px solid #ffd24b; border-radius: 999px; color: #fff;
  background:
    radial-gradient(ellipse at 18% 0%, rgb(255 255 255 / 85%), transparent 30%),
    radial-gradient(ellipse at 78% 110%, #fff97b 0%, transparent 42%),
    linear-gradient(105deg, #ff5414 5%, #ff7c08 42%, #ffbe08 78%, #ffa600 100%);
  box-shadow: inset 0 2px 3px rgb(255 255 255 / 75%),
    inset 0 -3px 4px rgb(255 226 63 / 70%), 0 3px 9px rgb(255 167 0 / 35%);
  text-shadow: 0 1px 3px rgb(145 61 0 / 45%);
}
/* 边框流光与一键匹配按钮共用：见上方流光 CSS。 */`
const voiceCss = `@property --voice-glow-angle {
  syntax: "<angle>"; inherits: false; initial-value: 0deg;
}
.voice-minimized {
  isolation: isolate; border: 2px solid transparent; border-radius: 16px;
  background: linear-gradient(145deg, #fffdf4, #fff5de) padding-box,
    conic-gradient(from var(--voice-glow-angle), #ffb800, #fff3a3,
      #f98257, #b98aff, #ffe563, #ffb800) border-box;
  box-shadow: 0 0 12px rgb(255 185 22 / 40%),
    0 0 20px rgb(197 128 255 / 20%), inset 0 1px 1px rgb(255 255 255 / 95%);
  animation: voice-border-flow 2.8s linear infinite;
}
@keyframes voice-border-flow { to { --voice-glow-angle: 360deg; } }
@media (prefers-reduced-motion: reduce) { .voice-minimized { animation: none; } }`
const sidebarCss = `.sidebar-item.is-active {
  border: 1px solid rgb(255 255 255 / 85%); border-radius: 12px;
  background: linear-gradient(155deg, rgb(255 255 255 / 96%),
    rgb(255 241 192 / 88%) 55%, rgb(244 203 112 / 65%));
  box-shadow: inset 0 1px 2px rgb(255 255 255 / 98%),
    inset 0 -2px 5px rgb(157 112 0 / 12%), 0 3px 9px rgb(130 91 37 / 18%);
  -webkit-backdrop-filter: blur(12px) saturate(135%);
  backdrop-filter: blur(12px) saturate(135%);
}`
const filterCss = `.game-filter.is-active {
  border-color: transparent; color: #332800;
  background: linear-gradient(155deg, rgb(255 250 219 / 96%) 0%,
    rgb(255 231 135 / 88%) 52%, rgb(255 214 65 / 76%) 100%);
  box-shadow: inset 0 1px 1px rgb(255 255 255 / 90%),
    inset 0 -2px 4px rgb(166 122 0 / 10%), 0 2px 5px rgb(124 91 0 / 10%);
}
.game-filter.is-active:hover { filter: brightness(.97); }
.game-filter:focus-visible { outline: 2px solid #795c00; outline-offset: 2px; }`
const cascadeCss = `.match-choice.is-selected {
  color: #332800;
  background: linear-gradient(155deg, rgb(255 250 219 / 96%) 0%,
    rgb(255 231 135 / 88%) 52%, rgb(255 214 65 / 76%) 100%);
  box-shadow: inset 0 0 0 1px #e6b800,
    inset 0 2px 2px rgb(255 255 255 / 90%),
    inset 0 -2px 4px rgb(166 122 0 / 10%), 0 2px 5px rgb(124 91 0 / 10%);
}
.match-choice:focus-visible { outline: 2px solid #795c00; outline-offset: 2px; }`

function CodeCard({title,children}: {title:string; children:string}) { return <section className="glass-code-card"><h3>{title}</h3><pre><code>{children}</code></pre></section> }
export function GlassButtonSpecs() { return <section className="glass-specs"><div className="guide-section-title"><h2>液态玻璃按钮 · 开发参数</h2><span>CSS 示例对应现有 GlassButton</span></div><div className="glass-specs-grid"><CodeCard title="次要按钮">{buttonCss}</CodeCard><CodeCard title="主按钮与状态">{primaryCss}</CodeCard></div><p className="glass-specs-note">渐变与透明度叠加在真实背景上；先绘制半透明色层，再模糊背后内容，最后叠加内高光和外阴影。无模糊支持时渐变仍可呈现。主按钮黄底深字；焦点、禁用与减少动态效果状态按上方实现。</p></section> }
export function GlassPanelSpecs() { return <section className="glass-specs panel-glass-specs"><div className="guide-section-title"><h2>液态玻璃面板 · 开发参数</h2><span>与上方对应的客户端样式一致</span></div><div className="glass-specs-grid three"><CodeCard title="个人快捷面板">{profileCss}</CodeCard><CodeCard title="录屏悬浮面板">{floatCss}</CodeCard><CodeCard title="匹配缩小态">{matchCss}</CodeCard><CodeCard title="语音房缩小态与流光">{voiceCss}</CodeCard></div><p className="glass-specs-note">多层背景从前到后绘制，半透明色层叠加背后的内容；内阴影形成高光。录屏指示色：录制 #ED4A43、暂停 #89919F。语音房缩小态覆盖通用玻璃背景，采用暖白底与彩色流光边框。完整一键匹配面板使用深色标题与白色内容区。</p></section> }

export function GlassSelectionSpecs() { return <section className="glass-specs"><div className="guide-section-title"><h2>选中态 · 液态玻璃开发参数</h2><span>颜色、材质与焦点</span></div><div className="glass-specs-grid three"><CodeCard title="核心框架 · 导航选中">{sidebarCss}</CodeCard><CodeCard title="游戏与分类筛选选中">{filterCss}</CodeCard><CodeCard title="匹配与级联选项选中">{cascadeCss}</CodeCard></div><p className="glass-specs-note">导航使用半透明渐变与背景模糊；游戏筛选和级联选项使用半透明渐变及内外高光，当前实现未设置背景模糊。级联选项的黄色内描边不同于游戏筛选的透明边框。</p></section> }
