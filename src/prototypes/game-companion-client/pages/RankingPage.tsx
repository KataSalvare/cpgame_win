import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { CircleHelp, RefreshCw } from 'lucide-react'
import { CategoryTabs } from '@/themes/grayscale-prototype/components/CategoryTabs'
import { NoticeDialog } from '@/themes/grayscale-prototype/components/NoticeDialog'
import { AvatarMark } from '../components/AvatarMark'
import { GameFilter } from '../components/GameFilter'
import { UserNameWithLevel } from '../components/UserNameWithLevel'
import { games } from '../data/mockData'
import type { PlayerProfile } from '../data/accountMockData'
import './ranking.css'

const boards = [
  { name: '神豪榜', metric: '神豪值', rules: ['本榜单由用户当日消费获得的神豪值进行排名。', '本榜单由用户自然周内消费获得的神豪值进行排名。'] },
  { name: '魅力榜', metric: '魅力值', rules: ['本榜单由用户当日收到礼物折算的魅力值进行排名。', '本榜单由用户自然周内收到礼物折算的魅力值进行排名。'] },
  { name: '流水榜', metric: '流水值', rules: ['本榜单由陪玩当日完成订单的实付金豆金额进行排名。', '本榜单由陪玩自然周内完成订单的实付金豆金额进行排名。'] },
  { name: '接单榜', metric: '接单量', rules: ['本榜单由陪玩当日完成订单的总接单数进行排名。', '本榜单由陪玩自然周内完成订单的总接单数进行排名。'] },
] as const
const names = ['林间晚风', '满天星', '北辰', '柠檬', '小鹿', '星河', '山月', '阿泽', '可乐', '小鱼', '青禾', '云朵', '一一', '南风', '小七', '橘子', '阿初', '安然', '小满', '白茶']
const avatarInitials = (name: string) => name === '林间晚风' ? '晚风' : name
const rankingIdentity = (name: string) => name === '林间晚风' ? 'companion-001' : `ranking-${name}`
const formatRankingNumber = (value: number) => value > 1000 ? `${(value / 1000).toFixed(1)}K` : String(value)
type Props = { profile: PlayerProfile; pageState: 'normal' | 'loading' | 'empty' | 'error'; onRetry: () => void; onOpenUser: (name: string) => void }

export function RankingPage({ profile, pageState, onRetry, onOpenUser }: Props) {
  const [refreshing, setRefreshing] = useState(false)
  useEffect(() => {
    if (!refreshing) return
    const timer = window.setTimeout(() => setRefreshing(false), 700)
    return () => window.clearTimeout(timer)
  }, [refreshing])
  const [board, setBoard] = useState(0)
  const [period, setPeriod] = useState<'日榜' | '周榜'>('日榜')
  const [game, setGame] = useState('all')
  const [rulesRoot, setRulesRoot] = useState<Element | null>(null)
  const gameIndex = Math.max(0, games.findIndex(item => item.id === game))
  const offset = board * 3 + gameIndex + (period === '周榜' ? 4 : 0)
  const values = names.map((_, index) => board === 3 ? 240 - index * 9 + offset : (24000 - index * 830 + offset * 137) * (period === '周榜' ? 4 : 1))
  const hasRank = board !== 1 && game === 'all'
  const unit = board === 2 ? '金豆' : board === 3 ? '单' : ''
  const formatValue = (value: number) => `${formatRankingNumber(value)}${unit ? ` ${unit}` : ''}`
  return <div className="client-content ranking-page">
    <div className="ranking-sticky-filters">
    <CategoryTabs className="ranking-tabs" label="排行榜类型" items={boards.map((item, index) => ({ id: item.name, label: item.name, tabIcon: <span className={`ranking-tab-icon ranking-tab-icon--${index}`} aria-hidden="true" /> }))} value={boards[board].name} onChange={name => { setBoard(boards.findIndex(item => item.name === name)); setGame('all') }} />
    <div className="ranking-filters">
      <CategoryTabs variant="filter" className="ranking-period" label="榜单周期" items={(['日榜', '周榜'] as const).map(item => ({ id: item, label: item }))} value={period} onChange={setPeriod} />
      <button type="button" className="ranking-rules-button" aria-label="查看榜单规则" onClick={event => setRulesRoot(event.currentTarget.closest('.game-companion-client'))}><CircleHelp size={18} aria-hidden="true" /></button>
      <span className="ranking-rule-description">{boards[board].rules[period === '日榜' ? 0 : 1]}</span>
      <button type="button" className="ranking-refresh" onClick={() => { setRefreshing(true); onRetry() }} disabled={refreshing} aria-label="刷新排行榜"><RefreshCw size={16} aria-hidden="true" />{refreshing ? '刷新中…' : '刷新'}</button>
    </div>
    {board >= 2 && <div className="ranking-game-filter"><GameFilter gameId={game} onSelect={setGame} /></div>}
    </div>
    <div className="ranking-scroll-area">
    {pageState === 'normal' && <section className="ranking-top" aria-label="前三名">
      {[1, 0, 2].map(index => {
        const name = names[(index + offset) % names.length]
        return <div className={`ranking-top-card ranking-top-card--${index + 1}`} key={name} role="group" aria-label={`第${index + 1}名`}>
          <div className="ranking-top-content">
            <div className="ranking-portrait"><button type="button" className="ranking-avatar-button" aria-label={`查看${name}的个人主页`} onClick={() => onOpenUser(name)}><AvatarMark initials={avatarInitials(name)} size="lg" /></button><span className="ranking-top-rank">TOP {index + 1}</span></div>
            <strong className="ranking-top-name"><UserNameWithLevel name={name} identityId={rankingIdentity(name)} /></strong>
            <span className="ranking-top-value">{boards[board].metric} <strong>{formatValue(values[index])}</strong></span>
          </div>
        </div>
      })}
    </section>}
    <div className="ranking-table" role="table" aria-label={`${boards[board].name}${period}`}>
      {pageState === 'normal' ? names.slice(3).map((_, rowIndex) => {
        const index = rowIndex + 3
        const name = names[(index + offset) % names.length]
        return <div className="ranking-row" role="row" key={name}><span role="cell" className="ranking-position"><span className="ranking-position-badge">{index + 1}</span></span><span role="cell" className="ranking-user"><button type="button" className="ranking-avatar-button" aria-label={`查看${name}的个人主页`} onClick={() => onOpenUser(name)}><AvatarMark initials={avatarInitials(name)} size="sm" /></button><UserNameWithLevel name={name} identityId={rankingIdentity(name)} /></span><span role="cell" className="ranking-value"><span className="ranking-row-label">{boards[board].metric}</span> {formatValue(values[index])}</span><span role="cell" className="ranking-gap"><span className="ranking-row-label">距离前一名</span> {formatValue(values[index - 1] - values[index])}</span></div>
      }) : <div className="ranking-state">{pageState === 'loading' ? '加载中…' : pageState === 'empty' ? '暂无排行' : <>加载失败 <button type="button" onClick={onRetry}>重试</button></>}</div>}
    </div>
    <div className="ranking-mine"><AvatarMark initials={profile.initials} imageUrl={profile.avatarDataUrl} size="sm" isDemoUser /><span className="ranking-mine-rank">当前我的排名：<strong>{hasRank && pageState === 'normal' ? '第28名' : '未上榜'}</strong></span><span className="ranking-mine-value">{boards[board].metric} <strong>{formatValue(hasRank ? Math.floor(values[values.length - 1] / 2) : 0)}</strong></span></div>
    </div>
    {rulesRoot && createPortal(<NoticeDialog overlayId="ranking-rules" title="榜单规则" onClose={() => setRulesRoot(null)} onConfirm={() => setRulesRoot(null)}>{null}</NoticeDialog>, rulesRoot)}
  </div>
}
