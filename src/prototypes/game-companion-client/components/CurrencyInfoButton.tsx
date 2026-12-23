import { useState } from 'react'
import { createPortal } from 'react-dom'
import { CircleHelp } from 'lucide-react'
import { NoticeDialog } from '@/themes/grayscale-prototype/components/NoticeDialog'

export function CurrencyInfoButton({ currency }: { currency: '金豆' | '糖豆' }) {
  const [root, setRoot] = useState<Element | null>(null)
  return <>
    <button type="button" className="currency-info-button" aria-label={`${currency}说明`} onClick={event => setRoot(event.currentTarget.closest('.game-companion-client'))}><CircleHelp size={16} aria-hidden="true" /></button>
    {root && createPortal(<NoticeDialog overlayId={`currency-info-${currency}`} title={`${currency}说明`} onClose={() => setRoot(null)} onConfirm={() => setRoot(null)}>{null}</NoticeDialog>, root)}
  </>
}
