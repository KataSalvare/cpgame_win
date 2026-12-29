import { useEffect, useState, type KeyboardEvent } from 'react'
import { MenuIcon } from './MenuIcon'
import { DirectorySelect } from './DirectorySelect'
import { SettingChoices } from './SettingChoices'
import { inputDevices, outputDevices, type ClientSystemSettings } from '../data/systemSettingsMockData'
import { notificationSounds } from '../data/personalSettingsMockData'
import { useSoundPreview } from '../hooks/useSoundPreview'
import { SettingsModule } from './SettingsModule'
import { SettingsVolume } from './SettingsVolume'

type Props = {
  settings: ClientSystemSettings
  onChange: (changes: Partial<ClientSystemSettings>) => void
  onError: () => void
}

const samples = [0.25, 0.5, 0.85, 0.65, 0.4, 0.75, 0.95, 0.35]

function Shortcut({ settings, onChange }: Pick<Props, 'settings' | 'onChange'>) {
  const [capturing, setCapturing] = useState(false)
  const [error, setError] = useState('')

  function cancel() {
    setCapturing(false)
    setError('')
  }

  function capture(event: KeyboardEvent<HTMLButtonElement>) {
    if (!capturing) return
    event.preventDefault()
    event.stopPropagation()
    if (event.key === 'Escape') return cancel()
    if (event.repeat || ['Control', 'Alt', 'Shift', 'Meta'].includes(event.key) || event.nativeEvent.isComposing) return
    const key = event.code === 'Space' ? 'Space' : event.key.length === 1 ? event.key.toUpperCase() : event.key
    if (!/^(?:[A-Z0-9]|F(?:[1-9]|1[0-2])|Space|Tab|Enter|Backspace|Delete|Insert|Home|End|PageUp|PageDown|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(key)) {
      setError('请选择字母、数字、功能键或方向键。')
      return
    }
    const shortcut = [event.ctrlKey && 'Ctrl', event.altKey && 'Alt', event.shiftKey && 'Shift', event.metaKey && 'Win', key].filter(Boolean).join(' + ')
    onChange({ pushToTalkShortcut: shortcut })
    cancel()
  }

  return <div className="system-settings-row">
    <span>按键发言快捷键</span>
    <div className="system-settings-actions">
      {error && <span role="alert" className="personal-setting-error">{error}</span>}
      {capturing && <small role="status">按 Esc 取消</small>}
      <button type="button" className="client-button client-button--secondary system-shortcut"
        aria-label={capturing ? '录入按键发言快捷键' : '按键发言快捷键：' + settings.pushToTalkShortcut}
        aria-pressed={capturing} onClick={() => setCapturing(true)} onKeyDown={capture} onBlur={cancel}>
        {capturing ? '请按下快捷键…' : <>{settings.pushToTalkShortcut}<MenuIcon name="edit" size={14} /></>}
      </button>
    </div>
  </div>
}

function AudioLevel({ output = false, testing, volume }: { output?: boolean; testing: boolean; volume: number }) {
  const label = output ? '输出电平' : '输入电平'
  const device = output ? '扬声器' : '麦克风'
  const [sample, setSample] = useState(0)
  useEffect(() => {
    if (!testing) return
    const timer = window.setInterval(() => setSample(value => (value + 1) % samples.length), 180)
    return () => window.clearInterval(timer)
  }, [testing])
  const level = testing ? Math.round(samples[sample] * volume) : 0

  return <div className="system-settings-row">
    <span>{label}</span>
    <div className="system-audio-test">
      <div className="system-audio-meter" role="meter" aria-label={'模拟' + device + label}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={level}>
        {Array.from({ length: 20 }, (_, index) => <span key={index} className={level > index * 5 ? 'is-active' : ''} />)}
      </div>
      {volume === 0 && <small role="status">{device}已静音</small>}
    </div>
  </div>
}

export function AudioSettingsContent({ settings, onChange, onError }: Props) {
  const [testing, setTesting] = useState(false)
  const [micVolume, setMicVolume] = useState(settings.microphoneVolume)
  const speaker = useSoundPreview(onError)
  return <>
    <SettingsModule title="麦克风" description="试麦时说几句话，观察输入电平是否变化。">
      <div className="system-settings-row">
        <span>输入设备</span>
        <div className="system-settings-actions">
          <DirectorySelect label="输入设备" value={settings.inputDevice} scrollContainer=".system-settings-content"
            options={inputDevices.map(device => ({ value: device.id, label: device.name }))}
            onChange={inputDevice => {
              setTesting(false)
              onChange({ inputDevice })
            }} />
          <button type="button" className="client-button client-button--secondary" aria-pressed={testing}
            onClick={() => setTesting(!testing)}>{testing ? '停止试麦' : '开始试麦'}</button>
        </div>
      </div>
      <div className="system-settings-row">
        <label htmlFor="microphone-volume">麦克风音量</label>
        <div className="system-audio-volume">
          <SettingsVolume id="microphone-volume" value={settings.microphoneVolume} onAdjust={setMicVolume}
            onChange={microphoneVolume => onChange({ microphoneVolume })} />
        </div>
      </div>
      <AudioLevel testing={testing} volume={micVolume} />
    </SettingsModule>
    <SettingsModule title="扬声器" description="播放测试音，确认耳机或音箱能听到声音。">
      <div className="system-settings-row">
        <span>输出设备</span>
        <div className="system-settings-actions">
          <DirectorySelect label="输出设备" value={settings.outputDevice} scrollContainer=".system-settings-content"
            options={outputDevices.map(device => ({ value: device.id, label: device.name }))}
            onChange={outputDevice => {
              speaker.stop()
              onChange({ outputDevice })
            }} />
          <button type="button" className="client-button client-button--secondary" disabled={settings.speakerVolume === 0}
            onClick={() => void speaker.preview('speaker', notificationSounds[1].src, settings.speakerVolume)}>
            {speaker.playing ? '停止播放' : '播放测试音'}
          </button>
        </div>
        {speaker.error && <p role="alert" className="personal-setting-error">{speaker.error}</p>}
      </div>
      <div className="system-settings-row">
        <label htmlFor="speaker-volume">扬声器音量</label>
        <div className="system-audio-volume">
          <SettingsVolume id="speaker-volume" value={settings.speakerVolume} onAdjust={speaker.stop}
            onChange={speakerVolume => onChange({ speakerVolume })} />
        </div>
      </div>
      <AudioLevel output testing={speaker.playing === 'speaker'} volume={settings.speakerVolume} />
    </SettingsModule>
    <SettingChoices title="语音模式" description="切换后，当前语音房会同步更新。"
      value={settings.voiceMode} onChange={voiceMode => onChange({ voiceMode })}
      options={[
        { value: '自由聊天', label: '自由聊天', description: '开启麦克风后直接说话' },
        { value: '按键发言', label: '按键发言', description: '按住快捷键说话，松开停止' },
      ]}>
      <Shortcut settings={settings} onChange={onChange} />
    </SettingChoices>
  </>
}
