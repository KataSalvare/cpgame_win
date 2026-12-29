export const settingsTabs = [
  { id: 'voice', label: '语音设置', icon: 'microphone' },
  { id: 'notifications', label: '通知设置', icon: 'notification' },
  { id: 'tools', label: '工具箱', icon: 'toolbox' },
  { id: 'general', label: '通用设置', icon: 'settings' },
  { id: 'about', label: '关于我们', icon: 'info' },
] as const

export type SettingsTab = typeof settingsTabs[number]['id']
export const voiceModes = ['自由聊天', '按键发言'] as const
export type Appearance = 'light' | 'dark'
export type ChatSendMode = 'enter' | 'ctrlEnter'
export type CloseBehavior = 'ask' | 'minimize' | 'exit'
export const agreements = ['用户协议', '隐私协议', '陪玩协议'] as const
export type Agreement = typeof agreements[number]
export const latestVersion = 'v1.1.0'

export type ClientSystemSettings = {
  voiceMode: typeof voiceModes[number]
  pushToTalkShortcut: string
  screenRecordingPath: string
  roomRecordingPath: string
  inputDevice: string
  outputDevice: string
  microphoneVolume: number
  speakerVolume: number
  closeBehavior: CloseBehavior
  chatSendMode: ChatSendMode
}
export const defaultSystemSettings: ClientSystemSettings = {
  voiceMode: '自由聊天',
  closeBehavior: 'ask',
  chatSendMode: 'enter',
  pushToTalkShortcut: 'F2',
  inputDevice: 'default-input',
  outputDevice: 'default-output',
  microphoneVolume: 80,
  speakerVolume: 60,
  screenRecordingPath: 'C:\\Users\\Player\\Videos\\超速电竞',
  roomRecordingPath: 'C:\\Users\\Player\\Music\\超速电竞',
}

export const inputDevices = [
  { id: 'default-input', name: '系统默认输入设备' },
  { id: 'headset-mic', name: '耳麦麦克风（USB Headset）' },
  { id: 'built-in-mic', name: '内置麦克风（Realtek Audio）' },
]
export const outputDevices = [
  { id: 'default-output', name: '系统默认输出设备' },
  { id: 'headset-speaker', name: '耳机（USB Headset）' },
  { id: 'built-in-speaker', name: '扬声器（Realtek Audio）' },
]
