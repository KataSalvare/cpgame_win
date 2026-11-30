import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AudioLines, ChevronRight, Mic, Pause, Play, Plus, Square, X } from 'lucide-react'
import type { WorkbenchLogic } from '../hooks/useWorkbenchLogic'
import { games } from '../data/mockData'

function ServiceSwitch({ label, checked, disabled = false, onToggle }: { label: string; checked: boolean; disabled?: boolean; onToggle: () => void }) {
  return <button type="button" role="switch" aria-label={label} aria-checked={checked} disabled={disabled} className="workbench-service-switch" onClick={onToggle}><span /></button>
}

function LevelVoiceRecorder({ levelName, initialRecorded = false }: { levelName: string; initialRecorded?: boolean }) {
  const [recording, setRecording] = useState(false)
  const [hasRecording, setHasRecording] = useState(initialRecorded)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setPlaying(false), 5000)
    return () => window.clearTimeout(timer)
  }, [playing])

  return <div className="workbench-level-voice" role="group" aria-label={`${levelName}语音`}>
    <button type="button" className={`client-button client-button--secondary workbench-level-voice__entry${recording ? ' is-recording' : ''}`} aria-label={recording ? `停止${levelName}录音` : hasRecording ? `重新录制${levelName}语音` : `录制${levelName}语音`} onClick={() => { if (recording) { setRecording(false); setHasRecording(true); setPlaying(false) } else { setRecording(true); setHasRecording(false); setPlaying(false) } }}>
      {recording ? <><Square size={13} />停止</> : <><Mic size={14} />{hasRecording ? '重新录制' : '录制语音'}</>}
    </button>
    {recording && <span className="workbench-level-voice__status" role="status">正在录音</span>}
    {hasRecording && !recording && <button type="button" className={`client-voice-button client-voice-button--compact workbench-level-voice__bubble${playing ? ' is-playing' : ''}`} aria-label={`${playing ? '暂停' : '播放'}${levelName}语音试听`} aria-pressed={playing} onClick={() => setPlaying(value => !value)}><span className="client-voice-button__icon" aria-hidden="true">{playing ? <Square size={12} fill="currentColor" /> : <Play size={13} fill="currentColor" />}</span><span className="client-voice-button__wave" aria-hidden="true"><i /><i /><i /><i /><i /></span><span className="client-voice-button__duration">5″</span></button>}
    {hasRecording && !recording && <div className="workbench-level-voice__clip"><button type="button" className="workbench-level-voice__play" aria-label={playing ? `暂停${levelName}语音试听` : `播放${levelName}语音试听`} aria-pressed={playing} onClick={() => setPlaying(value => !value)}>{playing ? <Pause size={14} /> : <Play size={14} />}</button><AudioLines size={16} aria-hidden="true" /><span aria-label="语音时长 5 秒">0:05</span><span className={`workbench-level-voice__progress${playing ? ' is-playing' : ''}`} aria-hidden="true"><i /></span></div>}
  </div>
}

export function WorkbenchServicesPanel({ logic: w, initialApplicationOpen = false, onApplicationClose }: { logic: WorkbenchLogic; initialApplicationOpen?: boolean; onApplicationClose?: () => void }) {
  const [applicationOpen, setApplicationOpen] = useState(initialApplicationOpen)
  const [applicationGameId, setApplicationGameId] = useState(() => w.serviceApplicationOptions[0]?.gameId ?? '')
  const [applicationPlay, setApplicationPlay] = useState('')
  const [applicationLevel, setApplicationLevel] = useState('')
  const [applicationServiceId, setApplicationServiceId] = useState('')
  const closeApplication = () => { setApplicationOpen(false); onApplicationClose?.() }
  const applicationGames = [...new Set(w.serviceApplicationOptions.map(service => service.gameId))].map(id => games.find(item => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item))
  const gameOptions = w.serviceApplicationOptions.filter(service => service.gameId === applicationGameId)
  const plays = [...new Set(gameOptions.map(service => service.playName))]
  const levelOptions = gameOptions.filter(service => service.playName === applicationPlay)
  const levels = [...new Set(levelOptions.map(service => service.levelName))]
  const availableServices = levelOptions.filter(service => service.levelName === applicationLevel)
  const openApplication = () => {
    const firstGame = applicationGames[0]?.id ?? ''
    setApplicationGameId(firstGame)
    setApplicationPlay('')
    setApplicationLevel('')
    setApplicationServiceId('')
    setApplicationOpen(true)
  }
  const chooseService = (id: string) => {
    const option = w.serviceApplicationOptions.find(service => service.id === id)
    if (!option) return
    setApplicationServiceId(id)
    setApplicationPlay(option.playName)
    setApplicationLevel(option.levelName)
  }
  const game = w.serviceGroups.find(g => g.id === w.selectedServiceGameId) ?? w.serviceGroups[0]
  const firstLevelKey = w.serviceGroups[0]?.plays[0]?.levels[0]?.key
  if (!game) return <section className="client-card account-empty-inline"><strong>暂无可管理的服务</strong><button type="button" className="client-button client-button--primary" onClick={openApplication}><Plus size={16} />申请服务</button></section>
  return <section className="client-card workbench-services-panel" aria-label="接单服务管理">
    <header className="workbench-services-heading"><button type="button" className="client-button client-button--secondary" onClick={openApplication}><Plus size={16} />申请服务</button></header>
    <nav className="workbench-services-games prototype-content-scroll" aria-label="选择服务游戏">
      {w.serviceGroups.map(g => { const icon = games.find(item => item.id === g.id)?.icon; return <button type="button" key={g.id} className={g.id === game.id ? 'is-active' : ''} aria-current={g.id === game.id ? 'true' : undefined} onClick={() => w.setSelectedServiceGameId(g.id)}><span className="workbench-service-game-icon">{icon && <img src={icon} alt="" />}</span><span>{g.name}</span></button> })}
    </nav>
    <div key={game.id} className="workbench-services-content prototype-content-scroll" role="region" aria-label={`${game.name}接单服务`} tabIndex={0}>
      {game.plays.map(play => <section className="workbench-service-play" key={play.name}>
        <h3>{play.name}</h3>
        {play.levels.map(level => {
          const levelEnabled = w.enabledLevelKeys.includes(level.key)
          const hasPending = level.services.some(service => service.applicationStatus === '待审核')
          const expanded = w.expandedLevelKeys.includes(level.key)
          const optionsId = `service-options-${level.services[0].id}`
          return <section className="workbench-service-level" key={level.key} aria-label={`${play.name} · ${level.name}`}>
            <header><h4><span className="workbench-level-title">{level.name}</span><button type="button" className="workbench-level-disclosure" aria-label={`${level.name}服务`} aria-expanded={expanded} aria-controls={expanded ? optionsId : undefined} disabled={!levelEnabled && !hasPending} onClick={() => w.toggleLevelExpanded(level.key)}><ChevronRight size={16} /><span>{level.name}</span></button></h4><div className="workbench-service-level-actions"><LevelVoiceRecorder levelName={level.name} initialRecorded={level.key === firstLevelKey} /><div className="workbench-service-level-toggle"><span>接单</span><ServiceSwitch label={`${game.name} ${play.name} ${level.name}接单`} checked={levelEnabled} disabled={!level.services.some(service => !service.applicationStatus)} onToggle={() => w.toggleLevel(level.key)} /></div></div></header>
            {(['grayscale', 'high-fidelity'] as const).map(palette => <div key={palette} id={palette === 'grayscale' ? optionsId : `${optionsId}-cards`} className={`workbench-service-options workbench-service-options--${palette}`} hidden={palette === 'grayscale' && !expanded}>
              {level.services.map(service => <div className={`workbench-service-option${service.applicationStatus ? ' is-pending' : ''}`} key={service.id}><span>{service.name}</span><span className="workbench-service-option-price">{service.price} 金豆 / {service.unit}</span>{service.applicationStatus ? <span className="workbench-service-pending">{service.applicationStatus}</span> : <ServiceSwitch label={`${game.name} ${play.name} ${level.name} ${service.name}接单`} checked={w.serviceSelections.includes(service.id)} disabled={!levelEnabled} onToggle={() => w.toggleService(service.id)} />}</div>)}
            </div>)}
          </section>
        })}
      </section>)}
    </div>
    {applicationOpen && createPortal(<div className="workbench-overlay" data-overlay="workbench-service-application" onClick={event => { if (event.target === event.currentTarget) closeApplication() }}><section className="client-card workbench-dialog workbench-service-application-dialog" role="dialog" aria-modal="true" aria-labelledby="workbench-service-application-title"><header><h2 id="workbench-service-application-title">申请服务</h2><button type="button" className="workbench-dialog-close" aria-label="关闭" onClick={closeApplication}><X size={20} /></button></header><p>选择你要申请的游戏服务，提交后等待后台审核。</p><div className="workbench-service-cascade" aria-label="选择游戏、玩法、等级和服务">
      <section><h3>游戏</h3>{applicationGames.map(item => <button type="button" className={applicationGameId === item.id ? 'is-selected' : ''} key={item.id} onClick={() => { setApplicationGameId(item.id); setApplicationPlay(''); setApplicationLevel(''); setApplicationServiceId('') }}>{item.name}<ChevronRight size={14} /></button>)}</section>
      <section><h3>玩法</h3>{plays.map(name => <button type="button" className={applicationPlay === name ? 'is-selected' : ''} key={name} onClick={() => { setApplicationPlay(name); setApplicationLevel(''); setApplicationServiceId('') }}>{name}<ChevronRight size={14} /></button>)}</section>
      <section><h3>等级</h3>{levels.map(name => <button type="button" className={applicationLevel === name ? 'is-selected' : ''} key={name} onClick={() => { setApplicationLevel(name); setApplicationServiceId('') }}>{name}<ChevronRight size={14} /></button>)}</section>
      <section><h3>服务</h3>{availableServices.map(option => <button type="button" className={applicationServiceId === option.id ? 'is-selected' : ''} key={option.id} onClick={() => chooseService(option.id)}>{option.name}</button>)}</section>
    </div><footer><button type="button" className="client-button client-button--secondary" onClick={closeApplication}>取消</button><button type="button" className="client-button client-button--primary" disabled={!applicationServiceId} onClick={() => { if (w.applyService(applicationServiceId)) closeApplication() }}>提交申请</button></footer></section></div>, document.querySelector('.windows-client-frame.game-companion-client') ?? document.body)}
  </section>
}
