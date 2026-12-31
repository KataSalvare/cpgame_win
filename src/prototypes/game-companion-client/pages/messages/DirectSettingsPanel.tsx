import { useLayoutEffect, useRef, useState } from 'react'
import { ChevronRight, X } from 'lucide-react'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { AvatarMark } from '../../components/AvatarMark'
import { UserReportDialog } from '../../components/UserReportDialog'
import { type SocialLogic } from '../../components/chat/chatTypes'
import { ChatSettingsSwitch } from '../../components/chat/ChatControls'

export function DirectSettingsPanel({ conversation, name, profileId, logic, onClose, onOpenProfile, onClear, onNotice }: {
  conversation: NonNullable<SocialLogic['selectedConversation']>
  name: string
  profileId: string
  logic: SocialLogic
  onClose: () => void
  onOpenProfile: () => void
  onClear: () => void
  onNotice: (message: string) => void
}) {
  const [reportOpen, setReportOpen] = useState(false)
  const [confirmBlock, setConfirmBlock] = useState(false)
  const panelRef = useRef<HTMLElement>(null)
  const blocked = logic.blockedProfileIds.includes(profileId)

  useLayoutEffect(() => {
    panelRef.current?.focus()
  }, [])

  return <aside ref={panelRef} tabIndex={-1} className="chat-settings-panel direct-settings-panel theme-side-surface" aria-label="私聊设置"
    onKeyDown={(event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      event.stopPropagation()
      if (reportOpen) setReportOpen(false)
      else onClose()
    }}>
    <header>
      <h2>私聊设置</h2>
      <button type="button" className="windows-icon-button" aria-label="关闭私聊设置" onClick={onClose}><X size={17} /></button>
    </header>
    <div className="chat-settings-content">
      <button type="button" className="chat-settings-card chat-settings-row direct-settings-profile" onClick={onOpenProfile} aria-label={`查看${name}个人主页`}>
        <AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} identityId={profileId} size="lg" />
        <strong>{name}</strong><ChevronRight size={18} />
      </button>
      <div className="chat-settings-card">
        <ChatSettingsSwitch label="置顶聊天" checked={Boolean(conversation.pinned)} onChange={(value) => logic.setConversationPinned(conversation.id, value)} />
        <ChatSettingsSwitch label="消息免打扰" checked={Boolean(conversation.muted)} onChange={(value) => logic.setConversationMuted(conversation.id, value)} />
      </div>
      <div className="chat-settings-card">
        <button type="button" className="chat-settings-row" onClick={() => {
          if (blocked) logic.unblockProfile(profileId)
          else setConfirmBlock(true)
        }}>{blocked ? '取消黑名单' : '加入黑名单'}</button>
        <button type="button" className="chat-settings-row" aria-haspopup="dialog" onClick={() => setReportOpen(true)}>举报<ChevronRight size={18} /></button>
      </div>
      <button type="button" className="chat-settings-card chat-settings-row chat-settings-danger" onClick={onClear}>清空消息</button>
    </div>
    {reportOpen && <UserReportDialog overlayId="direct-settings-report" onClose={() => setReportOpen(false)} onSubmit={() => {
      setReportOpen(false)
      onNotice('举报已提交（仅演示）')
    }} />}
    {confirmBlock && <ConfirmationDialog overlayId="direct-settings-block" title="拉黑用户" message={`确定拉黑「${name}」吗？`}
      confirmLabel="确认拉黑" onCancel={() => setConfirmBlock(false)} onConfirm={() => {
        logic.blockProfile(profileId)
        setConfirmBlock(false)
      }} />}
  </aside>
}
