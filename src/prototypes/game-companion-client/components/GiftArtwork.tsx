import { BatteryCharging, Gift, HandHeart, Orbit, Sparkles, Star, UsersRound, type LucideIcon } from 'lucide-react'

const artwork: Record<string, { icon: LucideIcon; emoji: string }> = {
  'gift-01': { icon: Star, emoji: '🌟' },
  'gift-02': { icon: HandHeart, emoji: '👏' },
  'gift-03': { icon: BatteryCharging, emoji: '⚡' },
  'gift-04': { icon: UsersRound, emoji: '🤝' },
  'gift-05': { icon: Sparkles, emoji: '🎆' },
  'gift-06': { icon: Orbit, emoji: '🌌' },
}

export function GiftArtwork({ giftId, size }: { giftId: string; size: number }) {
  const { icon: Icon, emoji } = artwork[giftId] ?? { icon: Gift, emoji: '🎁' }
  return <span className="gift-artwork" aria-hidden="true">
    <Icon size={size} strokeWidth={1.5} />
    <span className="gift-artwork__color">{emoji}</span>
  </span>
}
