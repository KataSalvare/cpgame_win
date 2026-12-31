import tactics from '../assets/user-tags/tactics.webp'
import dragon from '../assets/user-tags/dragon.webp'
import sword from '../assets/user-tags/sword.webp'
import heart from '../assets/user-tags/heart.webp'
import music from '../assets/user-tags/music.webp'
import crown from '../assets/user-tags/crown.webp'

export const userTagImages = {
  战术大师: tactics,
  巅峰枪神: dragon,
  剑破长空: sword,
  甜心搭档: heart,
  天籁之音: music,
  王牌指挥: crown,
}

export type UserTag = keyof typeof userTagImages
export const maxUserTags = 3

// 主页展示用户自选的称号，与陪玩列表展示的支持游戏分开配置。
const companionTags: Record<string, UserTag[]> = {
  'companion-001': ['王牌指挥', '甜心搭档', '天籁之音'],
  'companion-002': ['战术大师', '巅峰枪神', '剑破长空'],
  'companion-003': ['王牌指挥', '战术大师'],
  'companion-004': ['甜心搭档', '天籁之音'],
  'companion-005': ['天籁之音'],
  'companion-006': ['巅峰枪神', '王牌指挥'],
  'companion-007': ['甜心搭档'],
  'companion-008': ['剑破长空', '甜心搭档'],
  'companion-009': ['战术大师', '王牌指挥'],
  'club-north-101': ['剑破长空', '战术大师'],
  'club-north-102': ['天籁之音'],
  'club-north-103': ['巅峰枪神'],
  'club-north-104': ['战术大师'],
  'club-north-105': ['甜心搭档', '剑破长空'],
  'club-north-106': ['王牌指挥'],
  'talent-page-101': ['甜心搭档', '天籁之音'],
  'talent-page-102': ['王牌指挥', '剑破长空'],
  'talent-page-103': ['甜心搭档'],
  'talent-page-104': ['战术大师', '王牌指挥'],
}

export function getCompanionUserTags(id?: string): UserTag[] {
  return id ? companionTags[id] ?? [] : []
}
