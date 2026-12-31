import overview from '../assets/club-pricing/overview.webp'
import example from '../assets/club-pricing/example.webp'
import delta from '../assets/club-pricing/delta-force.webp'
import league from '../assets/club-pricing/lol.webp'
import valorant from '../assets/club-pricing/valorant.webp'
import honor from '../assets/club-pricing/honor.webp'
import pubg from '../assets/club-pricing/pubg.webp'
import naraka from '../assets/club-pricing/naraka.webp'
import { games } from './mockData'

type PricingBlock =
  | { type: 'heading' | 'paragraph'; text: string }
  | { type: 'image'; src: string; alt: string }
  | { type: 'list'; items: string[] }

export type PricingSection = { id: string; label: string; icon?: string; blocks: PricingBlock[] }

function gameSection(id: string, src: string, description: string, notes: string[]): PricingSection {
  const game = games.find(item => item.id === id)!
  return {
    id, label: game.name, icon: game.icon,
    blocks: [
      { type: 'paragraph', text: description },
      { type: 'image', src, alt: game.name + '玩法与参考单价' },
      { type: 'heading', text: '组队前请确认' },
      { type: 'list', items: notes },
      { type: 'paragraph', text: '以上为单人参考价，实际费用以订单确认页为准。' },
    ],
  }
}

// 模拟后台下发的分类顺序和富文本，仅供演示，不参与下单计价。
export const clubPricingSections: PricingSection[] = [
  {
    id: 'overview', label: '价格说明',
    blocks: [
      { type: 'paragraph', text: '以下为每位陪玩的起步价。不同玩法和陪玩等级对应不同单价，实际费用以订单确认页为准。' },
      { type: 'image', src: overview, alt: '热门游戏每小时参考价' },
      { type: 'heading', text: '计费方式' },
      { type: 'paragraph', text: '按小时计费时，单价乘以预约时长。按局计费时，单价乘以预约局数。' },
      { type: 'image', src: example, alt: '按小时和按局计费示例' },
      { type: 'heading', text: '下单须知' },
      { type: 'list', items: ['组队前请确认游戏区服、玩法和开黑时间。', '需要多人组队或有其他需求，可在接待大厅联系接待。'] },
    ],
  },
  gameSection('delta-force', delta, '烽火地带可选搜集物资、跑图撤离或地图教学，全面战场支持小队协作。', [
    '请说明是端游还是手游，以及想玩的模式和地图。', '如需地图教学，可以提前约定练习路线和目标物资。',
  ]),
  gameSection('lol', league, '可选极地大乱斗、召唤师峡谷双排或对线教学。想练新英雄，也可以约同位置陪玩一起复盘。', [
    '请提供所在大区、当前段位和常用位置。', '想练下路配合时，请提前沟通射手和辅助的英雄选择。',
  ]),
  gameSection('valorant', valorant, '休闲匹配适合熟悉地图，竞技双排侧重道具配合，枪法教学可单独练习预瞄和急停。', [
    '请说明服务器、当前段位和常用特工。', '预约教学时，可指定练习地图和点位。',
  ]),
  gameSection('honor', honor, '可选娱乐匹配、排位双排或英雄教学，按常玩分路和英雄搭配队友。', [
    '请确认微信区或 QQ 区，以及当前段位。', '需要野辅联动或射辅配合时，请说明自己的分路。',
  ]),
  gameSection('pubg', pubg, '经典模式可选城区对枪或野外发育，竞技模式侧重队伍转移和战术配合。', [
    '请确认第一人称或第三人称视角，以及组队人数。', '如有偏好的地图和落点，请在匹配前沟通。',
  ]),
  gameSection('naraka', naraka, '可选快速匹配、天选之人双排或振刀教学，也可以在训练场一起拆解连招。', [
    '请说明游戏平台、段位和常用英雄。', '预约教学时，请提前选好想练习的武器和招式。',
  ]),
]
