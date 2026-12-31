import type { UserTag } from './userTags'
import { initialOrders, type ClientOrder } from './accountMockData'
import { groupMemberExtraIds } from './groupMembersMockData'

export type ChatMessageKind = 'text' | 'emoji' | 'image' | 'voice' | 'order' | 'support-review' | 'companion-share' | 'room-share' | 'gift'

export interface SocialFriend {
  id: string
  name: string
  initials: string
  status: string
  online: boolean
  role?: string
  companionId?: string
  gender: '女' | '男'
  age: number
  profileId: string
  rating: number
  tags: UserTag[]
  intro: string
}

export interface SocialMessage {
  id: string
  senderId: string
  senderName: string
  initials: string
  time: string
  kind: ChatMessageKind
  content: string
  gift?: { id: string; name: string; quantity: number }
  companionShare?: { id: string; clubId: string; name: string; initials: string; gender: '女' | '男'; age: number; intro: string }
  roomShare?: { roomId: string; channelId: string; avatarInitials: string; avatarDataUrl?: string; name: string; onlineCount: number }
  recalled?: boolean
  systemNotice?: boolean
  order?: { id: string; companion: string; service: string; duration: string; amount: number; status: string }
  review?: { support: string; rating: number; submitted: boolean }
  duration?: number
  replyTo?: { senderName: string; content: string; kind: ChatMessageKind }
}

export interface SocialConversation {
  id: string
  kind: 'direct' | 'group'
  title: string
  initials: string
  label?: string
  status?: string
  members: string[]
  unread: number
  messages: SocialMessage[]
  pinned?: boolean
  muted?: boolean
  avatarDataUrl?: string
  self?: { id: string; name: string; initials: string }
  supportAction?: 'order' | 'support-review'
  clubGroupId?: string
  ownerId?: string
  adminIds?: string[]
  joinApprovalRequired?: boolean
}

export type VoiceActionScope = 'channel' | 'group' | 'server'
export type VoiceRole = 'owner' | 'admin' | 'member'
export const MAX_VOICE_CHANNEL_MEMBERS = 8
export const MAX_VOICE_GROUP_MEMBERS = 100
export const DEFAULT_VOICE_GROUP_CAPACITY = 25
export const UNASSIGNED_VOICE_ROOM_ID = 'voice-room-unassigned'
export interface VoiceMember {
  id: string
  name: string
  initials: string
  role: VoiceRole
  micOn: boolean
  muted: boolean
}

export interface VoiceSubchannel {
  id: string
  name: string
  isDefault?: boolean
  imageDataUrl?: string
  capacity: number | null
  messageFrequencySeconds: number
  micQueueDurationSeconds: number | null
  micApprovalRequired?: boolean
  micQueueMemberIds?: string[]
  privacy: '公开' | '私密'
  password: string
  members: VoiceMember[]
  blockedMembers?: VoiceMember[]
}

export interface VoiceRoom {
  id: string
  name: string
  capacity: number
  currentRole: VoiceRole
  isUngrouped?: boolean
  ownerType?: 'club' | 'personal'
  clubId?: string
  ownerId?: string
  channels: VoiceSubchannel[]
}

export const voiceSubchannelIsFull = (channel: VoiceSubchannel, memberCount = channel.members.length) => channel.capacity !== null && memberCount >= channel.capacity
export const voiceSubchannelOpenSeats = (channel: VoiceSubchannel) => channel.capacity === null ? Number.POSITIVE_INFINITY : Math.max(0, channel.capacity - channel.members.length)

export interface VoiceInvitation {
  id: string
  roomId: string
  roomName: string
  channelId?: string
  channelName?: string
  inviter: string
  inviterInitials?: string
  time: string
}

export const currentSocialUser = { id: 'player', name: '林小满', initials: '满', gender: '女' as const, age: 24, profileId: 'P-102860', rating: 4.96, intro: '喜欢和熟悉的队友一起开黑，沟通配合，享受每一局。', status: '在线', online: true }

export const socialFriends: SocialFriend[] = [
  { id: 'friend-1', companionId: 'companion-001', name: '晚风', initials: '风', status: '空闲中', online: true, role: '好友', gender: '女', age: 24, profileId: 'P-102861', rating: 4.99, tags: [], intro: '擅长信息沟通和团队配合，节奏清晰，交流轻松。' },
  { id: 'friend-2', companionId: 'companion-004', name: '青柠汽水', initials: '柠', status: '在线', online: true, role: '好友', gender: '女', age: 22, profileId: 'P-102862', rating: 4.97, tags: [], intro: '喜欢轻松开黑，也乐于陪队友熟悉玩法。' },
  { id: 'friend-3', companionId: 'companion-002', name: '北岸', initials: '北', status: '组队中', online: true, role: '好友', gender: '男', age: 27, profileId: 'P-102863', rating: 4.96, tags: ['战术大师', '巅峰枪神', '剑破长空'], intro: '熟悉地图点位，重视沟通和团队配合。' },
  { id: 'friend-4', companionId: 'companion-007', name: '一颗糖', initials: '糖', status: '2 小时前在线', online: false, role: '好友', gender: '女', age: 23, profileId: 'P-102864', rating: 4.93, tags: ['甜心搭档'], intro: '喜欢探索新玩法，周末经常和好友组队。' },
  { id: 'friend-5', companionId: 'companion-008', name: '小熊饼干', initials: '熊', status: '在线', online: true, role: '好友', gender: '女', age: 25, profileId: 'P-102865', rating: 4.98, tags: ['剑破长空', '甜心搭档'], intro: '愿意分享游戏经验，喜欢默契配合的队伍。' },
  { id: 'friend-6', companionId: 'companion-005', name: '阿澈', initials: '澈', status: '昨天在线', online: false, role: '好友', gender: '男', age: 26, profileId: 'P-102866', rating: 4.92, tags: ['天籁之音'], intro: '主打轻松氛围和稳定配合。' },
]

// 示例拉黑记录会在个人中心黑名单中展示，并同步影响对应陪玩资料卡。
export const initialBlockedProfileIds = ['companion-003', 'companion-006']

const seedMessages: SocialMessage[] = [
  { id: 'msg-1', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '11月10日 11:50', kind: 'text', content: '今晚要不要一起打排位？我们可以先熟悉一下地图和队友的配合，再慢慢调整节奏。' },
  { id: 'msg-2', senderId: 'player', senderName: '林小满', initials: '满', time: '11月10日 11:50', kind: 'text', content: '好呀，我刚好有空。我们先约好时间，再一起练习地图点位和团队配合，晚上见！' },
  { id: 'msg-3', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '11月10日 11:50', kind: 'image', content: '图片示例' },
  { id: 'msg-4', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '11月10日 11:50', kind: 'voice', content: '语音消息', duration: 8 },
  { id: 'msg-5-shared-friend', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '昨天 19:25', kind: 'companion-share', content: '[陪玩名片] 超速电竞-魔王PRO-北纬三十度六十分', companionShare: { id: 'companion-002', clubId: 'club-001', name: '超速电竞-魔王PRO-北纬三十度六十分', initials: '北纬', gender: '男', age: 27, intro: '熟悉多种地图点位，重视沟通和复盘。' } },
  { id: 'msg-gift-received', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '昨天 19:25', kind: 'gift', content: '星光徽章 ×1', gift: { id: 'gift-01', name: '星光徽章', quantity: 1 } },
  { id: 'msg-ready', senderId: 'player', senderName: '林小满', initials: '满', time: '16:06', kind: 'text', content: '我上线啦！' },
  { id: 'msg-invite', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '16:06', kind: 'text', content: '等你一起。' },
  { id: 'msg-plan', senderId: 'player', senderName: '林小满', initials: '满', time: '16:07', kind: 'text', content: '想再试试昨天那套打法。我先去中路探视野，等你绕到侧面再一起进点。要是对面提前过来，我们就先退到桥下，等队友到了再开。' },
  { id: 'msg-room', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '16:07', kind: 'text', content: '好，我把房间发你。' },
  { id: 'msg-6-shared-room', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '16:08', kind: 'room-share', content: '[房间分享] 房间名称一二三四五六', roomShare: { roomId: 'room-ranked', channelId: 'channel-main', avatarInitials: '房', name: '房间名称一二三四五六', onlineCount: 4 } },
]

export const orderMessageFromOrder = (order: ClientOrder): Pick<SocialMessage, 'kind' | 'content' | 'order'> => ({
  kind: 'order', content: `[订单] ${order.gameName} · ${order.serviceName}`,
  order: { id: order.id, companion: order.companionName, service: `${order.gameName} · ${order.levelName} · ${order.serviceName}`, duration: `${order.duration} ${order.durationUnit}`, amount: order.amount, status: order.status },
})
export const supportOrderSample = orderMessageFromOrder(initialOrders[2])
export const supportReviewSample: Pick<SocialMessage, 'kind' | 'content' | 'review'> = {
  kind: 'support-review', content: '[客服评价] 待评价',
  review: { support: 'GM-客服', rating: 0, submitted: false },
}
const supportIdentity = { id: 'club-support', name: 'GM-客服', initials: 'GM' }
const customerIdentity = { id: 'customer-kata', name: '卡塔', initials: '卡' }

export const initialConversations: SocialConversation[] = [
  {
    id: 'direct-club-support', kind: 'direct', title: 'GM-客服-用户视角', initials: 'GM', label: '客服', status: '在线', members: ['club-support'], unread: 0, supportAction: 'order',
    messages: [
      { id: 'support-1', senderId: 'player', senderName: currentSocialUser.name, initials: currentSocialUser.initials, time: '14:20', kind: 'text', content: '你好，想咨询一下这笔订单。' },
      { id: 'support-2', senderId: 'club-support', senderName: 'GM-客服', initials: 'GM', time: '14:21', kind: 'text', content: '您好，请发送订单，我帮您查看。' },
      { id: 'support-3', senderId: 'player', senderName: currentSocialUser.name, initials: currentSocialUser.initials, time: '14:22', ...supportOrderSample },
      { id: 'support-4', senderId: 'club-support', senderName: 'GM-客服', initials: 'GM', time: '14:23', kind: 'text', content: '已为您核实，陪玩正在服务中，有其他问题随时联系我。' },
      { id: 'support-5', senderId: supportIdentity.id, senderName: supportIdentity.name, initials: supportIdentity.initials, time: '14:25', ...supportReviewSample },
    ],
  },
  {
    id: 'direct-customer-kata', kind: 'direct', title: '卡塔-客服视角', initials: '卡', status: '在线', members: ['customer-kata'], unread: 0, self: supportIdentity, supportAction: 'support-review',
    messages: [
      { id: 'kata-1', senderId: customerIdentity.id, senderName: '卡塔', initials: '卡', time: '15:10', kind: 'text', content: '你好，帮我看一下这笔订单。' },
      { id: 'kata-2', senderId: customerIdentity.id, senderName: '卡塔', initials: '卡', time: '15:11', ...supportOrderSample },
      { id: 'kata-3', senderId: supportIdentity.id, senderName: supportIdentity.name, initials: 'GM', time: '15:12', kind: 'text', content: '您好，已收到订单，我来为您处理。' },
      { id: 'kata-4', senderId: supportIdentity.id, senderName: supportIdentity.name, initials: supportIdentity.initials, time: '15:16', ...supportReviewSample },
    ],
  },
  {
    id: 'direct-user-message-view', kind: 'direct', title: '晚风', initials: '风', members: ['friend-1'], unread: 0, pinned: true,
    messages: [
      { id: 'user-message-view-1', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '17:36', kind: 'text', content: '刚刚那局配合得不错，还要继续吗？' },
      { id: 'user-message-view-2', senderId: 'player', senderName: currentSocialUser.name, initials: currentSocialUser.initials, time: '17:37', kind: 'text', content: '继续吧，我再开一局。' },
      { id: 'user-message-view-3', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '17:38', kind: 'emoji', content: '好呀，等你邀请。' },
    ],
  },
  {
    id: 'direct-companion-view', kind: 'direct', title: '林小满', initials: '满', status: '空闲中', members: ['player'], unread: 0,
    self: { id: 'companion-001', name: '林间晚风', initials: '风' },
    messages: [
      { id: 'companion-view-1', senderId: 'player', senderName: currentSocialUser.name, initials: currentSocialUser.initials, time: '16:20', kind: 'text', content: '你好，想约一局排位，今晚有时间吗？' },
      { id: 'companion-view-2', senderId: 'companion-001', senderName: '林间晚风', initials: '风', time: '16:21', kind: 'text', content: '有的，可以先告诉我你想玩的模式。' },
      { id: 'companion-view-3', senderId: 'player', senderName: currentSocialUser.name, initials: currentSocialUser.initials, time: '16:22', kind: 'text', content: '双排上分，想打两小时。' },
      { id: 'companion-view-4', senderId: 'companion-001', senderName: '林间晚风', initials: '风', time: '16:23', kind: 'text', content: '好的，我先发服务给你确认。' },
    ],
  },
  { id: 'direct-friend-1', kind: 'direct', title: '聊天枚举', initials: '风', members: ['friend-1'], unread: 2, messages: seedMessages },
  {
    id: 'group-squad', kind: 'group', title: '周末五排小队', initials: '五', members: ['friend-1', 'friend-2', 'friend-3', 'friend-5', ...groupMemberExtraIds['group-squad']], unread: 1, ownerId: 'player', adminIds: ['friend-1'], joinApprovalRequired: true,
    messages: [
      { id: 'gmsg-1', senderId: 'friend-2', senderName: '青柠汽水', initials: '柠', time: '18:26', kind: 'text', content: '我拉了一个新房间，大家到了说一声。' },
      { id: 'gmsg-ready', senderId: 'friend-3', senderName: '北岸', initials: '北', time: '18:27', kind: 'text', content: '到了！' },
      { id: 'gmsg-plan', senderId: 'friend-2', senderName: '青柠汽水', initials: '柠', time: '18:28', kind: 'text', content: '今天先打两局热身吧。上次我们在最后一波团战里站得太散了，待会儿我来报点，大家听到信号再一起进场。' },
      { id: 'gmsg-self', senderId: 'player', senderName: '林小满', initials: '满', time: '18:29', kind: 'text', content: '我来补位。' },
      { id: 'gmsg-review', senderId: 'friend-3', senderName: '北岸', initials: '北', time: '18:30', kind: 'text', content: '我把上次那局的战绩截下来了，大家可以看下最后一波的装备。我觉得先把防御装补齐，后面就能多扛一轮伤害。' },
      { id: 'gmsg-friend', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '18:30', kind: 'text', content: '我看一下。' },
      { id: 'gmsg-2', senderId: 'friend-3', senderName: '北岸', initials: '北', time: '18:31', kind: 'image', content: '战绩截图' },
      { id: 'gmsg-3', senderId: 'friend-5', senderName: '小熊饼干', initials: '熊', time: '18:32', kind: 'text', content: '@林小满 这把阵容不错，一起来吗？' },
    ],
  },
  {
    id: 'group-ordinary', kind: 'group', title: '普通用户群', initials: '普', members: ['friend-1', 'friend-2', 'friend-3', ...groupMemberExtraIds['group-ordinary']], unread: 2, muted: true, ownerId: 'friend-3', adminIds: ['friend-1'], joinApprovalRequired: false,
    messages: [
      { id: 'ordinary-1', senderId: 'friend-3', senderName: '北岸', initials: '北', time: '昨天 12:12', kind: 'text', content: '晚上还有人一起玩吗？' },
      { id: 'ordinary-2', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '昨天 12:13', kind: 'text', content: '我可以，晚点进房间。' },
      { id: 'ordinary-3', senderId: 'friend-3', senderName: '北岸', initials: '北', time: '现在', kind: 'text', content: '好，等你一起。' },
      { id: 'ordinary-4', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '现在', kind: 'text', content: '@所有人 我一会儿就到。' },
    ],
  },
  { id: 'direct-friend-2', kind: 'direct', title: '青柠汽水', initials: '柠', members: ['friend-2'], unread: 0, messages: [{ id: 'cmsg-1', senderId: 'friend-2', senderName: '青柠汽水', initials: '柠', time: '昨天 12:12', kind: 'text', content: '下次一起玩呀。' }] },
]

const voiceMember = (friend: SocialFriend, role: VoiceRole = 'member'): VoiceMember => ({ ...friend, role, micOn: true, muted: false })

const warmupRoomName = '房间B今晚一起开黑上分欢迎新老朋友来组队'

export const initialVoiceRooms: VoiceRoom[] = [
  {
    id: 'room-ranked', name: '分组名称一二三四五六', capacity: Number.MAX_SAFE_INTEGER, currentRole: 'owner', ownerType: 'club', clubId: 'club-001',
    channels: [
      { id: 'channel-main', blockedMembers: [voiceMember(socialFriends[3])], name: '房间名称一二三四五六', isDefault: true, micApprovalRequired: true, capacity: MAX_VOICE_CHANNEL_MEMBERS, messageFrequencySeconds: 5, micQueueDurationSeconds: 60, micQueueMemberIds: ['player', 'friend-1', 'friend-3'], privacy: '公开', password: '', members: [{ id: 'player', name: '林小满', initials: '满', role: 'owner', micOn: true, muted: false }, voiceMember(socialFriends[0], 'admin'), voiceMember(socialFriends[2]), { ...voiceMember(socialFriends[4]), micOn: false }, { ...voiceMember(socialFriends[5]), micOn: false }] },
      { id: 'channel-warmup', name: warmupRoomName, capacity: MAX_VOICE_CHANNEL_MEMBERS, messageFrequencySeconds: 5, micQueueDurationSeconds: 60, privacy: '私密', password: '1111', members: [voiceMember(socialFriends[1]), voiceMember(socialFriends[3])] },
    ],
  },
  {
    id: 'room-weekend', name: '分组B', capacity: Number.MAX_SAFE_INTEGER, currentRole: 'admin', ownerType: 'personal', ownerId: 'friend-1',
    channels: [
      { id: 'channel-weekend', name: '房间C', capacity: MAX_VOICE_CHANNEL_MEMBERS, messageFrequencySeconds: 5, micQueueDurationSeconds: 60, privacy: '公开', password: '', members: [voiceMember(socialFriends[0], 'owner'), { id: 'player', name: '林小满', initials: '满', role: 'admin', micOn: true, muted: false }, voiceMember(socialFriends[2]), voiceMember(socialFriends[5])] },
      { id: 'channel-weekend-2', name: '房间D', capacity: MAX_VOICE_CHANNEL_MEMBERS, messageFrequencySeconds: 5, micQueueDurationSeconds: 60, privacy: '公开', password: '', members: [] },
    ],
  },
  {
    id: 'room-friends', name: '分组C', capacity: Number.MAX_SAFE_INTEGER, currentRole: 'member', ownerType: 'personal', ownerId: 'friend-2',
    channels: [
      { id: 'channel-friends', name: '房间E', capacity: MAX_VOICE_CHANNEL_MEMBERS, messageFrequencySeconds: 5, micQueueDurationSeconds: 60, privacy: '私密', password: '', members: [voiceMember(socialFriends[1], 'owner'), voiceMember(socialFriends[3], 'admin')] },
      { id: 'channel-friends-2', name: '房间F', capacity: MAX_VOICE_CHANNEL_MEMBERS, messageFrequencySeconds: 5, micQueueDurationSeconds: 60, privacy: '公开', password: '', members: [] },
    ],
  },
]

export const initialRoomMessages: SocialMessage[] = [
  { id: 'room-msg-1', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '20:06:00', kind: 'text', content: `我先去「${warmupRoomName}」调一下灵敏度，等大家准备好了再一起组队开黑。` },
  { id: 'room-msg-2', senderId: 'player', senderName: '林小满', initials: '满', time: '20:07:00', kind: 'text', content: '@晚风 好，等大家准备好就开始。' },
  { id: 'room-msg-3', senderId: 'friend-3', senderName: '北岸', initials: '北', time: '20:08:00', kind: 'text', content: '@林小满 收到，等我整理一下装备。' },
  { id: 'room-msg-long', senderId: 'friend-1', senderName: '晚风', initials: '风', time: '20:08:32', kind: 'text', content: '大家准备好了可以先说一声，等队友到齐后我们一起讨论一下路线和分工，今天先打几局热热身，再看看要不要挑战更高难度。' },
  { id: 'room-msg-ready', senderId: 'friend-2', senderName: '青柠汽水', initials: '柠', time: '20:08:40', kind: 'text', content: '我好啦！' },
  { id: 'room-msg-route', senderId: 'player', senderName: '林小满', initials: '满', time: '20:08:45', kind: 'text', content: '这次我们从左边的小路过去，先在桥头等一下。等北岸把视野补上，晚风和我就一起绕到后面，青柠留在原地接应。' },
  { id: 'room-msg-ok', senderId: 'friend-3', senderName: '北岸', initials: '北', time: '20:08:50', kind: 'text', content: '明白。' },
  { id: 'room-msg-gift-others', senderId: 'system', senderName: '系统', initials: '', time: '20:09:00', kind: 'text', content: '北岸 给 晚风 赠送了 能量补给 ×3', systemNotice: true },
  { id: 'room-msg-gift-received', senderId: 'system', senderName: '系统', initials: '', time: '20:09:00', kind: 'text', content: '晚风 给 你 赠送了 星光徽章 ×1', systemNotice: true },
  { id: 'room-msg-gift-sent', senderId: 'system', senderName: '系统', initials: '', time: '20:10:00', kind: 'text', content: '你 给 晚风 赠送了 热烈掌声 ×2', systemNotice: true },
]

export const initialRoomMessagesByRoom: Record<string, SocialMessage[]> = {
  'room-ranked': [
    { id: 'room-entry', senderId: 'system-2', senderName: '系统', initials: '', time: '20:05:00', kind: 'text', content: '北夷 进入房间', systemNotice: true },
    { id: 'room-entry-order', senderId: 'system', senderName: '系统', initials: '', time: '20:05:00', kind: 'text', content: '南蛮 通过接单 进入房间', systemNotice: true },
    { id: 'room-mention-demo', senderId: 'friend-2', senderName: '青柠汽水', initials: '柠', time: '20:05:01', kind: 'text', content: '@林小满 准备好了叫我一起。' },
    ...initialRoomMessages,
  ],
  'room-weekend': [{ id: 'weekend-msg-1', senderId: 'friend-3', senderName: '北岸', initials: '北', time: '19:58:00', kind: 'text', content: '先在这里等两位队友。' }],
  'room-friends': [{ id: 'friends-msg-1', senderId: 'friend-2', senderName: '青柠汽水', initials: '柠', time: '20:02:00', kind: 'text', content: '进来后去房间名称一二三四五六吧。' }],
}

export const initialVoiceInvitations: VoiceInvitation[] = [
  { id: 'invite-1', roomId: 'room-friends', roomName: '分组C', channelId: 'channel-friends', channelName: '房间E', inviter: '青柠汽水', inviterInitials: '柠', time: '刚刚' },
]

export type VoiceCallNotification = {
  id: string
  callerName: string
  callerInitials: string
  roomId: string
  channelId: string
  roomName: string
  channelName: string
}

export const initialVoiceCallNotifications: VoiceCallNotification[] = [
  { id: 'voice-call-001', callerName: '晚风', callerInitials: '风', roomId: 'room-ranked', channelId: 'channel-main', roomName: '分组名称一二三四五六', channelName: '房间名称一二三四五六' },
  { id: 'voice-call-002', callerName: '青柠汽水', callerInitials: '柠', roomId: 'room-ranked', channelId: 'channel-warmup', roomName: '分组名称一二三四五六', channelName: warmupRoomName },
  { id: 'voice-call-003', callerName: '北岸', callerInitials: '北', roomId: 'room-weekend', channelId: 'channel-weekend', roomName: '分组B', channelName: '房间C' },
]

export const initialSupportQueue = [
  { id: 'support-user-1', name: '青柠汽水', initials: '柠' },
  { id: 'support-user-2', name: '北岸', initials: '北' },
  { id: 'support-user-3', name: '小熊饼干', initials: '熊' },
]

export type FixedMessageFeed = 'system' | 'groups' | 'platform-support'
export const fixedMessageFeeds: { id: FixedMessageFeed; title: string; summary: string }[] = [
  { id: 'platform-support', title: '平台客服', summary: '您好，请问有什么可以帮助您？' },
  { id: 'system', title: '系统通知', summary: '服务规范、维护及账号消息' },
  { id: 'groups', title: '群通知', summary: '入群申请与处理结果' },
]
export const systemMessageNotifications = [
  { id: 'system-1', icon: 'shield', title: '账号登录提醒', summary: '您的账号已在当前 Windows 客户端登录。', time: '2026-10-29 14:00' },
  { id: 'system-2', icon: 'rules', title: '陪玩服务规范更新说明', summary: '服务评价与订单沟通规范将于本周更新，请留意平台公告。', time: '2026-10-27 16:30' },
  { id: 'system-3', icon: 'maintenance', title: '客户端维护时间调整', summary: '维护时段为 2026-10-28 23:30 至 2026-10-29 01:00。', time: '2026-10-27 12:00' },
] as const
export type GroupJoinRequest = { id: string; conversationId: string; groupName: string; applicantId: string; name: string; initials: string; reason: string; time: string; status: 'pending' | 'approved' | 'rejected' }
export const initialGroupJoinRequests: GroupJoinRequest[] = [
  { id: 'join-1', conversationId: 'group-squad', groupName: '周末五排小队', applicantId: 'friend-4', name: '一颗糖', initials: '糖', reason: '周末想和大家一起组队开黑。', time: '2026-10-29 14:20', status: 'pending' },
  { id: 'join-2', conversationId: 'group-squad', groupName: '周末五排小队', applicantId: 'friend-6', name: '阿澈', initials: '澈', reason: '朋友推荐，希望加入小队。', time: '2026-10-29 13:45', status: 'pending' },
]
