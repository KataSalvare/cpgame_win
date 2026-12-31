import { type ChatSendMode } from '../../data/systemSettingsMockData'
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from 'react'
import { currentSocialUser, type SocialFriend, type SocialMessage } from '../../data/socialMockData'

export const emojiAssets = Object.entries(import.meta.glob<string>('../../assets/emoji/*.webp', { eager: true, query: '?url', import: 'default' }))
  .map(([path, url]) => ({ id: path.split('/').pop()!.replace(/\.webp$/, ''), url }))
  .sort((a, b) => a.id.localeCompare(b.id, 'zh-CN'))

export const emojiAssetById = new Map(emojiAssets.map((emoji) => [emoji.id, emoji.url]))

export const emojiLabel = (id: string) => id.replace(/@3x(?:-\d+)?$/, '')

export function handleChatEnter(event: KeyboardEvent<HTMLTextAreaElement>, mode: ChatSendMode, send: () => void) {
  if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.shiftKey || event.altKey || event.metaKey) return
  if (event.ctrlKey !== (mode === 'ctrlEnter')) return
  event.preventDefault()
  send()
}

export function useKeepChatAtBottom(listRef: React.RefObject<HTMLDivElement | null>, visible: boolean) {
  useEffect(() => {
    const list = listRef.current
    if (!visible || !list) return
    let atBottom = true
    const trackScroll = () => {
      atBottom = list.scrollHeight - list.scrollTop - list.clientHeight <= 2
    }
    const observer = new ResizeObserver(() => {
      if (atBottom) list.scrollTop = list.scrollHeight
    })
    list.addEventListener('scroll', trackScroll)
    observer.observe(list)
    return () => {
      list.removeEventListener('scroll', trackScroll)
      observer.disconnect()
    }
  }, [listRef, visible])
}

export function useChatDraft() {
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const focusAfterEdit = useRef(false)

  useLayoutEffect(() => {
    const input = inputRef.current
    if (!focusAfterEdit.current || !input) return
    focusAfterEdit.current = false
    input.focus()
    input.setSelectionRange(draft.length, draft.length)
    input.scrollTop = input.scrollHeight
  }, [draft])

  const reedit = (content: string) => {
    focusAfterEdit.current = true
    setDraft((current) => current + content)
  }
  return { draft, setDraft, inputRef, reedit }
}

export function mentionsSelf(message: SocialMessage, selfName = currentSocialUser.name) {
  return !message.recalled && message.kind === 'text' && [selfName, '所有人'].some((name) => message.content.includes(`@${name} `) || message.content.endsWith(`@${name}`))
}

export function matchesMemberSearch(member: Pick<SocialFriend, 'name' | 'id' | 'profileId'>, query: string) {
  const normalized = query.trim().toLocaleLowerCase()
  return !normalized || [member.name, member.id, member.profileId].some((value) => value.toLocaleLowerCase().includes(normalized))
}

export function shouldShowChatTimestamp(message: SocialMessage, previous?: SocialMessage) {
  if (!previous) return true
  const current = parseChatMessageTime(message.time)
  const prior = parseChatMessageTime(previous.time)
  if (!current || !prior || current.day !== prior.day) return true
  return current.minutes - prior.minutes >= 5
}

function parseChatMessageTime(value: string) {
  const localizedDate = value.match(/^(\d{1,2})月(\d{1,2})日\s+(\d{1,2}):(\d{2})$/)
  const fullDate = value.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{1,2}):(\d{2})$/)
  const relativeDate = value.match(/^(昨天)?\s*(\d{1,2}):(\d{2})$/)
  if (localizedDate) {
    const [, month, day, hour, minute] = localizedDate
    return { day: `${new Date().getFullYear()}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`, minutes: Number(hour) * 60 + Number(minute) }
  }
  if (fullDate) {
    const [, year, month, day, hour, minute] = fullDate
    return { day: `${year}-${month}-${day}`, minutes: Number(hour) * 60 + Number(minute) }
  }
  if (relativeDate) {
    const [, yesterday, hour, minute] = relativeDate
    const today = new Date()
    const date = yesterday ? new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1) : today
    return { day: date.toDateString(), minutes: Number(hour) * 60 + Number(minute) }
  }
  if (value === '昨天') return { day: 'yesterday', minutes: 0 }
  return null
}

export function formatChatMessageTime(value: string) {
  const now = new Date()
  const localizedDate = value.match(/^(\d{1,2})月(\d{1,2})日\s+(\d{1,2}):(\d{2})$/)
  if (localizedDate) return `${localizedDate[1]}月${localizedDate[2]}日 ${localizedDate[3].padStart(2, '0')}:${localizedDate[4]}`
  const yesterdayMatch = value.match(/^昨天\s+(\d{1,2}):(\d{2})$/)
  if (yesterdayMatch) return `昨天 ${yesterdayMatch[1].padStart(2, '0')}:${yesterdayMatch[2]}`
  const match = value.match(/^(?:(\d{4})-(\d{2})-(\d{2})\s+)?(\d{1,2}):(\d{2})$/)
  if (match) {
    const [, year, month, day, hour, minute] = match
    const date = year ? new Date(Number(year), Number(month) - 1, Number(day)) : new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const isToday = date.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate()).toDateString()
    const isYesterday = date.toDateString() === new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).toDateString()
    const time = `${hour.padStart(2, '0')}:${minute}`
    if (isToday) return time
    if (isYesterday) return `昨天 ${time}`
    return `${month}-${day} ${time}`
  }
  if (value === '昨天') return value
  if (value === '现在') return now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })
  return value
}

export function openMessageMenu(event: ReactMouseEvent<HTMLElement>, message: SocialMessage, setMessage: (message: SocialMessage | null) => void, setPoint: (point: { x: number; y: number }) => void) {
  event.preventDefault()
  setPoint(getMessageMenuPoint(event))
  setMessage(message)
}

export function getMessageMenuPoint(event: ReactMouseEvent<HTMLElement>, menuWidth = 176, menuHeight = 174) {
  let fixedContainer: HTMLElement | null = event.currentTarget
  while (fixedContainer) {
    const style = window.getComputedStyle(fixedContainer)
    if (style.transform !== 'none' || style.perspective !== 'none' || style.filter !== 'none' || style.contain.includes('paint')) break
    fixedContainer = fixedContainer.parentElement
  }
  const bounds = fixedContainer?.getBoundingClientRect()
  const scaleX = bounds && fixedContainer ? bounds.width / fixedContainer.offsetWidth || 1 : 1
  const scaleY = bounds && fixedContainer ? bounds.height / fixedContainer.offsetHeight || 1 : 1
  const localX = bounds ? (event.clientX - bounds.left) / scaleX : event.clientX
  const localY = bounds ? (event.clientY - bounds.top) / scaleY : event.clientY
  const width = fixedContainer?.offsetWidth ?? window.innerWidth
  const height = fixedContainer?.offsetHeight ?? window.innerHeight
  return { x: Math.max(8, Math.min(localX, width - menuWidth)), y: Math.max(8, Math.min(localY, height - menuHeight)) }
}

export function replySnapshot(message: SocialMessage): NonNullable<SocialMessage['replyTo']> {
  return { senderName: message.senderName, content: message.content, kind: message.kind }
}

export async function copyMessage(message: SocialMessage, setFeedback: (value: string) => void, close: () => void) {
  try {
    await navigator.clipboard.writeText(message.content)
    setFeedback('消息内容已复制')
  } catch {
    setFeedback('当前环境无法访问剪贴板')
  }
  close()
}

export function messagePreview(message: SocialMessage) {
  if (message.recalled) return '消息已撤回'
  if (message.kind === 'image') return '[图片]'
  if (message.kind === 'voice') return '[语音消息]'
  if (message.kind === 'emoji' && emojiAssetById.has(message.content)) return `[表情] ${emojiLabel(message.content)}`
  return message.content
}
