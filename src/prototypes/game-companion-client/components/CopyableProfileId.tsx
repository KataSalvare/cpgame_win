import { FeedbackToast } from './FeedbackToast'
import { useState } from 'react'
import { Copy } from 'lucide-react'

export function CopyableProfileId({ value, entityLabel, showLabel = true }: { value: string; entityLabel: string; showLabel?: boolean }) {
  const [feedback, setFeedback] = useState('')


  const copyId = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(value)
      setFeedback('复制成功')
    } catch {
      setFeedback('复制失败，请重试')
    }
  }

  return <span className="personal-user-id">
    <button type="button" className="client-profile-popover__user-id" onClick={() => void copyId()} aria-label={`复制${entityLabel} ID ${value}`} title="点击复制 ID">
      {showLabel ? `ID：${value}` : value}<Copy size={12} aria-hidden="true" />
    </button>
    {feedback && <FeedbackToast message={feedback} variant={feedback === '复制成功' ? 'success' : 'error'} onDismiss={() => setFeedback('')} />}
  </span>
}
