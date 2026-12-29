import { useState } from 'react'
import { initialNotificationPreferences, type NotificationPreferences } from '../data/personalSettingsMockData'
import { defaultSystemSettings, type ClientSystemSettings } from '../data/systemSettingsMockData'

export type SystemLog = { time: string; level: '信息' | '错误'; event: string }

const settingNames: Record<keyof ClientSystemSettings, string> = {
  voiceMode: '语音模式',
  pushToTalkShortcut: '按键发言快捷键',
  screenRecordingPath: '屏幕录制路径',
  roomRecordingPath: '房间录音路径',
  inputDevice: '输入设备',
  outputDevice: '输出设备',
  microphoneVolume: '麦克风音量',
  speakerVolume: '扬声器音量',
  closeBehavior: '关闭按钮行为',
  chatSendMode: '聊天发送方式',
}

// The preview remounts the client on route changes. Keep settings until the document reloads.
let session = {
  settings: defaultSystemSettings,
  notifications: initialNotificationPreferences,
  version: 'v1.0.0',
  logs: [] as SystemLog[],
}

export function useSystemSettings() {
  const [state, setState] = useState(session)

  function record(event: string, changes: Partial<typeof session> = {}, level: SystemLog['level'] = '信息') {
    const time = new Date().toLocaleTimeString('zh-CN', { hour12: false })
    session = { ...session, ...changes, logs: [{ time, level, event }, ...session.logs].slice(0, 100) }
    setState(session)
  }

  function changeSettings(changes: Partial<ClientSystemSettings>) {
    const keys = (Object.keys(changes) as (keyof ClientSystemSettings)[]).filter(key => changes[key] !== session.settings[key])
    if (!keys.length) return
    record('已更新' + keys.map(key => settingNames[key]).join('、'), { settings: { ...session.settings, ...changes } })
  }

  return {
    ...state,
    changeSettings,
    changeNotifications: (notifications: NotificationPreferences) => record('已更新通知设置', { notifications }),
    reset: () => record('已恢复全部默认设置', { settings: defaultSystemSettings, notifications: initialNotificationPreferences }),
    logEvent: (event: string, level?: SystemLog['level']) => record(event, {}, level),
    install: (version: string) => record('已安装新版本 ' + version, { version }),
  }
}
