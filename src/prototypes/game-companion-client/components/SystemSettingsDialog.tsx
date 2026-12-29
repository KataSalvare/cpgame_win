import { useEffect, useRef, useState, type FormEvent } from 'react'
import { MenuIcon } from './MenuIcon'
import { DialogPanel } from '@/components/WindowsClient'
import { agreements, latestVersion, settingsTabs, type Agreement, type Appearance, type SettingsTab } from '../data/systemSettingsMockData'
import type { useSystemSettings } from '../hooks/useSystemSettings'
import platformLogo from '../assets/platform-logo.webp'
import { AgreementDialog } from './AgreementDialog'
import { SettingsModule } from './SettingsModule'
import { SettingChoices } from './SettingChoices'
import { AudioSettingsContent } from './AudioSettingsContent'
import { ConfirmationDialog } from './ConfirmationDialog'
import { NotificationSettingsContent } from './NotificationSettingsContent'

type Settings = ReturnType<typeof useSystemSettings>
type Props = {
  session: Settings
  appearance: Appearance
  onChangeAppearance: (appearance: Appearance) => void
  tab: SettingsTab
  onTabChange: (tab: SettingsTab) => void
  onClose: () => void
  onLogout: () => void
  onUpdate: () => void
}

function FolderPath({ label, path, onChange }: { label: string; path: string; onChange: (path: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [opened, setOpened] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const editing = draft !== null

  function finish() {
    setDraft(null)
    setError('')
    input.current?.focus()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (draft === null) return
    const normalized = draft.trim().replaceAll('/', '\\')
    const valid = /^(?:[a-z]:\\|\\\\[^\\]+\\[^\\]+)/i.test(normalized)
      && !/[<>"|?*]/.test(normalized) && ![...normalized].some(char => char.charCodeAt(0) < 32)
      && !normalized.slice(2).includes(':')
    if (!valid) {
      setError('请输入有效的 Windows 绝对路径或 UNC 路径。')
      return
    }
    onChange(normalized)
    finish()
  }

  return <form className="system-settings-row system-folder" onSubmit={submit}>
    <label htmlFor={label}>{label}</label>
    <div className="system-settings-path">
      <input ref={input} id={label} readOnly={!editing} value={draft ?? path} title={draft ?? path} spellCheck={false}
        aria-invalid={Boolean(error)} onChange={event => { setDraft(event.target.value); setError('') }}
        onKeyDown={event => {
          if (event.key === 'Escape' && editing) {
            event.stopPropagation()
            finish()
          }
        }} />
      <button type="button" hidden={editing} className="client-button client-button--secondary"
        onClick={() => {
          setOpened(false)
          setDraft(path)
          input.current?.focus()
          input.current?.select()
        }}>更改</button>
      {editing ? <>
        <button type="button" className="client-button client-button--secondary" onClick={finish}>取消</button>
        <button type="submit" className="client-button client-button--primary">确认</button>
      </> : <button type="button" className="client-button client-button--secondary" title="打开文件夹" aria-label={'打开' + label + '文件夹'}
        onClick={() => setOpened(true)}><MenuIcon name="folder" size={16} />打开</button>}
    </div>
    {error && <p className="personal-setting-error" role="alert">{error}</p>}
    {opened && <small role="status">打开文件夹（演示） {path}</small>}
  </form>
}

const agreementIcons = { 用户协议: 'document', 隐私协议: 'privacy', 陪玩协议: 'workbench' } as const

function About({ session, onUpdate }: Pick<Props, 'session' | 'onUpdate'>) {
  const [result, setResult] = useState<'idle' | 'checking' | 'latest' | 'available' | 'failed'>('idle')
  const [agreement, setAgreement] = useState<Agreement | null>(null)
  const [logFeedback, setLogFeedback] = useState('')
  const logText = session.logs.map(log => [log.time, log.level, log.event].join('  ')).join('\n')
  const timer = useRef<number>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const messages = {
    idle: '',
    checking: '检查中…',
    latest: '已是最新版本',
    available: '发现新版本 ' + latestVersion,
    failed: '检查失败，请重试',
  }

  function checkUpdate() {
    setResult('checking')
    timer.current = window.setTimeout(() => {
      const status = !navigator.onLine ? 'failed' : session.version === latestVersion ? 'latest' : 'available'
      setResult(status)
      session.logEvent(messages[status], status === 'failed' ? '错误' : '信息')
    }, 600)
  }

  async function copyLogs() {
    try {
      await navigator.clipboard.writeText(logText)
      setLogFeedback('已复制日志')
    } catch {
      setLogFeedback('复制失败，请重试')
    }
  }

  function downloadLogs() {
    const file = new Blob(['\uFEFF', logText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(file)
    const link = document.createElement('a')
    link.href = url
    link.download = '超速电竞-系统日志.txt'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setLogFeedback('已发起下载')
  }

  return <>
    <section className="settings-module system-about-brand">
      <img className="client-platform-logo" src={platformLogo} alt="" />
      <div>
        <h3>超速电竞</h3>
        <p>当前版本 {session.version}</p>
      </div>
      <div className="system-settings-actions">
        <span role="status">{messages[result]}</span>
        {result === 'available'
          ? <button type="button" className="client-button client-button--primary" onClick={onUpdate}>查看更新</button>
          : <button type="button" className="client-button client-button--secondary" onClick={checkUpdate} disabled={result === 'checking'}>检查更新</button>}
      </div>
    </section>
    <section className="settings-module system-about-logs">
      <h3>系统日志</h3>
      <span role="status">{session.logs.length ? logFeedback : '暂无日志'}</span>
      <div className="system-settings-actions">
        <button type="button" className="client-button client-button--secondary" disabled={!session.logs.length}
          onClick={() => void copyLogs()}><MenuIcon name="copy" size={16} />复制日志</button>
        <button type="button" className="client-button client-button--secondary" disabled={!session.logs.length}
          onClick={downloadLogs}><MenuIcon name="update" size={16} />下载日志</button>
      </div>
    </section>
    <section className="settings-module system-agreements">
      <h3>服务协议</h3>
      {agreements.map(item => {
        return <button key={item} type="button" onClick={() => setAgreement(item)}>
          <MenuIcon name={agreementIcons[item]} size={18} />{item}<MenuIcon name="chevron-right" size={18} />
        </button>
      })}
    </section>
    {agreement && <AgreementDialog agreement={agreement} overlayId="system-settings-agreement" onClose={() => setAgreement(null)} />}
  </>
}

export function SystemSettingsDialog({ session, appearance, onChangeAppearance, tab, onTabChange, onClose, onLogout, onUpdate }: Props) {
  const [confirm, setConfirm] = useState<'reset' | 'logout' | null>(null)
  const { settings, changeSettings } = session
  const onError = () => session.logEvent('声音播放失败', '错误')

  return <>
    <DialogPanel overlayId="client-system-settings" title="系统设置" width={960} className="system-settings-dialog"
      onClose={onClose} onEscape={onClose}>
      <nav aria-label="系统设置分类">
        {settingsTabs.map(({ id, label, icon }) => <button key={id} type="button"
          aria-current={tab === id ? 'true' : undefined} onClick={() => onTabChange(id)}>
          <MenuIcon name={icon} size={20} />{label}
        </button>)}
        <button className="system-settings-logout" type="button" onClick={() => setConfirm('logout')}><MenuIcon name="logout" size={20} />退出登录</button>
      </nav>
      <section className={'system-settings-content system-settings-' + tab} key={tab} data-reveal-overlay={'client-system-settings-' + tab} aria-label={settingsTabs.find(item => item.id === tab)?.label}>
        {tab === 'voice' && <AudioSettingsContent settings={settings} onChange={changeSettings} onError={onError} />}
        {tab === 'notifications' && <SettingsModule title="消息提醒" description="每类通知的文字和声音可独立开关，点击试音可试听当前声音。">
          <NotificationSettingsContent preferences={session.notifications} onChange={session.changeNotifications} onError={onError} />
        </SettingsModule>}
        {tab === 'tools' && <SettingsModule title="录制文件" description="更改保存位置后，新录制的文件会保存到新目录。">
          <FolderPath label="屏幕录制本地路径" path={settings.screenRecordingPath} onChange={screenRecordingPath => changeSettings({ screenRecordingPath })} />
          <FolderPath label="房间录音本地路径" path={settings.roomRecordingPath} onChange={roomRecordingPath => changeSettings({ roomRecordingPath })} />
        </SettingsModule>}
        {tab === 'general' && <>
          <SettingChoices title="主题外观" description="外观偏好保存在这台电脑上。" value={appearance} onChange={onChangeAppearance} options={[
            { value: 'light', label: '浅色模式', description: '使用明亮的界面背景' },
            { value: 'dark', label: '黑夜模式', description: '降低界面亮度，适合夜间使用' },
          ]} />
          <SettingChoices title="聊天发送方式" description="适用于私聊、群聊和房间聊天。" value={settings.chatSendMode} onChange={chatSendMode => changeSettings({ chatSendMode })} options={[
            { value: 'enter', label: 'Enter 发送', description: '按 Shift + Enter 换行' },
            { value: 'ctrlEnter', label: 'Ctrl + Enter 发送', description: '按 Enter 换行' },
          ]} />
          <SettingChoices title="关闭按钮行为" description="决定点击客户端右上角 × 时的操作。" value={settings.closeBehavior} onChange={closeBehavior => changeSettings({ closeBehavior })} options={[
            { value: 'ask', label: '每次询问', description: '关闭时选择最小化或退出' },
            { value: 'minimize', label: '最小化到托盘', description: '隐藏窗口，继续在后台运行' },
            { value: 'exit', label: '退出客户端', description: '关闭窗口并结束运行' },
          ]} />
          <button type="button" className="client-button client-button--secondary system-settings-reset" onClick={() => setConfirm('reset')}>恢复全部默认</button>
        </>}
        {tab === 'about' && <About key={session.version} session={session} onUpdate={onUpdate} />}
      </section>
    </DialogPanel>
    {confirm === 'reset' && <ConfirmationDialog overlayId="system-settings-reset" title="恢复全部默认"
      message="语音、通知、工具箱和通用设置都将恢复默认值。" confirmLabel="恢复默认"
      onCancel={() => setConfirm(null)} onConfirm={() => { session.reset(); onChangeAppearance('light'); setConfirm(null) }} />}
    {confirm === 'logout' && <ConfirmationDialog overlayId="system-settings-logout" title="退出登录"
      message="确认退出当前账号并返回登录页吗？" confirmLabel="确认退出"
      onCancel={() => setConfirm(null)} onConfirm={onLogout} />}
  </>
}
