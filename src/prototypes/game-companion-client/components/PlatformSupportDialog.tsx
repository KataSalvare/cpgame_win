import { useEffect, useRef } from 'react'
import { DialogPanel } from '@/components/WindowsClient'

export function PlatformSupportDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const placeholderRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const dialog = placeholderRef.current?.closest<HTMLElement>('[role="dialog"]')
    const closeButton = dialog?.querySelector<HTMLElement>('button:not(:disabled)')
    closeButton?.focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !dialog) return
      const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')]
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return <DialogPanel
    overlayId="platform-support"
    title="平台客服"
    description="超速电竞 · 客服中心"
    onClose={onClose}
    width={720}
    className="client-support-dialog-panel"
    draggable
  >
    <div className="client-support-webview-placeholder" ref={placeholderRef} role="status">webview加载网易七鱼</div>
  </DialogPanel>
}
