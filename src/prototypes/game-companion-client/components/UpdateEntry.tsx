import { latestVersion } from '../data/systemSettingsMockData'
import { useState } from 'react'
import { Download, X } from 'lucide-react'
import { MenuIcon, TITLEBAR_ICON_SIZE } from './MenuIcon'

const dismissedKey = 'game-companion-update-popover-dismissed'

export function UpdateEntry({ onOpen }: { onOpen: () => void }) {
  const [open, setOpen] = useState(() => {
    try { return sessionStorage.getItem(dismissedKey) !== 'true' } catch { return true }
  })
  const close = () => {
    setOpen(false)
    try { sessionStorage.setItem(dismissedKey, 'true') } catch { /* Storage may be unavailable. */ }
  }

  return <div className="client-update-entry" onKeyDown={(event) => { if (event.key === 'Escape' && open) { close(); event.stopPropagation() } }}>
    <button type="button" className="client-update-entry__trigger" aria-label="版本更新" aria-expanded={open} aria-controls="client-update-popover" onClick={() => { if (open) close(); else setOpen(true) }}>
      <MenuIcon name="update" size={TITLEBAR_ICON_SIZE} /><span>新版</span>
    </button>
    {open && <div id="client-update-popover" className="client-update-entry__popover">
      <button type="button" className="client-update-entry__content" onClick={() => { close(); onOpen() }}>
        <span className="client-update-entry__icon"><Download size={20} aria-hidden="true" /></span>
        <span><strong>发现新版本 {latestVersion}</strong><small>点击查看更新</small></span>
      </button>
      <button type="button" className="client-update-entry__close" aria-label="关闭更新提示" onClick={close}><X size={16} aria-hidden="true" /></button>
    </div>}
  </div>
}
