import { getMockUserId } from '../data/userId'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { clubPricingSections } from '../data/clubPricingMockData'
import type { Companion } from '../data/mockData'
import { companions } from '../data/mockData'

const provinceByCity: Record<string, string> = {
  广州: '广东',
  杭州: '浙江',
  成都: '四川',
  南京: '江苏',
  苏州: '江苏',
  武汉: '湖北',
}

export type CompanionSort = 'recommended' | 'price-asc' | 'price-desc' | 'orders-asc' | 'orders-desc' | 'rating-desc' | 'rating-asc'

const defaults = {
  gameId: 'all', onlineStatus: '全部在线状态', status: '全部接单状态', gender: '全部性别',
  region: '全部地区', age: '全部年龄', searchQuery: '', sort: 'recommended' as CompanionSort,
}

// Opening a drawer can remount the prototype under a different preview path.
let directorySnapshot: { clubId: string; filters: typeof defaults; scrollTop: number } | undefined

let pricingSnapshot: { clubId: string; selected: string } | undefined

export function useClubPricing(clubId: string) {
  const [selected, onSelect] = useState(() => pricingSnapshot?.clubId === clubId ? pricingSnapshot.selected : clubPricingSections[0].id)
  useLayoutEffect(() => {
    pricingSnapshot = { clubId, selected }
  }, [clubId, selected])
  const current = clubPricingSections.find(section => section.id === selected) ?? clubPricingSections[0]
  return { sections: clubPricingSections, current, onSelect }
}

export function useClubDirectoryScroll(clubId: string, visible: boolean) {
  const directoryRef = useRef<HTMLDivElement>(null)
  const bannerRef = useRef<HTMLDivElement>(null)
  const [pinned, setPinned] = useState(false)
  useLayoutEffect(() => {
    const root = directoryRef.current
    const banner = bannerRef.current
    if (!visible || !root || !banner) return
    const pinAt = banner.offsetHeight
    if (directorySnapshot?.clubId === clubId) root.scrollTop = directorySnapshot.scrollTop
    const updateScroll = () => {
      if (root.hidden) return
      const { scrollTop } = root
      if (directorySnapshot?.clubId === clubId) directorySnapshot.scrollTop = scrollTop
      setPinned(scrollTop >= pinAt)
    }
    updateScroll()
    root.addEventListener('scroll', updateScroll, { passive: true })
    return () => root.removeEventListener('scroll', updateScroll)
  }, [clubId, visible])
  useLayoutEffect(() => () => {
    const params = new URLSearchParams(window.location.hash.slice(1))
    if (params.get('page') !== 'club-detail' || params.get('club') !== clubId) {
      directorySnapshot = undefined
      pricingSnapshot = undefined
    }
  }, [clubId])
  return { directoryRef, bannerRef, filtersPinned: visible && pinned }
}

export function useCompanionDirectoryLogic(clubId?: string, companionSource: Companion[] = companions) {
  const [filters, setFilters] = useState(() => clubId && directorySnapshot?.clubId === clubId ? directorySnapshot.filters : defaults)
  const { gameId, onlineStatus, status, gender, region, age, searchQuery, sort } = filters
  const setter = <K extends keyof typeof defaults>(key: K) => (value: typeof defaults[K]) =>
    setFilters(current => ({ ...current, [key]: value }))
  useLayoutEffect(() => {
    if (!clubId) return
    const scrollTop = directorySnapshot?.clubId === clubId ? directorySnapshot.scrollTop : 0
    directorySnapshot = { clubId, filters, scrollTop }
  }, [clubId, filters])
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase()

  const visibleCompanions = useMemo(() => {
    const filtered = companionSource.filter((person) => {
      if (clubId && person.clubId !== clubId) return false
      if (normalizedQuery && ![person.name, person.id, person.id.replace(/^companion-/, 'P-'), getMockUserId(person.id)]
        .some(value => value.toLocaleLowerCase().includes(normalizedQuery))) return false
      if (gameId !== 'all' && !person.gameIds.includes(gameId)) return false
      if (onlineStatus !== '全部在线状态' && person.onlineStatus !== onlineStatus) return false
      if (status !== '全部接单状态' && person.status !== status) return false
      if (gender !== '全部性别' && person.gender !== gender) return false
      if (region !== '全部地区' && (provinceByCity[person.region] ?? person.region) !== region) return false
      if (age !== '全部年龄' && !matchesAge(person.age, age)) return false
      return true
    })

    const priceFor = (person: Companion) => 80 + Number(person.id.slice(-1)) * 10
    return filtered.sort((a, b) => {
      if (sort === 'rating-asc') return a.rating - b.rating
      if (sort === 'rating-desc') return b.rating - a.rating
      if (sort === 'price-asc') return priceFor(a) - priceFor(b)
      if (sort === 'price-desc') return priceFor(b) - priceFor(a)
      if (sort === 'orders-asc') return a.orderCount - b.orderCount
      if (sort === 'orders-desc') return b.orderCount - a.orderCount
      return b.rating - a.rating
    })
  }, [clubId, companionSource, gameId, onlineStatus, status, gender, region, age, sort, normalizedQuery])

  return {
    ...filters, visibleCompanions, resetFilters: () => setFilters(defaults),
    setGameId: setter('gameId'), setOnlineStatus: setter('onlineStatus'), setStatus: setter('status'),
    setGender: setter('gender'), setRegion: setter('region'), setAge: setter('age'),
    setSearchQuery: setter('searchQuery'), setSort: setter('sort'),
  }
}

export const useClubDetailLogic = useCompanionDirectoryLogic

function matchesAge(value: number, option: string) {
  if (option === '18-25岁') return value >= 18 && value <= 25
  if (option === '26-30岁') return value >= 26 && value <= 30
  if (option === '31-35岁') return value >= 31 && value <= 35
  if (option === '36-40岁') return value >= 36 && value <= 40
  if (option === '40岁以上') return value >= 40
  return true
}
