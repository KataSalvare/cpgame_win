import { BatteryCharging, HandHeart, Orbit, Sparkles, Star, UsersRound } from 'lucide-react'
import { MenuIcon } from '../../components/MenuIcon'
import { personalGiftInventory } from '../../data/personalCenterMockData'
import { EmptyPanel } from './EmptyPanel'

const personalGiftIcons = [Star, HandHeart, BatteryCharging, UsersRound, Sparkles, Orbit]

const personalGiftArtwork = ['🌟', '👏', '⚡', '🤝', '🎆', '🌌', '⭐', '💖', '🎉', '🍬', '🧸', '👑', '🌹', '🥤', '🎮', '🏆', '🪐', '🎁']

export function GiftsPage() {
  return <section className="personal-module">
    {personalGiftInventory.length ? <div className="personal-gift-list">{personalGiftInventory.map((gift, index) => {
      const GiftIcon = personalGiftIcons[index % personalGiftIcons.length]
      return <article className={`personal-gift-tile${gift.count === 0 ? ' is-unlit' : ''}`} key={gift.id} aria-label={`${gift.name}，收到 ${gift.count} 个`}>
        <span className="personal-gift-tile__icon"><GiftIcon size={23} strokeWidth={1.8} aria-hidden="true" /><span className="personal-gift-tile__art" aria-hidden="true">{personalGiftArtwork[index % personalGiftArtwork.length]}</span></span>
        <strong>{gift.name}</strong>
        <small>{gift.count > 0 ? `×${gift.count}` : '未点亮'}</small>
      </article>
    })}</div> : <EmptyPanel icon={<MenuIcon name="gift" size={22} />} title="还没有收到礼物" />}
  </section>
}
