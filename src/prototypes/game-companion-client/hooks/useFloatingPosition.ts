import { useLayoutEffect, useRef, useState } from 'react'

type Position = { left: number; top: number }

// The client can resize without a browser resize event. Leave undragged panels at their CSS anchors.
export function useFloatingPosition<T extends HTMLElement>(visible: boolean, inset = 0) {
  const ref = useRef<T>(null)
  const [position, setPosition] = useState<Position | null>(null)

  useLayoutEffect(() => {
    const panel = ref.current
    const bounds = panel?.closest<HTMLElement>('.match-panel-host, .windows-client-frame')
    if (!visible || !panel || !bounds) return

    const observer = new ResizeObserver(() => {
      if (!bounds.clientWidth || !bounds.clientHeight) return
      const maxLeft = Math.max(inset, bounds.clientWidth - panel.offsetWidth - inset)
      const maxTop = Math.max(inset, bounds.clientHeight - panel.offsetHeight - inset)
      setPosition(current => {
        if (!current || (current.left <= maxLeft && current.top <= maxTop)) return current
        return { left: Math.min(current.left, maxLeft), top: Math.min(current.top, maxTop) }
      })
    })
    observer.observe(bounds)
    observer.observe(panel)
    return () => observer.disconnect()
  }, [visible, inset])

  return [ref, position, setPosition] as const
}
