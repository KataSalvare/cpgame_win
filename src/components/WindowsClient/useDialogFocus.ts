import { useLayoutEffect, useRef, useState } from 'react'

const dialogs: HTMLElement[] = []
const controls = 'button, input, select, textarea, a[href], [tabindex], [contenteditable="true"]'

function tabStops(panel: HTMLElement) {
  return Array.from(panel.querySelectorAll<HTMLElement>(controls)).filter(element =>
    element.tabIndex >= 0 && !element.matches(':disabled, input[type="hidden"]') &&
    !element.closest('[inert], [hidden]') && element.getClientRects().length > 0 &&
    getComputedStyle(element).visibility === 'visible'
  )
}

export function useDialogFocus(open = true) {
  const ref = useRef<HTMLElement>(null)
  const [initialTarget] = useState(() => document.activeElement)

  useLayoutEffect(() => {
    const panel = ref.current
    if (!open || !panel) return
    const previous = panel.contains(document.activeElement) ? initialTarget : document.activeElement
    dialogs.push(panel)
    if (!panel.contains(document.activeElement)) {
      const first = tabStops(panel)[0] ?? panel
      first.focus({ preventScroll: true })
    }

    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || event.defaultPrevented || dialogs.at(-1) !== panel) return
      const items = tabStops(panel)
      const first = items[0]
      const last = items.at(-1)
      const active = document.activeElement
      if (!items.length || active === panel || !panel.contains(active) || active === (event.shiftKey ? first : last)) {
        event.preventDefault()
        const target = event.shiftKey ? last : first
        target?.focus()
      }
    }
    document.addEventListener('keydown', handleTab)
    return () => {
      document.removeEventListener('keydown', handleTab)
      const top = dialogs.at(-1) === panel
      dialogs.splice(dialogs.indexOf(panel), 1)
      if (!top || (!panel.contains(document.activeElement) && document.activeElement !== document.body)) return
      if (previous instanceof HTMLElement && previous.isConnected && !panel.contains(previous)) {
        previous.focus({ preventScroll: true })
      }
    }
  }, [open, initialTarget])
  return ref
}
