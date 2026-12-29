import { DialogPanel } from '@/components/WindowsClient'
import type { Agreement } from '../data/systemSettingsMockData'

export function AgreementDialog({ agreement, overlayId, onClose }: { agreement: Agreement; overlayId: string; onClose: () => void }) {
  return <DialogPanel overlayId={overlayId} title={`《${agreement}》`} onClose={onClose} onEscape={onClose} width={480}
    footer={<button type="button" className="client-button client-button--primary" onClick={onClose}>关闭</button>}>
    <p>协议内容待补充。</p>
  </DialogPanel>
}
