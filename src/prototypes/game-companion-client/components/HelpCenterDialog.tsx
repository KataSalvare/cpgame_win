import { DialogPanel } from '@/components/WindowsClient'

export function HelpCenterDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null

  return <DialogPanel overlayId="help-center" title="帮助中心" className="help-center-dialog-panel" onClose={onClose} width={760}>
    <div className="help-center-webview-placeholder" role="status">webview加载帮助中心</div>
  </DialogPanel>
}
