import { FeedbackToast } from '../../components/FeedbackToast'
import { demoImageKind } from '../../components/demoImage'
import { useEffect, useState, type ChangeEvent, type ReactNode } from 'react'
import { Coins, WalletCards } from 'lucide-react'
import { MenuIcon } from '../../components/MenuIcon'
import { type ClientOrder, type PlayerProfile } from '../../data/accountMockData'
import { ImageLightbox } from '../../components/ImageLightbox'

export function ProfileOverview({ profile, onSaveProfile, orders, diamondBalance, beanBalance, onOpenWallet, onOpenOrders, feedback, onFeedback, onOpenSetting }: {
  profile: PlayerProfile
  onSaveProfile: (profile: PlayerProfile) => void
  orders: ClientOrder[]
  diamondBalance: number
  beanBalance: number
  onOpenWallet: () => void
  onOpenOrders: () => void
  feedback: string
  onFeedback: (feedback: string) => void
  onOpenSetting: (setting: 'security' | 'blacklist' | 'logout') => void
}) {
  const [lifePhotoIndex, setLifePhotoIndex] = useState(0)
  const handleLifePhotoUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.currentTarget.files ?? [])
    event.currentTarget.value = ''
    if (!files.length) return
    void Promise.all(files.map(readImageFile)).then((images) => {
      const lifePhotoDataUrls = [...profile.lifePhotoDataUrls, ...images]
      onSaveProfile({ ...profile, lifePhotoDataUrls })
      setLifePhotoIndex(lifePhotoDataUrls.length - 1)
      onFeedback('生活照已添加（仅保存在本次原型会话）')
    }).catch(() => onFeedback('部分生活照无法读取，请重新选择'))
  }
  const lifePhotoCount = profile.lifePhotoDataUrls.length
  const visibleLifePhotoIndex = lifePhotoCount ? lifePhotoIndex % lifePhotoCount : 0
  useEffect(() => {
    if (lifePhotoCount < 2) return
    const timer = window.setTimeout(() => setLifePhotoIndex((index) => (index % lifePhotoCount + 1) % lifePhotoCount), 10000)
    return () => window.clearTimeout(timer)
  }, [lifePhotoCount, visibleLifePhotoIndex])
  const pendingOrderCount = orders.filter((order) => order.status === '待接单' || order.status === '待服务').length
  const activeOrderCount = orders.filter((order) => order.status === '服务中').length
  const settings = [
    { id: 'security', label: '账号安全', icon: 'lock' },
    { id: 'blacklist', label: '黑名单', icon: 'blacklist' },
    { id: 'logout', label: '退出登录', icon: 'logout' },
  ] as const
  return <section className="personal-module personal-profile-module">
    <div className="personal-account-overview">
      <section className="client-card personal-life-photos"><header><h3>生活照</h3><label className="client-button client-button--secondary client-button--small personal-life-photo-upload"><MenuIcon name="upload" size={14} />上传<input type="file" accept="image/*" multiple aria-label="上传生活照，可多选" onChange={handleLifePhotoUpload} /></label></header>{lifePhotoCount ? <ImageLightbox overlayId="personal-life-photos" images={profile.lifePhotoDataUrls} label="生活照">{(openImage) => <><button type="button" className="personal-life-photo-stage" aria-label="查看生活照大图" onClick={() => openImage(visibleLifePhotoIndex)}><img data-demo-image={demoImageKind(profile.lifePhotoDataUrls[visibleLifePhotoIndex])} src={profile.lifePhotoDataUrls[visibleLifePhotoIndex]} alt={`生活照 ${visibleLifePhotoIndex + 1}`} /></button><div className="personal-life-photo-thumbnails" role="group" aria-label="选择生活照">{profile.lifePhotoDataUrls.map((image, index) => <button type="button" key={`${index}-${image.slice(-24)}`} className={index === visibleLifePhotoIndex ? 'is-selected' : ''} aria-label={`查看生活照 ${index + 1}`} aria-pressed={index === visibleLifePhotoIndex} onClick={() => { setLifePhotoIndex(index); openImage(index) }}><img data-demo-image={demoImageKind(image)} src={image} alt="" /></button>)}</div></>}</ImageLightbox> : <p>暂无生活照</p>}</section>
      <div className="personal-summary-stack">
        <section className="client-card personal-summary-card"><div className="client-section-heading"><div><h2>钱包</h2></div><button type="button" className="client-text-button" onClick={onOpenWallet}>钱包总览 <MenuIcon name="chevron-right" size={15} /></button></div><div className="personal-summary-values"><BalanceMini icon={<Coins size={16} />} label="金豆" value={diamondBalance} /><BalanceMini icon={<WalletCards size={16} />} label="糖豆" value={beanBalance} /></div></section>
        <section className="client-card personal-summary-card"><div className="client-section-heading"><div><h2>订单</h2></div><button type="button" className="client-text-button" onClick={onOpenOrders}>全部订单 <MenuIcon name="chevron-right" size={15} /></button></div><div className="personal-order-stats"><button type="button" onClick={onOpenOrders}><span>全部订单</span><strong>{orders.length}</strong></button><button type="button" onClick={onOpenOrders}><span>待处理</span><strong>{pendingOrderCount}</strong></button><button type="button" onClick={onOpenOrders}><span>服务中</span><strong>{activeOrderCount}</strong></button></div></section>
        <section className="client-card account-settings-card"><div className="client-section-heading"><div><h2>常用设置</h2></div><MenuIcon name="settings" size={18} /></div><div className="account-settings-list">{settings.map((item) => <button type="button" key={item.id} onClick={() => onOpenSetting(item.id)}><MenuIcon name={item.icon} size={17} /><span>{item.label}</span><MenuIcon name="chevron-right" size={16} /></button>)}</div>{feedback && <FeedbackToast message={feedback} onDismiss={() => onFeedback('')} />}</section>
      </div>
    </div>
  </section>
}

function readImageFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('图片读取失败'))
    reader.onerror = () => reject(reader.error ?? new Error('图片读取失败'))
    reader.readAsDataURL(file)
  })
}

function BalanceMini({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
  return <div className="account-balance-mini"><span>{icon}{label}</span><strong>{value.toLocaleString()}</strong></div>
}
