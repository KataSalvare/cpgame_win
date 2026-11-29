import { NotificationToast } from '@/components/WindowsClient'
import { WorkbenchNotifications } from '@/prototypes/game-companion-client/components/WorkbenchNotifications'
import { useWorkbenchLogic } from '@/prototypes/game-companion-client/hooks/useWorkbenchLogic'
import { initialVoiceCallNotifications, initialVoiceInvitations } from '@/prototypes/game-companion-client/data/socialMockData'
import '@/prototypes/game-companion-client/workbench.css'
import './notification-specs.css'

const noop = () => {}
const colors = [
  ['匹配请求', 'rgba(255, 251, 231, .97) → rgba(255, 237, 175, .90)', 'rgba(225, 189, 87, .45)'],
  ['订单通知', 'rgba(247, 251, 255, .97) → rgba(221, 236, 255, .90)', 'rgba(133, 174, 223, .40)'],
  ['呼叫通知', 'rgba(246, 255, 252, .97) → rgba(220, 244, 236, .90)', 'rgba(135, 191, 176, .40)'],
  ['邀请进房', 'rgba(255, 249, 251, .97) → rgba(255, 230, 239, .90)', 'rgba(234, 166, 190, .40)'],
  ['系统通知', 'rgba(250, 248, 255, .96) → rgba(238, 233, 250, .90)', 'rgba(181, 173, 213, .35)'],
]
export function NotificationSpecs() {
 const logic = useWorkbenchLogic()
 return <><section className="notification-guide"><div className="guide-section-title"><h2>Toast 轻提示</h2></div><div className="toast-guide-grid"><div className="toast-guide-stage"><NotificationToast variant="success" message="保存成功" /></div><div className="toast-guide-stage"><NotificationToast variant="warning" message="请选择送礼对象" /></div><div className="toast-guide-stage"><NotificationToast variant="error" message="操作失败，请重试" /></div></div><p className="toast-guide-note">相对 1920 × 1080 客户端画布顶部居中，距顶 56 px；高度至少 44 px，宽度随内容变化，最大 480 px。深灰底 #292B33、白色 14 px 文字、18 px 状态图标、12 px 圆角；成功 #67D99A、警告 #FFD60A、错误 #FF7770。关闭按钮与展示时长沿用各场景行为。</p></section><section className="notification-guide"><div className="guide-section-title"><h2>客户端卡片通知</h2><span>全部通知样式 · 复用客户端通知组件</span></div><div className="notification-guide-layout"><div className="notification-guide-stage game-companion-client"><WorkbenchNotifications logic={logic} mode="all" voiceCallNotifications={initialVoiceCallNotifications} voiceInvitations={initialVoiceInvitations} onMarkAllRead={noop} onClose={noop} onOpenVoiceCall={noop} onIgnoreVoiceCall={noop} onIgnoreVoiceInvitation={noop} onAcceptVoiceInvitation={noop}/></div><div className="notification-guide-details"><h3>尺寸与材质</h3><p>卡片宽 360 px，间距 8 px，内边距 10 × 12 px，圆角 12 px，边框 1 px；内容高度随文字变化。</p><p>浅色半透明渐变，背景模糊 16 px；白色内高光与柔和外阴影。操作按钮高 28 px、胶囊圆角，使用主次液态玻璃按钮。</p><h3>类型配色</h3><table><thead><tr><th>类型</th><th>145° 背景渐变</th><th>边框</th></tr></thead><tbody>{colors.map(([name,background,border])=><tr key={name}><th>{name}</th><td><code>{background}</code></td><td><code>{border}</code></td></tr>)}</tbody></table><p>全部通知含匹配（试音 / 不试音）、订单、呼叫、邀请进房及系统卡片；示例仅展示外观，操作不会处理真实通知。</p></div></div></section></>
}
