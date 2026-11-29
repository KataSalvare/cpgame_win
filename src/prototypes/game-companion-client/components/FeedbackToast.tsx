import { useEffect, useRef } from 'react'
import { NotificationToast, type NotificationVariant } from '@/components/WindowsClient'

export function FeedbackToast({ message, onDismiss, variant = 'neutral' }: { message: string; onDismiss: () => void; variant?: NotificationVariant }) {
  const dismissRef = useRef(onDismiss)
  useEffect(() => { dismissRef.current = onDismiss }, [onDismiss])
  useEffect(() => {
    const timer = window.setTimeout(() => dismissRef.current(), 3000)
    return () => window.clearTimeout(timer)
  }, [message])
  return <NotificationToast message={message} variant={variant} onDismiss={onDismiss} />
}
