import { ImageCropDialog } from '../components/ImageCropDialog'
import { FeedbackToast } from '../components/FeedbackToast'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Camera, Check, CircleAlert, Mars, QrCode, RefreshCw, ShieldCheck, UserRound, Venus } from 'lucide-react'
import { DialogPanel } from '@/components/WindowsClient'
import { usePrototypeState, type PrototypePreviewProps } from '@/prototypes/previewState'
import { DatePicker } from '../components/DatePicker'
import { PageStatePanel } from '../components/PageStatePanel'
import { PlatformSupportDialog } from '../components/PlatformSupportDialog'

type LoginPageState = 'normal' | 'loading' | 'empty' | 'error'
type Agreement = '用户协议' | '隐私协议'

const isPhoneNumber = (value: string) => /^1\d{10}$/.test(value) || value === '22222222222'

function finderCell(x: number, y: number, originX: number, originY: number) {
  const localX = x - originX
  const localY = y - originY
  if (localX < 0 || localY < 0 || localX > 6 || localY > 6) return null
  const edge = localX === 0 || localY === 0 || localX === 6 || localY === 6
  const center = localX >= 2 && localX <= 4 && localY >= 2 && localY <= 4
  return edge || center
}

function DemoQrCode({ revision }: { revision: number }) {
  const cells = useMemo(() => {
    const size = 25
    const matrix: boolean[][] = []
    for (let y = 0; y < size; y += 1) {
      const row: boolean[] = []
      for (let x = 0; x < size; x += 1) {
        const finder = finderCell(x, y, 0, 0)
          ?? finderCell(x, y, size - 7, 0)
          ?? finderCell(x, y, 0, size - 7)
        const reservedFinderArea = (x < 8 && y < 8)
          || (x >= size - 8 && y < 8)
          || (x < 8 && y >= size - 8)
        const value = (x * 19 + y * 31 + x * y * 7 + revision * 13) % 11 < 5
        row.push(finder ?? (!reservedFinderArea && value))
      }
      matrix.push(row)
    }
    return matrix
  }, [revision])

  return (
    <svg className="gc-login-qr" viewBox="0 0 33 33" role="img" aria-label="登录二维码">
      <rect width="33" height="33" fill="white" />
      {cells.flatMap((row, y) => row.map((isDark, x) => isDark
        ? <rect key={`${x}-${y}`} x={x + 4} y={y + 4} width="1" height="1" fill="#1f2937" />
        : null))}
    </svg>
  )
}

function AgreementDialog({ agreement, onClose }: { agreement: Agreement; onClose: () => void }) {
  return (
    <div className="gc-login-agreement-overlay" onMouseDown={(event) => { if ((event.target as HTMLElement).classList.contains('windows-dialog-overlay')) onClose() }}>
      <DialogPanel overlayId="login-agreement" title={`《${agreement}》`} onClose={onClose} width={480} footer={<button type="button" className="client-button client-button--primary" onClick={onClose}>关闭</button>}>
        <p>协议内容待补充。</p>
      </DialogPanel>
    </div>
  )
}

function LoginContent({ onOpenAgreement }: { onOpenAgreement: (agreement: Agreement) => void }) {
  const navigate = useNavigate()
  const [activeMethod, setActiveMethod] = useState<'phone' | 'password' | 'qr'>('phone')
  const [account, setAccount] = useState('')
  const [password, setPassword] = useState('')
  const [resetOpen, setResetOpen] = useState(false)
  const [resetPhone, setResetPhone] = useState('')
  const [resetCode, setResetCode] = useState('')
  const [resetSent, setResetSent] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [resetError, setResetError] = useState('')
  const [accepted, setAccepted] = useState(true)
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [codeSent, setCodeSent] = useState(false)
  const [codeCountdown, setCodeCountdown] = useState(0)
  const [qrRevision, setQrRevision] = useState(0)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [completingProfile, setCompletingProfile] = useState(false)
  const [closurePending, setClosurePending] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)
  const [nickname, setNickname] = useState('晚风玩家')
  const [birthday, setBirthday] = useState('2000-01-01')
  const [gender, setGender] = useState<'女' | '男'>('女')
  const [avatarDataUrl, setAvatarDataUrl] = useState('')
  const [cropFiles, setCropFiles] = useState<File[]>([])
  const avatarInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (codeCountdown <= 0) return
    const timer = window.setTimeout(() => setCodeCountdown((seconds) => seconds - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [codeCountdown])

  const sendCode = () => {
    setError('')
    if (!isPhoneNumber(phone)) {
      setError('请输入正确的 11 位手机号。')
      return
    }
    setCodeSent(true)
    setCodeCountdown(60)
    setNotice('验证码已发送')
  }

  const submitPhoneLogin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')
    if (!accepted) {
      setError('请先勾选同意《用户协议》和《隐私协议》。')
      return
    }
    if (!isPhoneNumber(phone)) {
      setError('请输入正确的 11 位手机号。')
      return
    }
    if (!codeSent) {
      setError('请先获取验证码。')
      return
    }
    if (!/^\d{6}$/.test(code)) {
      setError('请输入 6 位验证码。')
      return
    }
    if (phone === '22222222222') {
      setClosurePending(true)
      return
    }
    setCompletingProfile(true)
    setError('')
  }

  const submitProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = nickname.trim()
    if (!name) {
      setError('请输入昵称。')
      return
    }
    try {
      sessionStorage.setItem('gc-new-user-profile', JSON.stringify({ nickname: name, initials: name.slice(0, 2), birthday, gender, avatarDataUrl: avatarDataUrl || undefined }))
    } catch {
      setError('资料暂时无法保存，请重试。')
      return
    }
    navigate('/game-companion-client')
  }

  const chooseAvatar = (file?: File) => { if (file) setCropFiles([file]) }

  const refreshQr = () => {
    setQrRevision((revision) => revision + 1)
    setNotice('二维码已刷新')
  }

  return (
    <main className="gc-login-layout">
      {resetOpen && <div className="gc-login-agreement-overlay"><DialogPanel overlayId="login-reset-password" title="忘记密码" onClose={() => setResetOpen(false)} width={480} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setResetOpen(false)}>取消</button><button type="submit" form="reset-password-form" className="client-button client-button--primary">确认修改</button></>}><form id="reset-password-form" className="gc-login-form" onSubmit={(event) => { event.preventDefault(); if (!isPhoneNumber(resetPhone)) return setResetError('请输入正确的 11 位手机号。'); if (!resetSent || !/^\d{6}$/.test(resetCode)) return setResetError('请获取并输入 6 位验证码。'); if (!newPassword) return setResetError('请输入新密码。'); if (newPassword !== confirmPassword) return setResetError('两次输入的密码不一致。'); setResetOpen(false); setResetError(''); setNotice('密码修改成功，请登录') }}><label className="gc-login-field"><span>手机号</span><input type="tel" maxLength={11} value={resetPhone} onChange={(event) => { setResetPhone(event.target.value.replace(/\D/g, '')); setResetSent(false) }} placeholder="请输入手机号" /></label><label className="gc-login-field"><span>验证码</span><span className="gc-login-code-row"><input inputMode="numeric" maxLength={6} value={resetCode} onChange={(event) => setResetCode(event.target.value.replace(/\D/g, ''))} placeholder="6 位验证码" /><button type="button" className="gc-login-code-button" onClick={() => { if (!isPhoneNumber(resetPhone)) return setResetError('请输入正确的 11 位手机号。'); setResetError(''); setResetSent(true); setNotice('验证码已发送') }}>获取验证码</button></span></label><label className="gc-login-field"><span>新密码</span><input type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="请输入新密码" /></label><label className="gc-login-field"><span>确认新密码</span><input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="请再次输入新密码" /></label>{resetError && <p className="gc-login-error" role="alert">{resetError}</p>}</form></DialogPanel></div>}
      {closurePending && !supportOpen && <div className="gc-login-agreement-overlay"><DialogPanel overlayId="login-closure-pending" title="账号注销申请审核中" onClose={() => setClosurePending(false)} width={480} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setClosurePending(false)}>返回</button><button type="button" className="client-button client-button--primary" onClick={() => setSupportOpen(true)}>联系客服</button></>}><p>账号注销申请已提交，正在审核中，预计7个工作日完成，如需帮助请联系客服</p></DialogPanel></div>}
      {supportOpen && <div className="gc-login-agreement-overlay"><PlatformSupportDialog open onClose={() => setSupportOpen(false)} /></div>}
      {cropFiles.length > 0 && <ImageCropDialog files={cropFiles} aspect={1} onSave={setAvatarDataUrl} onClose={() => setCropFiles([])} />}
      {notice && <FeedbackToast variant="success" message={notice} onDismiss={() => setNotice('')} />}
      <section className="gc-login-brand" aria-labelledby="gc-login-brand-title">
        <div className="gc-login-brand-mark" aria-hidden="true"><QrCode size={30} strokeWidth={1.5} /></div>
        <div className="gc-login-brand-copy">
          <h1 id="gc-login-brand-title">超速电竞</h1>
          <p>超速电竞，专业游戏陪玩平台。海量大神快速匹配，组队开黑，轻松上分，乐享电竞陪伴时光。</p>
        </div>
      </section>

      <section className="gc-login-card" aria-label={completingProfile ? '完善信息' : undefined} aria-labelledby={completingProfile ? undefined : 'gc-login-title'}>
        {!completingProfile && <header className="gc-login-card-heading"><h2 id="gc-login-title">登录超速电竞</h2></header>}

        {!completingProfile && <div className="gc-login-tabs" role="tablist" aria-label="登录方式">
          <button type="button" role="tab" id="gc-login-phone-tab" aria-selected={activeMethod === 'phone'} aria-controls="gc-login-phone-panel" onClick={() => { setActiveMethod('phone'); setError(''); setNotice('') }}>手机号登录</button>
          <button type="button" role="tab" id="gc-login-password-tab" aria-selected={activeMethod === 'password'} aria-controls="gc-login-password-panel" onClick={() => { setActiveMethod('password'); setError(''); setNotice('') }}>账密登录</button>
          <button type="button" role="tab" id="gc-login-qr-tab" aria-selected={activeMethod === 'qr'} aria-controls="gc-login-qr-panel" onClick={() => { setActiveMethod('qr'); setError(''); setNotice('') }}>扫码登录</button>
        </div>}

        {completingProfile ? (
          <form className="gc-onboarding-form" onSubmit={submitProfile}>
            <div className="gc-onboarding-heading"><h2>欢迎来到超速电竞</h2></div>
            <div className="gc-onboarding-avatar-wrap">
              <button type="button" className="gc-onboarding-avatar" aria-label="更换默认头像" onClick={() => avatarInputRef.current?.click()}>
                {avatarDataUrl ? <img src={avatarDataUrl} alt="当前头像" /> : <span><UserRound size={48} /></span>}
                <i><Camera size={15} /></i>
              </button>
              <input ref={avatarInputRef} className="gc-visually-hidden" type="file" accept="image/*" aria-label="选择头像图片" onChange={(event) => { chooseAvatar(event.currentTarget.files?.[0]); event.currentTarget.value = '' }} />
            </div>
            <label className="gc-onboarding-field"><span>昵称<em>*</em></span><input required maxLength={20} value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="请输入昵称" /></label>
            <label className="gc-onboarding-field"><span>生日</span><DatePicker className="gc-onboarding-date" label="生日" value={birthday} onChange={setBirthday} /></label>
            <fieldset className="gc-onboarding-gender"><legend>性别</legend><div>{(['女', '男'] as const).map((value) => { const GenderIcon = value === '女' ? Venus : Mars; return <button type="button" key={value} aria-pressed={gender === value} className={gender === value ? 'is-selected' : ''} onClick={() => setGender(value)}><GenderIcon size={15} aria-hidden="true" /><span>{value}</span></button> })}</div></fieldset>
            {error && <p className="gc-login-error" role="alert"><CircleAlert size={14} />{error}</p>}
            <button type="submit" className="gc-onboarding-submit">进入超速，让游戏改变生活</button>
          </form>
        ) : activeMethod === 'phone' ? (
          <form id="gc-login-phone-panel" role="tabpanel" aria-labelledby="gc-login-phone-tab" className="gc-login-form" onSubmit={submitPhoneLogin}>
            <label className="gc-login-field">
              <span>手机号</span>
              <input type="tel" inputMode="numeric" autoComplete="tel" maxLength={11} value={phone} onChange={(event) => setPhone(event.target.value.replace(/\D/g, ''))} placeholder="请输入手机号" />
            </label>
            <label className="gc-login-field">
              <span>验证码</span>
              <span className="gc-login-code-row">
                <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))} aria-label="验证码（6位）" placeholder="6 位验证码" />
                <button type="button" className="gc-login-code-button" onClick={sendCode} disabled={codeCountdown > 0}>{codeCountdown > 0 ? `${codeCountdown}秒后重新获取` : codeSent ? '重新获取' : '获取验证码'}</button>
              </span>
            </label>
            {error && <p className="gc-login-error" role="alert"><CircleAlert size={14} />{error}</p>}
            <button type="submit" className="gc-login-submit">登录并继续</button>
          </form>
        ) : activeMethod === 'password' ? (
          <form id="gc-login-password-panel" role="tabpanel" aria-labelledby="gc-login-password-tab" className="gc-login-form" onSubmit={(event) => { event.preventDefault(); if (!accepted) return setError('请先勾选同意《用户协议》和《隐私协议》。'); if (!account.trim() || !password) return setError('请输入账号和密码。'); navigate('/game-companion-client') }}>
            <label className="gc-login-field"><span>账号</span><input autoComplete="username" value={account} onChange={(event) => setAccount(event.target.value)} placeholder="请输入账号" /></label>
            <div className="gc-login-field gc-login-password-field">
              <label htmlFor="gc-login-password">密码</label>
              <input id="gc-login-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="请输入密码" />
              <button type="button" className="gc-login-forgot-password" onClick={() => { setResetError(''); setResetOpen(true) }}>忘记密码？</button>
            </div>
            {error && <p className="gc-login-error" role="alert"><CircleAlert size={14} />{error}</p>}
            <button type="submit" className="gc-login-submit">登录并继续</button>
          </form>
        ) : (
          <div id="gc-login-qr-panel" role="tabpanel" aria-labelledby="gc-login-qr-tab" className="gc-login-qr-panel">
            <div className="gc-login-qr-frame">
              {accepted
                ? <DemoQrCode revision={qrRevision} />
                : <div className="gc-login-qr-locked"><ShieldCheck size={22} /><span>勾选协议后显示二维码</span></div>}
            </div>
            <p className="gc-login-qr-title">使用超速电竞 App 扫码</p>
            <button type="button" className="gc-login-refresh" onClick={refreshQr} disabled={!accepted}><RefreshCw size={15} />刷新二维码</button>
            {error && <p className="gc-login-error" role="alert"><CircleAlert size={14} />{error}</p>}
          </div>
        )}

        {!completingProfile && <div className="gc-login-agreement">
          <label>
            <input type="checkbox" checked={accepted} onChange={(event) => { setAccepted(event.target.checked); setError('') }} />
            <span className="gc-login-checkbox" aria-hidden="true">{accepted && <Check size={12} />}</span>
            <span>我已阅读并同意</span>
          </label>
          <button type="button" onClick={() => onOpenAgreement('用户协议')}>《用户协议》</button>
          <span>和</span>
          <button type="button" onClick={() => onOpenAgreement('隐私协议')}>《隐私协议》</button>
        </div>}
      </section>
    </main>
  )
}

export function LoginPage(props: PrototypePreviewProps<LoginPageState> & { appearance: 'light' | 'dark' }) {
  const [pageState, setPageState] = usePrototypeState<LoginPageState>('normal', props)
  const [activeAgreement, setActiveAgreement] = useState<Agreement | null>(null)

  if (pageState === 'loading' || pageState === 'error') return <main className={`gc-login-state-wrap client-appearance--${props.appearance}`}><PageStatePanel state={pageState} title="页面暂时无法显示" description="请稍后重试" actionLabel="重新加载" onAction={() => setPageState('normal')} /></main>

  return (
    <div className={`gc-login-page client-appearance--${props.appearance}`}>
      <LoginContent onOpenAgreement={setActiveAgreement} />
      {activeAgreement && <AgreementDialog agreement={activeAgreement} onClose={() => setActiveAgreement(null)} />}
    </div>
  )
}
