import { voiceModes as inputModes, type ClientSystemSettings } from '../../data/systemSettingsMockData'
import { DirectorySelect } from '../../components/DirectorySelect'
import { FeedbackToast } from '../../components/FeedbackToast'
import { GlassButton } from '@/themes/yellow-black-companion/components'
import { useRemovalConfirmation } from '../../components/RemovalConfirmation'
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { Heart, Star, Check, ChevronDown, ChevronRight, Circle, Flag, Globe2, Headphones, CircleArrowDown, CircleArrowUp, ImagePlus, List, LockKeyhole, Mic, MicOff, MoreHorizontal, Pencil, Power, Plus, Search, SlidersHorizontal, Trash2, UserPlus, Users, Volume2, VolumeX, Copy, X } from 'lucide-react'
import { DialogPanel, NotificationToast } from '@/components/WindowsClient'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { currentSocialUser, initialSupportQueue, MAX_VOICE_CHANNEL_MEMBERS, MAX_VOICE_GROUP_MEMBERS, UNASSIGNED_VOICE_ROOM_ID, socialFriends, voiceSubchannelIsFull, voiceSubchannelOpenSeats, type VoiceActionScope, type VoiceMember, type VoiceRole, type VoiceSubchannel } from '../../data/socialMockData'
import { clubs, companions } from '../../data/mockData'
import type { GiftRecipient } from '../../components/GiftPanel'
import { AvatarMark } from '../../components/AvatarMark'
import { UserNameWithLevel } from '../../components/UserNameWithLevel'
import { CompanionProfileCard } from '../../components/CompanionProfileCard'
import { ClubInfoDialog } from '../../components/ClubMoreActions'
import type { ProfileCardData } from '../../components/profileCardData'
import { CompanionDetailPage } from '../CompanionDetailPage'
import { type SocialLogic, type PageStateProps } from '../../components/chat/chatTypes'
import { NonNormalPageState } from '../../components/chat/ChatControls'
import { matchesMemberSearch } from '../../components/chat/chatUtils'
import { RoomChatPanel } from './RoomChatPanel'
import { ClubSupportSelectionDialog } from '../../components/chat/ClubSupportSelectionDialog'

const MAX_VOICE_NAME_LENGTH = 20

function VoiceNameField({ label, value, onChange, required = false }: {
  label: string
  value: string
  onChange: (value: string) => void
  required?: boolean
}) {
  return <label className="social-form-field voice-name-field">
    <span>{label}{required && <span className="social-required-mark" aria-hidden="true">*</span>}</span>
    <input
      value={value}
      onChange={(event) => onChange(event.target.value)}
      maxLength={MAX_VOICE_NAME_LENGTH}
      placeholder={required ? '请输入房间名称' : '输入分组名称'}
      required={required}
      aria-describedby="voice-name-count"
    />
    <small id="voice-name-count" aria-hidden="true">{value.length}/{MAX_VOICE_NAME_LENGTH}</small>
  </label>
}

const scopeLabels = {
  channel: '仅当前房间',
  group: '分组下全部房间',
  server: '服务器下全部房间',
}

function VoiceScopeOptions({ value, onChange }: { value: VoiceActionScope; onChange: (scope: VoiceActionScope) => void }) {
  return <fieldset className="voice-action-scope" aria-label="选择范围">
    {(['channel', 'group', 'server'] as const).map(scope => <label key={scope}>
      <input type="radio" name="voice-action-scope" checked={value === scope} onChange={() => onChange(scope)} />
      {scopeLabels[scope]}
    </label>)}
  </fieldset>
}

type VoiceRoomOption = SocialLogic['voiceRooms'][number]

type VoiceMemberAction = 'mute' | 'remove' | 'block' | 'role'

type VoiceMode = '自由模式' | '麦序模式'

const getMicQueueMembers = (channel?: VoiceSubchannel | null) => {
  if (!channel) return []
  const activeIds = channel.members.filter((member) => member.micOn).map((member) => member.id)
  const orderedIds = [...new Set(channel.micQueueMemberIds ?? activeIds)]
  const knownIds = new Set(orderedIds)
  return [...orderedIds, ...activeIds.filter((id) => !knownIds.has(id))]
    .map((id) => channel.members.find((member) => member.id === id))
    .filter((member): member is VoiceMember => Boolean(member?.micOn))
}

function VoiceDestinationCascade({ groups, selectedGroupId, selectedChannelId, onSelectGroup, onSelectChannel, getUnavailableReason }: {
  groups: VoiceRoomOption[]
  selectedGroupId: string
  selectedChannelId: string
  onSelectGroup: (id: string) => void
  onSelectChannel: (id: string) => void
  getUnavailableReason: (group: VoiceRoomOption, channel: VoiceSubchannel) => string | null
}) {
  const [search, setSearch] = useState('')
  const query = search.trim().toLocaleLowerCase()
  const selectedGroup = groups.find((group) => group.id === selectedGroupId)
  const matches = query ? groups.flatMap((group) => group.channels.filter((channel) => [channel.name, channel.id].some((value) => value.toLocaleLowerCase().includes(query))).map((channel) => ({ group, channel }))) : []
  return <div className="voice-destination-picker">
    <label className="voice-move-search"><Search size={15} /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索房间名称或 ID" aria-label="搜索房间名称或 ID" /></label>
    {query ? <div className="voice-destination-results" aria-label="房间搜索结果">{matches.length ? matches.map(({ group, channel }) => {
      const reason = getUnavailableReason(group, channel)
      return <button type="button" key={`${group.id}:${channel.id}`} className={`checkout-cascader__option${selectedGroupId === group.id && selectedChannelId === channel.id ? ' is-selected' : ''}`} disabled={Boolean(reason)} aria-pressed={selectedGroupId === group.id && selectedChannelId === channel.id} onClick={() => { onSelectGroup(group.id); onSelectChannel(channel.id) }}><span className="voice-destination-result__main"><span className="voice-destination-result__top"><strong>{channel.name} · {channel.id}</strong><span>{channel.members.length}/{channel.capacity ?? '不限'}</span></span><small>{group.name}{reason ? ` · ${reason}` : ''}</small></span></button>
    }) : <p className="voice-destination-cascade__empty">没有匹配的房间</p>}</div> : <div className="voice-destination-cascade" role="group" aria-label="选择目标位置">
    <section className="voice-destination-cascade__column" aria-label="分组">
      <h3>分组</h3>
      <div className="voice-destination-cascade__options">
        {groups.map((group) => <button type="button" key={group.id} className={`checkout-cascader__option${selectedGroupId === group.id ? ' is-selected' : ''}`} aria-pressed={selectedGroupId === group.id} onClick={() => onSelectGroup(group.id)}><span>{group.name}</span><ChevronRight size={14} /></button>)}
        {!groups.length && <p className="voice-destination-cascade__empty">没有可选分组</p>}
      </div>
    </section>
    <section className="voice-destination-cascade__column" aria-label="房间">
      <h3>房间</h3>
      <div className="voice-destination-cascade__options">
        {selectedGroup ? selectedGroup.channels.map((channel) => {
          const unavailableReason = getUnavailableReason(selectedGroup, channel)
          return <button type="button" key={channel.id} className={`checkout-cascader__option${selectedChannelId === channel.id ? ' is-selected' : ''}${unavailableReason ? ' is-disabled' : ''}`} aria-pressed={selectedChannelId === channel.id} disabled={Boolean(unavailableReason)} onClick={() => onSelectChannel(channel.id)}><span>{channel.name}<small>{channel.members.length}/{channel.capacity ?? '不限'}{unavailableReason ? ` · ${unavailableReason}` : ''}</small></span><ChevronRight size={14} /></button>
        }) : <p className="voice-destination-cascade__empty">选择分组</p>}
      </div>
    </section>
  </div>}
  </div>
}

export function VoiceRoomsPage({ logic, pageState, onRetry, onOrder, onExitVoice, onOpenClubSupport, onOpenCallNotifications, onOpenVoiceRoom, onOpenGift, onChatWithCompanion, onSwitchServer, settings, onChangeSettings, onOpenSettings, ownerSource = 'personal', embedded = false, userPerspective = false, customerServicePerspective = false, callNotificationCount = 0 }: PageStateProps & { logic: SocialLogic; onOrder: (serviceId: string, companionId: string) => void; onExitVoice: () => void; onOpenClubSupport: () => void; onOpenCallNotifications: () => void; onOpenVoiceRoom: (roomId: string, channelId: string) => void; onOpenGift: (recipients: GiftRecipient[], fixedRecipient?: GiftRecipient, anchor?: HTMLButtonElement) => void; onChatWithCompanion: (companionId: string) => void; onSwitchServer: (source: 'personal' | 'club') => void; settings: ClientSystemSettings; onChangeSettings: (changes: Partial<ClientSystemSettings>) => void; onOpenSettings: () => void; ownerSource?: 'personal' | 'club'; embedded?: boolean; userPerspective?: boolean; customerServicePerspective?: boolean; callNotificationCount?: number }) {
  const voicePageRef = useRef<HTMLDivElement>(null)
  const [serverMenuOpen, setServerMenuOpen] = useState(false)
  const [switchRoomOpen, setSwitchRoomOpen] = useState(false)
  const [pendingServer, setPendingServer] = useState<'personal' | 'club' | null>(null)
  const channelMenuRef = useRef<HTMLDivElement>(null)
  const roomMenuRef = useRef<HTMLDivElement>(null)
  const memberMenuRef = useRef<HTMLDivElement>(null)
  const voiceModeMenuRef = useRef<HTMLDivElement>(null)
  const moreFeaturesRef = useRef<HTMLDivElement>(null)
  const voiceAudioControlsRef = useRef<HTMLDivElement>(null)
  const [treeSelection, setTreeSelection] = useState(() => ({ roomId: logic.activeVoiceRoomId, channelId: logic.activeSubchannelId, activeRoomId: logic.activeVoiceRoomId, activeChannelId: logic.activeSubchannelId }))
  const [roomDialog, setRoomDialog] = useState<'create' | 'edit' | null>(null)
  const [roomDialogTargetId, setRoomDialogTargetId] = useState<string | undefined>()
  const [roomName, setRoomName] = useState('')
  const [channelDialog, setChannelDialog] = useState<{ mode: 'create' | 'edit'; id?: string; roomId?: string } | null>(null)
  const [channelName, setChannelName] = useState('')
  const [channelCapacity, setChannelCapacity] = useState('')
  const [channelMessageFrequency, setChannelMessageFrequency] = useState('')
  const [channelMicQueueDuration, setChannelMicQueueDuration] = useState('')
  const [channelMicApproval, setChannelMicApproval] = useState(false)
  const [channelPrivacy, setChannelPrivacy] = useState<VoiceSubchannel['privacy']>('公开')
  const [channelPassword, setChannelPassword] = useState('')
  const [channelImageDataUrl, setChannelImageDataUrl] = useState('')
  const [inviteDialog, setInviteDialog] = useState(false)
  const [inviteTargetChannel, setInviteTargetChannel] = useState<{ roomName: string; channelName: string } | null>(null)
  const [invitees, setInvitees] = useState<string[]>([])
  const [inviteSearch, setInviteSearch] = useState('')
  const [inviteCopyStatus, setInviteCopyStatus] = useState('')
  const { requestRemoval, dialog: removalDialog } = useRemovalConfirmation()
  const [moreFeaturesOpen, setMoreFeaturesOpen] = useState(false)
  const [roomBlacklistOpen, setRoomBlacklistOpen] = useState(false)
  const [scope, setScope] = useState<VoiceActionScope>('channel')
  const [removeBlockedMember, setRemoveBlockedMember] = useState<{ channelId: string; friend: VoiceMember } | null>(null)
  const [deleteChannelId, setDeleteChannelId] = useState<string | null>(null)
  const [memberAction, setMemberAction] = useState<{ type: VoiceMemberAction; member: VoiceMember; channelId: string } | null>(null)
  const [memberContextMenu, setMemberContextMenu] = useState<{ member: VoiceMember; roomId: string; channelId: string; x: number; y: number } | null>(null)
  const [singleMoveDialog, setSingleMoveDialog] = useState<{ member: VoiceMember; roomId: string; channelId: string } | null>(null)
  const [singleMoveTargetRoomId, setSingleMoveTargetRoomId] = useState('')
  const [singleMoveTargetChannelId, setSingleMoveTargetChannelId] = useState('')
  const [voiceProfileId, setVoiceProfileId] = useState<string | null>(null)
  const [membersDrawerOpen, setMembersDrawerOpen] = useState(false)
  const [roomChatCollapsed, setRoomChatCollapsed] = useState(false)
  const [pricingOpen, setPricingOpen] = useState(false)
  const [memberSearch, setMemberSearch] = useState('')
  const [roomSearch, setRoomSearch] = useState('')
  const [voiceModes, setVoiceModes] = useState<Record<string, VoiceMode>>({})
  const [micQueueCountdown, setMicQueueCountdown] = useState<{ memberId: string; seconds: number } | null>(null)
  const [voiceModeOpen, setVoiceModeOpen] = useState(false)
  const [pendingMicRequests, setPendingMicRequests] = useState<{ channelId: string; member: VoiceMember }[]>(() => (logic.activeSubchannel?.members ?? []).filter(member => member.id !== currentSocialUser.id && !member.micOn).map(member => ({ channelId: logic.activeSubchannel!.id, member })))
  const [feedback, setFeedback] = useState('')
  const [ownerIdCopyFeedback, setOwnerIdCopyFeedback] = useState('')
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false)
  const [collapsedRoomIds, setCollapsedRoomIds] = useState<string[]>([])
  const [collapsedChannelIds, setCollapsedChannelIds] = useState<string[]>([])
  const [channelContextMenu, setChannelContextMenu] = useState<{ roomId: string; channelId: string; x: number; y: number } | null>(null)
  const [roomContextMenu, setRoomContextMenu] = useState<{ roomId: string; x: number; y: number } | null>(null)
  const [deleteVoiceRoomId, setDeleteVoiceRoomId] = useState<string | null>(null)
  const [deleteVoiceRoomWithChannels, setDeleteVoiceRoomWithChannels] = useState(false)
  const [draggedVoiceChannel, setDraggedVoiceChannel] = useState<{ roomId: string; channelId: string } | null>(null)
  const [draggedVoiceGroupId, setDraggedVoiceGroupId] = useState<string | null>(null)
  const [batchMoveDialog, setBatchMoveDialog] = useState<{ roomId: string; channelId: string } | null>(null)
  const [batchMoveStep, setBatchMoveStep] = useState<'members' | 'room'>('members')
  const [batchMoveMemberIds, setBatchMoveMemberIds] = useState<string[]>([])
  const [batchMoveTargetRoomId, setBatchMoveTargetRoomId] = useState('')
  const [batchMoveTargetChannelId, setBatchMoveTargetChannelId] = useState('')
  const [batchMoveMemberPage, setBatchMoveMemberPage] = useState(0)
  const [batchMoveMemberSearch, setBatchMoveMemberSearch] = useState('')
  const [recording, setRecording] = useState(false)
  const [recordingPromptOpen, setRecordingPromptOpen] = useState(false)
  const recordingStartButton = useRef<HTMLButtonElement>(null)
  const recordingEntryButton = useRef<HTMLButtonElement>(null)
  const [skipRecordingPrompt, setSkipRecordingPrompt] = useState(false)
  const startRoomRecording = () => {
    if (!logic.isInVoice) return
    if (skipRecordingPrompt) window.sessionStorage.setItem('game-companion-room-recording-skip-prompt', 'true')
    setRecordingPromptOpen(false)
    setRecording(true)
    setFeedback('录音已开始（仅演示）。')
  }
  const requestRoomRecording = () => {
    if (recording) { setRecording(false); setFeedback('录音已停止（仅演示）。'); return }
    if (window.sessionStorage.getItem('game-companion-room-recording-skip-prompt') === 'true') { startRoomRecording(); return }
    setSkipRecordingPrompt(false)
    setRecordingPromptOpen(true)
  }
  useEffect(() => {
    if (!recordingPromptOpen) return
    const entryButton = recordingEntryButton.current
    recordingStartButton.current?.focus({ preventScroll: true })
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setRecordingPromptOpen(false) }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => { window.removeEventListener('keydown', closeOnEscape); entryButton?.focus({ preventScroll: true }) }
  }, [recordingPromptOpen])
  const { microphoneVolume, speakerVolume, voiceMode: micMode, pushToTalkShortcut } = settings
  const [volumePopover, setVolumePopover] = useState<'speaker' | null>(null)
  const [supportDialogOpen, setSupportDialogOpen] = useState(false)
  const [supportQueued, setSupportQueued] = useState(false)
  const [clubSupportSelectionOpen, setClubSupportSelectionOpen] = useState(false)
  const micSetterRef = useRef(logic.setVoiceMemberMic)
  useEffect(() => { micSetterRef.current = logic.setVoiceMemberMic }, [logic.setVoiceMemberMic])
  const timerChannel = logic.activeSubchannel
  const timerQueue = getMicQueueMembers(timerChannel)
  const timerMode = timerChannel ? voiceModes[timerChannel.id] ?? '自由模式' : '自由模式'
  const timerFirstMemberId = timerMode === '麦序模式' ? timerQueue[0]?.id : undefined
  const timerDuration = timerChannel?.micQueueDurationSeconds
  useEffect(() => {
    if (!timerChannel?.id || !timerFirstMemberId || timerDuration === null || timerDuration === undefined) return
    const duration = Math.max(1, timerDuration)
    const deadline = Date.now() + duration * 1000
    const intervalId = window.setInterval(() => {
      const secondsRemaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setMicQueueCountdown({ memberId: timerFirstMemberId, seconds: secondsRemaining })
      if (secondsRemaining === 0) {
        window.clearInterval(intervalId)
        micSetterRef.current(timerFirstMemberId, false)
      }
    }, 250)
    return () => window.clearInterval(intervalId)
  }, [timerChannel?.id, timerDuration, timerMode, timerFirstMemberId])
  useEffect(() => {
    if (!voiceModeOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!voiceModeMenuRef.current?.contains(event.target as Node)) setVoiceModeOpen(false)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setVoiceModeOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [voiceModeOpen])
  useEffect(() => {
    if (!moreFeaturesOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!moreFeaturesRef.current?.contains(event.target as Node)) setMoreFeaturesOpen(false)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMoreFeaturesOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [moreFeaturesOpen])
  useEffect(() => {
    if (!volumePopover) return
    const onPointerDown = (event: PointerEvent) => {
      if (!voiceAudioControlsRef.current?.contains(event.target as Node)) setVolumePopover(null)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setVolumePopover(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [volumePopover])

  useEffect(() => {
    if (!channelContextMenu) return
    const onPointerDown = (event: PointerEvent) => {
      if (!channelMenuRef.current?.contains(event.target as Node)) setChannelContextMenu(null)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setChannelContextMenu(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [channelContextMenu])
  useEffect(() => {
    if (!roomContextMenu) return
    const onPointerDown = (event: PointerEvent) => {
      if (!roomMenuRef.current?.contains(event.target as Node)) setRoomContextMenu(null)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setRoomContextMenu(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => { document.removeEventListener('pointerdown', onPointerDown); document.removeEventListener('keydown', onKeyDown) }
  }, [roomContextMenu])
  useEffect(() => {
    if (!roomContextMenu || !roomMenuRef.current || !voicePageRef.current) return
    const root = voicePageRef.current
    const menu = roomMenuRef.current
    const maxX = Math.max(8, root.clientWidth - menu.offsetWidth - 8)
    const maxY = Math.max(8, root.clientHeight - menu.offsetHeight - 8)
    const x = Math.min(Math.max(8, roomContextMenu.x), maxX)
    const y = Math.min(Math.max(8, roomContextMenu.y), maxY)
    if (x !== roomContextMenu.x || y !== roomContextMenu.y) setRoomContextMenu((current) => current ? { ...current, x, y } : null)
  }, [roomContextMenu])
  useEffect(() => {
    if (!channelContextMenu || !channelMenuRef.current || !voicePageRef.current) return
    const root = voicePageRef.current
    const menu = channelMenuRef.current
    const maxX = Math.max(8, root.clientWidth - menu.offsetWidth - 8)
    const maxY = Math.max(8, root.clientHeight - menu.offsetHeight - 8)
    const x = Math.min(Math.max(8, channelContextMenu.x), maxX)
    const y = Math.min(Math.max(8, channelContextMenu.y), maxY)
    if (x !== channelContextMenu.x || y !== channelContextMenu.y) {
      setChannelContextMenu((current) => current ? { ...current, x, y } : null)
    }
  }, [channelContextMenu])
  useEffect(() => {
    if (!membersDrawerOpen) return
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMembersDrawerOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [membersDrawerOpen])
  useEffect(() => {
    if (!memberContextMenu) return
    const onPointerDown = (event: PointerEvent) => {
      if (!memberMenuRef.current?.contains(event.target as Node)) setMemberContextMenu(null)
    }
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') setMemberContextMenu(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [memberContextMenu])
  useEffect(() => {
    if (!memberContextMenu || !memberMenuRef.current || !voicePageRef.current) return
    const root = voicePageRef.current
    const menu = memberMenuRef.current
    const maxX = Math.max(8, root.clientWidth - menu.offsetWidth - 8)
    const maxY = Math.max(8, root.clientHeight - menu.offsetHeight - 8)
    const x = Math.min(Math.max(8, memberContextMenu.x), maxX)
    const y = Math.min(Math.max(8, memberContextMenu.y), maxY)
    if (x !== memberContextMenu.x || y !== memberContextMenu.y) {
      setMemberContextMenu((current) => current ? { ...current, x, y } : null)
    }
  }, [memberContextMenu])

  if (treeSelection.activeRoomId !== logic.activeVoiceRoomId || treeSelection.activeChannelId !== logic.activeSubchannelId) {
    setTreeSelection({ roomId: logic.activeVoiceRoomId, channelId: logic.activeSubchannelId, activeRoomId: logic.activeVoiceRoomId, activeChannelId: logic.activeSubchannelId })
  }
  const selectedVoiceChannel = treeSelection

  if (pageState !== 'normal') return <NonNormalPageState pageState={pageState} onRetry={onRetry} />

  const room = logic.activeVoiceRoom
  const channel = logic.activeSubchannel
  const selectVoiceSubchannel = (roomId: string, channelId: string) => onOpenVoiceRoom(roomId, channelId)
  const channelDialogRoom = logic.voiceRooms.find((item) => item.id === channelDialog?.roomId)
  const channelDialogIsUngrouped = channelDialogRoom?.isUngrouped || channelDialog?.roomId === UNASSIGNED_VOICE_ROOM_ID
  const channelCapacityLimit = MAX_VOICE_CHANNEL_MEMBERS
  const channelCapacityValue = channelCapacity.trim() === '' ? null : Number(channelCapacity)
  const channelDialogCanSave = Boolean(channelDialog && channelName.trim() && (channelDialog.mode !== 'create' || channelImageDataUrl) && (channelCapacityValue === null || Number.isSafeInteger(channelCapacityValue) && channelCapacityValue >= Math.max(1, channelDialog.mode === 'edit' ? channelDialogRoom?.channels.find((item) => item.id === channelDialog.id)?.members.length ?? 1 : 1) && channelCapacityValue <= channelCapacityLimit) && (channelMessageFrequency.trim() === '' || Number.isSafeInteger(Number(channelMessageFrequency)) && Number(channelMessageFrequency) >= 1) && (channelMicQueueDuration.trim() === '' || Number.isSafeInteger(Number(channelMicQueueDuration)) && Number(channelMicQueueDuration) >= 1) && (channelPrivacy !== '私密' || /^\d{4}$/.test(channelPassword)))
  const members = channel?.members ?? []
  const connectedChannel = room?.channels.find(item => item.members.some(member => member.id === currentSocialUser.id))
  const switchingRoom = !logic.isInVoice && Boolean(connectedChannel)
  const joinLabel = logic.isInVoice ? logic.isMicOn ? '下麦' : '上麦' : switchingRoom ? '切换房间' : '加入语音'
  const roomMemberCount = room?.channels.reduce((total, item) => total + item.members.length, 0) ?? 0
  const handleVoiceAction = () => {
    if (switchingRoom) {
      setSwitchRoomOpen(true)
      return
    }
    if (!logic.isInVoice) {
      logic.joinVoice()
      return
    }
    if (logic.isMicOn || !channel?.micApprovalRequired || canManage) {
      logic.toggleMic()
      return
    }
    const self = channel.members.find(member => member.id === currentSocialUser.id)
    if (self) setPendingMicRequests(current => current.some(request => request.channelId === channel.id && request.member.id === self.id)
      ? current : [...current, { channelId: channel.id, member: self }])
    setFeedback('已提交上麦申请。')
  }
  const roomClub = ownerSource === 'club' ? clubs.find((club) => club.id === room?.clubId) ?? clubs[0] : undefined
  const roomOwner = ownerSource === 'personal' ? undefined : room?.ownerType === 'personal' ? socialFriends.find((friend) => friend.id === room.ownerId) : undefined
  const roomOwnerId = roomClub?.id ?? roomOwner?.profileId ?? currentSocialUser.profileId
  const copyRoomOwnerId = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(roomOwnerId)
      setOwnerIdCopyFeedback('复制成功')
    } catch {
      setOwnerIdCopyFeedback('复制失败，请重试')
    }
  }
  const voiceMode = channel ? voiceModes[channel.id] ?? '自由模式' : '自由模式'
  const queueMembers = getMicQueueMembers(channel)
  const activeStageMembers = voiceMode === '麦序模式' ? queueMembers : members.filter((member) => member.micOn)
  const activeMicRequests = pendingMicRequests.filter(request => request.channelId === channel?.id && members.some(member => member.id === request.member.id && !member.micOn))
  const normalizedMemberSearch = memberSearch.trim().toLocaleLowerCase()
  const filteredMembers = members.filter((member) => member.name.toLocaleLowerCase().includes(normalizedMemberSearch))
  const contextRoom = channelContextMenu ? logic.voiceRooms.find((item) => item.id === channelContextMenu.roomId) : undefined
  const contextChannel = contextRoom?.channels.find((item) => item.id === channelContextMenu?.channelId)
  const menuRoom = roomContextMenu ? logic.voiceRooms.find((item) => item.id === roomContextMenu.roomId) : undefined
  const deletingVoiceRoom = logic.voiceRooms.find((item) => item.id === deleteVoiceRoomId)
  const deletingRoomMemberCount = deletingVoiceRoom?.channels.reduce((total, item) => total + item.members.length, 0) ?? 0
  const remainingVoiceRooms = logic.voiceRooms.filter((item) => item.id !== deleteVoiceRoomId)
  const canPreserveVoiceGroupRooms = Boolean(deletingVoiceRoom && !deletingVoiceRoom.isUngrouped)
  const canDeleteVoiceGroup = deleteVoiceRoomWithChannels
    ? remainingVoiceRooms.reduce((total, target) => total + Math.min(target.capacity - target.channels.reduce((count, child) => count + child.members.length, 0), target.channels.reduce((count, child) => count + voiceSubchannelOpenSeats(child), 0)), 0) >= deletingRoomMemberCount
    : canPreserveVoiceGroupRooms
  const batchMoveSourceRoom = batchMoveDialog ? logic.voiceRooms.find((item) => item.id === batchMoveDialog.roomId) : undefined
  const batchMoveSourceChannel = batchMoveSourceRoom?.channels.find((item) => item.id === batchMoveDialog?.channelId)
  const batchMoveTargetRoom = logic.voiceRooms.find((item) => item.id === batchMoveTargetRoomId)
  const batchMoveTargetGroups = logic.voiceRooms.filter((item) => item.channels.some((target) => item.id !== batchMoveSourceRoom?.id || target.id !== batchMoveDialog?.channelId))
  const batchMoveTargets = batchMoveTargetRoom?.channels.filter((item) => batchMoveTargetRoom.id !== batchMoveSourceRoom?.id || item.id !== batchMoveDialog?.channelId) ?? []
  const batchMoveTarget = batchMoveTargets.find((item) => item.id === batchMoveTargetChannelId)
  const batchMoveTargetRoomCount = batchMoveTargetRoom?.channels.reduce((total, item) => total + item.members.length, 0) ?? 0
  const batchMoveGroupFits = batchMoveTargetRoom?.id === batchMoveSourceRoom?.id || Boolean(batchMoveTargetRoom && batchMoveTargetRoom.capacity - batchMoveTargetRoomCount >= batchMoveMemberIds.length)
  const batchMoveUnavailableReason = (group: VoiceRoomOption, target: VoiceSubchannel) => {
    if (group.id === batchMoveSourceRoom?.id && target.id === batchMoveSourceChannel?.id) return '当前房间'
    if (!batchMoveMemberIds.length) return '先选择成员'
    const groupCount = group.channels.reduce((total, item) => total + item.members.length, 0)
    if (group.id !== batchMoveSourceRoom?.id && group.capacity - groupCount < batchMoveMemberIds.length) return '分组容量不足'
    if (target.blockedMembers?.some(member => batchMoveMemberIds.includes(member.id))) return '成员在目标房间黑名单中'
    if (voiceSubchannelOpenSeats(target) < batchMoveMemberIds.length) return '房间容量不足'
    return null
  }
  const batchMovePageSize = 6
  const batchMoveFilteredMembers = (batchMoveSourceChannel?.members ?? []).filter((member) => {
    const profileId = member.id === currentSocialUser.id ? currentSocialUser.profileId : socialFriends.find((friend) => friend.id === member.id)?.profileId ?? member.id
    return matchesMemberSearch({ ...member, profileId }, batchMoveMemberSearch)
  })
  const batchMovePageCount = Math.max(1, Math.ceil(batchMoveFilteredMembers.length / batchMovePageSize))
  const batchMovePageMembers = batchMoveFilteredMembers.slice(batchMoveMemberPage * batchMovePageSize, (batchMoveMemberPage + 1) * batchMovePageSize)
  const singleMoveSourceRoom = singleMoveDialog ? logic.voiceRooms.find((item) => item.id === singleMoveDialog.roomId) : undefined
  const singleMoveSourceChannel = singleMoveSourceRoom?.channels.find((item) => item.id === singleMoveDialog?.channelId)
  const singleMoveTargetRoom = logic.voiceRooms.find((item) => item.id === singleMoveTargetRoomId)
  const singleMoveTargetGroups = logic.voiceRooms.filter((item) => item.channels.some((target) => item.id !== singleMoveSourceRoom?.id || target.id !== singleMoveSourceChannel?.id))
  const singleMoveTargets = singleMoveTargetRoom?.channels.filter((item) => singleMoveTargetRoom.id !== singleMoveSourceRoom?.id || item.id !== singleMoveSourceChannel?.id) ?? []
  const singleMoveTarget = singleMoveTargets.find((item) => item.id === singleMoveTargetChannelId)
  const singleMoveUnavailableReason = (group: VoiceRoomOption, target: VoiceSubchannel) => {
    if (group.id === singleMoveSourceRoom?.id && target.id === singleMoveSourceChannel?.id) return '当前房间'
    if (group.id !== singleMoveSourceRoom?.id && singleMoveDialog && group.channels.some((item) => item.members.some((member) => member.id === singleMoveDialog.member.id))) return '成员已在此分组'
    const groupCount = group.channels.reduce((total, item) => total + item.members.length, 0)
    if (target.blockedMembers?.some(member => member.id === singleMoveDialog?.member.id)) return '成员在目标房间黑名单中'
    if (voiceSubchannelIsFull(target)) return '房间已满'
    if (group.id !== singleMoveSourceRoom?.id && group.capacity - groupCount < 1) return '分组已满'
    return null
  }
  const singleMoveCanConfirm = Boolean(singleMoveDialog && singleMoveTargetRoom && singleMoveTarget && !singleMoveUnavailableReason(singleMoveTargetRoom, singleMoveTarget))
  const deletingChannel = room?.channels.find((item) => item.id === deleteChannelId)
  const deleteAvailableCapacity = room?.channels
    .filter((item) => item.id !== deleteChannelId)
    .reduce((total, item) => total + voiceSubchannelOpenSeats(item), 0) ?? 0
  const canDeleteChannel = Boolean(deletingChannel && deletingChannel.members.length <= deleteAvailableCapacity)
  const canManage = !userPerspective && room?.currentRole !== 'member'
  const isOwner = !userPerspective && room?.currentRole === 'owner'
  const selectedProfile = logic.getUserProfile(voiceProfileId)
  const selectedProfileFriend = selectedProfile ? socialFriends.find((friend) => friend.id === selectedProfile.id) : undefined
  const linkedCompanion = selectedProfileFriend?.companionId ? companions.find((item) => item.id === selectedProfileFriend.companionId) : undefined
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
  const openInviteForChannel = (roomName: string, channelName: string) => {
    setInviteTargetChannel({ roomName, channelName })
    setInvitees([])
    setInviteSearch('')
    setInviteCopyStatus('')
    setInviteDialog(true)
  }
  const closeInviteDialog = () => {
    setInviteDialog(false)
    setInviteTargetChannel(null)
    setInvitees([])
    setInviteSearch('')
  }
  const openCreateRoom = () => { setRoomName(''); setRoomDialogTargetId(undefined); setRoomDialog('create') }
  const openEditRoom = (targetRoom = room) => { if (!targetRoom) return; setRoomName(targetRoom.name); setRoomDialogTargetId(targetRoom.id); setRoomDialog('edit') }
  const saveRoom = () => {
    if (!roomName.trim()) return
    if (roomDialog === 'create') logic.createVoiceRoom(roomName)
    else logic.updateVoiceRoom(roomName, roomDialogTargetId)
    setRoomDialog(null)
  }
  const openChannelDialog = (mode: 'create' | 'edit', id?: string, roomId = room?.id) => {
    const targetRoom = logic.voiceRooms.find((item) => item.id === roomId)
    if (mode === 'create' && targetRoom) logic.selectVoiceRoom(targetRoom.id)
    const targetChannel = mode === 'edit' ? targetRoom?.channels.find((item) => item.id === id) : undefined
    setChannelName(targetChannel?.name ?? '')
    setChannelCapacity(targetChannel?.capacity == null ? '' : String(targetChannel.capacity))
    setChannelMessageFrequency(targetChannel ? String(targetChannel.messageFrequencySeconds || '') : '')
    setChannelMicQueueDuration(targetChannel ? String(targetChannel.micQueueDurationSeconds ?? '') : '')
    setChannelMicApproval(targetChannel?.micApprovalRequired ?? false)
    setChannelPrivacy(targetChannel?.privacy ?? '公开')
    setChannelPassword(targetChannel?.password ?? '')
    setChannelImageDataUrl(targetChannel?.imageDataUrl ?? '')
    setChannelDialog({ mode, id, roomId })
  }
  const saveChannel = () => {
    if (!channelName.trim() || !channelDialog) return
    const messageFrequencySeconds = channelMessageFrequency.trim() === '' ? 0 : Number(channelMessageFrequency)
    const micQueueDurationSeconds = channelMicQueueDuration.trim() === '' ? null : Number(channelMicQueueDuration)
    const capacity = channelCapacity.trim() === '' ? null : Number(channelCapacity)
    if (!Number.isSafeInteger(messageFrequencySeconds) || messageFrequencySeconds < 0 || (micQueueDurationSeconds !== null && (!Number.isSafeInteger(micQueueDurationSeconds) || micQueueDurationSeconds < 1)) || (capacity !== null && (!Number.isSafeInteger(capacity) || capacity < 1))) return
    if (!channelName.trim() || (channelDialog.mode === 'create' && !channelImageDataUrl) || (channelPrivacy === '私密' && !/^\d{4}$/.test(channelPassword))) return
    const editingChannel = channelDialog.mode === 'edit'
      ? logic.voiceRooms.find((item) => item.id === channelDialog.roomId)?.channels.find((item) => item.id === channelDialog.id)
      : undefined
    if (logic.voiceRooms.some((item) => item.channels.some((child) => child.id !== editingChannel?.id && child.name.trim() === channelName.trim()))) {
      setFeedback('房间名称不能重复。')
      return
    }
    const capacityLimit = MAX_VOICE_CHANNEL_MEMBERS
    if ((capacity !== null && (capacity < Math.max(1, editingChannel?.members.length ?? 1) || capacity > capacityLimit))) return
    const details = { name: channelName, imageDataUrl: channelImageDataUrl || undefined, capacity, messageFrequencySeconds, micQueueDurationSeconds, micApprovalRequired: channelMicApproval, privacy: channelPrivacy, password: channelPassword }
    if (channelDialog.mode === 'create') logic.createSubchannel(details, channelDialog.roomId)
    else if (channelDialog.id) logic.updateSubchannel(channelDialog.roomId, channelDialog.id, details)
    setChannelDialog(null)
  }
  const inviteFriend = (id: string) => {
    logic.inviteFriendsToRoom([id])
    setInvitees((items) => items.includes(id) ? items : [...items, id])
  }
  const inviteRoom = logic.voiceRooms.find((item) => item.name === inviteTargetChannel?.roomName || (item.isUngrouped && !inviteTargetChannel?.roomName))
  const inviteChannel = inviteRoom?.channels.find((item) => item.name === inviteTargetChannel?.channelName)
  const inviteLink = new URL(window.location.href)
  const inviteParams = new URLSearchParams(inviteLink.hash.slice(1))
  inviteParams.set('page', 'voice-room')
  if (inviteRoom && inviteChannel) { inviteParams.set('room', inviteRoom.id); inviteParams.set('channel', inviteChannel.id) }
  inviteLink.hash = inviteParams.toString()
  const copyInviteLink = async () => {
    try { await navigator.clipboard.writeText(inviteLink.toString()); setInviteCopyStatus('已复制') }
    catch { setInviteCopyStatus('复制失败，请重试') }
  }
  const filteredInviteFriends = socialFriends.filter((friend) => matchesMemberSearch(friend, inviteSearch))
  const onDropMember = (targetChannelId: string) => {
    if (!logic.draggedMemberId) return
    logic.moveMember(logic.draggedMemberId, targetChannelId)
    setFeedback('已将成员移动到目标房间。')
    logic.setDraggedMemberId(null)
  }
  const memberActionLabel = !memberAction ? '' : memberAction.type === 'mute'
    ? memberAction.member.muted ? '解除静麦' : '静麦'
    : memberAction.type === 'remove' ? '移出房间'
      : memberAction.type === 'role' ? memberAction.member.role === 'admin' ? '撤销管理员' : '设为管理员'
        : '拉黑'
  const openMemberAction = (type: VoiceMemberAction, member: VoiceMember, channelId = channel?.id) => {
    if (!channelId) return
    setScope('channel')
    setMemberAction({ type, member, channelId })
  }

  const confirmMemberAction = () => {
    if (!memberAction) return
    const { type, member, channelId } = memberAction
    if (type === 'mute') logic.setVoiceMemberMuted(member.id)
    if (type === 'remove') logic.removeVoiceMember(member.id)
    if (type === 'block') logic.updateVoiceMemberScope(member, 'block', scope, channelId)
    if (type === 'role') logic.updateVoiceMemberScope(member, member.role === 'admin' ? 'member' : 'admin', scope, channelId)
    const range = type === 'block' || type === 'role' ? `（${scopeLabels[scope]}）` : ''
    setFeedback(`已${memberActionLabel}「${member.name}」${range}。`)
    setMemberAction(null)
  }

  const openMemberProfile = (memberId: string) => {
    setVoiceProfileId(memberId)
    setMemberContextMenu(null)
  }

  const openMemberContextMenu = (event: ReactMouseEvent, member: VoiceMember, sourceRoomId = room?.id, sourceChannelId = channel?.id) => {
    event.preventDefault()
    event.stopPropagation()
    if (userPerspective) return
    const root = voicePageRef.current
    if (!root) return
    const bounds = root.getBoundingClientRect()
    const scale = bounds.width / root.clientWidth || 1
    if (!sourceRoomId || !sourceChannelId) return
    setMemberContextMenu({ member, roomId: sourceRoomId, channelId: sourceChannelId, x: (event.clientX - bounds.left) / scale, y: (event.clientY - bounds.top) / scale })
  }

  const openSingleMoveDialogFor = (member: VoiceMember, sourceRoomId: string, sourceChannelId: string) => {
    setSingleMoveDialog({ member, roomId: sourceRoomId, channelId: sourceChannelId })
    setSingleMoveTargetRoomId('')
    setSingleMoveTargetChannelId('')
  }
  const openSingleMoveDialog = () => {
    if (!memberContextMenu) return
    openSingleMoveDialogFor(memberContextMenu.member, memberContextMenu.roomId, memberContextMenu.channelId)
    setMemberContextMenu(null)
  }
  const confirmSingleMove = () => {
    if (!singleMoveDialog || !singleMoveTargetRoom || !singleMoveTarget) return
    const moved = logic.moveVoiceMember(singleMoveDialog.member.id, singleMoveTargetRoom.id, singleMoveTarget.id)
    setFeedback(moved
      ? `已将「${singleMoveDialog.member.name}」移动到「${singleMoveTargetRoom.name} · ${singleMoveTarget.name}」。`
      : '目标房间剩余人数不足，无法移动成员。')
    setSingleMoveDialog(null)
  }

  const openChannelContextMenu = (event: ReactMouseEvent, roomId: string, channelId: string) => {
    event.preventDefault()
    event.stopPropagation()
    const root = voicePageRef.current
    if (!root) return
    const bounds = root.getBoundingClientRect()
    const scale = bounds.width / root.clientWidth || 1
    setChannelContextMenu({ roomId, channelId, x: (event.clientX - bounds.left) / scale, y: (event.clientY - bounds.top) / scale })
  }
  const openRoomContextMenu = (event: ReactMouseEvent, roomId: string) => {
    event.preventDefault()
    event.stopPropagation()
    const targetRoom = logic.voiceRooms.find((item) => item.id === roomId)
    if (!targetRoom || targetRoom.isUngrouped || !userPerspective && targetRoom.currentRole === 'member') return
    const root = voicePageRef.current
    if (!root) return
    const bounds = root.getBoundingClientRect()
    const scale = bounds.width / root.clientWidth || 1
    setChannelContextMenu(null)
    setRoomContextMenu({ roomId, x: (event.clientX - bounds.left) / scale, y: (event.clientY - bounds.top) / scale })
  }
  const moveDraggedVoiceChannel = (targetRoomId: string, beforeChannelId?: string) => {
    if (!draggedVoiceChannel) return
    const moved = logic.moveVoiceSubchannel(draggedVoiceChannel.roomId, draggedVoiceChannel.channelId, targetRoomId, beforeChannelId)
    if (!moved) setFeedback('目标分组人数或房间上限不足，无法移动。')
    else if (draggedVoiceChannel.roomId !== targetRoomId) setFeedback('房间已移动到目标分组。')
    setDraggedVoiceChannel(null)
  }
  const moveDraggedVoiceGroup = (targetRoomId: string, insertAfter: boolean) => {
    if (!draggedVoiceGroupId) return
    const moved = logic.moveVoiceRoom(draggedVoiceGroupId, targetRoomId, insertAfter)
    if (moved) setFeedback('分组顺序已更新。')
    setDraggedVoiceGroupId(null)
  }

  const collapseAllVoiceChannels = () => {
    setCollapsedChannelIds(logic.voiceRooms.flatMap((item) => item.channels.map((subchannel) => subchannel.id)))
    setChannelContextMenu(null)
  }

  const collapseAllVoiceGroups = () => {
    setCollapsedRoomIds(logic.voiceRooms.map((item) => item.id))
    setRoomContextMenu(null)
  }

  const locateMyVoicePosition = () => {
    if (!contextRoom) return
    const myChannel = contextRoom.channels.find((item) => item.members.some((member) => member.id === currentSocialUser.id))
    setChannelContextMenu(null)
    if (!myChannel) {
      setFeedback('你当前不在这个语音分组中。')
      return
    }
    setCollapsedRoomIds((ids) => ids.filter((id) => id !== contextRoom.id))
    setCollapsedChannelIds((ids) => ids.filter((id) => id !== myChannel.id))
    logic.selectVoiceSubchannel(contextRoom.id, myChannel.id)
    window.requestAnimationFrame(() => {
      const target = voicePageRef.current?.querySelector<HTMLElement>('[data-voice-member-id="player"]')
      target?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      target?.focus({ preventScroll: true })
    })
  }

  const openBatchMoveDialog = () => {
    if (!contextRoom || !contextChannel) return
    setBatchMoveDialog({ roomId: contextRoom.id, channelId: contextChannel.id })
    setBatchMoveStep('members')
    setBatchMoveMemberIds([])
    setBatchMoveTargetRoomId('')
    setBatchMoveTargetChannelId('')
    setBatchMoveMemberPage(0)
    setBatchMoveMemberSearch('')
    setChannelContextMenu(null)
  }
  const setBatchMoveSelection = (next: string[]) => {
    if (batchMoveTargetChannelId && (!next.length || !batchMoveTarget || next.length > voiceSubchannelOpenSeats(batchMoveTarget) || (batchMoveTargetRoom?.id !== batchMoveSourceRoom?.id && next.length > (batchMoveTargetRoom?.capacity ?? 0) - batchMoveTargetRoomCount))) setBatchMoveTargetChannelId('')
    setBatchMoveMemberIds(next)
  }
  const toggleBatchMoveMember = (memberId: string) => setBatchMoveSelection(batchMoveMemberIds.includes(memberId) ? batchMoveMemberIds.filter((id) => id !== memberId) : [...batchMoveMemberIds, memberId])
  const confirmBatchMove = () => {
    if (!batchMoveDialog || !batchMoveTargetRoomId || !batchMoveTargetChannelId || !batchMoveMemberIds.length) return
    const movedCount = logic.moveMembers(batchMoveDialog.roomId, batchMoveDialog.channelId, batchMoveMemberIds, batchMoveTargetRoomId, batchMoveTargetChannelId)
    if (movedCount && batchMoveMemberIds.includes(currentSocialUser.id)) logic.selectVoiceSubchannel(batchMoveTargetRoomId, batchMoveTargetChannelId)
    setFeedback(movedCount ? `已将 ${movedCount} 位成员移动到「${batchMoveTargetRoom?.name ?? '目标分组'} · ${batchMoveTarget?.name ?? '目标房间'}」。` : '目标房间剩余人数不足，未能移动成员。')
    setBatchMoveDialog(null)
  }
  const roomQuery = roomSearch.trim().toLocaleLowerCase()
  const searchableVoiceRooms = logic.visibleVoiceRooms.filter((item) => !item.isUngrouped || item.channels.length > 0).map((item) => {
    const groupMatches = item.name.toLocaleLowerCase().includes(roomQuery)
    return { ...item, channels: !roomQuery || groupMatches ? item.channels : item.channels.filter((voiceChannel) => voiceChannel.name.toLocaleLowerCase().includes(roomQuery)) }
  }).filter((item) => !roomQuery || item.name.toLocaleLowerCase().includes(roomQuery) || item.channels.length > 0)

  return <div className={`social-page voice-page${userPerspective ? ' voice-page--user-view' : ''}`} ref={voicePageRef}>
    <div className="voice-workspace">
      <aside className="voice-room-tree" aria-label="语音分组与房间">
        {!embedded && <section className="voice-owner-card" aria-label="房间归属" data-club-id={roomClub?.id}>
          <AvatarMark initials={roomClub?.initials ?? roomOwner?.initials ?? currentSocialUser.initials} size="md" />
          <div className="voice-owner-card__identity">{roomClub ? <strong>{roomClub.name}</strong> : <strong><UserNameWithLevel name={roomOwner?.name ?? currentSocialUser.name} identityId={roomOwner?.id ?? currentSocialUser.profileId} /></strong>}<span className="voice-owner-card__id-row">ID：<button type="button" className="voice-owner-card__id-copy" onClick={() => void copyRoomOwnerId()} aria-label={`复制 ID ${roomOwnerId}`} title="点击复制 ID">{roomOwnerId}<Copy size={11} /></button>{ownerIdCopyFeedback && <FeedbackToast message={ownerIdCopyFeedback} variant={ownerIdCopyFeedback === '复制成功' ? 'success' : 'error'} onDismiss={() => setOwnerIdCopyFeedback('')} />}</span></div>
          {roomClub && <button type="button" className="voice-owner-card__support" aria-label="联系俱乐部客服" onClick={() => setClubSupportSelectionOpen(true)}><Headphones size={14} />客服</button>}
        </section>}
        <label className="voice-room-search"><Search size={15} /><input type="search" value={roomSearch} onChange={(event) => setRoomSearch(event.target.value)} placeholder="搜索房间" aria-label="搜索房间" /></label>
        <div className="voice-tree-section-actions">
          {!embedded && <div className="voice-server-switcher" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setServerMenuOpen(false) }} onKeyDown={(event) => { if (event.key === 'Escape') setServerMenuOpen(false) }}>
            <button type="button" className="voice-create-group-entry voice-server-trigger" aria-haspopup="menu" aria-expanded={serverMenuOpen} onClick={() => setServerMenuOpen((open) => !open)}>切换<ChevronDown size={13} /></button>
            {serverMenuOpen && <div className="voice-server-menu" role="menu" aria-label="切换服务器">{([{ id: 'personal', label: '个人服务器' }, { id: 'club', label: clubs[0].name }] as const).map((server) => <button key={server.id} type="button" role="menuitemradio" className={ownerSource === server.id ? 'is-selected' : ''} aria-checked={ownerSource === server.id} onClick={() => { setServerMenuOpen(false); if (server.id === ownerSource) return; if (logic.isInVoice) setPendingServer(server.id); else onSwitchServer(server.id) }}><span>{server.label}</span>{ownerSource === server.id && <Check size={14} />}</button>)}</div>}
          </div>}
          {!userPerspective && <>
          <button type="button" className="voice-create-group-entry" onClick={openCreateRoom}><Plus size={14} />创建分组</button>
          <button type="button" className="voice-create-group-entry" onClick={() => openChannelDialog('create', undefined, UNASSIGNED_VOICE_ROOM_ID)}><Plus size={14} />创建房间</button>
          </>}
        </div>
        <div className="voice-room-list">{searchableVoiceRooms.map((item) => <section className={`voice-room-group${item.isUngrouped ? ' is-ungrouped-rooms' : ''}${selectedVoiceChannel.roomId === item.id ? ' is-active' : ''}${draggedVoiceChannel && item.id !== draggedVoiceChannel.roomId && item.currentRole !== 'member' ? ' is-channel-drop-target' : ''}${draggedVoiceGroupId && draggedVoiceGroupId !== item.id && !item.isUngrouped && item.currentRole !== 'member' ? ' is-group-drop-target' : ''}${draggedVoiceGroupId === item.id ? ' is-group-dragging' : ''}`} key={item.id} onDragOver={(event) => { if (item.isUngrouped && event.dataTransfer.types.includes('application/x-voice-room-channel') && draggedVoiceChannel?.roomId !== item.id) event.preventDefault() }} onDrop={(event) => { if (item.isUngrouped && event.dataTransfer.types.includes('application/x-voice-room-channel')) { event.preventDefault(); moveDraggedVoiceChannel(item.id) } }}>
          {!item.isUngrouped && <div className="voice-room-heading-row" onContextMenu={(event) => openRoomContextMenu(event, item.id)} onDragOver={(event) => { if (event.dataTransfer.types.includes('application/x-voice-room-group') && draggedVoiceGroupId !== item.id && item.currentRole !== 'member') event.preventDefault(); else if (event.dataTransfer.types.includes('application/x-voice-room-channel') && item.currentRole !== 'member' && draggedVoiceChannel?.roomId !== item.id) event.preventDefault() }} onDrop={(event) => { if (event.dataTransfer.types.includes('application/x-voice-room-group')) { event.preventDefault(); event.stopPropagation(); const bounds = event.currentTarget.getBoundingClientRect(); moveDraggedVoiceGroup(item.id, event.clientY >= bounds.top + bounds.height / 2); return } if (event.dataTransfer.types.includes('application/x-voice-room-channel')) { event.preventDefault(); event.stopPropagation(); moveDraggedVoiceChannel(item.id) } }}>
            <button type="button" className="voice-room-heading" draggable={!userPerspective && !item.isUngrouped && item.currentRole !== 'member'} onDragStart={(event) => { if (userPerspective || item.isUngrouped || item.currentRole === 'member') { event.preventDefault(); return } event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-voice-room-group', item.id); setDraggedVoiceGroupId(item.id) }} onDragEnd={() => setDraggedVoiceGroupId(null)} aria-expanded={!collapsedRoomIds.includes(item.id)} onClick={() => setCollapsedRoomIds((ids) => ids.includes(item.id) ? ids.filter((id) => id !== item.id) : [...ids, item.id])}><ChevronRight size={14} className={`voice-room-chevron${collapsedRoomIds.includes(item.id) ? '' : ' is-expanded'}`} /><strong>{item.name}</strong></button>
            {!userPerspective && !item.isUngrouped && <button type="button" className="voice-create-child-channel" aria-label={`在${item.name}创建房间`} title="新增房间" onClick={() => openChannelDialog('create', undefined, item.id)}><Plus size={13} /></button>}
            {!userPerspective && !item.isUngrouped && <button type="button" className="windows-icon-button voice-tree-manage" aria-label={`编辑${item.name}分组`} title="编辑分组" onClick={() => openEditRoom(item)}><Pencil size={13} /></button>}
          </div>}
          {(!roomQuery && !item.isUngrouped && collapsedRoomIds.includes(item.id)) ? null : <div className={`voice-subchannel-list${item.isUngrouped ? ' is-direct-room-list' : ''}`}>{item.channels.map((subchannel) => <div className={`voice-subchannel${selectedVoiceChannel.channelId === subchannel.id && selectedVoiceChannel.roomId === item.id ? ' is-active' : ''}${logic.draggedMemberId && room?.id === item.id && logic.draggedMemberId !== currentSocialUser.id ? ' is-drop-target' : ''}${draggedVoiceChannel?.channelId === subchannel.id ? ' is-channel-dragging' : ''}${draggedVoiceChannel && draggedVoiceChannel.channelId !== subchannel.id && item.currentRole !== 'member' ? ' is-channel-drop-target' : ''}`} key={subchannel.id} onContextMenu={(event) => openChannelContextMenu(event, item.id, subchannel.id)} onDragOver={(event) => { if (event.dataTransfer.types.includes('application/x-voice-room-channel') && item.currentRole !== 'member') event.preventDefault(); else if (room?.id === item.id && canManage) event.preventDefault() }} onDrop={(event) => { if (event.dataTransfer.types.includes('application/x-voice-room-channel')) { event.preventDefault(); event.stopPropagation(); moveDraggedVoiceChannel(item.id, subchannel.id); return } event.preventDefault(); if (room?.id === item.id) onDropMember(subchannel.id) }}>
            <div className="voice-subchannel__heading-row">
              <button type="button" className="voice-subchannel__collapse" aria-label={`${collapsedChannelIds.includes(subchannel.id) ? '展开' : '折叠'}${subchannel.name}成员`} aria-expanded={!collapsedChannelIds.includes(subchannel.id)} onClick={() => setCollapsedChannelIds((ids) => ids.includes(subchannel.id) ? ids.filter((id) => id !== subchannel.id) : [...ids, subchannel.id])}><ChevronRight size={13} className={`voice-room-chevron${collapsedChannelIds.includes(subchannel.id) ? '' : ' is-expanded'}`} /></button>
              <button type="button" className="voice-subchannel__heading" draggable={!userPerspective && item.currentRole !== 'member'} onDragStart={(event) => { if (userPerspective || item.currentRole === 'member') { event.preventDefault(); return } event.dataTransfer.effectAllowed = 'move'; event.dataTransfer.setData('application/x-voice-room-channel', subchannel.id); setDraggedVoiceChannel({ roomId: item.id, channelId: subchannel.id }) }} onDragEnd={() => setDraggedVoiceChannel(null)} onClick={() => setTreeSelection({ roomId: item.id, channelId: subchannel.id, activeRoomId: logic.activeVoiceRoomId, activeChannelId: logic.activeSubchannelId })} onDoubleClick={() => selectVoiceSubchannel(item.id, subchannel.id)}>{subchannel.privacy === '私密' ? <LockKeyhole size={14} /> : <Volume2 size={14} />}<span><span>{subchannel.name}</span>{subchannel.isDefault && <em className="voice-default-room-badge"><Star size={10} fill="currentColor" />默认</em>}</span><small>{subchannel.members.length}/{subchannel.capacity ?? '不限'}</small></button>
              <span className="voice-subchannel__hover-hint" aria-hidden="true">双击进入房间</span>
              {!userPerspective && <div className="voice-subchannel__tools">
                <button type="button" className="voice-subchannel__action" aria-label={`邀请好友加入${item.isUngrouped ? '' : `${item.name}的`}${subchannel.name}`} title="邀请好友进房" onClick={() => openInviteForChannel(item.isUngrouped ? '' : item.name, subchannel.name)}><UserPlus size={13} /></button>
                <button type="button" className="voice-subchannel__action" aria-label={`编辑${subchannel.name}`} title="编辑房间" onClick={() => openChannelDialog('edit', subchannel.id, item.id)}><Pencil size={13} /></button>
              </div>}
            </div>
            {!collapsedChannelIds.includes(subchannel.id) && <div className="voice-channel-members">{subchannel.members.map((member) => <span className={`voice-channel-member${member.id === currentSocialUser.id ? ' is-self' : ''}`} data-voice-member-id={member.id} tabIndex={member.id === currentSocialUser.id ? -1 : undefined} key={member.id} draggable={room?.id === item.id && canManage && member.id !== currentSocialUser.id} onDragStart={() => logic.setDraggedMemberId(member.id)} onDragEnd={() => logic.setDraggedMemberId(null)} onContextMenu={(event) => openMemberContextMenu(event, member, item.id, subchannel.id)} title={canManage ? '拖动到其他房间' : member.name}><button type="button" className="voice-channel-member__avatar" aria-label={`查看${member.name}陪玩详情`} onClick={() => openMemberProfile(member.id)} onContextMenu={(event) => openMemberContextMenu(event, member, item.id, subchannel.id)}><AvatarMark initials={member.initials} size="sm" /></button><UserNameWithLevel name={member.name} identityId={member.id} />{member.muted && <MicOff size={12} />}</span>)}</div>}
          </div>)}
        </div>}
        </section>)}
          {searchableVoiceRooms.length === 0 && <div className="social-empty-inline">{roomQuery ? '没有匹配的房间' : '暂无可发现的语音房'}</div>}
        </div>
        <section className="voice-device-panel" aria-label="语音设备控制">
          <div className="voice-device-panel__heading"><span><i className={`voice-status-dot${logic.isInVoice ? ' is-connected' : ''}`} /><span>{channel?.name ?? '未选择房间'}</span></span><button type="button" className="voice-leave-button" onClick={() => setLeaveDialogOpen(true)} disabled={!logic.isInVoice} aria-label="退出房间" data-tooltip="退出房间"><Power size={22} strokeWidth={2.7} /></button></div>
          <div className="voice-quick-actions" ref={voiceAudioControlsRef}>
            <div className="voice-mic-mode">
              <button type="button" className="voice-settings-button" aria-label="系统设置" title="系统设置"
                data-overlay-trigger="client-system-settings" onClick={onOpenSettings}>
                <SlidersHorizontal size={14} />
              </button>
              <DirectorySelect label="语音模式" value={micMode} scrollContainer=".voice-page"
                options={inputModes.map(mode => ({
                  value: mode,
                  label: mode === '按键发言' ? `按键发言（${pushToTalkShortcut}）` : mode,
                }))}
                onChange={voiceMode => onChangeSettings({ voiceMode: voiceMode as ClientSystemSettings['voiceMode'] })} />
            </div>
            {!userPerspective && <button type="button" className={`voice-quick-action voice-quick-action--icon${recording ? ' is-active' : ''}`} ref={recordingEntryButton} onClick={requestRoomRecording} disabled={!logic.isInVoice} aria-label={recording ? '停止录音' : '录音'} data-tooltip={recording ? '停止录音' : '录音'}><Circle size={15} />{recording && <i />}</button>}
            <div className="voice-device-control">
              <button type="button" className={`voice-quick-action voice-quick-action--icon${logic.isInVoice && logic.isSelfMuted ? ' is-active' : ''}`} onClick={logic.toggleSelfMute} disabled={!logic.isInVoice} aria-label={logic.isSelfMuted ? '解除静麦' : '静麦'}>{logic.isSelfMuted ? <MicOff size={15} /> : <Mic size={15} />}</button>
              <div className="voice-volume-popover"><label><output>{microphoneVolume}</output><input type="range" min="0" max="100" value={microphoneVolume} onChange={(event) => onChangeSettings({ microphoneVolume: Number(event.target.value) })} aria-label="麦克风音量" /></label></div>
            </div>
            <div className={`voice-device-control${volumePopover === 'speaker' ? ' is-open' : ''}`}>
              <button type="button" className={`voice-quick-action voice-quick-action--icon${volumePopover === 'speaker' ? ' is-active' : ''}`} onClick={() => setVolumePopover((current) => current === 'speaker' ? null : 'speaker')} aria-label="扬声器音量" aria-expanded={volumePopover === 'speaker'}><Volume2 size={15} /></button>
              <div className="voice-volume-popover"><label><output>{speakerVolume}</output><input type="range" min="0" max="100" value={speakerVolume} onChange={(event) => onChangeSettings({ speakerVolume: Number(event.target.value) })} aria-label="扬声器音量" /></label></div>
            </div>
          </div>
          <div className="voice-device-panel__join">
            <span>{logic.isInVoice ? logic.isMicOn ? '麦克风已开启' : '当前在听' : '正在浏览房间'}</span>
            <button type="button" onClick={handleVoiceAction}
              disabled={!logic.isInVoice && (!channel || voiceSubchannelIsFull(channel) || (!switchingRoom && roomMemberCount >= (room?.capacity ?? MAX_VOICE_GROUP_MEMBERS)))}
              aria-label={joinLabel}>
              {logic.isInVoice ? logic.isMicOn ? <MicOff size={14} /> : <Mic size={14} /> : <Headphones size={14} />}
              {joinLabel}
            </button>
          </div>
        </section>
      </aside>

      <section className="voice-stage" aria-label="语音房麦位">
        <header className="voice-stage__header">
          <div className="voice-stage__room-identity"><AvatarMark initials={channel?.name.slice(0, 1) ?? '房'} imageUrl={channel?.imageDataUrl} size="md" /><div className="voice-stage__room-copy"><strong className="voice-stage__room-name">{channel?.name ?? '语音房'}</strong><div className="voice-stage__room-meta"><span>ID：{channel?.id ?? '—'}</span><span>{members.length}/{channel?.capacity ?? '不限'} 人</span></div></div></div>
          <div className="voice-stage__header-actions">
            {roomClub && !embedded && <GlassButton className="client-display-action voice-pricing-entry" variant="secondary" aria-label="价目表" title="价目表" onClick={() => setPricingOpen(true)}><List size={15} /><span>价目表</span></GlassButton>}
            <button type="button" className="voice-support-call" aria-label={customerServicePerspective ? `呼叫通知，${callNotificationCount} 条待处理` : supportQueued ? `排队中，第 ${initialSupportQueue.length + 1} 位` : '呼叫客服'} title={customerServicePerspective ? '呼叫通知' : supportQueued ? `排队中 · 第 ${initialSupportQueue.length + 1} 位` : '呼叫客服'} onClick={customerServicePerspective ? onOpenCallNotifications : () => setSupportDialogOpen(true)}><Headphones size={14} /><span className="voice-support-call__label">{customerServicePerspective ? '呼叫通知' : supportQueued ? `排队中 · 第 ${initialSupportQueue.length + 1} 位` : '呼叫客服'}</span>{customerServicePerspective && callNotificationCount > 0 && <span className="voice-support-call__count" aria-hidden="true">{callNotificationCount > 99 ? '99+' : callNotificationCount}</span>}</button>
            <div className="voice-mode-control" ref={voiceModeMenuRef}>
            {userPerspective ? <span className="voice-mode-trigger voice-mode-trigger--readonly"><span className="voice-mode-full">{voiceMode}</span><span className="voice-mode-short">{voiceMode.replace('模式', '')}</span></span> : <button type="button" className="voice-mode-trigger" aria-haspopup="menu" aria-expanded={voiceModeOpen} onClick={() => setVoiceModeOpen((open) => !open)}><span className="voice-mode-full">{voiceMode}</span><span className="voice-mode-short">{voiceMode.replace('模式', '')}</span><ChevronDown size={14} /></button>}
            {voiceModeOpen && <div className="voice-mode-menu" role="menu" aria-label="选择房间模式">{(['自由模式', '麦序模式'] as const).map((mode) => <button type="button" role="menuitemradio" aria-checked={voiceMode === mode} className={voiceMode === mode ? 'is-selected' : ''} key={mode} onClick={() => { if (channel) { setVoiceModes((current) => ({ ...current, [channel.id]: mode })) } setVoiceModeOpen(false) }}>{mode}{voiceMode === mode && <Check size={14} />}</button>)}</div>}
            </div>
            <div className="voice-more-control" ref={moreFeaturesRef}>
              <button type="button" className="voice-more-trigger" aria-label="更多功能" data-tooltip="更多功能" aria-haspopup="menu" aria-expanded={moreFeaturesOpen} onClick={() => { setMoreFeaturesOpen((open) => !open); setVoiceModeOpen(false) }}><MoreHorizontal size={16} /></button>
              {moreFeaturesOpen && <div className="voice-more-menu" role="menu" aria-label="房间更多功能">
                <button type="button" role="menuitem" onClick={() => { if (room && channel) { const id = `${room.id}:${channel.id}`; if (logic.followedChannelIds.includes(id)) requestRemoval('取消收藏', channel.name, () => logic.toggleChannelFollow(id)); else logic.toggleChannelFollow(id) }; setMoreFeaturesOpen(false) }}><Heart className={room && channel && logic.followedChannelIds.includes(`${room.id}:${channel.id}`) ? "follow-heart is-selected" : "follow-heart"} size={15} fill={room && channel && logic.followedChannelIds.includes(`${room.id}:${channel.id}`) ? 'currentColor' : 'none'} />{room && channel && logic.followedChannelIds.includes(`${room.id}:${channel.id}`) ? '取消收藏' : '收藏房间'}</button>
                <button type="button" role="menuitem" onClick={() => { openInviteForChannel(room?.isUngrouped ? '' : room?.name ?? '', channel?.name ?? ''); setMoreFeaturesOpen(false) }}><UserPlus size={15} />邀请进房</button>
                {!userPerspective && <button type="button" role="menuitem" onClick={() => { setMoreFeaturesOpen(false); setRoomBlacklistOpen(true) }}><Flag size={15} />房间黑名单 <span>{channel ? channel.blockedMembers?.length ?? 0 : 0}</span></button>}
              </div>}
            </div>
          </div>
        </header>
        {voiceMode === '麦序模式' && channel?.micApprovalRequired && canManage && activeMicRequests.map(({ member }) => <div className="voice-mic-request" role="status" key={member.id}><div><AvatarMark initials={member.initials} size="sm" /><span className="voice-mic-request__copy"><strong>{member.name}</strong> 请求上麦</span></div><div><button type="button" onClick={() => setPendingMicRequests(current => current.filter(request => request.channelId !== channel?.id || request.member.id !== member.id))}>拒绝</button><button type="button" className="is-primary" onClick={() => { logic.setVoiceMemberMic(member.id, true); setPendingMicRequests(current => current.filter(request => request.channelId !== channel?.id || request.member.id !== member.id)); setFeedback(`已同意 ${member.name} 上麦。`) }}>同意</button></div></div>)}
        <div className="voice-member-grid">{Array.from({ length: voiceMode === '麦序模式' ? channel?.capacity ?? activeStageMembers.length : activeStageMembers.length }, (_, index) => {
          const member = activeStageMembers[index]
          return <div className={`voice-seat${member ? ' is-occupied' : ''}`} key={member?.id ?? `seat-${index}`}>
            {member ? <>
              <button type="button" className="voice-seat__avatar" aria-label={`查看${member.name}陪玩详情`} onClick={() => openMemberProfile(member.id)}><AvatarMark initials={member.initials} size="lg" />{member.muted ? <span className="voice-seat__mic"><MicOff size={14} /></span> : member.micOn ? <span className="voice-seat__mic"><Mic size={14} /></span> : <span className="voice-seat__mic"><VolumeX size={14} /></span>}</button>
              <strong><UserNameWithLevel name={`${member.name}${member.id === currentSocialUser.id ? '（我）' : ''}`} identityId={member.id} /></strong>
              {member.role !== 'member' && !(userPerspective && member.id === currentSocialUser.id) && <span className="voice-role-label">{roleLabel(member.role)}</span>}
              {voiceMode === '麦序模式' && timerDuration != null && index === 0 && micQueueCountdown?.memberId === member.id && <span className="voice-seat__countdown" role="timer" aria-label={`麦序剩余${micQueueCountdown.seconds}秒`}>{micQueueCountdown.seconds}秒</span>}
              {canManage && member.id !== currentSocialUser.id && <div className="voice-seat__management"><button type="button" onClick={() => { logic.setVoiceMemberMic(member.id, false); setFeedback(`已请「${member.name}」下麦。`) }}>请下麦</button><button type="button" onClick={() => openMemberAction('mute', member)}>{member.muted ? '解除静麦' : '静麦'}</button><button type="button" onClick={() => openMemberAction('remove', member)}>移出</button><button type="button" onClick={() => openMemberAction('block', member)}>拉黑</button></div>}
            </> : <><span className="voice-seat__empty"><Mic size={18} /></span><span>空麦位 {index + 1}</span></>}
          </div>
        })}</div>
        <footer className="voice-stage__footer"><button type="button" className="voice-members-entry" onClick={() => { setMemberSearch(''); setMembersDrawerOpen(true) }} aria-expanded={membersDrawerOpen} aria-controls="voice-members-drawer"><Users size={14} />全部成员<span>{members.length}</span></button></footer>
        {membersDrawerOpen && <>
          <button type="button" className="voice-members-backdrop" onClick={() => setMembersDrawerOpen(false)} aria-label="关闭全部成员面板" />
          <aside id="voice-members-drawer" className="voice-members-drawer" aria-label="房间成员">
            <header className="voice-members-drawer__header"><div><h2><Users size={16} />房间成员</h2><span>{members.length} 人</span></div><label className="voice-members-drawer__search"><Search size={15} /><input type="search" value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="搜索当前房间成员" aria-label="搜索当前房间成员" /></label><button type="button" className="windows-icon-button" onClick={() => setMembersDrawerOpen(false)} aria-label="关闭全部成员面板"><X size={17} /></button></header>
            <div className="voice-members-drawer__list">
              {filteredMembers.map((member) => <div className="voice-members-row" key={member.id} onContextMenu={(event) => openMemberContextMenu(event, member)}>
                <button type="button" className="voice-members-row__avatar" onClick={() => openMemberProfile(member.id)} onContextMenu={(event) => openMemberContextMenu(event, member)} aria-label={`查看${member.name}陪玩详情`}><AvatarMark initials={member.initials} size="sm" /></button>
                <button type="button" className="voice-members-row__name" onClick={() => openMemberProfile(member.id)} onContextMenu={(event) => openMemberContextMenu(event, member)}><UserNameWithLevel name={`${member.name}${member.id === currentSocialUser.id ? '（我）' : ''}`} identityId={member.id} /></button>
                {member.role !== 'member' && <span className={`voice-members-row__role is-${member.role}`}>{roleLabel(member.role)}</span>}
                <span className="voice-members-row__mic" role="img" aria-label={member.muted || !member.micOn ? '麦克风已关闭' : '麦克风已开启'} title={member.muted || !member.micOn ? '麦克风已关闭' : '麦克风已开启'}>{member.muted || !member.micOn ? <MicOff size={14} /> : <Mic size={14} />}</span>
              </div>)}
              {!filteredMembers.length && <p className="voice-members-empty">{members.length ? '没有匹配的成员' : '当前房间暂无成员'}</p>}
            </div>
          </aside>
        </>}
      </section>
      {recordingPromptOpen && <ConfirmationDialog overlayId="room-recording-prompt" title="房间录音" message="开始后可点击录音按钮结束录音。" confirmLabel="开始录音" confirmButtonRef={recordingStartButton} confirmDisabled={!logic.isInVoice} onCancel={() => setRecordingPromptOpen(false)} onConfirm={startRoomRecording}>
        <label className="screen-recording-prompt__skip"><input type="checkbox" checked={skipRecordingPrompt} onChange={event => setSkipRecordingPrompt(event.target.checked)} /><span>本次会话不再提醒</span></label>
      </ConfirmationDialog>}
      {leaveDialogOpen && <ConfirmationDialog overlayId="voice-leave-options" title="退出语音房" message="退出房间后将断开语音连接，确定退出吗？" confirmLabel="退出房间" onCancel={() => setLeaveDialogOpen(false)} onConfirm={() => { logic.leaveVoice(); setLeaveDialogOpen(false); onExitVoice() }} />}
      {switchRoomOpen && channel && connectedChannel && <ConfirmationDialog
        overlayId="voice-room-switch-confirm"
        title="切换房间"
        message={`确定从「${connectedChannel.name}」切换到「${channel.name}」吗？`}
        confirmLabel="确认切换"
        onCancel={() => setSwitchRoomOpen(false)}
        onConfirm={() => {
          logic.moveMember(currentSocialUser.id, channel.id)
          setSwitchRoomOpen(false)
        }}
      />}
      {pendingServer && <ConfirmationDialog overlayId="voice-server-switch-confirm" title="切换服务器" message={<>切换至<strong>{pendingServer === 'personal' ? '个人服务器' : clubs[0].name}</strong>将退出当前语音房并断开语音连接，是否继续？</>} confirmLabel="确认切换" onCancel={() => setPendingServer(null)} onConfirm={() => { onSwitchServer(pendingServer); setPendingServer(null); setRoomSearch('') }} />}
      {pricingOpen && roomClub && <ClubInfoDialog club={roomClub} initialTab="pricing" onClose={() => setPricingOpen(false)} />}

      <RoomChatPanel sendMode={settings.chatSendMode} key={logic.activeVoiceRoomId} collapsed={roomChatCollapsed} userPerspective={userPerspective} onToggleCollapsed={() => setRoomChatCollapsed((value) => !value)} messages={logic.roomMessages} onRecallMessage={logic.recallRoomMessage} onSend={(kind, text, duration, replyTo) => logic.sendRoomMessage(kind, text, duration, replyTo)} onOpenProfile={openMemberProfile} onAvatarContextMenu={openMemberContextMenu} onOpenGift={(anchor) => onOpenGift(activeStageMembers.filter((member) => member.id !== currentSocialUser.id).map((member) => ({ id: member.id, name: member.name, initials: member.initials, profileId: socialFriends.find((friend) => friend.id === member.id)?.profileId })), undefined, anchor)} members={channel?.members ?? []} />
      {selectedProfile && <aside className="social-profile-panel voice-profile-panel theme-side-surface" aria-label={`${selectedProfile.name}陪玩详情`}>
        {!selectedProfileCard && <header><h2><UserNameWithLevel name={selectedProfile.name} identityId={selectedProfile.id} /></h2><button type="button" className="windows-icon-button" aria-label="关闭陪玩详情" onClick={() => setVoiceProfileId(null)}><X size={17} /></button></header>}
        {linkedCompanion && selectedProfileCard ? <CompanionDetailPage
          key={linkedCompanion.id}
          companion={linkedCompanion}
          pageState="normal"
          presentation="panel"
          onClose={() => setVoiceProfileId(null)}
          onBack={() => setVoiceProfileId(null)}
          onRetry={onRetry}
          onOrder={onOrder}
          profileOverride={selectedProfileCard}
          followed={logic.followedProfileIds.includes(linkedCompanion.id)}
          blocked={logic.blockedProfileIds.includes(linkedCompanion.id)}
          onShare={(friendIds) => logic.shareCompanionToFriends(linkedCompanion.id, friendIds)}
          onToggleFollow={() => logic.toggleProfileFollow(linkedCompanion.id)}
          onBlock={() => logic.blockProfile(linkedCompanion.id)}
          onChat={() => onChatWithCompanion(linkedCompanion.id)}
          onGift={(anchor) => onOpenGift([], { id: linkedCompanion.id, name: linkedCompanion.name, initials: linkedCompanion.initials, profileId: linkedCompanion.id.replace('companion-', 'P-') }, anchor)}
        /> : selectedProfileCard ? <div className="client-content companion-detail-page companion-detail-page--panel"><CompanionProfileCard profile={selectedProfileCard} immersive onClose={() => setVoiceProfileId(null)} /></div> : null}
      </aside>}
    </div>
    {feedback && <NotificationToast message={feedback} onDismiss={() => setFeedback('')} />}

    {channelContextMenu && contextRoom && contextChannel && <div ref={channelMenuRef} className="voice-channel-context-menu" role="menu" aria-label={`${contextChannel.name}房间操作`} style={{ left: channelContextMenu.x, top: channelContextMenu.y }} onContextMenu={(event) => event.preventDefault()}>
      {userPerspective ? <>
        <button type="button" role="menuitemcheckbox" aria-checked={collapsedChannelIds.includes(contextChannel.id)} onClick={() => { setCollapsedChannelIds((ids) => ids.includes(contextChannel.id) ? ids.filter((id) => id !== contextChannel.id) : [...ids, contextChannel.id]); setChannelContextMenu(null) }}><span>收起该房间</span><i className={collapsedChannelIds.includes(contextChannel.id) ? 'is-checked' : ''} /></button>
        <button type="button" role="menuitem" onClick={collapseAllVoiceChannels}>收起所有房间</button>
        <button type="button" role="menuitem" onClick={locateMyVoicePosition}>定位我的位置</button>
      </> : <>
        <button type="button" role="menuitem" onClick={() => { openInviteForChannel(contextRoom.isUngrouped ? '' : contextRoom.name, contextChannel.name); setChannelContextMenu(null) }}>邀请进房</button>
        {contextRoom.currentRole !== 'member' && <>
          <button type="button" role="menuitem" disabled={!contextChannel.members.length || !contextRoom.channels.some((item) => item.id !== contextChannel.id)} onClick={openBatchMoveDialog}>批量移动用户至</button>
        </>}
        <button type="button" role="menuitemradio" aria-checked={Boolean(contextChannel.isDefault)} onClick={() => { const updated = logic.setDefaultVoiceSubchannel(contextRoom.id, contextChannel.id); if (updated) setFeedback(`已将「${contextChannel.name}」设为默认房间。`); setChannelContextMenu(null) }}><Star size={15} fill={contextChannel.isDefault ? 'currentColor' : 'none'} />{contextChannel.isDefault ? '默认房间（当前）' : '设为默认房间'}</button>
        <button type="button" role="menuitemcheckbox" aria-checked={collapsedChannelIds.includes(contextChannel.id)} onClick={() => { setCollapsedChannelIds((ids) => ids.includes(contextChannel.id) ? ids.filter((id) => id !== contextChannel.id) : [...ids, contextChannel.id]); setChannelContextMenu(null) }}><span>收起该房间</span><i className={collapsedChannelIds.includes(contextChannel.id) ? 'is-checked' : ''} /></button>
        <button type="button" role="menuitem" onClick={collapseAllVoiceChannels}>收起所有房间</button>
        {contextRoom.currentRole === 'owner' && <>
          <div className="voice-channel-context-separator" />
          <button type="button" role="menuitem" onClick={() => { openChannelDialog('edit', contextChannel.id, contextRoom.id); setChannelPrivacy('私密'); setChannelContextMenu(null) }}><LockKeyhole size={15} />设置密码</button>
          <button type="button" role="menuitem" onClick={() => { openChannelDialog('edit', contextChannel.id, contextRoom.id); setChannelContextMenu(null) }}><Pencil size={15} />编辑房间</button>
          <div className="voice-channel-context-separator" />
          <button type="button" role="menuitem" className="is-danger" disabled={contextRoom.channels.length <= 1} onClick={() => { logic.selectVoiceRoom(contextRoom.id); setDeleteChannelId(contextChannel.id); setChannelContextMenu(null) }}><Trash2 size={15} />删除房间</button>
        </>}
        <div className="voice-channel-context-separator" />
        <button type="button" role="menuitem" onClick={locateMyVoicePosition}>定位我的位置</button>
      </>}
    </div>}

    {roomContextMenu && menuRoom && <div ref={roomMenuRef} className="voice-channel-context-menu voice-room-context-menu" role="menu" aria-label={`${menuRoom.name}分组操作`} style={{ left: roomContextMenu.x, top: roomContextMenu.y }} onContextMenu={(event) => event.preventDefault()}>
      {userPerspective ? <>
        <button type="button" role="menuitemcheckbox" aria-checked={collapsedRoomIds.includes(menuRoom.id)} onClick={() => { setCollapsedRoomIds((ids) => ids.includes(menuRoom.id) ? ids.filter((id) => id !== menuRoom.id) : [...ids, menuRoom.id]); setRoomContextMenu(null) }}><span>收起该分组</span><i className={collapsedRoomIds.includes(menuRoom.id) ? 'is-checked' : ''} /></button>
        <button type="button" role="menuitem" onClick={collapseAllVoiceGroups}>收起全部分组</button>
      </> : <>
        <button type="button" role="menuitem" onClick={() => { openChannelDialog('create', undefined, menuRoom.id); setRoomContextMenu(null) }}><Plus size={15} />创建房间</button>
        <button type="button" role="menuitem" onClick={() => { openEditRoom(menuRoom); setRoomContextMenu(null) }}><Pencil size={15} />编辑分组</button>
        <button type="button" role="menuitemcheckbox" aria-checked={collapsedRoomIds.includes(menuRoom.id)} onClick={() => { setCollapsedRoomIds((ids) => ids.includes(menuRoom.id) ? ids.filter((id) => id !== menuRoom.id) : [...ids, menuRoom.id]); setRoomContextMenu(null) }}><span>收起该分组</span><i className={collapsedRoomIds.includes(menuRoom.id) ? 'is-checked' : ''} /></button>
        <button type="button" role="menuitem" onClick={collapseAllVoiceGroups}>收起全部分组</button>
        <div className="voice-channel-context-separator" />
        <button type="button" role="menuitem" className="is-danger" disabled={menuRoom.currentRole !== 'owner'} onClick={() => { setDeleteVoiceRoomId(menuRoom.id); setDeleteVoiceRoomWithChannels(false); setRoomContextMenu(null) }}><Trash2 size={15} />删除分组</button>
      </>}
    </div>}

    {removalDialog}
    {roomDialog && <DialogPanel overlayId="voice-room-dialog" title={roomDialog === 'create' ? '创建分组' : '编辑分组'} onClose={() => setRoomDialog(null)} width={500} className="voice-group-dialog" footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setRoomDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" onClick={saveRoom} disabled={!roomName.trim()}>{roomDialog === 'create' ? '创建分组' : '保存'}</button></>}>
      <VoiceNameField label="分组名称" value={roomName} onChange={setRoomName} />
    </DialogPanel>}
    {deleteVoiceRoomId && <ConfirmationDialog overlayId="delete-voice-group-dialog" title={`删除「${deletingVoiceRoom?.name ?? '分组'}」`} confirmLabel="确认删除" confirmDisabled={!canDeleteVoiceGroup} onCancel={() => setDeleteVoiceRoomId(null)} onConfirm={() => { const removed = logic.deleteVoiceRoom(deleteVoiceRoomId, deleteVoiceRoomWithChannels); setFeedback(removed ? deleteVoiceRoomWithChannels ? '分组及房间已删除，成员已移入其他房间。' : '分组已删除，房间已移至未分组。' : '其他房间没有足够的空位，无法删除。'); setDeleteVoiceRoomId(null) }}>
      <fieldset className="voice-delete-group-options" aria-label="删除范围"><label><input type="radio" name="voice-delete-group-scope" checked={!deleteVoiceRoomWithChannels} onChange={() => setDeleteVoiceRoomWithChannels(false)} /><span><strong>仅删除分组</strong><small>保留房间</small></span></label><label><input type="radio" name="voice-delete-group-scope" checked={deleteVoiceRoomWithChannels} onChange={() => setDeleteVoiceRoomWithChannels(true)} /><span><strong>删除分组及房间</strong><small>删除当前分组下的全部房间，房间内成员从被删除的房间内移出</small></span></label></fieldset>
      {!canDeleteVoiceGroup && <p className="social-dialog-copy">其他分组没有足够的空位，无法按当前选项删除。</p>}
    </ConfirmationDialog>}

    {memberContextMenu && <div ref={memberMenuRef} className="voice-channel-context-menu voice-member-context-menu" role="menu" aria-label={`${memberContextMenu.member.name}成员操作`} style={{ left: memberContextMenu.x, top: memberContextMenu.y }} onContextMenu={(event) => event.preventDefault()}>
      <div className="voice-member-context-menu__title"><AvatarMark initials={memberContextMenu.member.initials} size="sm" /><strong><UserNameWithLevel name={memberContextMenu.member.name} identityId={memberContextMenu.member.id} /></strong></div>
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id} onClick={() => { const onMic = memberContextMenu.member.micOn; logic.setVoiceMemberMic(memberContextMenu.member.id, !onMic, memberContextMenu.roomId, memberContextMenu.channelId); if (!onMic) setPendingMicRequests(current => current.filter(request => request.channelId !== memberContextMenu.channelId || request.member.id !== memberContextMenu.member.id)); setFeedback(onMic ? `已请「${memberContextMenu.member.name}」下麦。` : `已将「${memberContextMenu.member.name}」抱上麦。`); setMemberContextMenu(null) }}>{memberContextMenu.member.micOn ? <CircleArrowDown size={15} /> : <CircleArrowUp size={15} />}{memberContextMenu.member.micOn ? '请下麦' : '抱上麦'}</button>
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id} onClick={() => { openMemberAction('mute', memberContextMenu.member, memberContextMenu.channelId); setMemberContextMenu(null) }}><MicOff size={15} />{memberContextMenu.member.muted ? '解除静麦' : '静麦'}</button>
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id} onClick={() => { openMemberAction('remove', memberContextMenu.member, memberContextMenu.channelId); setMemberContextMenu(null) }}><X size={15} />移出房间</button>
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id} onClick={() => { openMemberAction('block', memberContextMenu.member, memberContextMenu.channelId); setMemberContextMenu(null) }}><Flag size={15} />拉黑</button>
      {isOwner && memberContextMenu.member.id !== currentSocialUser.id && <button type="button" role="menuitem" onClick={() => { openMemberAction('role', memberContextMenu.member, memberContextMenu.channelId); setMemberContextMenu(null) }}><Users size={15} />{memberContextMenu.member.role === 'admin' ? '撤销管理员' : '设为管理员'}</button>}
      <div className="voice-channel-context-separator" />
      <button type="button" role="menuitem" disabled={!canManage || memberContextMenu.member.id === currentSocialUser.id || !logic.voiceRooms.some((voiceRoom) => voiceRoom.channels.some((target) => voiceRoom.id !== memberContextMenu.roomId || target.id !== memberContextMenu.channelId))} onClick={openSingleMoveDialog}>移动至其他房间<ChevronRight size={14} /></button>
    </div>}

    {channelDialog && <DialogPanel overlayId="voice-channel-dialog" title={channelDialog.mode === 'create' ? '创建房间' : '编辑房间'} description={channelDialog.mode === 'create' && !channelDialogIsUngrouped ? `添加到「${channelDialogRoom?.name ?? ''}」` : undefined} onClose={() => setChannelDialog(null)} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setChannelDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" onClick={saveChannel} disabled={!channelDialogCanSave}>{channelDialog.mode === 'create' ? '创建房间' : '保存'}</button></>}>
      <div className="voice-channel-form">
        <VoiceNameField label="房间名称" value={channelName} onChange={setChannelName} required />
        <div className="social-form-field"><span>房间图片<span className="social-required-mark" aria-hidden="true">*</span></span><label className="voice-room-image-upload" aria-required={channelDialog.mode === 'create' ? 'true' : undefined}>{channelImageDataUrl ? <img src={channelImageDataUrl} alt="房间图片预览" /> : <ImagePlus size={20} />}<span>{channelImageDataUrl ? '更换图片' : '上传图片'}</span><input type="file" accept="image/*" aria-label="上传房间图片（必填）" onChange={(event) => { const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; const reader = new FileReader(); reader.onload = () => { if (typeof reader.result === 'string') setChannelImageDataUrl(reader.result) }; reader.readAsDataURL(file); input.value = '' }} /></label></div>
        <label className="social-form-field">人数上限<input type="number" min={1} max={channelCapacityLimit} value={channelCapacity} onChange={(event) => setChannelCapacity(event.target.value)} placeholder="控制进入房间的人数上限，置空表示不限制。" aria-label="人数上限，置空表示不限制" /></label>
        <label className="social-form-field voice-frequency-field">发言频控（秒）<input type="number" min={1} step={1} value={channelMessageFrequency} onChange={(event) => setChannelMessageFrequency(event.target.value)} placeholder="控制房间内连续发言的频率，置空表示不限制。" aria-label="发言频控秒数，置空表示不限制" /></label>
        <label className="social-form-field">麦序时长（秒）<input type="number" min={1} step={1} value={channelMicQueueDuration} onChange={(event) => setChannelMicQueueDuration(event.target.value)} placeholder="控制房间内麦序模式的发言时长，置空表示不限制。" aria-label="麦序时长秒数，置空表示不限制" /></label>
        <div className="voice-mic-approval"><span><strong>上麦申请</strong><small>设置房间内成员上麦是否需要房主/管理员同意。</small></span><button type="button" role="switch" aria-label="上麦申请" aria-checked={channelMicApproval} className={`group-settings-toggle${channelMicApproval ? ' is-on' : ''}`} onClick={() => setChannelMicApproval(current => !current)}><span /></button></div>
        <fieldset className="voice-privacy-choice"><legend>房间权限</legend><div className="voice-privacy-choice__options"><label><input type="radio" name="channelPrivacy" checked={channelPrivacy === '公开'} onChange={() => { setChannelPrivacy('公开'); setChannelPassword('') }} /><Globe2 size={17} /><span><strong>公开房间</strong></span></label><label><input type="radio" name="channelPrivacy" checked={channelPrivacy === '私密'} onChange={() => setChannelPrivacy('私密')} /><LockKeyhole size={17} /><span><strong>私密房间</strong><small>需设置4位数字密码</small></span></label></div></fieldset>
        {channelPrivacy === '私密' && <label className="social-form-field"><span>房间密码<span className="social-required-mark" aria-hidden="true">*</span></span><input type="text" inputMode="numeric" value={channelPassword} onChange={(event) => setChannelPassword(event.target.value.replace(/\D/g, '').slice(0, 4))} maxLength={4} pattern="[0-9]{4}" placeholder="请设置房间密码，4位数字" autoComplete="new-password" required aria-invalid={Boolean(channelPassword) && !/^\d{4}$/.test(channelPassword)} /></label>}
      </div>
    </DialogPanel>}

    {singleMoveDialog && <DialogPanel overlayId="voice-single-move-dialog" title={`移动「${singleMoveDialog.member.name}」`} onClose={() => setSingleMoveDialog(null)} width={560} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setSingleMoveDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" onClick={confirmSingleMove} disabled={!singleMoveCanConfirm}>确认移动</button></>}>
      <VoiceDestinationCascade groups={singleMoveTargetGroups} selectedGroupId={singleMoveTargetRoomId} selectedChannelId={singleMoveTargetChannelId} onSelectGroup={(id) => { setSingleMoveTargetRoomId(id); setSingleMoveTargetChannelId('') }} onSelectChannel={setSingleMoveTargetChannelId} getUnavailableReason={singleMoveUnavailableReason} />
    </DialogPanel>}

    {batchMoveDialog && batchMoveSourceChannel && <DialogPanel overlayId="voice-batch-move-dialog" title="批量移动成员" onClose={() => setBatchMoveDialog(null)} width={520} footer={batchMoveStep === 'members' ? <><button type="button" className="client-button client-button--secondary" onClick={() => setBatchMoveDialog(null)}>取消</button><button type="button" className="client-button client-button--primary" disabled={!batchMoveMemberIds.length} onClick={() => setBatchMoveStep('room')}>下一步</button></> : <><button type="button" className="client-button client-button--secondary" onClick={() => setBatchMoveStep('members')}>上一步（已选{batchMoveMemberIds.length}人）</button><button type="button" className="client-button client-button--primary" onClick={confirmBatchMove} disabled={!batchMoveMemberIds.length || !batchMoveTarget || !batchMoveGroupFits || voiceSubchannelOpenSeats(batchMoveTarget) < batchMoveMemberIds.length}>确认移动（{batchMoveMemberIds.length}）</button></>}>
      <div className="voice-batch-move-form">
        <fieldset className="voice-batch-move-section" hidden={batchMoveStep !== 'members'}>
          <legend>选择成员（{batchMoveMemberIds.length}/{batchMoveSourceChannel.members.length}）</legend>
          <div className="voice-batch-move-search-row"><label className="voice-move-search"><Search size={15} /><input type="search" value={batchMoveMemberSearch} onChange={(event) => { setBatchMoveMemberSearch(event.target.value); setBatchMoveMemberPage(0) }} placeholder="搜索用户名称或 ID" aria-label="搜索用户名称或 ID" /></label>
          <div className="voice-batch-move-tools"><button type="button" className="client-text-button" onClick={() => setBatchMoveSelection([...new Set([...batchMoveMemberIds, ...batchMoveFilteredMembers.map((member) => member.id)])])}>全选</button><button type="button" className="client-text-button" onClick={() => { const filteredIds = new Set(batchMoveFilteredMembers.map((member) => member.id)); setBatchMoveSelection([...batchMoveMemberIds.filter((id) => !filteredIds.has(id)), ...batchMoveFilteredMembers.filter((member) => !batchMoveMemberIds.includes(member.id)).map((member) => member.id)]) }}>反选</button></div></div>
          <div className="voice-batch-move-members">{batchMovePageMembers.map((member) => <label className="voice-batch-move-member" key={member.id}><input type="checkbox" checked={batchMoveMemberIds.includes(member.id)} onChange={() => toggleBatchMoveMember(member.id)} /><AvatarMark initials={member.initials} size="sm" /><span><UserNameWithLevel name={member.name} identityId={member.id} /></span></label>)}</div>
          {!batchMoveFilteredMembers.length && <p className="voice-batch-move-empty">没有匹配的成员</p>}
          {batchMovePageCount > 1 && <nav className="voice-batch-move-pagination" aria-label="成员分页"><button type="button" className="client-button client-button--secondary" disabled={batchMoveMemberPage === 0} onClick={() => setBatchMoveMemberPage((page) => Math.max(0, page - 1))}>上一页</button><span>第 {batchMoveMemberPage + 1} / {batchMovePageCount} 页</span><button type="button" className="client-button client-button--secondary" disabled={batchMoveMemberPage >= batchMovePageCount - 1} onClick={() => setBatchMoveMemberPage((page) => Math.min(batchMovePageCount - 1, page + 1))}>下一页</button></nav>}
        </fieldset>
        <fieldset className="voice-batch-move-section" hidden={batchMoveStep !== 'room'}>
          <legend>选择目标房间</legend>
          <VoiceDestinationCascade groups={batchMoveTargetGroups} selectedGroupId={batchMoveTargetRoomId} selectedChannelId={batchMoveTargetChannelId} onSelectGroup={(id) => { setBatchMoveTargetRoomId(id); setBatchMoveTargetChannelId('') }} onSelectChannel={setBatchMoveTargetChannelId} getUnavailableReason={batchMoveUnavailableReason} />
          {!batchMoveTargetGroups.length && <p className="voice-batch-move-empty">没有可移动到的其他房间。</p>}
        </fieldset>
      </div>
    </DialogPanel>}

    {deleteChannelId && <ConfirmationDialog overlayId="delete-channel-dialog" title={`删除「${deletingChannel?.name ?? '房间'}」`} message="房间成员将返回其他房间。" confirmLabel="删除房间" confirmDisabled={!canDeleteChannel} onCancel={() => setDeleteChannelId(null)} onConfirm={() => { logic.deleteSubchannel(deleteChannelId); setDeleteChannelId(null) }}>{!canDeleteChannel && <p className="social-dialog-copy">其他房间剩余人数不足，无法删除。请先调整人数上限或移出成员。</p>}</ConfirmationDialog>}

    {memberAction?.type === 'block' && <ConfirmationDialog overlayId="voice-member-block-dialog" title="请选择拉黑范围" message={`确定拉黑「${memberAction.member.name}」吗？拉黑后会同步将TA移出房间。`} confirmLabel="确认拉黑" onCancel={() => setMemberAction(null)} onConfirm={confirmMemberAction}><VoiceScopeOptions value={scope} onChange={setScope} /></ConfirmationDialog>}
    {memberAction && memberAction.type !== 'block' && <ConfirmationDialog overlayId="voice-member-action-dialog" title={memberAction.type === 'role' ? memberAction.member.role === 'admin' ? '请选择撤销范围' : '请选择设置范围' : `确认${memberActionLabel}`} message={memberAction.type === 'remove' ? `确定将「${memberAction.member.name}」移出当前语音房吗？` : memberAction.type === 'role' ? memberAction.member.role === 'admin' ? `确定撤销「${memberAction.member.name}」的管理员身份吗？` : `确定将「${memberAction.member.name}」设为管理员吗？` : `确定${memberActionLabel}「${memberAction.member.name}」吗？`} confirmLabel={`确认${memberActionLabel}`} onCancel={() => setMemberAction(null)} onConfirm={confirmMemberAction}>{memberAction.type === 'role' && <VoiceScopeOptions value={scope} onChange={setScope} />}</ConfirmationDialog>}

    {clubSupportSelectionOpen && roomClub && <ClubSupportSelectionDialog onClose={() => setClubSupportSelectionOpen(false)} onConsult={onOpenClubSupport} />}
    {supportDialogOpen && <DialogPanel overlayId="voice-customer-support-queue" title="呼叫客服" description="为防止诈骗，平台已将用户信息隐藏，请勿脱离平台交易" onClose={() => setSupportDialogOpen(false)} width={500} footer={supportQueued ? <><button type="button" className="client-button client-button--secondary" onClick={() => setSupportQueued(false)}>取消呼叫</button><button type="button" className="client-button client-button--primary" onClick={() => setSupportDialogOpen(false)}>完成</button></> : <><button type="button" className="client-button client-button--secondary" onClick={() => setSupportDialogOpen(false)}>暂不呼叫</button><button type="button" className="client-button client-button--primary" onClick={() => setSupportQueued(true)}>确认呼叫</button></>}>
      <div className="support-queue-summary"><Headphones size={18} /><strong>{supportQueued ? `正在排队 · 第 ${initialSupportQueue.length + 1} 位` : `当前 ${initialSupportQueue.length} 人排队`}</strong>{!supportQueued && <span>预计排在第 {initialSupportQueue.length + 1} 位</span>}</div>
      <div className="support-queue-list" aria-label="客服排队列表">{initialSupportQueue.map((person, index) => <div className="support-queue-row" key={person.id}><AvatarMark initials={person.initials} size="sm" /><strong><UserNameWithLevel name={person.name} identityId={person.name} /></strong><span>第 {index + 1} 位</span></div>)}{supportQueued && <div className="support-queue-row is-self"><AvatarMark initials={currentSocialUser.initials} size="sm" /><strong><UserNameWithLevel name={`${currentSocialUser.name}（我）`} identityId={currentSocialUser.profileId} /></strong><span>第 {initialSupportQueue.length + 1} 位</span></div>}</div>
    </DialogPanel>}
    {inviteDialog && <DialogPanel overlayId="invite-friends-dialog" title="邀请进房" onClose={closeInviteDialog} width={500} className="voice-invite-dialog" footer={<div className="voice-invite-share"><p>分享此链接，好友点击即可加入你的房间</p><div className="voice-invite-share__controls"><input aria-label="分享链接" readOnly value={inviteLink.toString()} /><button type="button" className="client-button client-button--secondary" onClick={copyInviteLink}>复制</button></div><span role="status">{inviteCopyStatus}</span></div>}>
      <label className="social-search social-member-search voice-invite-search"><Search size={15} /><input type="search" aria-label="搜索好友" placeholder="搜索好友昵称或 ID" value={inviteSearch} onChange={(event) => setInviteSearch(event.target.value)} /></label>
      <div className="social-select-friends voice-invite-friends">{filteredInviteFriends.length ? filteredInviteFriends.map((friend) => <div className="social-select-friend voice-invite-friend" key={friend.id}><AvatarMark initials={friend.initials} size="sm" /><span><strong><UserNameWithLevel name={friend.name} identityId={friend.profileId} /></strong></span><button type="button" className="client-button client-button--secondary client-button--small" disabled={invitees.includes(friend.id)} onClick={() => inviteFriend(friend.id)}>{invitees.includes(friend.id) ? '已邀请' : '邀请'}</button></div>) : <p className="social-dialog-copy voice-invite-empty">没有匹配的好友。</p>}</div>
    </DialogPanel>}

    {roomBlacklistOpen && <DialogPanel overlayId="voice-room-blacklist" title="房间黑名单" onClose={() => setRoomBlacklistOpen(false)} width={520} footer={<button type="button" className="client-button client-button--secondary" onClick={() => setRoomBlacklistOpen(false)}>关闭</button>}>
      <div className="voice-room-blacklist-list">{(channel ? channel.blockedMembers ?? [] : []).map((friend) => <div className="voice-room-blacklist-row" key={friend.id}><AvatarMark initials={friend.initials} size="sm" /><div><strong><UserNameWithLevel name={friend.name} identityId={friend.id} /></strong><small>ID：{socialFriends.find(item => item.id === friend.id)?.profileId ?? friend.id}</small></div><button type="button" className="client-button client-button--secondary" disabled={!canManage} onClick={() => { setScope('channel'); setRemoveBlockedMember({ channelId: channel!.id, friend }) }}>移除</button></div>)}{(!channel || !(channel.blockedMembers?.length)) && <div className="voice-room-blacklist-empty">当前房间暂无黑名单用户</div>}</div>
    </DialogPanel>}
    {removeBlockedMember && <ConfirmationDialog overlayId="voice-room-blacklist-remove" title="请选择取消拉黑范围" message={`确定将「${removeBlockedMember.friend.name}」从房间黑名单移除吗？`} confirmLabel="确认移除" onCancel={() => setRemoveBlockedMember(null)} onConfirm={() => { logic.updateVoiceMemberScope(removeBlockedMember.friend, 'unblock', scope, removeBlockedMember.channelId); setFeedback(`已将「${removeBlockedMember.friend.name}」移出房间黑名单。`); setRemoveBlockedMember(null) }}><VoiceScopeOptions value={scope} onChange={setScope} /></ConfirmationDialog>}
  </div>
}

function roleLabel(role: Exclude<VoiceRole, 'member'>) {
  if (role === 'owner') return '房主'
  return '管理员'
}
