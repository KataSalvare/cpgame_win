import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useDialogFocus } from '@/components/WindowsClient/useDialogFocus'
import { createPortal } from 'react-dom'
import { AudioLines, ChevronRight, Mic, Pause, Play, Plus, RotateCcw, Settings, Square, Trash2, X } from 'lucide-react'
import type { WorkbenchLogic } from '../hooks/useWorkbenchLogic'
import { games } from '../data/mockData'
import { ConfirmationDialog } from './ConfirmationDialog'
import { GameFilter } from './GameFilter'
import '@/themes/yellow-black-companion/components/components.css'

function ServiceSwitch({ label, checked, disabled = false, onToggle }: { label: string; checked: boolean; disabled?: boolean; onToggle: () => void }) {
  return <button type="button" role="switch" aria-label={label} aria-checked={checked} disabled={disabled} className="workbench-service-switch" onClick={onToggle}><span /></button>
}

function LevelVoiceRecorder({ levelName, initialRecorded = false, disabled = false }: { levelName: string; initialRecorded?: boolean; disabled?: boolean }) {
  const [duration, setDuration] = useState(initialRecorded ? 5 : 0)
  const [panel, setPanel] = useState<'closed' | 'idle' | 'recording' | 'ready'>('closed')
  const [elapsed, setElapsed] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [playhead, setPlayhead] = useState(0)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const shownDuration = panel === 'ready' ? Math.max(1, elapsed) : duration

  useEffect(() => {
    if (panel !== 'recording') return
    const timer = window.setInterval(() => setElapsed(value => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [panel])
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      if (playhead + 1 >= shownDuration) { setPlayhead(shownDuration); setPlaying(false) }
      else setPlayhead(value => value + 1)
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [playing, playhead, shownDuration])
  const togglePlayback = () => {
    if (!playing && playhead >= shownDuration) setPlayhead(0)
    setPlaying(value => !value)
  }
  const start = () => { setElapsed(0); setPlayhead(0); setPlaying(false); setPanel('recording') }
  const open = () => { setElapsed(0); setPlayhead(0); setPlaying(false); setPanel('idle') }
  const close = () => { setPlaying(false); setPlayhead(0); setPanel('closed') }
  const time = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`

  return <div className="workbench-level-voice" role="group" aria-label={`${levelName}语音`}>
    <span className="workbench-level-voice__label">语音介绍</span>
    <button type="button" className="client-button client-button--secondary workbench-level-voice__entry" disabled={disabled} aria-label={`${duration ? '重新录制' : '录制'}${levelName}语音`} onClick={open}><Mic size={14} />{duration ? '重新录制' : '录制语音'}</button>
    <div className="workbench-level-voice__saved">
      {duration > 0 && !disabled && <button type="button" className={`client-voice-button client-voice-button--compact workbench-level-voice__bubble${playing && panel === 'closed' ? ' is-playing' : ''}`} aria-label={`${playing && panel === 'closed' ? '暂停' : '播放'}${levelName}语音试听`} onClick={togglePlayback}><span className="client-voice-button__icon" aria-hidden="true">{playing ? <Square size={12} fill="currentColor" /> : <Play size={13} fill="currentColor" />}</span><span className="client-voice-button__wave" aria-hidden="true"><i /><i /><i /><i /><i /></span><span className="client-voice-button__duration">{playing || playhead > 0 ? `${playhead} / ${duration}″` : `${duration}″`}</span></button>}
      {duration > 0 && !disabled && <button type="button" className="workbench-voice-delete" aria-label={`删除${levelName}语音`} title="删除语音" onClick={() => { setPlaying(false); setConfirmDelete(true) }}><Trash2 size={15} /></button>}
    </div>
    {duration > 0 && !disabled && <div className="workbench-level-voice__clip"><button type="button" className="workbench-level-voice__play" aria-label={`${playing ? '暂停' : '播放'}${levelName}语音试听`} onClick={togglePlayback}>{playing ? <Pause size={14} /> : <Play size={14} />}</button><AudioLines size={16} aria-hidden="true" /><span>{time(playhead)} / {time(duration)}</span></div>}

    {panel !== 'closed' && createPortal(<div className="workbench-overlay" onClick={event => { if (event.target === event.currentTarget) close() }}><section className="workbench-voice-panel" role="dialog" aria-modal="true" aria-label={`${levelName}录音`}>
      <div className="workbench-voice-panel__status"><span className={panel === 'recording' ? 'is-recording' : ''} /><strong>{panel === 'idle' ? '录制语音' : panel === 'recording' ? '录制中' : '录制完成'}</strong><button type="button" aria-label="取消录音" onClick={close}><X size={16} /></button></div>
      <div className="workbench-voice-panel__preview">
        {panel === 'idle' ? <><span className="workbench-voice-panel__spacer" /><button type="button" className="client-button client-button--primary yb-glass-button yb-glass-button--primary workbench-voice-panel__start" onClick={start}><Mic size={16} />开始录制</button><span className="workbench-voice-panel__spacer" /></> : panel === 'recording' ? <><span className="workbench-voice-panel__record-dot" aria-hidden="true" /><time>{time(elapsed)}</time><span className="workbench-voice-panel__spacer" /><button type="button" className="client-button client-button--secondary yb-glass-button workbench-voice-panel__stop" onClick={() => setPanel('ready')}><Square size={14} />停止录制</button></> : <><button type="button" className="workbench-voice-panel__play" aria-label={playing ? '暂停试听' : '播放试听'} aria-pressed={playing} onClick={togglePlayback}>{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button><span className="workbench-voice-panel__track" aria-hidden="true"><i style={{ width: `${playhead / shownDuration * 100}%` }} /></span><time>{time(playhead)} / {time(Math.max(1, elapsed))}</time><button type="button" className="workbench-voice-panel__retry" onClick={start}><RotateCcw size={14} />重新录制</button></>}
      </div>
      <div className="windows-dialog-panel__footer workbench-voice-panel__actions"><button type="button" className="client-button client-button--secondary yb-glass-button" onClick={close}>取消</button><button type="button" className="client-button client-button--primary yb-glass-button yb-glass-button--primary" disabled={panel !== 'ready'} onClick={() => { setDuration(Math.max(1, elapsed)); close() }}>保存</button></div>
    </section></div>, document.querySelector('.windows-client-frame.game-companion-client') ?? document.body)}
    {confirmDelete && createPortal(<ConfirmationDialog overlayId="workbench-delete-voice-confirm" title="删除语音？" message="删除后将无法试听这段语音。" confirmLabel="删除" onCancel={() => setConfirmDelete(false)} onConfirm={() => { setDuration(0); setConfirmDelete(false) }} />, document.querySelector('.windows-client-frame.game-companion-client') ?? document.body)}
  </div>
}

export function WorkbenchServicesPanel({ logic: w, initialApplicationOpen = false, onApplicationClose }: { logic: WorkbenchLogic; initialApplicationOpen?: boolean; onApplicationClose?: () => void }) {
  const [applicationOpen, setApplicationOpen] = useState(initialApplicationOpen)
  const applicationTrigger = useRef<HTMLButtonElement>(null)
  const [applicationFrame, setApplicationFrame] = useState<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (applicationOpen) setApplicationFrame(applicationTrigger.current?.closest<HTMLElement>('.windows-client-frame') ?? null)
  }, [applicationOpen])
  const applicationRef = useDialogFocus(applicationOpen && !!applicationFrame)
  const [settingsLevelKey, setSettingsLevelKey] = useState<string | null>(null)
  const [draftMinimumService, setDraftMinimumService] = useState('')
  const [applicationGameId, setApplicationGameId] = useState(() => w.serviceApplicationOptions[0]?.gameId ?? '')
  const [applicationPlay, setApplicationPlay] = useState('')
  const [applicationLevel, setApplicationLevel] = useState('')
  const closeApplication = () => {
    setApplicationOpen(false)
    if (initialApplicationOpen) onApplicationClose?.()
  }
  const applicationGames = [...new Set(w.serviceApplicationOptions.map(service => service.gameId))].map(id => games.find(item => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item))
  const gameOptions = w.serviceApplicationOptions.filter(service => service.gameId === applicationGameId)
  const plays = [...new Set(gameOptions.map(service => service.playName))]
  const levelOptions = gameOptions.filter(service => service.playName === applicationPlay)
  const levels = [...new Set(levelOptions.map(service => service.levelName))]
  const openApplication = () => {
    const firstGame = applicationGames[0]?.id ?? ''
    setApplicationGameId(firstGame)
    setApplicationPlay('')
    setApplicationLevel('')
    setApplicationOpen(true)
  }
  const game = w.serviceGroups.find(g => g.id === w.selectedServiceGameId) ?? w.serviceGroups[0]
  const settingsLevel = game?.plays.flatMap(play => play.levels.map(level => ({ ...level, playName: play.name }))).find(level => level.key === settingsLevelKey)
  const firstLevelKey = w.serviceGroups[0]?.plays[0]?.levels[0]?.key
  if (!game) return <section className="client-card account-empty-inline"><strong>暂无可管理的服务</strong><button ref={applicationTrigger} type="button" className="client-button client-button--primary" onClick={openApplication}><Plus size={16} />申请服务</button></section>
  return <section className="client-card workbench-services-panel" aria-label="接单服务管理">
    <header className="workbench-services-heading"><button ref={applicationTrigger} type="button" className="client-button client-button--secondary" onClick={openApplication}><Plus size={16} />申请服务</button></header>
    <div className="workbench-services-game-filter"><GameFilter gameId={game.id} onSelect={w.setSelectedServiceGameId} label="选择服务游戏" includeAll={false} /></div>
    <div key={game.id} className="workbench-services-content prototype-content-scroll" role="region" aria-label={`${game.name}接单服务`} tabIndex={0}>
      {game.plays.flatMap(play => play.levels.map(level => {
        const levelEnabled = w.enabledLevelKeys.includes(level.key)
        const approved = level.services.filter(service => !service.applicationStatus)
        const hasPending = level.services.some(service => service.applicationStatus === '待审核')
        const prices = level.services.map(service => service.price)
        const priceRange = `${Math.min(...prices)}-${Math.max(...prices)}`
        return <section className="workbench-service-play" key={level.key} aria-label={`${play.name} - ${level.name}`}>
          <div className="workbench-service-level">
            <header><h3>{play.name} - {level.name}{hasPending && <span className="workbench-service-pending">待审核</span>}</h3><strong className="workbench-service-range">{priceRange} 金豆</strong></header>
            <div className="workbench-service-setting-row"><div className="workbench-service-setting-label"><span>接单推送</span>{approved.length > 0 ? <button type="button" className="workbench-service-settings-button" aria-label={`设置${play.name} ${level.name}接单推送`} onClick={() => { setDraftMinimumService(w.minimumServices[level.key] ?? approved[0].id); setSettingsLevelKey(level.key) }} title="设置接单推送"><Settings size={16} aria-hidden="true" /></button> : null}</div><div className="workbench-service-setting-actions">
              <ServiceSwitch label={`${game.name} ${play.name} ${level.name}接单`} checked={levelEnabled} disabled={!approved.length} onToggle={() => w.toggleLevel(level.key)} />
            </div></div>
            <div className="workbench-service-voice-row"><LevelVoiceRecorder levelName={`${play.name} ${level.name}`} initialRecorded={level.key === firstLevelKey} disabled={!approved.length} /></div>
          </div>
        </section>
      }))}
    </div>
    {settingsLevel && createPortal(<ConfirmationDialog overlayId="workbench-service-settings" title="最低服务设置" message="设置最低级别的服务，低于该级别的服务不可接单" confirmLabel="确定" onCancel={() => setSettingsLevelKey(null)} onConfirm={() => { w.setMinimumService(settingsLevel.key, draftMinimumService); setSettingsLevelKey(null) }}><div className="workbench-service-settings-list" role="radiogroup" aria-label={`${settingsLevel.playName} ${settingsLevel.name}最低服务推送`}>
      {settingsLevel.services.filter(service => !service.applicationStatus).map(service => { const selected = draftMinimumService === service.id; return <button type="button" role="radio" aria-checked={selected} key={service.id} className={`workbench-service-settings-option${selected ? ' is-selected' : ''}`} onClick={() => setDraftMinimumService(service.id)}><span>{service.name}</span><span>{service.price} 金豆 / {service.unit}</span><span className="workbench-service-settings-check" aria-hidden="true">{selected ? '✓' : ''}</span></button> })}
    </div></ConfirmationDialog>, document.querySelector('.windows-client-frame.game-companion-client') ?? document.body)}
    {applicationOpen && applicationFrame && createPortal(<div className="workbench-overlay" data-overlay="workbench-service-application" onClick={event => { if (event.target === event.currentTarget) closeApplication() }}><section ref={applicationRef} className="client-card workbench-dialog workbench-service-application-dialog" role="dialog" aria-modal="true" aria-labelledby="workbench-service-application-title"><header><h2 id="workbench-service-application-title">申请服务</h2><button type="button" className="workbench-dialog-close" aria-label="关闭" onClick={closeApplication}><X size={20} /></button></header><p>选择你要申请的游戏服务，提交后等待后台审核。</p><div className="workbench-service-cascade" aria-label="选择游戏、玩法和等级">
      <section><h3>游戏</h3>{applicationGames.map(item => <button type="button" className={applicationGameId === item.id ? 'is-selected' : ''} key={item.id} onClick={() => { setApplicationGameId(item.id); setApplicationPlay(''); setApplicationLevel('') }}>{item.name}<ChevronRight size={14} /></button>)}</section>
      <section><h3>玩法</h3>{plays.map(name => <button type="button" className={applicationPlay === name ? 'is-selected' : ''} key={name} onClick={() => { setApplicationPlay(name); setApplicationLevel('') }}>{name}<ChevronRight size={14} /></button>)}</section>
      <section><h3>等级</h3>{levels.map(name => <button type="button" className={applicationLevel === name ? 'is-selected' : ''} key={name} onClick={() => { setApplicationLevel(name) }}>{name}<ChevronRight size={14} /></button>)}</section>

    </div><footer><button type="button" className="client-button client-button--secondary" onClick={closeApplication}>取消</button><button type="button" className="client-button client-button--primary" disabled={!applicationGameId || !applicationPlay || !applicationLevel} onClick={() => { if (w.applyService(applicationGameId, applicationPlay, applicationLevel)) closeApplication() }}>提交申请</button></footer></section></div>, applicationFrame)}
  </section>
}
