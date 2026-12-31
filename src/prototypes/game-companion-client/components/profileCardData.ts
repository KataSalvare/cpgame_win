import { getCompanionUserTags, type UserTag } from '../data/userTags'
import type { Companion, VoiceMessage } from '../data/mockData'
import { clubs } from '../data/mockData'
import cafeLifePhoto from '../assets/generated/user-life.webp'
import windowLifePhoto from '../assets/generated/personal-life.webp'
import cityLifePhoto from '../assets/generated/companion-portrait-03.webp'
import portraitLifePhoto from '../assets/generated/user-avatar.webp'

export type ProfileCardData = {
  name: string
  initials: string
  status: string
  gender: string
  age: number
  userId: string
  rating: number
  club?: { id: string; name: string; initials: string }
  realNameVerified?: boolean
  friendCount?: number
  followingCount?: number
  followerCount?: number
  tags: UserTag[]
  intro: string
  voiceMessage?: VoiceMessage
  lifePhotos?: string[]
}

export function companionToProfileCard(companion: Companion): ProfileCardData {
  const club = clubs.find((item) => item.id === companion.clubId)
  const socialCounts: Record<string, [number, number, number]> = {
    'companion-001': [28, 136, 284],
    'companion-002': [42, 98, 516],
    'companion-003': [36, 117, 402],
    'companion-004': [51, 163, 738],
    'companion-005': [24, 87, 291],
    'companion-006': [63, 205, 906],
    'companion-007': [38, 142, 480],
    'companion-008': [47, 176, 633],
    'companion-009': [32, 109, 357],
  }
  const [friendCount, followingCount, followerCount] = socialCounts[companion.id] ?? [0, 0, 0]
  return {
    name: companion.name,
    initials: companion.initials,
    status: companion.status,
    gender: companion.gender,
    age: companion.age,
    userId: companion.id.replace('companion-', 'P-'),
    rating: companion.rating,
    club: club ? { id: club.id, name: club.name, initials: club.initials } : undefined,
    realNameVerified: companion.realNameVerified,
    friendCount,
    followingCount,
    followerCount,
    tags: getCompanionUserTags(companion.id),
    intro: companion.intro,
    voiceMessage: companion.voiceMessage,
    lifePhotos: [cafeLifePhoto, windowLifePhoto, cityLifePhoto, portraitLifePhoto],
  }
}
