import { type ChatSendMode } from '../../data/systemSettingsMockData'
import { FeedbackToast } from '../../components/FeedbackToast'
import type { ClientOrder } from '../../data/accountMockData'
import { groupMembersMockData } from '../../data/groupMembersMockData'
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent as ReactMouseEvent } from 'react'
import { BellOff, BrushCleaning, Star, ReceiptText, CheckCheck, Eraser, Gift, ImagePlus, MessageCircle, Mic, MoreHorizontal, Pin, Search, Send, Smile, Trash2, Users, X } from 'lucide-react'
import { DialogPanel, NotificationToast } from '@/components/WindowsClient'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { currentSocialUser, socialFriends, type SocialFriend, type SocialMessage } from '../../data/socialMockData'
import { companions } from '../../data/mockData'
import { FixedMessageFeedPanel } from '../../components/FixedMessageFeedPanel'
import { fixedMessageFeeds } from '../../data/socialMockData'
import type { GiftRecipient } from '../../components/GiftPanel'
import { AvatarMark } from '../../components/AvatarMark'
import { SystemNotificationIcon } from '../../components/SystemNotificationIcon'
import groupNotificationIcon from '../../assets/generated/group-notification-round.webp'
import platformSupportAvatar from '../../assets/platform-support-mascot.png'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { CompanionProfileCard } from '../../components/CompanionProfileCard'
import { getCompanionUserTags } from '../../data/userTags'
import { UserTags } from '../../components/UserTags'
import type { ProfileCardData } from '../../components/profileCardData'
import { CompanionDetailPage } from '../CompanionDetailPage'
import { UserReportDialog } from '../../components/UserReportDialog'
import chatGiftIcon from '../../assets/chat-gift.webp'
import chatVoiceIcon from '../../assets/chat-voice.webp'
import chatImageIcon from '../../assets/chat-image.webp'
import chatEmojiIcon from '../../assets/chat-emoji.webp'
import { type SocialLogic, type PageStateProps } from '../../components/chat/chatTypes'
import { useChatDraft, useKeepChatAtBottom, replySnapshot, handleChatEnter, getMessageMenuPoint, mentionsSelf, messagePreview, shouldShowChatTimestamp, formatChatMessageTime, openMessageMenu, emojiAssets, emojiLabel, copyMessage, matchesMemberSearch } from '../../components/chat/chatUtils'
import { NonNormalPageState, FriendPresence, MentionJump, ReplyPreview, VoiceRecordingPanel, MentionComposer, MessageContextMenu, ChatOrderPicker } from '../../components/chat/ChatControls'
import { ChatMessage } from '../../components/chat/ChatMessage'
import { DirectSettingsPanel } from './DirectSettingsPanel'
import { GroupSettingsPanel } from './GroupSettingsPanel'

type GroupManagementAction = { type: 'admin'; memberId: string; memberName: string; makeAdmin: boolean } | { type: 'remove'; memberId: string; memberName: string } | { type: 'admin-batch'; members: { id: string; name: string }[]; makeAdmin: boolean } | { type: 'remove-batch'; members: { id: string; name: string }[] } | { type: 'leave' | 'dissolve' }

type ConversationActionType = 'pin' | 'mute' | 'read' | 'clear' | 'delete'

type ConversationAction = { type: 'clear' | 'delete'; conversation: NonNullable<SocialLogic['selectedConversation']> }

export function MessagesPage({ sendMode, logic, orders, pageState, onRetry, onOrder, onOpenGift, onOpenVoiceRoom }: PageStateProps & { sendMode: ChatSendMode; onOpenVoiceRoom: (roomId: string, channelId: string) => void; logic: SocialLogic; orders: ClientOrder[]; onOrder: (serviceId: string, companionId: string) => void; onOpenGift: (recipients: GiftRecipient[], fixedRecipient?: GiftRecipient, anchor?: HTMLButtonElement) => void }) {
  const [orderDialogConversationId, setOrderDialogConversationId] = useState<string | null>(null)
  const [selectedSendOrderId, setSelectedSendOrderId] = useState('')
  const [kindFilter, setKindFilter] = useState<'all' | 'direct' | 'group'>('all')
  const [groupDialog, setGroupDialog] = useState(false)
  const [groupName, setGroupName] = useState('')
  const [groupMembers, setGroupMembers] = useState<string[]>([])
  const [groupInviteOpen, setGroupInviteOpen] = useState(false)
  const [groupInvitees, setGroupInvitees] = useState<string[]>([])
  const { draft, setDraft, inputRef, reedit } = useChatDraft()
  const [emojiOpen, setEmojiOpen] = useState(false)
  const [playingMessage, setPlayingMessage] = useState<string | null>(null)
  const [voiceRecordingOpen, setVoiceRecordingOpen] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [globalNotice, setGlobalNotice] = useState('')
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(true)
  const [directSettingsId, setDirectSettingsId] = useState<string | null>(null)
  const settingsButtonRef = useRef<HTMLButtonElement>(null)
  const [groupManagementAction, setGroupManagementAction] = useState<GroupManagementAction | null>(null)
  const [groupMemberDialog, setGroupMemberDialog] = useState<'admin' | 'remove' | null>(null)
  const [replyTarget, setReplyTarget] = useState<SocialMessage | null>(null)
  const [contextMessage, setContextMessage] = useState<SocialMessage | null>(null)
  const [contextPoint, setContextPoint] = useState({ x: 0, y: 0 })
  const [contextConversation, setContextConversation] = useState<NonNullable<SocialLogic['selectedConversation']> | null>(null)
  const [conversationAction, setConversationAction] = useState<ConversationAction | null>(null)
  const [reportTarget, setReportTarget] = useState<SocialMessage | null>(null)

  const conversation = logic.selectedConversation
  const chatMessagesRef = useRef<HTMLDivElement>(null)
  useKeepChatAtBottom(chatMessagesRef, pageState === 'normal' && Boolean(conversation) && !logic.activeFixedFeed && logic.activeMessagesTab === 'messages')
  const latestChatMessageId = conversation?.messages.at(-1)?.id
  useEffect(() => {
    const list = chatMessagesRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [conversation?.id, latestChatMessageId, logic.activeFixedFeed, logic.activeMessagesTab, pageState])
  if (pageState !== 'normal') return <NonNormalPageState pageState={pageState} onRetry={onRetry} />
  const directMemberId = conversation?.kind === 'direct' ? conversation.members[0] : undefined
  const directFriend = directMemberId ? socialFriends.find((friend) => friend.id === directMemberId) : undefined
  const directCompanion = (directFriend?.companionId ? companions.find((companion) => companion.id === directFriend.companionId) : undefined)
    ?? companions.find((companion) => companion.id === directMemberId)
  const directUserTags = directFriend?.tags ?? getCompanionUserTags(directCompanion?.id)
  const directSettingsOpen = conversation?.kind === 'direct' && conversation.id === directSettingsId
    && logic.activeMessagesTab === 'messages' && !logic.activeFixedFeed && !logic.selectedProfile
  const directName = directFriend?.name ?? directCompanion?.name ?? conversation?.title.replace(/-用户视角|-客服视角/, '') ?? ''
  const directProfileId = directCompanion?.id ?? directMemberId
  const selectedProfile = logic.selectedProfile
  const selectedProfileFriend = socialFriends.find((friend) => friend.id === selectedProfile?.id)
  const fallbackProfile = !selectedProfile && directMemberId && logic.selectedProfileId === directMemberId
  const linkedCompanion = fallbackProfile ? directCompanion : companions.find((item) => item.id === selectedProfileFriend?.companionId)
  const selectedProfileCard: ProfileCardData | undefined = selectedProfile ? {
    name: selectedProfile.name,
    initials: selectedProfile.initials,
    status: selectedProfile.status,
    gender: selectedProfile.gender,
    age: selectedProfile.age,
    userId: selectedProfile.profileId,
    rating: selectedProfile.rating,
    tags: selectedProfile.tags,
    intro: selectedProfile.intro,
  } : undefined
  const filteredConversations = logic.visibleConversations.filter((item) => kindFilter === 'all' || item.kind === kindFilter)
  const groupMemberCandidates: SocialFriend[] = conversation?.kind === 'group' ? conversation.members.map((id) => {
    const friend = socialFriends.find((item) => item.id === id)
    if (friend) return friend
    const member = groupMembersMockData[conversation.id]?.find((item) => item.id === id)
    return member ? { ...member, status: member.online ? '在线' : '离线', role: '好友', gender: '女', age: 0, rating: 0, tags: [], intro: '' } : undefined
  }).filter((friend): friend is SocialFriend => Boolean(friend)) : []
  const conversationGiftRecipient: GiftRecipient | undefined = conversation?.kind === 'direct' ? (() => {
    const memberId = conversation.members[0]
    const friend = socialFriends.find((item) => item.id === memberId)
    const companion = companions.find((item) => item.id === memberId)
    return friend ? { id: friend.id, name: friend.name, initials: friend.initials, profileId: friend.profileId } : companion ? { id: companion.id, name: companion.name, initials: companion.initials, profileId: companion.id.replace('companion-', 'P-') } : conversation ? { id: memberId ?? conversation.id, name: conversation.title.replace(/-用户视角|-客服视角/, ''), initials: conversation.initials } : undefined
  })() : undefined
  const sendText = () => {
    if (!draft.trim()) return
    logic.sendChatMessage('text', draft.trim(), undefined, replyTarget ? replySnapshot(replyTarget) : undefined)
    setDraft('')
    setReplyTarget(null)
    setEmojiOpen(false)
  }
  const handleEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => handleChatEnter(event, sendMode, sendText)
  const createGroup = () => {
    if (!groupName.trim() || groupMembers.length < 2) return
    logic.createGroup(groupName, groupMembers)
    setGroupName('')
    setGroupMembers([])
    setGroupDialog(false)
  }
  const toggleGroupMember = (id: string) => setGroupMembers((members) => members.includes(id) ? members.filter((item) => item !== id) : [...members, id])
  const showFriendProfile = (friendId: string) => {
    setDirectSettingsId(null)
    setGroupSettingsOpen(false)
    logic.setSelectedProfileId(friendId)
  }
  const openGroupSettings = () => { logic.setSelectedProfileId(null); setGroupSettingsOpen(true) }
  const availableGroupFriends = conversation?.kind === 'group' ? socialFriends.filter((friend) => !conversation.members.includes(friend.id)) : []
  const submitGroupInvite = () => {
    if (!conversation || conversation.kind !== 'group') return
    logic.inviteFriendsToGroup(conversation.id, groupInvitees)
    setGroupInviteOpen(false)
    setGroupInvitees([])
  }
  const confirmGroupManagementAction = () => {
    if (!conversation || conversation.kind !== 'group' || !groupManagementAction) return
    if (groupManagementAction.type === 'admin') logic.setGroupAdmin(conversation.id, groupManagementAction.memberId, groupManagementAction.makeAdmin)
    if (groupManagementAction.type === 'remove') logic.removeGroupMember(conversation.id, groupManagementAction.memberId)
    if (groupManagementAction.type === 'admin-batch') groupManagementAction.members.forEach((member) => logic.setGroupAdmin(conversation.id, member.id, groupManagementAction.makeAdmin))
    if (groupManagementAction.type === 'remove-batch') groupManagementAction.members.forEach((member) => logic.removeGroupMember(conversation.id, member.id))
    if (groupManagementAction.type === 'leave') {
      logic.leaveGroup(conversation.id)
      setGroupSettingsOpen(false)
    }
    if (groupManagementAction.type === 'dissolve') {
      logic.dissolveGroup(conversation.id)
      setGroupSettingsOpen(false)
    }
    const names = groupManagementAction.type === 'admin-batch' || groupManagementAction.type === 'remove-batch' ? groupManagementAction.members.map((member) => member.name).join('、') : ''
    setGlobalNotice(groupManagementAction.type === 'dissolve' ? `已解散群聊「${conversation.title}」。` : groupManagementAction.type === 'leave' ? `已退出群聊「${conversation.title}」。` : groupManagementAction.type === 'admin' ? groupManagementAction.makeAdmin ? `已将「${groupManagementAction.memberName}」设为管理员。` : `已撤销「${groupManagementAction.memberName}」的管理员身份。` : groupManagementAction.type === 'remove' ? `已将「${groupManagementAction.memberName}」移出群聊。` : groupManagementAction.type === 'admin-batch' ? `${groupManagementAction.makeAdmin ? '已设置' : '已撤销'}「${names}」的管理员身份。` : `已将「${names}」移出群聊。`)
    setFeedback('')
    setGroupManagementAction(null)
  }
  const isRemoveAction = groupManagementAction?.type === 'remove' || groupManagementAction?.type === 'remove-batch'
  const isRevokingGroupAdmin = (groupManagementAction?.type === 'admin' || groupManagementAction?.type === 'admin-batch') && !groupManagementAction.makeAdmin
  const actionNames = groupManagementAction?.type === 'admin-batch' || groupManagementAction?.type === 'remove-batch' ? groupManagementAction.members.map((member) => member.name).join('、') : groupManagementAction?.type === 'admin' || groupManagementAction?.type === 'remove' ? groupManagementAction.memberName : ''
  const groupManagementTitle = groupManagementAction?.type === 'dissolve' ? '确认解散群聊' : groupManagementAction?.type === 'leave' ? '确认退出群聊' : isRemoveAction ? '确认移除成员' : isRevokingGroupAdmin ? '确认撤销管理员' : '确认设置管理员'
  const groupManagementDescription = groupManagementAction?.type === 'dissolve' ? `解散后，「${conversation?.title}」将从会话列表移除，群成员也无法继续在此群聊。` : groupManagementAction?.type === 'leave' ? `退出后，「${conversation?.title}」将从会话列表移除，你将不再收到群消息。` : isRemoveAction ? `确定将「${actionNames}」移出群聊吗？` : isRevokingGroupAdmin ? `确定撤销「${actionNames}」的管理员身份吗？` : `确定将「${actionNames}」设为管理员吗？`
  const groupManagementConfirmLabel = groupManagementAction?.type === 'dissolve' ? '确认解散' : groupManagementAction?.type === 'leave' ? '确认退出' : isRemoveAction ? '确认移除' : isRevokingGroupAdmin ? '确认撤销' : '确认设置'
  const openConversationMenu = (event: ReactMouseEvent<HTMLButtonElement>, item: NonNullable<SocialLogic['selectedConversation']>) => {
    event.preventDefault()
    setContextMessage(null)
    setContextPoint(getMessageMenuPoint(event, 196, 200))
    setContextConversation(item)
  }
  const requestConversationAction = (type: ConversationAction['type']) => {
    if (!contextConversation) return
    setConversationAction({ type, conversation: contextConversation })
    setContextConversation(null)
  }
  const handleConversationMenuAction = (type: ConversationActionType) => {
    if (!contextConversation) return
    if (type === 'pin') {
      logic.setConversationPinned(contextConversation.id, !contextConversation.pinned)
      setGlobalNotice(contextConversation.pinned ? '已取消置顶' : '会话已置顶')
      setContextConversation(null)
      return
    }
    if (type === 'mute') {
      logic.setConversationMuted(contextConversation.id, !contextConversation.muted)
      setGlobalNotice(contextConversation.muted ? '已关闭消息免打扰' : '已开启消息免打扰')
      setContextConversation(null)
      return
    }
    if (type === 'read') {
      logic.markConversationRead(contextConversation.id)
      setGlobalNotice('消息已标为已读')
      setContextConversation(null)
      return
    }
    requestConversationAction(type)
  }
  const confirmConversationAction = () => {
    if (!conversationAction) return
    const { type, conversation: target } = conversationAction
    if (type === 'clear') {
      logic.clearConversationMessages(target.id)
      if (target.id === conversation?.id) {
        setReplyTarget(null)
        setPlayingMessage(null)
      }
    }
    if (type === 'delete') logic.deleteConversation(target.id)
    setGlobalNotice(type === 'clear' ? '聊天记录已清空' : '聊天已删除')
    setFeedback('')
    setConversationAction(null)
  }
  const conversationActionTitle = conversationAction ? ({ clear: '清空消息', delete: '删除聊天' } as const)[conversationAction.type] : ''
  const conversationActionDescription = conversationAction ? ({
    clear: `清空后，「${conversationAction.conversation.title}」的聊天记录将被删除，且无法恢复。`,
    delete: `删除后，「${conversationAction.conversation.title}」及其聊天记录将从会话列表移除，且无法恢复。`,
  } as const)[conversationAction.type] : ''
  const conversationActionConfirmLabel = conversationAction ? ({ clear: '确认清空', delete: '确认删除' } as const)[conversationAction.type] : ''

  return <div className="social-page messages-page">
    {globalNotice && <NotificationToast message={globalNotice} onDismiss={() => setGlobalNotice('')} />}
    <div className={`messages-layout${!logic.activeFixedFeed && (selectedProfile || fallbackProfile || directSettingsOpen || (groupSettingsOpen && conversation?.kind === 'group')) ? ' messages-layout--profile-open' : ''}`}>
      <aside className="messages-list-panel" aria-label="会话和好友">
        <div className="social-segmented" role="tablist" aria-label="消息内容">
          <button type="button" role="tab" aria-selected={logic.activeMessagesTab === 'messages'} className={logic.activeMessagesTab === 'messages' ? 'is-active' : ''} onClick={() => { logic.setActiveMessagesTab('messages'); logic.setSelectedFriendId(null) }}>会话{logic.totalUnread > 0 && <span className="social-unread-count">{logic.totalUnread}</span>}</button>
          <button type="button" role="tab" aria-selected={logic.activeMessagesTab === 'friends'} className={logic.activeMessagesTab === 'friends' ? 'is-active' : ''} onClick={() => { logic.setActiveFixedFeed(null); logic.setActiveMessagesTab('friends'); setDirectSettingsId(null); setGroupSettingsOpen(false) }}>好友</button>
        </div>
        <label className="social-search"><Search size={16} /><input value={logic.chatSearch} onChange={(event) => logic.setChatSearch(event.target.value)} placeholder={logic.activeMessagesTab === 'friends' ? '搜索好友' : '搜索会话'} aria-label={logic.activeMessagesTab === 'friends' ? '搜索好友' : '搜索会话'} /></label>
        {logic.activeMessagesTab === 'messages' ? <>
          <div className="conversation-filter" aria-label="会话类型">
            {(['all', 'direct', 'group'] as const).map((filter) => <button type="button" key={filter} className={kindFilter === filter ? 'is-active' : ''} onClick={() => setKindFilter(filter)}>{filter === 'all' ? '全部' : filter === 'direct' ? '私聊' : '群聊'}</button>)}
            <button type="button" className="conversation-mark-all-read" aria-label="一键已读" title="一键已读" onClick={logic.markAllConversationsRead}><BrushCleaning size={18} /></button>
          </div>
          {kindFilter === 'group' && <button type="button" className="conversation-create-group" onClick={() => { setGroupDialog(true); setFeedback('') }}><Users size={15} />创建群聊</button>}
          <div className="conversation-list">
            <div className="conversation-fixed-feeds">
            {fixedMessageFeeds.filter((item) => !logic.chatSearch.trim() || item.title.includes(logic.chatSearch.trim())).map((item) => {
              return <button type="button" key={item.id} className={`conversation-row conversation-row--fixed${logic.activeFixedFeed === item.id ? ' is-active' : ''}`} onClick={() => { logic.setActiveFixedFeed(item.id); setDirectSettingsId(null); logic.setSelectedProfileId(null); setGroupSettingsOpen(false) }}>{item.id === 'platform-support' ? <span className="fixed-notification-icon fixed-notification-icon--support" aria-hidden="true"><img src={platformSupportAvatar} alt="" /><span className="fixed-notification-icon__support-label">客服</span></span> : item.id === 'system' ? <SystemNotificationIcon /> : <span className="fixed-notification-icon fixed-notification-icon--group" aria-hidden="true"><img src={groupNotificationIcon} alt="" /></span>}<span className="conversation-row__copy"><span className="conversation-row__title"><strong>{item.title}</strong></span>{item.summary && <small>{item.summary}</small>}</span></button>
            })}
            </div>

            {filteredConversations.map((item) => {
              const last = item.messages[item.messages.length - 1]
              const member = socialFriends.find(friend => friend.id === item.members[0])
              const memberCompanion = companions.find(companion => companion.id === (member?.companionId ?? item.members[0]))
              const isOnline = item.kind === 'direct' && (member?.online ?? (memberCompanion ? memberCompanion.onlineStatus === '在线' : item.status === '在线'))
              return <button type="button" className={`conversation-row${item.pinned ? ' is-pinned' : ''}${!logic.activeFixedFeed && conversation?.id === item.id ? ' is-active' : ''}`} key={item.id} onClick={() => { logic.openConversation(item); setDirectSettingsId(null); logic.setSelectedProfileId(null); if (item.kind !== 'group') setGroupSettingsOpen(false) }} onContextMenu={(event) => openConversationMenu(event, item)}>
                <span className="social-avatar-wrap"><AvatarMark initials={item.initials} imageUrl={item.avatarDataUrl} identityId={item.kind === 'direct' ? item.members[0] : undefined} size="md" />{isOnline && <i className="is-online" aria-label="在线" />}{item.unread > 0 && <span className={`social-unread-count conversation-row__unread${item.muted ? ' conversation-unread--muted' : ''}`} aria-label={item.muted ? '有未读消息' : `${item.unread}条未读消息`}>{item.muted ? null : item.unread}</span>}</span>
                <span className="conversation-row__copy"><span className="conversation-row__title"><strong>{item.kind === 'direct' ? <UserNameWithLevel name={item.title} supportLabel={item.label === '客服'} identityId={socialFriends.find((friend) => friend.id === item.members[0])?.profileId ?? companions.find((companion) => companion.id === item.members[0])?.id ?? item.members[0] ?? item.id} /> : item.title}</strong>{item.label && item.label !== '客服' && <span className={`conversation-group-tag${item.label === '客服' ? ' conversation-group-tag--support' : ''}`}>{item.label}</span>}{item.kind === 'group' && <span className="conversation-group-tag">群</span>}</span><small>{item.kind === 'group' && item.unread > 0 && item.messages.slice(-item.unread).some((message) => message.senderId !== (item.self?.id ?? currentSocialUser.id) && mentionsSelf(message, item.self?.name)) && <span className="mention-text--received">[有人@我] </span>}{item.muted && item.unread > 0 && `[${item.unread}条] `}{last ? <>{item.kind === 'group' && !last.systemNotice && `${last.senderName}：`}{messagePreview(last)}</> : '开始一段新对话'}</small></span>
                <span className="conversation-row__meta"><small>{last?.time}</small>{item.muted && <BellOff className="conversation-row__muted" size={14} role="img" aria-label="消息免打扰已开启" />}</span>
              </button>
            })}
            {filteredConversations.length === 0 && !fixedMessageFeeds.some((item) => !logic.chatSearch.trim() || item.title.includes(logic.chatSearch.trim())) && <div className="social-empty-inline">没有匹配的会话</div>}
          </div>
        </> : <div className="social-friend-list">
          <div className="social-list-caption">好友 · {logic.visibleFriends.length}</div>
          {logic.visibleFriends.map((friend) => <div className={`social-friend-row${logic.selectedFriendId === friend.id ? ' is-active' : ''}`} key={friend.id}>
            <button type="button" className="social-friend-identity" onClick={() => { logic.startDirectMessage(friend.id); logic.setSelectedProfileId(friend.id); setGroupSettingsOpen(false) }} aria-label={`打开与${friend.name}的聊天和资料`}><span className="social-avatar-wrap"><AvatarMark initials={friend.initials} identityId={friend.id} size="md" /><i className={friend.online ? 'is-online' : ''} /></span><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span></button>
            <button type="button" className="windows-icon-button" aria-label={`查看${friend.name}资料`} onClick={() => showFriendProfile(friend.id)}><MoreHorizontal size={18} /></button>
          </div>)}
        </div>}
      </aside>

      {logic.activeMessagesTab === 'friends' ? logic.selectedFriend ? <FriendPreview
        friend={logic.selectedFriend}
        onMessage={() => logic.startDirectMessage(logic.selectedFriend!.id)}
        onOpenProfile={() => showFriendProfile(logic.selectedFriend!.id)}
      /> : <section className="chat-empty-state"><Users size={28} /><h2>选择一位好友</h2></section> : logic.activeFixedFeed ? <FixedMessageFeedPanel feed={logic.activeFixedFeed} requests={logic.groupJoinRequests} onResolve={logic.resolveGroupJoinRequest} /> : conversation ? <section className="chat-panel" aria-label={`${conversation.title}聊天`}>
        <header className="chat-panel__header">
          <div className="chat-panel__identity">
            <button type="button" className="chat-avatar-trigger" aria-expanded={conversation.kind === 'group' ? groupSettingsOpen : Boolean(logic.selectedProfile)} onClick={() => conversation.kind === 'direct' ? showFriendProfile(conversation.members[0]) : openGroupSettings()} aria-label={conversation.kind === 'group' ? `打开${conversation.title}群设置` : `查看${conversation.title}资料`}><span className="social-avatar-wrap"><AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} identityId={directMemberId} size="md" />{conversation.kind === 'direct' && (directFriend?.online ?? (directCompanion ? directCompanion.onlineStatus === '在线' : conversation.status === '在线')) && <i className="is-online" aria-label="在线" />}</span></button>
            <div>{conversation.kind === 'direct' ? <>
              <div className="chat-panel__titleline"><h2><UserNameWithLevel name={conversation.title} supportLabel={conversation.label === '客服'} identityId={directFriend?.profileId ?? directCompanion?.id ?? directMemberId ?? conversation.id} /></h2>{(conversation.status || directCompanion) && <span className="chat-companion-status" data-person-status={conversation.supportAction && conversation.status === '在线' ? '空闲中' : conversation.status ?? directCompanion?.status} aria-label="状态">{conversation.supportAction && conversation.status === '在线' ? '空闲中' : conversation.status ?? directCompanion?.status}</span>}{conversation.label && conversation.label !== '客服' && <span className={`conversation-group-tag${conversation.label === '客服' ? ' conversation-group-tag--support' : ''}`}>{conversation.label}</span>}</div>
              <UserTags tags={directUserTags} />
            </> : <><h2>{conversation.title}</h2><small>{conversation.members.length + 1} 位成员</small></>}</div>
          </div>
          {conversation.kind === 'direct' ? <button type="button" ref={settingsButtonRef} className="windows-icon-button"
            aria-label="私聊设置" aria-expanded={directSettingsOpen} title="私聊设置" onClick={() => {
              logic.setSelectedProfileId(null)
              setDirectSettingsId(directSettingsOpen ? null : conversation.id)
            }}><MoreHorizontal size={18} /></button>
            : !logic.selectedProfile && !groupSettingsOpen && <button type="button" className="windows-icon-button" aria-label="更多功能：群聊管理" title="更多功能" onClick={openGroupSettings}><MoreHorizontal size={18} /></button>}
        </header>
        <div className="chat-panel__anti-fraud-notice" role="note">反诈提示：近期有不法分子冒充官方客服诈骗，请认准官方客服后缀标识，诱导第三方平台交易均为诈骗。</div>
        <div className="chat-message-list" ref={chatMessagesRef} aria-live="polite"><div className="chat-bottom-spacer" aria-hidden="true" />
          {conversation.messages.map((message, index) => <div className="chat-message-group" key={message.id} data-chat-message-id={message.id}>
            {shouldShowChatTimestamp(message, conversation.messages[index - 1]) && <time className="social-message__time social-message__time--grouped">{formatChatMessageTime(message.time)}</time>}
            <ChatMessage onReedit={reedit} selfId={conversation.self?.id} identityMode={conversation.kind === 'direct' ? 'direct' : 'group'} showInlineTime={false} onReviewChange={(rating, submitted) => logic.updateSupportReview(message.id, rating, submitted)} message={message} playing={playingMessage === message.id} onTogglePlay={() => setPlayingMessage(playingMessage === message.id ? null : message.id)} onAvatarClick={() => message.senderId !== currentSocialUser.id && showFriendProfile(message.senderId)} onOpenVoiceRoom={onOpenVoiceRoom} onContextMenu={(event) => openMessageMenu(event, message, setContextMessage, setContextPoint)} />
          </div>)}
        </div>
        {conversation.kind === 'group' && <MentionJump key={conversation.id} messages={conversation.messages} selfId={conversation.self?.id ?? currentSocialUser.id} selfName={conversation.self?.name ?? currentSocialUser.name} listRef={chatMessagesRef} />}
        <div className="chat-composer">
          {conversation.supportAction && <div className="chat-support-actions"><button type="button" className={`client-button client-button--secondary client-button--small${conversation.supportAction === 'order' ? ' chat-support-actions__order' : ''}`} onClick={() => { if (conversation.supportAction === 'order') { setSelectedSendOrderId(''); setOrderDialogConversationId(conversation.id) } else logic.sendSupportCard() }}>{conversation.supportAction === 'order' ? <ReceiptText size={15} /> : <Star size={15} />}{conversation.supportAction === 'order' ? '发送订单' : '评价'}</button></div>}
          {replyTarget && <ReplyPreview message={replyTarget} onCancel={() => setReplyTarget(null)} />}
          {voiceRecordingOpen && <VoiceRecordingPanel onCancel={() => setVoiceRecordingOpen(false)} onSendVoice={(duration) => { logic.sendChatMessage('voice', '语音消息', duration, replyTarget ? replySnapshot(replyTarget) : undefined); setReplyTarget(null); setVoiceRecordingOpen(false) }} onTranscribe={() => { setDraft((value) => `${value}${value ? '\n' : ''}这是一段语音转文字示例。`); setVoiceRecordingOpen(false) }} />}
          {emojiOpen && <div className="emoji-picker emoji-picker--library" role="group" aria-label="选择表情">{emojiAssets.map((emoji) => <button type="button" key={emoji.id} onClick={() => { logic.sendChatMessage('emoji', emoji.id); setEmojiOpen(false) }} aria-label={`发送${emojiLabel(emoji.id)}`} title={emojiLabel(emoji.id)}><img src={emoji.url} alt="" /></button>)}</div>}
          {conversation.kind === 'group' ? <MentionComposer inputRef={inputRef} value={draft} onChange={setDraft} onKeyDown={handleEnter} members={groupMemberCandidates} placeholder={`发送消息给 ${conversation.title}…`} label="消息内容" /> : <textarea ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={handleEnter} placeholder={`发送消息给 ${conversation.title}…`} aria-label="消息内容" />}
          <div className="chat-composer__toolbar">
            <div className="chat-composer__tools">
              <button type="button" className="windows-icon-button" aria-label="表情" aria-expanded={emojiOpen} onClick={() => setEmojiOpen((value) => !value)}><span className="chat-tool-icon--grayscale"><Smile size={18} /></span><img className="chat-tool-icon--high-fidelity" src={chatEmojiIcon} alt="" /></button>
              <button type="button" className="windows-icon-button" aria-label="发送示例图片" onClick={() => logic.sendChatMessage('image', '战绩截图 · 示例图片')}><span className="chat-tool-icon--grayscale"><ImagePlus size={18} /></span><img className="chat-tool-icon--high-fidelity" src={chatImageIcon} alt="" /></button>
              <button type="button" className="windows-icon-button" aria-label="录制语音" title="录制语音" aria-expanded={voiceRecordingOpen} onClick={() => { setEmojiOpen(false); setVoiceRecordingOpen(true) }}><span className="chat-tool-icon--grayscale"><Mic size={18} /></span><img className="chat-tool-icon--high-fidelity" src={chatVoiceIcon} alt="" /></button>
          {conversation?.kind !== 'group' && <button type="button" className="windows-icon-button" aria-label="送礼" title="送礼" onClick={(event) => conversationGiftRecipient && onOpenGift([], conversationGiftRecipient, event.currentTarget)}><span className="chat-tool-icon--grayscale"><Gift size={17} /></span><img className="chat-tool-icon--high-fidelity" src={chatGiftIcon} alt="" /></button>}

            </div>
            <button type="button" className="client-button client-button--primary chat-send-button" onClick={sendText} disabled={!draft.trim()}><Send size={15} />发送</button>
          </div>
          {feedback && <FeedbackToast message={feedback} onDismiss={() => setFeedback('')} />}
        </div>
      </section> : <section className="chat-empty-state"><MessageCircle size={28} /><h2>选择一个会话</h2></section>}

      {(selectedProfile || fallbackProfile) && <aside className="social-profile-panel theme-side-surface" aria-label={`${selectedProfile?.name ?? directName}资料`}>
        {linkedCompanion ? <CompanionDetailPage
          key={linkedCompanion.id}
          companion={linkedCompanion}
          pageState="normal"
          presentation="panel"
          onClose={() => logic.setSelectedProfileId(null)}
          onBack={() => logic.setSelectedProfileId(null)}
          onRetry={onRetry}
          onOrder={onOrder}
          profileOverride={selectedProfileCard}
          followed={logic.followedProfileIds.includes(linkedCompanion.id)}
          blocked={logic.blockedProfileIds.includes(linkedCompanion.id)}
          onShare={(friendIds) => logic.shareCompanionToFriends(linkedCompanion.id, friendIds)}
          onToggleFollow={() => logic.toggleProfileFollow(linkedCompanion.id)}
          onBlock={() => logic.blockProfile(linkedCompanion.id)}
          onChat={selectedProfile && selectedProfile.id !== currentSocialUser.id ? () => logic.startDirectMessage(selectedProfile.id) : undefined}
          onGift={(anchor) => onOpenGift([], { id: linkedCompanion.id, name: linkedCompanion.name, initials: linkedCompanion.initials, profileId: linkedCompanion.id.replace('companion-', 'P-') }, anchor)}
        /> : selectedProfileCard ? <div className="client-content companion-detail-page companion-detail-page--panel">
          <CompanionProfileCard profile={selectedProfileCard} immersive onClose={() => logic.setSelectedProfileId(null)}
            blocked={logic.blockedProfileIds.includes(selectedProfile!.id)} onBlock={() => logic.blockProfile(selectedProfile!.id)} />
        </div> : conversation && <>
          <header><h2>个人主页</h2><button type="button" className="windows-icon-button" aria-label="关闭用户详情" onClick={() => logic.setSelectedProfileId(null)}><X size={17} /></button></header>
          <div className="group-settings-identity"><AvatarMark initials={conversation.initials} imageUrl={conversation.avatarDataUrl} identityId={directMemberId} size="lg" /><h3>{directName}</h3></div>
        </>}
      </aside>}
      {directSettingsOpen && directProfileId && <DirectSettingsPanel
        key={conversation.id}
        conversation={conversation}
        name={directName}
        profileId={directProfileId}
        logic={logic}
        onClose={() => { setDirectSettingsId(null); settingsButtonRef.current?.focus() }}
        onOpenProfile={() => showFriendProfile(conversation.members[0])}
        onClear={() => setConversationAction({ type: 'clear', conversation })}
        onNotice={setGlobalNotice}
      />}
      {!logic.activeFixedFeed && !logic.selectedProfile && groupSettingsOpen && conversation?.kind === 'group' && <GroupSettingsPanel
        key={conversation.id}
        conversation={conversation}
        onClose={() => setGroupSettingsOpen(false)}
        onInvite={() => { setGroupInviteOpen(true); setFeedback('') }}
        onRename={(name) => logic.renameGroup(conversation.id, name)}
        onUpdateAvatar={(avatarDataUrl) => logic.updateGroupAvatar(conversation.id, avatarDataUrl)}
        onOpenProfile={showFriendProfile}
        onSetJoinApproval={(required) => logic.setGroupJoinApproval(conversation.id, required)}
        onSetMuted={(muted) => logic.setConversationMuted(conversation.id, muted)}
        onSetPinned={(pinned) => logic.setConversationPinned(conversation.id, pinned)}
        onOpenMemberDialog={setGroupMemberDialog}
        onClear={() => setConversationAction({ type: 'clear', conversation })}
        onLeave={() => setGroupManagementAction({ type: 'leave' })}
        onDissolve={() => setGroupManagementAction({ type: 'dissolve' })}
      />}
    </div>

    {groupDialog && <GroupCreateDialog
      name={groupName}
      members={groupMembers}
      onNameChange={setGroupName}
      onToggle={toggleGroupMember}
      onClose={() => setGroupDialog(false)}
      onSubmit={createGroup}
    />}
    {groupInviteOpen && <GroupInviteDialog
      friends={availableGroupFriends}
      selected={groupInvitees}
      onToggle={(id) => setGroupInvitees((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id])}
      onClose={() => setGroupInviteOpen(false)}
      onSubmit={submitGroupInvite}
    />}
    {groupMemberDialog === 'admin' && conversation?.kind === 'group' && <GroupMemberAdminDialog friends={groupMemberCandidates} adminIds={conversation.adminIds ?? []} onClose={() => setGroupMemberDialog(null)} onSubmit={(action) => { setGroupMemberDialog(null); setGroupManagementAction(action) }} />}
    {groupMemberDialog === 'remove' && conversation?.kind === 'group' && <GroupMemberRemoveDialog friends={groupMemberCandidates} onClose={() => setGroupMemberDialog(null)} onSubmit={(action) => { setGroupMemberDialog(null); setGroupManagementAction(action) }} />}
    {groupManagementAction && <ConfirmationDialog overlayId="group-management-confirm" title={groupManagementTitle} message={groupManagementDescription} confirmLabel={groupManagementConfirmLabel} onCancel={() => setGroupManagementAction(null)} onConfirm={confirmGroupManagementAction} />}
    {contextConversation && <ConversationContextMenu conversation={contextConversation} point={contextPoint} onClose={() => setContextConversation(null)} onAction={handleConversationMenuAction} />}
    {conversationAction && <ConfirmationDialog overlayId="conversation-action-confirm" title={conversationActionTitle} message={conversationActionDescription} confirmLabel={conversationActionConfirmLabel} onCancel={() => setConversationAction(null)} onConfirm={confirmConversationAction} />}
    {contextMessage && <MessageContextMenu point={contextPoint} canRecall={contextMessage.senderId === (conversation?.self?.id ?? currentSocialUser.id)} canReport={contextMessage.senderId !== (conversation?.self?.id ?? currentSocialUser.id)} onClose={() => setContextMessage(null)} onReply={() => { setReplyTarget(contextMessage); setContextMessage(null) }} onCopy={() => copyMessage(contextMessage, setFeedback, () => setContextMessage(null))} onRecall={() => { if (conversation) logic.recallChatMessage(conversation.id, contextMessage.id); setContextMessage(null) }} onReport={() => { setReportTarget(contextMessage); setContextMessage(null) }} />}
    {orderDialogConversationId === conversation?.id && <DialogPanel overlayId="send-chat-order" title="选择订单" width={460} className="chat-order-dialog" onClose={() => setOrderDialogConversationId(null)} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setOrderDialogConversationId(null)}>取消</button><button type="button" className="client-button client-button--primary" disabled={!orders.some((order) => order.id === selectedSendOrderId)} onClick={() => { const order = orders.find((item) => item.id === selectedSendOrderId); if (order) { logic.sendSupportCard(order); setOrderDialogConversationId(null) } }}>发送订单</button></>}>
      <ChatOrderPicker orders={orders} selectedOrderId={selectedSendOrderId} onSelect={setSelectedSendOrderId} radioName="chat-order" />
    </DialogPanel>}

    {reportTarget && <UserReportDialog overlayId="report-chat-message" onClose={() => setReportTarget(null)} onSubmit={() => { setFeedback('举报已提交（仅演示）'); setReportTarget(null) }} />}
  </div>
}

function FriendPreview({ friend, onMessage, onOpenProfile }: { friend: (typeof socialFriends)[number]; onMessage: () => void; onOpenProfile: () => void }) {
  return <section className="friend-preview"><button type="button" className="friend-preview__avatar" onClick={onOpenProfile} aria-label={`查看${friend.name}资料`}><AvatarMark initials={friend.initials} identityId={friend.id} size="lg" /></button><h2><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></h2><FriendPresence online={friend.online} /><div className="friend-preview__actions"><button type="button" className="client-button client-button--primary" onClick={onMessage}><MessageCircle size={15} />发起私聊</button><button type="button" className="client-button client-button--secondary" onClick={onOpenProfile}>查看资料</button></div></section>
}

function MemberSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <label className="social-search social-member-search"><Search size={15} /><input type="search" value={value} onChange={(event) => onChange(event.target.value)} placeholder="搜索用户名称或ID" aria-label="搜索用户名称或ID" /></label>
}

function GroupCreateDialog({ name, members, onNameChange, onToggle, onClose, onSubmit }: { name: string; members: string[]; onNameChange: (value: string) => void; onToggle: (id: string) => void; onClose: () => void; onSubmit: () => void }) {
  const [query, setQuery] = useState('')
  const friends = socialFriends.filter((friend) => matchesMemberSearch(friend, query))
  return <DialogPanel className="group-create-dialog" overlayId="create-group" title="创建群聊" onClose={onClose} width={520} footer={<button type="button" className="client-button client-button--primary" onClick={onSubmit} disabled={!name.trim() || members.length < 2}>创建群聊</button>}>
    <label className="social-form-field">群名称<input value={name} onChange={(event) => onNameChange(event.target.value)} placeholder="例如：周末开黑小队" maxLength={24} /></label>
    <div className="social-dialog-section-title">选择好友 <span>已选 {members.length}/至少 2 位</span></div>
    <MemberSearch value={query} onChange={setQuery} />
    <div className="social-select-friends">{friends.length ? friends.map((friend) => <label className="social-select-friend" key={friend.id}><input type="checkbox" checked={members.includes(friend.id)} onChange={() => onToggle(friend.id)} /><AvatarMark initials={friend.initials} identityId={friend.id} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span></label>) : <p className="social-dialog-copy">没有匹配的用户。</p>}</div>
  </DialogPanel>
}

function GroupInviteDialog({ friends, selected, onToggle, onClose, onSubmit }: { friends: typeof socialFriends; selected: string[]; onToggle: (id: string) => void; onClose: () => void; onSubmit: () => void }) {
  const [query, setQuery] = useState('')
  const filteredFriends = friends.filter((friend) => matchesMemberSearch(friend, query))
  return <DialogPanel className="group-member-select-dialog" overlayId="invite-group-members" title="邀请好友入群" onClose={onClose} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={onClose}>取消</button><button type="button" className="client-button client-button--primary" onClick={onSubmit} disabled={!selected.length}>邀请（{selected.length}）</button></>}>
    {friends.length ? <><MemberSearch value={query} onChange={setQuery} /><div className="social-select-friends">{filteredFriends.length ? filteredFriends.map((friend) => <label className="social-select-friend" key={friend.id}><input type="checkbox" checked={selected.includes(friend.id)} onChange={() => onToggle(friend.id)} /><AvatarMark initials={friend.initials} identityId={friend.id} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span></label>) : <p className="social-dialog-copy">没有匹配的用户。</p>}</div></> : <p className="social-dialog-copy">所有好友都已在群聊中。</p>}
  </DialogPanel>
}

function GroupMemberAdminDialog({ friends, adminIds, onClose, onSubmit }: { friends: SocialFriend[]; adminIds: string[]; onClose: () => void; onSubmit: (action: Extract<GroupManagementAction, { type: 'admin-batch' }>) => void }) {
  const [selected, setSelected] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const filteredFriends = friends.filter((friend) => matchesMemberSearch(friend, query))
  const selectedMembers = friends.filter((friend) => selected.includes(friend.id))
  const regularMembers = selectedMembers.filter((friend) => !adminIds.includes(friend.id))
  const admins = selectedMembers.filter((friend) => adminIds.includes(friend.id))
  const toActionMembers = (items: SocialFriend[]) => items.map(({ id, name }) => ({ id, name }))
  return <DialogPanel className="group-member-select-dialog" overlayId="group-member-admin-select" title="设置群管理员" onClose={onClose} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={onClose}>取消</button><button type="button" className="client-button client-button--secondary" disabled={!admins.length} onClick={() => onSubmit({ type: 'admin-batch', members: toActionMembers(admins), makeAdmin: false })}><span className="group-admin-label--grayscale">取消管理员</span><span className="group-admin-label--high-fidelity">移除管理员</span>（{admins.length}）</button><button type="button" className="client-button client-button--primary" disabled={!regularMembers.length} onClick={() => onSubmit({ type: 'admin-batch', members: toActionMembers(regularMembers), makeAdmin: true })}>设为管理员（{regularMembers.length}）</button></>}>
    <div className="social-dialog-section-title">群成员 <span>已选 {selected.length} 位</span></div>
    <MemberSearch value={query} onChange={setQuery} />
    <div className="social-select-friends">{filteredFriends.length ? filteredFriends.map((friend) => <label className="social-select-friend" key={friend.id}><input type="checkbox" checked={selected.includes(friend.id)} onChange={() => setSelected((items) => items.includes(friend.id) ? items.filter((id) => id !== friend.id) : [...items, friend.id])} /><AvatarMark initials={friend.initials} identityId={friend.id} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span>{adminIds.includes(friend.id) && <em className="social-select-role">管理员</em>}</label>) : <p className="social-dialog-copy">没有匹配的成员。</p>}</div>
  </DialogPanel>
}

function GroupMemberRemoveDialog({ friends, onClose, onSubmit }: { friends: SocialFriend[]; onClose: () => void; onSubmit: (action: Extract<GroupManagementAction, { type: 'remove-batch' }>) => void }) {
  const [selected, setSelected] = useState<string[]>([])
  const [query, setQuery] = useState('')
  const filteredFriends = friends.filter((friend) => matchesMemberSearch(friend, query))
  const selectedMembers = friends.filter((friend) => selected.includes(friend.id))
  return <DialogPanel className="group-member-select-dialog" overlayId="group-member-remove-select" title="移除群成员" onClose={onClose} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={onClose}>取消</button><button type="button" className="client-button client-button--primary" disabled={!selectedMembers.length} onClick={() => onSubmit({ type: 'remove-batch', members: selectedMembers.map(({ id, name }) => ({ id, name })) })}>移除（{selected.length}）</button></>}>
    <div className="social-dialog-section-title">群成员 <span>已选 {selected.length} 位</span></div>
    <MemberSearch value={query} onChange={setQuery} />
    <div className="social-select-friends">{filteredFriends.length ? filteredFriends.map((friend) => <label className="social-select-friend" key={friend.id}><input type="checkbox" checked={selected.includes(friend.id)} onChange={() => setSelected((items) => items.includes(friend.id) ? items.filter((id) => id !== friend.id) : [...items, friend.id])} /><AvatarMark initials={friend.initials} identityId={friend.id} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong><FriendPresence online={friend.online} /></span></label>) : <p className="social-dialog-copy">没有匹配的成员。</p>}</div>
  </DialogPanel>
}

function ConversationContextMenu({ conversation, point, onClose, onAction }: { conversation: NonNullable<SocialLogic['selectedConversation']>; point: { x: number; y: number }; onClose: () => void; onAction: (action: ConversationActionType) => void }) {
  return <><button type="button" className="message-context-backdrop" aria-label="关闭会话菜单" onClick={onClose} /><div className="message-context-menu conversation-context-menu" role="menu" aria-label={`${conversation.title}会话操作`} style={{ left: point.x, top: point.y }} onContextMenu={(event) => event.preventDefault()}>
    <button type="button" role="menuitem" onClick={() => onAction('pin')}><Pin size={15} />{conversation.pinned ? '取消置顶' : '置顶'}</button>
    <button type="button" role="menuitem" onClick={() => onAction('mute')}><BellOff size={15} />{conversation.muted ? '关闭免打扰' : '消息免打扰'}</button>
    <button type="button" role="menuitem" onClick={() => onAction('read')}><CheckCheck size={15} />标为已读</button>
    <span className="message-context-menu__divider" />
    <button type="button" role="menuitem" onClick={() => onAction('clear')}><Eraser size={15} />清空消息</button>
    <button type="button" role="menuitem" className="is-danger" onClick={() => onAction('delete')}><Trash2 size={15} />删除聊天</button>
  </div></>
}
