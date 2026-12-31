import wealthBenefitsEmpty from '../../assets/wealth-benefits-empty.webp'
import { WealthLevelIcon } from '../../components/WealthLevelBadge'
import { MenuIcon } from '../../components/MenuIcon'
import { currentWealthLevel, currentWealthValue, wealthLevels } from '../../data/personalWealthLevelMockData'

export function WealthPage() {
  const current = wealthLevels.find((item) => item.level === currentWealthLevel) ?? wealthLevels[0]
  const next = wealthLevels.find((item) => item.level === currentWealthLevel + 1)
  const progress = next ? Math.min(100, Math.max(0, ((currentWealthValue - current.requiredWealth) / (next.requiredWealth - current.requiredWealth)) * 100)) : 100
  const benefits = [
    { key: 'profileStyle', label: '资料卡标识' },
    { key: 'entranceEffect', label: '进场效果' },
    { key: 'weeklyGift', label: '每周礼物' },
    { key: 'giftDiscount', label: '赠礼优惠' },
  ] as const
  return <section className="personal-module personal-wealth-module">
    <section className="client-card personal-wealth-current">
      <div className="personal-wealth-current__level"><WealthLevelIcon className="personal-wealth-current__emblem" level={currentWealthLevel} /><span className="personal-wealth-badge personal-wealth-badge--large"><MenuIcon name="wealth" size={19} />V{currentWealthLevel}</span><div><span className="client-eyebrow">当前财富等级</span><h3>V{currentWealthLevel} · {current.profileStyle}</h3></div></div>
      <div className="personal-wealth-current__progress"><div><span>财富值</span><strong>{currentWealthValue.toLocaleString()}</strong></div><div className="personal-wealth-progress" role="progressbar" aria-label="升级进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}><span style={{ width: `${progress}%` }} /></div><small>{next ? `再获得 ${(next.requiredWealth - currentWealthValue).toLocaleString()} 财富值升至 V${next.level}` : '已达到最高等级'}</small></div>
    </section>
    <section className="client-card personal-wealth-benefits"><div className="client-section-heading"><div><span className="client-eyebrow">等级对比</span><h2>等级权益</h2></div></div><div className="personal-wealth-table-wrap"><table className="personal-wealth-table"><thead><tr><th scope="col">等级</th><th scope="col">所需财富值</th>{benefits.map((benefit) => <th scope="col" key={benefit.key}>{benefit.label}</th>)}</tr></thead><tbody>{wealthLevels.map((level) => <tr key={level.level} className={level.level === currentWealthLevel ? 'is-current' : undefined}><th scope="row"><span className="personal-wealth-badge"><MenuIcon name="wealth" size={12} />V{level.level}</span>{level.level === currentWealthLevel && <small>当前</small>}</th><td>{level.requiredWealth.toLocaleString()}</td>{benefits.map((benefit) => <td key={benefit.key}>{level[benefit.key]}</td>)}</tr>)}</tbody></table></div><p className="personal-demo-note">财富等级与权益为本地 mock 展示。</p><div className="personal-wealth-benefits__empty"><img src={wealthBenefitsEmpty} alt="" /><span>敬请期待～</span></div></section>
  </section>
}
