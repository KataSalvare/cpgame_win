import { useSoundPreview } from '../hooks/useSoundPreview'
import { DirectorySelect } from './DirectorySelect'
import { SettingsVolume } from './SettingsVolume'
import { notificationSounds, type NotificationChannel, type NotificationPreference, type NotificationPreferences } from '../data/personalSettingsMockData'

const soundOptions = notificationSounds.map(sound => ({ value: sound.id, label: sound.label }))

const options: { key: NotificationChannel; label: string }[] = [
  { key: 'privateMessages', label: '私聊消息' },
  { key: 'groupMessages', label: '群聊消息' },
  { key: 'orderUpdates', label: '订单消息' },
  { key: 'calls', label: '呼叫通知' },
  { key: 'matches', label: '匹配通知' },
  { key: 'roomEntry', label: '进房提示' },
]

export function NotificationSettingsContent({ preferences, onChange, onError }: {
  preferences: NotificationPreferences
  onChange: (preferences: NotificationPreferences) => void
  onError: () => void
}) {
  const { playing, error, stop, preview } = useSoundPreview(onError)

  function update(key: NotificationChannel, patch: Partial<NotificationPreference>) {
    stop()
    onChange({ ...preferences, [key]: { ...preferences[key], ...patch } })
  }

  return <>
    <table className="personal-notification-table">
      <thead><tr><th scope="col">通知类型</th><th scope="col">文字提醒</th><th scope="col">音效提醒</th><th scope="col">声音文件</th><th scope="col">音量</th></tr></thead>
      <tbody>{options.map(({ key, label }) => {
        const preference = preferences[key]
        const sound = notificationSounds.find(item => item.id === preference.soundId) ?? notificationSounds[0]
        return <tr key={key}>
          <th scope="row">{label}</th>
          <td><input type="checkbox" aria-label={`${label}文字提醒`} checked={preference.text} onChange={(event) => update(key, { text: event.target.checked })} /></td>
          <td><input type="checkbox" aria-label={`${label}音效提醒`} checked={preference.sound} onChange={(event) => update(key, { sound: event.target.checked })} /></td>
          <td>
            <div className="personal-notification-sound">
              <DirectorySelect label={label + '声音文件'} value={preference.soundId} options={soundOptions}
                scrollContainer=".system-settings-content" disabled={!preference.sound} onChange={soundId => update(key, { soundId })} />
              <button type="button" className="client-button client-button--secondary"
                disabled={!preference.sound || preference.volume === 0}
                aria-label={label + (playing === key ? '停止试音' : '试音')}
                onClick={() => void preview(key, sound.src, preference.volume)}>
                {playing === key ? '停止' : '试音'}
              </button>
            </div>
          </td>
          <td><div className="personal-notification-volume"><SettingsVolume label={`${label}音量`} value={preference.volume} disabled={!preference.sound} onAdjust={stop} onChange={volume => update(key, { volume })} /></div></td>
        </tr>
      })}</tbody>
    </table>
    {error && <p className="personal-setting-error" role="alert">{error}</p>}
  </>
}
