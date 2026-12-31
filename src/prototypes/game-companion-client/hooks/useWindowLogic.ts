import { useEffect, useState } from 'react'
import { type PrototypePreviewProps } from '@/prototypes/previewState'
import { registerOverlayReveal } from '@/lib/overlayReveal'
import { closeClientOverlay, navigateToClientOverlay } from '../profileNavigation'
import { useSystemSettings } from './useSystemSettings'
import { latestVersion, settingsTabs, type Appearance, type SettingsTab } from '../data/systemSettingsMockData'
import { type ClientPageState } from '../clientTypes'

const clientAppearanceStorageKey = 'game-companion-client-appearance'

type WindowCloseChoice = 'minimize' | 'exit'

const restoredWindowKey = 'game-companion-window-restored'

const closePromptDateKey = 'game-companion-close-prompt-date'

function getLocalDateKey() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function useWindowLogic(props: PrototypePreviewProps<ClientPageState>) {
  const closePromptSkippedToday = window.localStorage.getItem(closePromptDateKey) === getLocalDateKey()
  const [appearance, setAppearance] = useState<Appearance>(() => {
    try {
      return window.localStorage.getItem(clientAppearanceStorageKey) === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const changeAppearance = (next: Appearance) => {
    setAppearance(next)
    try {
      window.localStorage.setItem(clientAppearanceStorageKey, next)
    } catch { /* Keep the selected appearance for this session. */ }
  }
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [maximized, setMaximized] = useState(() => {
    try { return sessionStorage.getItem(restoredWindowKey) !== 'true' } catch { return true }
  })
  const toggleMaximize = () => {
    const next = !maximized
    setMaximized(next)
    try { sessionStorage.setItem(restoredWindowKey, String(!next)) } catch { /* Keep the current window mode in memory. */ }
  }
  const [windowSessionState, setWindowSessionState] = useState<'open' | 'minimized' | 'exited'>(() => props.entryView === 'close-app' && closePromptSkippedToday ? 'minimized' : 'open')
  const [updateReminderClosed, setUpdateReminderClosed] = useState(false)
  const [updateStarted, setUpdateStarted] = useState(() => {
    try { return Number(sessionStorage.getItem('game-companion-update-download-start')) || 0 } catch { return 0 }
  })
  const [updateProgress, setUpdateProgress] = useState(() => updateStarted ? Math.min(100, Math.max(0, Math.floor((Date.now() - updateStarted) / 50))) : 0)
  useEffect(() => {
    if (!updateStarted) return
    const tick = () => setUpdateProgress(Math.min(100, Math.max(0, Math.floor((Date.now() - updateStarted) / 50))))
    tick()
    const timer = window.setInterval(() => {
      tick()
      if (Date.now() - updateStarted >= 5000) window.clearInterval(timer)
    }, 100)
    return () => window.clearInterval(timer)
  }, [updateStarted])
  const [windowCloseDialogOpen, setWindowCloseDialogOpen] = useState(() => props.entryView === 'close-app' && !closePromptSkippedToday)
  const [windowCloseChoice, setWindowCloseChoice] = useState<WindowCloseChoice>('minimize')
  const [skipWindowClosePromptToday, setSkipWindowClosePromptToday] = useState(false)
  const preferences = useSystemSettings()
  const [settingsTab, setSettingsTab] = useState<SettingsTab | null>(props.entryView === 'system-settings' ? 'voice' : null)
  const [settingsUpdateOpen, setSettingsUpdateOpen] = useState(false)
  useEffect(() => {
    const unregister = settingsTabs.map(({ id }) => registerOverlayReveal(
      'client-system-settings-' + id, () => setSettingsTab(id),
      { hints: ['system-settings-' + id] },
    ))
    return () => unregister.forEach(remove => remove())
  }, [])
  const openSettings = () => setSettingsTab('voice')
  const requestWindowClose = () => {
    const { closeBehavior } = preferences.settings
    if (closeBehavior !== 'ask') {
      setWindowSessionState(closeBehavior === 'exit' ? 'exited' : 'minimized')
      return
    }
    navigateToClientOverlay('close-app')
    if (window.localStorage.getItem(closePromptDateKey) === getLocalDateKey()) {
      setWindowSessionState('minimized')
      return
    }
    setWindowCloseChoice('minimize')
    setSkipWindowClosePromptToday(false)
    setWindowCloseDialogOpen(true)
  }
  const confirmWindowClose = () => {
    if (skipWindowClosePromptToday) window.localStorage.setItem(closePromptDateKey, getLocalDateKey())
    setWindowCloseDialogOpen(false)
    setWindowSessionState(windowCloseChoice === 'minimize' ? 'minimized' : 'exited')
  }
  const cancelWindowClose = () => {
    setWindowCloseDialogOpen(false)
    closeClientOverlay('close-app')
  }
  const closeUpdate = () => {
    if (settingsUpdateOpen) setSettingsUpdateOpen(false)
    else {
      setUpdateReminderClosed(true)
      closeClientOverlay('update-reminder')
    }
  }

  const startUpdate = () => {
    const started = Date.now()
    try { sessionStorage.setItem('game-companion-update-download-start', String(started)) } catch { /* Use the in-memory progress. */ }
    setUpdateProgress(0)
    setUpdateStarted(started)
    preferences.logEvent('开始下载新版本 ' + latestVersion)
  }

  const installUpdate = () => {
    try { sessionStorage.removeItem('game-companion-update-download-start') } catch { /* Use the in-memory progress. */ }
    setUpdateStarted(0)
    setUpdateProgress(0)
    preferences.install(latestVersion)
    closeUpdate()
  }
  return {
    appearance, changeAppearance, sidebarCollapsed, setSidebarCollapsed, maximized, toggleMaximize,
    windowSessionState, setWindowSessionState, updateReminderClosed, setUpdateReminderClosed,
    updateStarted, updateProgress, windowCloseDialogOpen, windowCloseChoice, setWindowCloseChoice,
    skipWindowClosePromptToday, setSkipWindowClosePromptToday, preferences, settingsTab, setSettingsTab,
    settingsUpdateOpen, setSettingsUpdateOpen, openSettings, requestWindowClose, confirmWindowClose,
    cancelWindowClose, closeUpdate, startUpdate, installUpdate,
  }
}
