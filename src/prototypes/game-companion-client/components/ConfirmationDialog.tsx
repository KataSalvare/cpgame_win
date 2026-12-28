import { Children, type ReactNode } from 'react'
import { DialogPanel } from '@/components/WindowsClient'
import type { ConfirmationDialogProps } from '@/themes/grayscale-prototype/components/ConfirmationDialog'
import '@/themes/yellow-black-companion/components/components.css'
import '@/themes/grayscale-prototype/components/confirmation-dialog.css'
import { DialogIllustration, type DialogIllustrationKind } from './DialogIllustration'

type Props = Omit<ConfirmationDialogProps, 'message' | 'onCancel'> & {
  message?: ReactNode
  onCancel?: () => void
  onDismiss?: () => void
  illustrationKind?: DialogIllustrationKind
}

export function ConfirmationDialog({
  overlayId, title, message, cancelLabel = '取消', confirmLabel, alternativeAction,
  confirmDisabled, confirmButtonRef, children, onCancel, onDismiss = onCancel, onConfirm, illustrationKind,
}: Props) {
  const dismiss = onDismiss ?? onConfirm
  const extraContent = Children.toArray(children)
  const illustration = illustrationKind ?? (title === '金豆余额不足' ? 'insufficient' : title === '确认购买尊享卡' ? 'premium' : (title === '确认支付' || title === '支付订单') ? 'payment' : null)
  return <div className="client-confirmation" onKeyDown={event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    event.preventDefault()
    event.stopPropagation()
    dismiss()
  }} onClick={event => {
    if (event.target === event.currentTarget.firstElementChild) dismiss()
  }}>
    <DialogPanel overlayId={overlayId} title={title} width="var(--client-confirmation-width, 360px)"
      className={`grayscale-confirmation-dialog client-confirmation__panel${illustration ? ' client-confirmation__panel--illustrated' : ''}`}
      headerArtwork={illustration ? <DialogIllustration kind={illustration} /> : undefined}
      onClose={dismiss}
      footer={<>
        {onCancel && <button type="button" className="client-button client-button--secondary" onClick={onCancel}>{cancelLabel}</button>}
        {alternativeAction && <button type="button" className="client-button client-button--secondary" onClick={alternativeAction.onClick}>{alternativeAction.label}</button>}
        <button ref={confirmButtonRef} type="button" className="client-button client-button--primary" onClick={onConfirm} disabled={confirmDisabled}>{confirmLabel}</button>
      </>}>
      {message != null && <p className="grayscale-confirmation-dialog__message">{message}</p>}
      {extraContent.length > 0 && <div className="grayscale-confirmation-dialog__extra">{extraContent}</div>}
    </DialogPanel>
  </div>
}
