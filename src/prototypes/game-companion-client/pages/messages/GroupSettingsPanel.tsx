import { ImageCropDialog } from '../../components/ImageCropDialog'
import { groupMembersMockData } from '../../data/groupMembersMockData'
import { useState } from 'react'
import { ChevronDown, ImagePlus, Pencil, UserPlus, Users, X } from 'lucide-react'
import { currentSocialUser, socialFriends } from '../../data/socialMockData'
import { AvatarMark } from '../../components/AvatarMark'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { type SocialLogic } from '../../components/chat/chatTypes'
import { ChatSettingsSwitch, FriendPresence } from '../../components/chat/ChatControls'

export function GroupSettingsPanel({ conversation, onClose, onInvite, onRename, onUpdateAvatar, onOpenProfile, onSetJoinApproval, onSetMuted, onSetPinned, onOpenMemberDialog, onClear, onLeave, onDissolve }: {
  conversation: NonNullable<SocialLogic['selectedConversation']>
  onClose: () => void
  onInvite: () => void
  onRename: (name: string) => void
  onUpdateAvatar: (avatarDataUrl: string) => void
  onOpenProfile: (id: string) => void
  onSetJoinApproval: (required: boolean) => void
  onSetMuted: (muted: boolean) => void
  onSetPinned: (pinned: boolean) => void
  onOpenMemberDialog: (mode: 'admin' | 'remove') => void
  onClear: () => void
  onLeave: () => void
  onDissolve: () => void
}) {
  const [name, setName] = useState(conversation.title)
  const [isEditingName, setIsEditingName] = useState(false)
  const [showAllMembers, setShowAllMembers] = useState(false)
  const [cropFiles, setCropFiles] = useState<File[]>([])
  const isOwner = conversation.ownerId === currentSocialUser.id
  const extraMembers = groupMembersMockData[conversation.id] ?? []
  const members = conversation.members.map((id) => socialFriends.find((friend) => friend.id === id) ?? extraMembers.find((member) => member.id === id)).filter((member): member is NonNullable<typeof member> => Boolean(member))
  const memberTiles = [{ id: currentSocialUser.id, name: `${currentSocialUser.name}（我）`, initials: currentSocialUser.initials, profileId: currentSocialUser.profileId, online: currentSocialUser.online }, ...members]
  const visibleMemberTiles = showAllMembers ? memberTiles : memberTiles.slice(0, 20)
  const hasMoreMembers = memberTiles.length > 15

  return <aside className="chat-settings-panel theme-side-surface" aria-label="群聊设置">
    {cropFiles.length > 0 && <ImageCropDialog files={cropFiles} aspect={1} onSave={onUpdateAvatar} onClose={() => setCropFiles([])} />}
    <header><div><h2>群聊设置</h2><small>{conversation.members.length + 1} 位成员</small></div><button type="button" className="windows-icon-button" aria-label="关闭群聊设置" onClick={onClose}><X size={17} /></button></header>
    <div className="chat-settings-content">
      <section className="chat-settings-card group-settings-identity group-settings-identity--grayscale">
        <AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} size="lg" />
        {isEditingName ? <form onSubmit={(event) => { event.preventDefault(); if (!name.trim()) return; onRename(name); setIsEditingName(false) }}>
          <input value={name} onChange={(event) => setName(event.target.value)} aria-label="群名称" maxLength={24} />
          <button type="submit" className="client-button client-button--primary client-button--small" disabled={!name.trim()}>保存</button>
          <button type="button" className="client-button client-button--secondary client-button--small" onClick={() => { setName(conversation.title); setIsEditingName(false) }}>取消</button>
        </form> : <div><h3>{conversation.title}</h3><small className="group-settings-id"><span className="group-settings-id__prefix">群聊ID：</span>{conversation.id}</small>{isOwner && <div className="group-settings-identity-actions"><button type="button" className="group-settings-edit-name" onClick={() => setIsEditingName(true)}><Pencil size={13} />修改群名称</button><label className="group-settings-edit-name group-settings-avatar-upload"><ImagePlus size={13} />更换群头像<input type="file" accept="image/*" aria-label="上传群头像图片" onChange={(event) => { const input = event.currentTarget; const file = input.files?.[0]; input.value = ''; if (file) setCropFiles([file]) }} /></label></div>}</div>}
      </section>
      <section className="chat-settings-card group-settings-identity group-settings-identity--high-fidelity">
        <div className="group-settings-avatar-editor"><AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} size="lg" />{isOwner && <label className="group-settings-avatar-upload" title="更换群头像"><ImagePlus size={13} /><input type="file" accept="image/*" aria-label="更换群头像" onChange={(event) => { const input = event.currentTarget; const file = input.files?.[0]; input.value = ''; if (file) setCropFiles([file]) }} /></label>}</div>
        <div className="group-settings-identity__info">
          {isEditingName ? <form className="group-settings-name-form" onSubmit={(event) => { event.preventDefault(); if (!name.trim()) return; onRename(name.trim()); setIsEditingName(false) }} onKeyDown={(event) => { if (event.key === 'Escape') { setName(conversation.title); setIsEditingName(false) } }}><input autoFocus value={name} onChange={(event) => setName(event.target.value)} aria-label="群名称" maxLength={24} /><button type="submit" className="client-button client-button--primary client-button--small" disabled={!name.trim()}>保存</button></form> : <div className="group-settings-name-row"><h3>{conversation.title}</h3>{isOwner && <button type="button" className="group-settings-edit-name" aria-label="修改群名称" title="修改群名称" onClick={() => setIsEditingName(true)}><Pencil size={14} /></button>}</div>}
          <small className="group-settings-id">{conversation.id}</small>
        </div>
      </section>
      <section className="chat-settings-card group-settings-members" aria-label="群成员列表">
        <div className="group-settings-section-heading"><strong>群聊成员</strong><div><span>{memberTiles.length} 人</span></div></div>
        <div className="group-settings-member-grid" data-expanded={showAllMembers}>
          {visibleMemberTiles.map((member) => {
            const isKnownMember = member.id === currentSocialUser.id || socialFriends.some((friend) => friend.id === member.id)
            const role = member.id === conversation.ownerId ? '群主' : conversation.adminIds?.includes(member.id) ? '管理员' : undefined
            return <GroupMemberTile key={member.id} initials={member.initials} name={member.name} identityId={member.profileId} role={role} online={member.online} onClick={isKnownMember ? () => onOpenProfile(member.id) : undefined} />
          })}
        </div>
        {hasMoreMembers && <button type="button" className={`group-settings-members-more${memberTiles.length <= 20 ? " group-settings-members-more--high-fidelity-only" : ""}`} aria-expanded={showAllMembers} onClick={() => setShowAllMembers((expanded) => !expanded)}>{showAllMembers ? '收起' : '查看更多'}<ChevronDown size={14} className={showAllMembers ? 'is-expanded' : ''} /></button>}
        <div className="group-settings-member-actions">{(isOwner || conversation.adminIds?.includes(currentSocialUser.id)) && <button type="button" className="group-settings-member-tile group-settings-member-add" onClick={onInvite}><span className="group-settings-member-avatar"><UserPlus size={19} /></span><strong>添加</strong></button>}{isOwner && <button type="button" className="group-settings-member-tile group-settings-member-action" onClick={() => onOpenMemberDialog('remove')}><span className="group-settings-member-avatar"><X size={19} /></span><strong>移除</strong></button>}{isOwner && <button type="button" className="group-settings-member-tile group-settings-member-action" onClick={() => onOpenMemberDialog('admin')}><span className="group-settings-member-avatar"><Users size={19} /></span><strong>管理</strong></button>}</div>
      </section>
      <div className="chat-settings-card">
        {isOwner && <section className="chat-settings-row group-settings-options" aria-label="群聊选项">
          <div><strong>加入群聊验证</strong><small>{conversation.joinApprovalRequired ? '新成员申请加入后，需要群主确认' : '好友可直接加入群聊'}</small></div>
          <div className="group-settings-switch"><button type="button" role="switch" aria-checked={conversation.joinApprovalRequired ?? false} aria-label="加入群聊需要验证" disabled={!isOwner} className={`group-settings-toggle${conversation.joinApprovalRequired ? ' is-on' : ''}`} onClick={() => onSetJoinApproval(!(conversation.joinApprovalRequired ?? false))}><span /></button></div>
        </section>}
        <ChatSettingsSwitch label="消息免打扰" accessibleLabel="群聊消息免打扰" checked={Boolean(conversation.muted)} onChange={onSetMuted} />
        <ChatSettingsSwitch label="置顶群聊" checked={Boolean(conversation.pinned)} onChange={onSetPinned} />
      </div>
      <div className="chat-settings-card">
        <button type="button" className="chat-settings-row chat-settings-danger" onClick={onClear}>清空消息</button>
        <button type="button" className="chat-settings-row chat-settings-danger" onClick={isOwner ? onDissolve : onLeave}>
          {isOwner ? '解散群聊' : '退出群聊'}
        </button>
      </div>
    </div>
  </aside>
}

function GroupMemberTile({ initials, name, identityId, role, online, onClick }: { initials: string; name: string; identityId: string; role?: string; online: boolean; onClick?: () => void }) {
  const content = <><span className="group-settings-member-avatar"><AvatarMark initials={initials} identityId={identityId} size="sm" /></span><strong title={name}><UserNameWithLevel name={name} identityId={identityId} /></strong>{role && <small>{role}</small>}<FriendPresence online={online} /></>
  return <div className="group-settings-member-tile">{onClick ? <button type="button" className="group-settings-member-profile" onClick={onClick} aria-label={`查看${name}资料`}>{content}</button> : <div className="group-settings-member-profile is-static">{content}</div>}</div>
}
