import { FeedbackToast } from '../../components/FeedbackToast'
import { DialogIllustration } from '../../components/DialogIllustration'
import { useEffect, useState, type FormEvent } from 'react'
import { Coins, Monitor, WalletCards } from 'lucide-react'
import { MenuIcon } from '../../components/MenuIcon'
import { DialogPanel } from '@/components/WindowsClient'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { type SecurityView } from './profileTypes'

const mockDevices = [
  { id: 'device-current', name: 'Windows 客户端', detail: '本设备 · 当前登录', current: true },
  { id: 'device-laptop', name: 'Windows 笔记本', detail: '最近登录：今天 09:42', current: false },
  { id: 'device-phone', name: 'Android 设备', detail: '最近登录：10 月 26 日', current: false },
]

function maskPhone(phone: string) {
  return phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
}

let demoLoginPassword = ''

export function AccountSecurityDialog({ initialView = 'overview', phone, onSavePhone, endedDeviceIds, onEndDevice, diamondBalance, beanBalance, realNameEntryClicks, onRealNameEntryClick, onNavigateClosure, onBackFromRealName, onReturnLogin, onOpenSupport, onClose }: {
  initialView?: SecurityView
  phone: string
  onSavePhone: (phone: string) => void
  endedDeviceIds: string[]
  onEndDevice: (deviceId: string) => void
  diamondBalance: number
  beanBalance: number
  realNameEntryClicks: number
  onRealNameEntryClick: () => boolean
  onNavigateClosure: () => void
  onBackFromRealName: () => void
  onReturnLogin: () => void
  onOpenSupport: () => void
  onClose: () => void
}) {
  const [view, setView] = useState<SecurityView>(initialView)
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [newPhone, setNewPhone] = useState('')
  const [code, setCode] = useState('')
  const [pendingDeviceId, setPendingDeviceId] = useState<string | null>(null)
  const [termsAccepted, setTermsAccepted] = useState(false)
  const [warningAccepted, setWarningAccepted] = useState(false)
  const [codeSent, setCodeSent] = useState(false)
  const [codeCountdown, setCodeCountdown] = useState(0)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  useEffect(() => {
    if (view !== 'phone' || codeCountdown <= 0) return
    const timer = window.setTimeout(() => setCodeCountdown((seconds) => seconds - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [codeCountdown, view])
  const backToOverview = () => { setView('overview'); setError(''); setFeedback('') }
  const beginAccountClosure = () => {
    setView('closure-terms')
    setTermsAccepted(false)
    setWarningAccepted(false)
    setNewPhone('')
    setCode('')
    setCodeSent(false)
    setError('')
    setFeedback('')
    onNavigateClosure()
  }
  const changePhone = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!/^1\d{10}$/.test(newPhone)) { setError('请输入正确的 11 位手机号。'); return }
    if (!/^\d{6}$/.test(code)) { setError('请输入 6 位数字验证码。'); return }
    onSavePhone(newPhone)
    setNewPhone('')
    setCode('')
    setView('overview')
    setFeedback('手机号已更新')
  }
  const completeClosure = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!/^1\d{10}$/.test(newPhone)) { setError('请输入正确的 11 位手机号。'); return }
    setView('closure-complete')
  }
  const pendingDevice = mockDevices.find((device) => device.id === pendingDeviceId)
  const activeTitle = view === 'overview' ? '账号安全' : view === 'real-name' ? '实名认证信息' : view === 'password' ? (demoLoginPassword ? '修改登录密码' : '创建登录密码') : view === 'phone' ? '修改手机号' : view === 'devices' ? '登录设备' : view.startsWith('closure') ? '注销账号' : '结束登录'
  const activeDescription = view === 'password' ? '' : view === 'overview' ? '管理账号信息和登录设备。' : view === 'real-name' ? '当前账号已完成实名认证。' : view === 'phone' ? '验证新手机号后更新绑定信息。' : view === 'devices' ? '查看并管理登录中的设备。' : view === 'closure-terms' ? '请阅读注销账号协议。' : view === 'closure-warning' ? '请确认注销后果及账户余额。' : view === 'closure-phone' ? '验证绑定手机号后完成注销。' : view === 'closure-complete' ? '' : '确认结束该设备登录。'
  if (pendingDevice) return <ConfirmationDialog overlayId="account-security-dialog" title="结束登录"
    message={activeDescription} confirmLabel="确认结束登录" onCancel={() => setPendingDeviceId(null)} onDismiss={onClose}
    onConfirm={() => { onEndDevice(pendingDevice.id); setPendingDeviceId(null); setFeedback('已结束该设备的登录') }}>
    <div className="personal-setting-confirm"><strong>结束「{pendingDevice.name}」的登录？</strong></div>
  </ConfirmationDialog>
  const footer = view === 'overview' ? null : view === 'closure-complete'
      ? <><button type="button" className="client-button client-button--secondary" onClick={onOpenSupport}>联系客服</button><button type="button" className="client-button client-button--primary" onClick={onReturnLogin}>返回登录</button></>
      : view === 'devices' || view === 'real-name'
      ? <button type="button" className="client-button client-button--primary personal-security-back" onClick={() => { backToOverview(); if (view === 'real-name') onBackFromRealName() }}>返回</button>
      : view === 'password'
        ? <><button type="button" className="client-button client-button--secondary" onClick={backToOverview}>返回</button><button type="submit" form="personal-password-form" className="client-button client-button--primary">确认</button></>
      : view === 'phone'
        ? <><button type="button" className="client-button client-button--secondary" onClick={backToOverview}>返回</button><button type="submit" form="personal-phone-form" className="client-button client-button--primary">确认更换</button></>
        : view === 'closure-terms'
          ? <><button type="button" className="client-button client-button--secondary" onClick={backToOverview}>返回</button><button type="button" className="client-button client-button--primary" disabled={!termsAccepted} onClick={() => { setView('closure-warning'); setError('') }}>下一步</button></>
          : view === 'closure-warning'
            ? <><button type="button" className="client-button client-button--secondary" onClick={() => setView('closure-terms')}>返回</button><button type="button" className="client-button client-button--primary" disabled={!warningAccepted} onClick={() => { setView('closure-phone'); setError('') }}>下一步</button></>
            : <><button type="button" className="client-button client-button--secondary" onClick={() => setView('closure-warning')}>返回</button><button type="submit" form="account-closure-phone-form" className="client-button client-button--primary">确认注销</button></>
  return <DialogPanel overlayId="account-security-dialog" className={view === 'real-name' ? 'identity-flow-dialog identity-flow-dialog--verified' : view.startsWith('closure-') ? `personal-closure-dialog${view === 'closure-complete' ? ' personal-closure-dialog--complete' : ''}` : undefined} title={activeTitle} description={activeDescription} onClose={onClose} width={480} footer={footer}>
    {view === 'overview' ? <div className="personal-security-menu">
        <button type="button" className="personal-security-menu__row" onClick={() => { if (onRealNameEntryClick()) setView('real-name') }}><span><strong>实名认证</strong><small>{realNameEntryClicks === 0 ? '已实名' : '未实名'}</small></span><MenuIcon name="chevron-right" size={17} /></button>
        <button type="button" className="personal-security-menu__row" onClick={() => { setView('phone'); setError(''); setFeedback(''); setCodeSent(false); setNewPhone(''); setCode('') }}><span><strong>手机号</strong><small>{maskPhone(phone)}</small></span><MenuIcon name="chevron-right" size={17} /></button>
        <button type="button" className="personal-security-menu__row" onClick={() => { setOldPassword(''); setNewPassword(''); setConfirmPassword(''); setError(''); setView('password') }}><span><strong>登录密码</strong><small>{demoLoginPassword ? '已设置' : '未设置'}</small></span><MenuIcon name="chevron-right" size={17} /></button>
        <button type="button" className="personal-security-menu__row" onClick={() => { setView('devices'); setError('') }}><span><strong>登录设备</strong><small>{mockDevices.filter((device) => !endedDeviceIds.includes(device.id)).length} 台设备</small></span><MenuIcon name="chevron-right" size={17} /></button>
        <button type="button" className="personal-security-menu__row is-danger" onClick={beginAccountClosure}><span><strong>注销账号</strong><small>注销后账号相关信息将按协议处理</small></span><MenuIcon name="chevron-right" size={17} /></button>
        {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
      </div>
      : view === 'password' ? <form id="personal-password-form" className="personal-security-form" onSubmit={(event) => { event.preventDefault(); if (demoLoginPassword && oldPassword !== demoLoginPassword) return setError('原密码不正确。'); if (!newPassword) return setError('请输入新密码。'); if (newPassword !== confirmPassword) return setError('两次输入的密码不一致。'); demoLoginPassword = newPassword; setOldPassword(''); setNewPassword(''); setConfirmPassword(''); setError(''); setView('overview'); setFeedback('登录密码已保存') }}>{demoLoginPassword && <label className="personal-setting-field">原密码<input type="password" autoComplete="current-password" value={oldPassword} onChange={(event) => setOldPassword(event.target.value)} placeholder="请输入原密码" /></label>}<label className="personal-setting-field">新密码<input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="请输入新密码" /></label><label className="personal-setting-field">确认新密码<input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="请再次输入新密码" /></label>{error && <p className="personal-setting-error" role="alert">{error}</p>}</form>
      : view === 'phone' ? <form id="personal-phone-form" className="personal-security-form" onSubmit={changePhone}><div className="personal-bound-phone"><span>当前手机号</span><strong>{maskPhone(phone)}</strong></div><label className="personal-setting-field" htmlFor="personal-new-phone">新手机号<input id="personal-new-phone" type="tel" inputMode="numeric" maxLength={11} placeholder="请输入 11 位手机号" value={newPhone} onChange={(event) => { setNewPhone(event.target.value.replace(/\D/g, '').slice(0, 11)); setError('') }} /></label><div className="personal-setting-field"><label htmlFor="personal-phone-code">验证码</label><div className="personal-code-field"><input id="personal-phone-code" inputMode="numeric" maxLength={6} placeholder="输入 6 位验证码" value={code} onChange={(event) => { setCode(event.target.value.replace(/\D/g, '').slice(0, 6)); setError('') }} /><button type="button" className="client-button client-button--secondary" disabled={codeCountdown > 0} onClick={() => { if (!/^1\d{10}$/.test(newPhone)) { setError('请先输入正确的 11 位手机号。'); return } setCodeSent(true); setCodeCountdown(60); setFeedback('验证码已发送（演示：任意 6 位数字均可通过）'); setError('') }}>{codeCountdown > 0 ? `${codeCountdown}秒后重新获取` : codeSent ? '重新获取' : '获取验证码'}</button></div></div>{error && <p className="personal-setting-error" role="alert">{error}</p>}{feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}</form>
      : view === 'real-name' ? <dl className="personal-real-name-details"><div><dt>姓名</dt><dd>张**</dd></div><div><dt>身份证</dt><dd>350***********0014</dd></div></dl>
      : view === 'devices' ? <div className="personal-device-list">{mockDevices.filter((device) => !endedDeviceIds.includes(device.id)).map((device) => <article key={device.id}><span className="personal-device-icon"><Monitor size={17} /></span><div><strong>{device.name}{device.current && <small>当前设备</small>}</strong><span>{device.detail}</span></div>{device.current ? <span className="personal-device-current">当前使用</span> : <button type="button" className="client-button client-button--secondary" onClick={() => setPendingDeviceId(device.id)}>结束登录</button>}</article>)}{mockDevices.every((device) => endedDeviceIds.includes(device.id)) && <p className="personal-setting-empty">暂无其他登录设备</p>}{feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}</div>
      : view === 'closure-terms' ? <div className="personal-closure-content"><div className="personal-closure-terms"><h3>注销账号协议</h3><p>请在继续前仔细阅读。以下内容为原型演示文案，正式协议以平台公布内容为准。</p><h4>一、注销后的影响</h4><p>账号注销完成后，账号资料、历史数据及内容记录将按平台规则处理；注销操作不可撤回。</p><h4>二、注销前请确认</h4><p>请确认账号不存在未完成订单、待处理售后或其他未结束事项。注销后，已产生的权益及服务将无法继续使用。</p><h4>三、账户资产</h4><p>账户中的金豆、糖豆、优惠券及其他权益，请在注销前妥善处理。注销完成后，剩余资产将无法继续使用或找回。</p><h4>四、账号关联</h4><p>注销后，原手机号可按平台规则重新注册；账号历史信息无法恢复。</p></div><label className="personal-closure-check"><input type="checkbox" checked={termsAccepted} onChange={(event) => setTermsAccepted(event.target.checked)} /><span>我已阅读并同意《注销账号协议》</span></label></div>
      : view === 'closure-warning' ? <div className="personal-closure-content"><div className="personal-closure-warning"><p>您即将注销账号，<strong>注销操作不可撤回</strong>。</p><ul><li>账号下的资料、历史数据与内容记录将按平台规则处理，无法恢复。</li><li>账号下资产及权益将失效，请提前妥善处理。</li><li>正在进行中的订单、服务或售后可能影响注销，请确认已处理完毕。</li></ul></div><section className="personal-closure-balance"><h3>钱包余额</h3><div><span><Coins size={17} />金豆</span><strong>{diamondBalance.toLocaleString('zh-CN')}</strong></div><div><span><WalletCards size={17} />糖豆</span><strong>{beanBalance.toLocaleString('zh-CN')}</strong></div></section><label className="personal-closure-check"><input type="checkbox" checked={warningAccepted} onChange={(event) => setWarningAccepted(event.target.checked)} /><span>我已阅读并理解注销带来的全部损失。</span></label></div>
      : view === 'closure-phone' ? <form id="account-closure-phone-form" className="personal-security-form" onSubmit={completeClosure}><label className="personal-setting-field" htmlFor="account-closure-phone">手机号<input id="account-closure-phone" type="tel" inputMode="numeric" maxLength={11} placeholder="请输入绑定手机号" value={newPhone} onChange={(event) => setNewPhone(event.target.value.replace(/\D/g, '').slice(0, 11))} /></label><div className="personal-setting-field"><label htmlFor="account-closure-code">验证码</label><div className="personal-code-field"><input id="account-closure-code" inputMode="numeric" maxLength={6} placeholder="输入验证码" value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} /><button type="button" className="client-button client-button--secondary" onClick={() => { setCodeSent(true); setFeedback('验证码已发送（本地演示，不校验内容）') }}>{codeSent ? '已获取' : '获取验证码'}</button></div></div>{feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}</form>
      : <div className="personal-closure-complete"><DialogIllustration kind="paymentSuccess" /><h3>注销申请已提交</h3><p>注销申请已提交，正在审核中，预计7个工作日内完成。审核期间账号冻结，暂时无法登录</p></div>}
  </DialogPanel>
}
