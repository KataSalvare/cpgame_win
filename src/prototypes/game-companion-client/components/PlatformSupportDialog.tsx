import { DialogPanel } from '@/components/WindowsClient'

export function PlatformSupportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null

  return <DialogPanel
    overlayId="platform-support"
    title="平台客服"
    description="超速电竞 · 客服中心"
    onClose={onClose}
    width={720}
    className="client-support-dialog-panel"
    onEscape={onClose}
    draggable
  >
    <div className="client-support-webview-placeholder" role="status">webview加载网易七鱼</div>
  </DialogPanel>
}
