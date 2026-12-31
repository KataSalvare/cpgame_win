import type { UserTag } from './userTags'
import type { Companion, Service } from './mockData'
import cafeLifePhoto from '../assets/profile-life-photo-cafe.svg'
import windowLifePhoto from '../assets/profile-life-photo-window.svg'
import cityLifePhoto from '../assets/profile-life-photo-city.svg'

export type OrderStatus = '待支付' | '待接单' | '待服务' | '服务中' | '已暂停' | '待用户确认' | '已完成' | '已取消'

export type WalletTransaction = {
  id: string
  title: string
  type: string
  date: string
  amount: number
  relatedOrderId?: string
  settlementAmount?: number
}

export type PendingBeanSettlementEntry = {
  id: string
  orderId: string
  type: '服务订单' | '礼物赠送' | '考试订单'
  amount: number
  createdAt: string
  expectedSettlementAt: string
}

export type BeanWithdrawalRecord = {
  applicationNo: string
  amount: number
  time: string
  status: '待审核' | '成功' | '驳回'
  account: string
  rejectionReason?: string
}

export const mockBeanWithdrawalRecords: readonly BeanWithdrawalRecord[] = [
  { applicationNo: 'WD202610300001', amount: 1200, time: '2026-10-30 14:30', status: '待审核', account: '支付宝 · wan****' },
  { applicationNo: 'WD202610250002', amount: 2500, time: '2026-10-25 10:20', status: '成功', account: '银行卡 · 招商银行 **** 3628' },
  { applicationNo: 'WD202610200003', amount: 800, time: '2026-10-20 16:45', status: '驳回', account: '支付宝 · wan****', rejectionReason: '账户信息有误' },
]

export type OrderTimeSegment = {
  id: string
  startAt: string | null
  endAt: string | null
  companionName?: string
  companionId?: string
  category?: '免单' | '提前结束' | '售后'
  amount?: number | null
}

export type OrderReview = Record<'companion' | 'club', { rating: number; content: string; images: { id: string; url: string }[]; submitted: boolean; deleted?: boolean }> & {
  clubRatings?: { attitude: number; experience: number; efficiency: number }
  anonymous?: boolean
}

export type ClientOrder = {
  id: string
  companionId: string
  companionName: string
  companionInitials: string
  serviceName: string
  levelName: string
  serviceItemName?: string
  gameName: string
  duration: number
  durationUnit: '小时' | '局'
  amount: number
  unitPrice: number
  tipAmount?: number
  discountAmount?: number
  paymentSource?: 'wallet' | 'premium-card'
  premiumCardId?: string
  remark: string
  status: OrderStatus
  isTransferred?: boolean
  review?: OrderReview
  earlyEndPending?: boolean
  earlyEndCompletedQuantity?: number
  earlyEndRefundAmount?: number
  createdAt: string
  servedDurationMinutes?: number
  serviceSegments: OrderTimeSegment[]
  afterSalesSegments: OrderTimeSegment[]
}

export type PlayerProfile = {
  initials: string
  nickname: string
  userId: string
  gender: string
  birthday: string
  realNameVerified: boolean
  signature: string
  tags: UserTag[]
  lifePhotoDataUrls: string[]
  friends: number
  following: number
  followers: number
  avatarDataUrl?: string
}

export const playerProfile: PlayerProfile = {
  initials: '晚风',
  nickname: '晚风玩家',
  userId: 'P-102860',
  gender: '女',
  birthday: '2000-08-12',
  realNameVerified: true,
  signature: '热爱战术竞技，也喜欢轻松组队。',
  tags: ['战术大师', '甜心搭档'],
  lifePhotoDataUrls: [cafeLifePhoto, windowLifePhoto, cityLifePhoto],
  friends: 28,
  following: 136,
  followers: 284,
}

export const initialDiamondBalance = 260
export const initialBeanBalance = 12800
export const initialPendingBeanSettlementBalance = 3000

export const walletEntries = {
  diamonds: [
    { id: 'diamond-001', title: '购买', type: '购买', date: '2026-10-22 20:16', amount: -160, relatedOrderId: 'GC-20261022-0182' },
    { id: 'diamond-002', title: '服务订单', type: '服务订单', date: '2026-10-21 12:30', amount: 200 },
    { id: 'diamond-003', title: '购买尊享卡', type: '购买尊享卡', date: '2026-10-19 22:05', amount: -240 },
  ],
  beans: [
    { id: 'bean-001', title: '订单分账', type: '订单分账', date: '2026-10-23 09:10', amount: 90, settlementAmount: 100, relatedOrderId: 'GC-20261023-0032' },
    { id: 'bean-002', title: '礼物分账', type: '礼物分账', date: '2026-10-22 18:44', amount: -300 },
    { id: 'bean-003', title: '人工冻结', type: '人工冻结', date: '2026-10-20 14:12', amount: 500 },
  ],
  pendingBeans: [
    { id: 'pending-bean-001', orderId: 'GC-20261023-0031', type: '服务订单', amount: 1800, createdAt: '2026-10-23 09:10', expectedSettlementAt: '2026-11-10 09:10' },
    { id: 'pending-bean-002', orderId: 'GF-20261022-0018', type: '礼物赠送', amount: 800, createdAt: '2026-10-22 18:44', expectedSettlementAt: '2026-11-11 18:44' },
    { id: 'pending-bean-003', orderId: 'EX-20261020-0006', type: '考试订单', amount: 400, createdAt: '2026-10-20 14:12', expectedSettlementAt: '2026-11-12 14:12' },
  ] satisfies PendingBeanSettlementEntry[],
}

export const initialOrders: ClientOrder[] = [
  { id: 'GC-20261030-0002', companionId: 'companion-001', companionName: '林间晚风', companionInitials: '晚风', serviceItemName: '组队开黑', serviceName: '默契排位', levelName: '进阶场', gameName: '无畏契约', duration: 2, durationUnit: '局', unitPrice: 160, amount: 320, paymentSource: 'wallet', remark: '', status: '已暂停', isTransferred: true, createdAt: '2026-10-30 10:20', serviceSegments: [{ id: 'transfer-1', companionName: '折光', companionId: 'companion-006', startAt: '2026-10-30 10:30', endAt: '2026-10-30 11:00' }, { id: 'transfer-2', companionName: '林间晚风', companionId: 'companion-001', startAt: '2026-10-30 11:05', endAt: '2026-10-30 11:35' }], afterSalesSegments: [] },
  { id: 'GC-20261018-0051', companionId: 'companion-006', companionName: '折光', companionInitials: '折光', serviceItemName: '组队开黑', serviceName: '战术陪练', levelName: '标准场', gameName: '无畏契约', duration: 1, durationUnit: '小时', unitPrice: 190, amount: 190, tipAmount: 0, discountAmount: 0, paymentSource: 'wallet', remark: '', status: '已完成', createdAt: '2026-10-18 17:32', serviceSegments: [{ id: 'service-1', startAt: '2026-10-18 17:45', endAt: '2026-10-18 18:15' }, { id: 'service-2', startAt: '2026-10-18 18:20', endAt: '2026-10-18 18:50' }], afterSalesSegments: [{ id: 'GC-20261018-0051-waiver', startAt: null, endAt: '2026-10-18 18:02', category: '免单' }, { id: 'GC-20261018-0051-early-end', startAt: null, endAt: '2026-10-18 18:28', category: '提前结束' }, { id: 'GC-20261018-0051-after-sales', startAt: null, endAt: '2026-10-19 09:15', category: '售后' }] },
  { id: 'GC-20261029-0001', companionId: 'companion-002', companionName: '超速电竞-魔王PRO-北纬三十度六十分', companionInitials: '北纬', serviceItemName: '组队开黑', serviceName: '团队上分', levelName: '团队场', gameName: '无畏契约', duration: 1, durationUnit: '小时', unitPrice: 140, amount: 140, tipAmount: 0, discountAmount: 0, paymentSource: 'wallet', remark: '', status: '待支付', createdAt: '2026-10-29 10:20', serviceSegments: [{ id: 'service-1', startAt: null, endAt: null }], afterSalesSegments: [] },
  { id: 'GC-20261022-0182', companionId: 'companion-001', companionName: '林间晚风', companionInitials: '晚风', serviceItemName: '组队开黑', serviceName: '默契排位', levelName: '进阶场', gameName: '无畏契约', duration: 2, durationUnit: '小时', unitPrice: 160, amount: 324, tipAmount: 20, discountAmount: 16, paymentSource: 'premium-card', premiumCardId: 'premium-001-a', remark: '', status: '待接单', createdAt: '2026-10-22 20:16', servedDurationMinutes: 0, earlyEndRefundAmount: 50, serviceSegments: [{ id: 'service-1', startAt: null, endAt: null }], afterSalesSegments: [] },
  { id: 'GC-20261021-0127', companionId: 'companion-002', companionName: '超速电竞-魔王PRO-北纬三十度六十分', companionInitials: '北纬', serviceItemName: '组队开黑', serviceName: '团队上分', levelName: '团队场', gameName: '无畏契约', duration: 1, durationUnit: '小时', unitPrice: 140, amount: 140, tipAmount: 0, discountAmount: 0, paymentSource: 'wallet', remark: '', status: '待服务', createdAt: '2026-10-21 19:25', servedDurationMinutes: 0, earlyEndRefundAmount: 50, serviceSegments: [{ id: 'service-1', startAt: null, endAt: null }], afterSalesSegments: [] },
  { id: 'GC-20261020-0084', companionId: 'companion-004', companionName: '莓莓汽水', companionInitials: '莓莓', serviceItemName: '组队开黑', serviceName: '轻松娱乐', levelName: '娱乐局', gameName: '英雄联盟', duration: 2, durationUnit: '小时', unitPrice: 130, amount: 260, tipAmount: 0, discountAmount: 0, paymentSource: 'wallet', remark: '', status: '服务中', createdAt: '2026-10-20 21:08', servedDurationMinutes: 45, earlyEndRefundAmount: 50, serviceSegments: [{ id: 'service-1', startAt: '2026-10-20 21:20', endAt: null }], afterSalesSegments: [] },
  { id: 'GC-20261019-0038', companionId: 'companion-001', companionName: '林间晚风', companionInitials: '晚风', serviceItemName: '组队开黑', serviceName: '默契排位', levelName: '进阶场', gameName: '无畏契约', duration: 2, durationUnit: '局', unitPrice: 160, amount: 320, tipAmount: 0, discountAmount: 0, paymentSource: 'wallet', remark: '', status: '已暂停', createdAt: '2026-10-19 19:10', servedDurationMinutes: 45, earlyEndRefundAmount: 50, serviceSegments: [{ id: 'service-1', startAt: '2026-10-19 19:20', endAt: '2026-10-19 20:05' }], afterSalesSegments: [] },
  { id: 'GC-20261017-0046', companionId: 'companion-005', companionName: '小满', companionInitials: '小满', serviceItemName: '组队开黑', serviceName: '默契排位', levelName: '进阶场', gameName: '无畏契约', duration: 2, durationUnit: '小时', unitPrice: 150, amount: 300, tipAmount: 0, discountAmount: 0, paymentSource: 'wallet', remark: '', status: '服务中', earlyEndPending: true, createdAt: '2026-10-17 20:10', servedDurationMinutes: 65, earlyEndRefundAmount: 50, serviceSegments: [{ id: 'service-1', startAt: '2026-10-17 20:15', endAt: null }], afterSalesSegments: [] },
  { id: 'GC-20261017-0045', companionId: 'companion-001', companionName: '林间晚风', companionInitials: '晚风', serviceItemName: '组队开黑', serviceName: '默契排位', levelName: '进阶场', gameName: '无畏契约', duration: 2, durationUnit: '小时', unitPrice: 160, amount: 320, tipAmount: 0, discountAmount: 0, paymentSource: 'wallet', remark: '', status: '待用户确认', createdAt: '2026-10-17 18:30', servedDurationMinutes: 120, serviceSegments: [{ id: 'service-1', startAt: '2026-10-17 18:35', endAt: '2026-10-17 20:35' }], afterSalesSegments: [] },
  { id: 'GC-20261016-0029', companionId: 'companion-003', companionName: '云端指挥官', companionInitials: '云端', serviceItemName: '组队开黑', serviceName: '基础教学', levelName: '入门场', gameName: '绝地求生', duration: 1, durationUnit: '小时', unitPrice: 120, amount: 120, tipAmount: 0, discountAmount: 0, paymentSource: 'wallet', remark: '', status: '已取消', createdAt: '2026-10-16 13:40', serviceSegments: [{ id: 'service-1', startAt: '2026-10-16 14:00', endAt: '2026-10-16 14:30' }], afterSalesSegments: [{ id: 'after-sales-1', startAt: '2026-10-16 15:10', endAt: '2026-10-17 09:25' }] },
]

export const makeClientOrder = (service: Service, companion: Companion, gameName: string, duration: number, amount: number, remark: string, additionalCompanions: Companion[] = [], tipAmount = 0, paymentSource: ClientOrder['paymentSource'] = 'wallet', premiumCardId?: string, discountAmount = 0): ClientOrder => ({
  id: `GC-${Date.now()}`,
  companionId: companion.id,
  companionName: [companion, ...additionalCompanions.filter((item) => item.id !== companion.id)].map((item) => item.name).join('、'),
  companionInitials: companion.initials,
  serviceName: service.playName,
  levelName: service.levelName,
  serviceItemName: service.serviceItemName,
  gameName,
  duration,
  durationUnit: service.unit,
  amount,
  unitPrice: service.price,
  tipAmount,
  discountAmount,
  paymentSource,
  premiumCardId,
  remark,
  status: '待接单',
  createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
  servedDurationMinutes: 0,
  earlyEndRefundAmount: 50,
  serviceSegments: [{ id: 'service-1', startAt: null, endAt: null }],
  afterSalesSegments: [],
})
