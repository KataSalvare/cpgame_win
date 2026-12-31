export type PersonalVisitRecord = {
  id: string
  userId?: string
  name: string
  initials: string
  detail: string
  time: string
}

export type ReceivedGiftRecord = {
  id: string
  sender: string
  initials: string
  giftName: string
  giftInitials: string
  count: number
  game: string
  time: string
}

export const profileFootprints: PersonalVisitRecord[] = [
  { id: 'footprint-01', name: '林间晚风', initials: '晚风', detail: '陪玩主页 · 无畏契约', time: '今天 20:16' },
  { id: 'footprint-02', name: '莓莓汽水', initials: '莓莓', detail: '陪玩主页 · 英雄联盟', time: '今天 18:42' },
  { id: 'footprint-03', name: '松果同学', initials: '松果', detail: '玩家主页', time: '昨天 22:08' },
  { id: 'footprint-04', name: '折光', initials: '折光', detail: '陪玩主页 · 无畏契约', time: '昨天 19:35' },
  { id: 'footprint-05', name: '超速电竞-魔王PRO-北纬三十度六十分', initials: '北纬', detail: '陪玩主页 · 和平精英', time: '昨天 17:42' },
  { id: 'footprint-06', name: '云端指挥官', initials: '云端', detail: '陪玩主页 · 绝地求生', time: '10月27日 21:16' },
  { id: 'footprint-07', name: '晚睡选手', initials: '晚睡', detail: '陪玩主页 · 英雄联盟', time: '10月27日 19:08' },
  { id: 'footprint-08', name: '汽水不加冰', initials: '汽水', detail: '陪玩主页 · 和平精英', time: '10月26日 16:34' },
]

export const profileVisitors: PersonalVisitRecord[] = [
  { id: 'visitor-01', userId: 'P-102862', name: '青柠汽水', initials: '柠', detail: '玩家主页', time: '今天 21:02' },
  { id: 'visitor-02', name: '云端指挥官', initials: '云端', detail: '陪玩主页', time: '今天 17:26' },
  { id: 'visitor-03', name: '北岸', initials: '北', detail: '玩家主页', time: '昨天 23:14' },
]

export const profileRoomVisits: PersonalVisitRecord[] = [
  { id: 'room-visit-01', name: '房间名称一二三四五六', initials: '房', detail: '北境战术俱乐部', time: '今天 20:40' },
  { id: 'room-visit-02', name: '房间C', initials: '房', detail: '林间晚风', time: '昨天 21:18' },
  { id: 'room-visit-03', name: '房间E', initials: '房', detail: '青柠汽水', time: '昨天 16:50' },
]

export const receivedGiftRecords: ReceivedGiftRecord[] = [
  { id: 'received-gift-01', sender: '青柠汽水', initials: '柠', giftName: '星光徽章', giftInitials: '星', count: 3, game: '无畏契约', time: '今天 20:05' },
  { id: 'received-gift-02', sender: '北岸', initials: '北', giftName: '热烈掌声', giftInitials: '掌', count: 1, game: '英雄联盟', time: '昨天 22:12' },
  { id: 'received-gift-03', sender: '一颗小行星', initials: '星', giftName: '能量补给', giftInitials: '能', count: 2, game: '绝地求生', time: '10月25日 19:46' },
]

export const personalGiftInventory = [
  { id: 'gift-01', name: '星光徽章', count: 3 },
  { id: 'gift-02', name: '热烈掌声', count: 1 },
  { id: 'gift-03', name: '能量补给', count: 2 },
  { id: 'gift-04', name: '默契搭档', count: 0 },
  { id: 'gift-05', name: '胜利烟花', count: 0 },
  { id: 'gift-06', name: '星河守护', count: 0 },
  { id: 'gift-07', name: '幸运之星', count: 2 },
  { id: 'gift-08', name: '热爱满分', count: 1 },
  { id: 'gift-09', name: '快乐加油', count: 0 },
  { id: 'gift-10', name: '甜蜜时刻', count: 4 },
  { id: 'gift-11', name: '小熊抱抱', count: 0 },
  { id: 'gift-12', name: '闪耀王冠', count: 1 },
  { id: 'gift-13', name: '心动玫瑰', count: 3 },
  { id: 'gift-14', name: '元气汽水', count: 0 },
  { id: 'gift-15', name: '游戏搭子', count: 1 },
  { id: 'gift-16', name: '胜利奖杯', count: 0 },
  { id: 'gift-17', name: '梦幻星球', count: 2 },
  { id: 'gift-18', name: '缤纷礼盒', count: 0 },
]
