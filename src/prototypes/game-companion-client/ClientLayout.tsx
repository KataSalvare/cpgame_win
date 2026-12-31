import { ChevronsLeft, ChevronsRight, Gamepad2, Headphones, Search, X } from 'lucide-react'
import voiceActiveHeadphones from './assets/voice-active-headphones.webp'
import { MenuIcon, TITLEBAR_ICON_SIZE } from './components/MenuIcon'
import { WindowsClientFrame, WindowsSidebar, WindowsTitleBar } from '@/components/WindowsClient'
import { closeClientOverlay, navigateToClientOverlay, navigateToProfileSection } from './profileNavigation'
import { AvatarMark } from './components/AvatarMark'
import { ProfileQuickPanel } from './components/ProfileQuickPanel'
import { LoginPage } from './pages/LoginPage'
import { ScreenRecordingFeature } from './components/ScreenRecordingFeature'
import { UpdateEntry } from './components/UpdateEntry'
import { latestVersion } from './data/systemSettingsMockData'
import quickMatchGamepad from './assets/quick-match-gamepad.webp'
import platformLogo from './assets/platform-logo.webp'
import bossTransferEntry from './assets/boss-transfer.webp'
import inviteEntry from './assets/invite-entry.webp'
import inviteEntryStatic from './assets/invite-entry-static.webp'
import { type ClientModel } from './hooks/useClientLogic'
import { renderClientDrawer } from './renderClientDrawer'
import { ClientOverlays } from './ClientOverlays'
import { ClientContent } from './ClientContent'

export function ClientLayout(client: ClientModel) {
  const {
    props, profile, setQuickLogoutOpen, matchPanelOpen, setWebviewDialog, setGlobalSearchOpen,
    searchTrigger, setPersonalCenterRequest, setSelectedRankingUser, setHelpCenterOpen,
    setClubAdminPreviewOpen, isMatching, matchCandidatesAvailable, setCheckoutRechargeOpen,
    setRechargeReturnLabel, setBeanExchangeOpen, unreadPlatformAnnouncementCount, navigation,
    clubVoiceId, activeVoiceServer, setMinimizedVoiceLeaveOpen, account, workbench, noticeMode, social,
    voiceRoomMinimized, clearMinimizedVoice, openVoiceDestination, requestVoiceRoomEntry, openMatchPanel,
    pendingNotificationCount, toggleClientNotifications, activeNavId, appearance, changeAppearance,
    sidebarCollapsed, setSidebarCollapsed, maximized, toggleMaximize, windowSessionState,
    setWindowSessionState, setUpdateReminderClosed, preferences, openSettings, requestWindowClose,
  } = client.layout
  if (props.entryView === 'login') return <LoginPage {...props} appearance={appearance} />
  if (windowSessionState === 'exited') return <div className={`game-client-session-surface game-client-session-surface--exited client-appearance--${appearance}`} aria-label="超速电竞已退出">
    <button type="button" className="game-client-session-launcher" onClick={() => setWindowSessionState('open')}><Gamepad2 size={22} /><span>超速电竞</span></button>
  </div>

  const clientWindow = <WindowsClientFrame
    className={`game-companion-client client-appearance--${appearance}${navigation.page === 'talents' ? ' client-view--talents' : ''}${isMatching ? ' is-matching' : ''}${sidebarCollapsed ? ' is-sidebar-collapsed' : ''}`}
    titleBar={<WindowsTitleBar title="超速电竞" leading={<img className="client-platform-logo" src={platformLogo} alt="" />} onClose={requestWindowClose}
      onMinimize={() => setWindowSessionState('minimized')}
      maximized={maximized}
      onToggleMaximize={toggleMaximize}
      controlIcons={{
        minimize: <MenuIcon name="minimize" size={TITLEBAR_ICON_SIZE} />,
        maximize: <MenuIcon name={maximized ? 'restore' : 'maximize'} size={TITLEBAR_ICON_SIZE} />,
        close: <MenuIcon name="close" size={TITLEBAR_ICON_SIZE} />,
      }}
      actions={<><button type="button" ref={searchTrigger} className="client-titlebar-search" onClick={() => { setGlobalSearchOpen(true); navigateToClientOverlay('global-search') }} aria-label="全局搜索" title="搜索语音房、俱乐部和用户"><Search size={15} /><span>搜索语音房、俱乐部或用户</span></button><button type="button" className="client-titlebar-invite" aria-label="邀请" onClick={() => setWebviewDialog('邀请')}><picture><source srcSet={inviteEntryStatic} media="(prefers-reduced-motion: reduce)" /><img src={inviteEntry} alt="" /></picture></button>
      <button type="button" className="client-titlebar-transfer" aria-label="老板平移" data-overlay-trigger="client-boss-transfer" onClick={() => setWebviewDialog('老板平移')}>
        <img src={bossTransferEntry} alt="" />
      </button>
      {preferences.version !== latestVersion && <UpdateEntry onOpen={() => { setUpdateReminderClosed(false); navigateToClientOverlay('update-reminder') }} />}<ScreenRecordingFeature autoOpen={props.entryView === 'screen-recording'} onOpen={() => navigateToClientOverlay('screen-recording')} onClose={() => closeClientOverlay('screen-recording')} /><button type="button" className="client-titlebar-support" onClick={() => { setHelpCenterOpen(true); navigateToClientOverlay('help-center') }} aria-label="帮助中心" data-tooltip="帮助中心"><MenuIcon name="help" size={TITLEBAR_ICON_SIZE} /></button><button type="button" className="client-titlebar-support client-appearance-toggle" aria-label="黑夜模式" aria-pressed={appearance === 'dark'} data-tooltip={appearance === 'dark' ? '切换为浅色模式' : '切换为黑夜模式'} onClick={() => changeAppearance(appearance === 'dark' ? 'light' : 'dark')}>{<MenuIcon name={appearance === 'dark' ? 'sun' : 'moon'} size={TITLEBAR_ICON_SIZE} />}</button><button type="button" className="client-titlebar-support" onClick={openSettings} data-overlay-trigger="client-system-settings" aria-label="系统设置" data-tooltip="系统设置"><MenuIcon name="settings" size={TITLEBAR_ICON_SIZE} /></button><button type="button" className="client-titlebar-support" onClick={social.openPlatformSupport} aria-label="平台客服" data-tooltip="平台客服"><MenuIcon name="support" size={TITLEBAR_ICON_SIZE} /></button><button type="button" className="workbench-notice-button" aria-label="客户端通知" data-tooltip="客户端通知" aria-expanded={noticeMode !== 'closed'} aria-controls="workbench-notifications" onClick={toggleClientNotifications}><MenuIcon name="notification" size={TITLEBAR_ICON_SIZE} /><span className="workbench-notice-count">{pendingNotificationCount}</span></button></>} />}
    sidebar={<WindowsSidebar
      collapsed={sidebarCollapsed}
      toggle={<button type="button" className="client-sidebar-toggle" aria-label={sidebarCollapsed ? '展开菜单' : '折叠菜单'} title={sidebarCollapsed ? '展开菜单' : '折叠菜单'} aria-expanded={!sidebarCollapsed} onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}>{sidebarCollapsed ? <ChevronsRight size={20} strokeWidth={1.7} /> : <ChevronsLeft size={20} strokeWidth={1.7} />}</button>}
      items={[
        { id: 'quick-match', label: isMatching ? (matchCandidatesAvailable ? '等待选人' : '匹配中') : '自助下单', icon: <img className="client-quick-match-icon" src={quickMatchGamepad} alt="" />, group: 'quick-match', groupTitle: '', variant: 'primary' },
        { id: 'home', label: '首页', icon: <MenuIcon name="home" />, group: 'main', groupTitle: '' },
        { id: 'talents', label: '大神', icon: <MenuIcon name="talents" />, group: 'main' },
        { id: 'ranking', label: '排行榜', icon: <MenuIcon name="ranking" />, group: 'main' },
        { id: 'announcements', label: '公告', icon: <MenuIcon name="announcements" />, group: 'main', badge: unreadPlatformAnnouncementCount },
        { id: 'woodpecker', label: '鹰眼大厅', icon: <MenuIcon name="woodpecker" />, group: 'main' },
        { id: 'messages', label: '消息', icon: <MenuIcon name="messages" />, group: 'main', badge: social.totalUnread },
        { id: 'voice-room', label: '我的房间', icon: <MenuIcon name="voice-room" />, group: 'main' },
        { id: 'profile', label: '个人中心', icon: <MenuIcon name="profile" />, group: 'account', groupTitle: '' },
        { id: 'wallet', label: '我的钱包', icon: <MenuIcon name="wallet" />, group: 'account' },
        { id: 'orders', label: '我的订单', icon: <MenuIcon name="orders" />, group: 'account' },
        { id: 'workbench', label: '陪玩工作台', icon: <MenuIcon name="workbench" />, group: 'workbench', groupTitle: '', badge: workbench.pending },
        { id: 'club-admin', label: '俱乐部后台', icon: <MenuIcon name="club-admin" />, group: 'workbench' },
      ]}
      activeId={matchPanelOpen || isMatching ? 'quick-match' : activeNavId}
      onSelect={(id) => { setSelectedRankingUser(null); return id === 'club-admin' ? setClubAdminPreviewOpen(true) : id === 'quick-match' ? openMatchPanel() : id === 'home' ? navigation.goHome() : id === 'voice-room' ? requestVoiceRoomEntry() : navigation.goToPage(id as 'workbench' | 'ranking' | 'talents' | 'profile' | 'wallet' | 'orders' | 'messages' | 'announcements' | 'woodpecker') }}
      footer={<>{voiceRoomMinimized && <div className="voice-minimized-wrapper"><button type="button" className="voice-minimized-float" aria-label="返回语音房" title={sidebarCollapsed ? "返回语音房" : undefined} onClick={() => { if (clubVoiceId) openVoiceDestination(clubVoiceId); else { clearMinimizedVoice(); navigation.goToVoiceRoom(activeVoiceServer) } }}><Headphones size={17} /><img className="voice-minimized-float__icon" src={voiceActiveHeadphones} alt="" /><span>语音聊天中</span><small>点击返回语音房</small></button><button type="button" className="voice-minimized-close" aria-label="退出语音房" title="退出语音房" onClick={() => setMinimizedVoiceLeaveOpen(true)}><X size={14} /></button></div>}<ProfileQuickPanel initialOpen={props.entryView === 'quick-panel'} profile={profile} diamondBalance={account.diamondBalance} beanBalance={account.beanBalance} onNavigate={(action) => { if (action === 'logout') { setQuickLogoutOpen(true) } else if (action === 'friends') { navigation.goToPage('messages'); window.setTimeout(() => { window.location.hash = 'page=messages&tab=friends' }, 100) } else if (action === 'fans' || action === 'following') { setPersonalCenterRequest((current) => ({ ...current, entryView: 'profile-social', section: 'favorites', socialTab: action === 'fans' ? 'fans' : 'users', version: current.version + 1 })); navigateToProfileSection('favorites', undefined, action === 'fans' ? 'fans' : 'users') } else if (action === 'wealth') { setPersonalCenterRequest((current) => ({ ...current, entryView: 'profile-wealth', section: 'wealth', socialTab: 'clubs', version: current.version + 1 })); navigateToProfileSection('wealth') } else if (action === 'profile') { setPersonalCenterRequest((current) => ({ ...current, entryView: 'profile', section: 'profile', socialTab: 'clubs', version: current.version + 1 })); navigation.goToPage('profile') } else if (action === 'recharge') { setRechargeReturnLabel('返回'); setCheckoutRechargeOpen(true) } else if (action === 'withdraw') navigation.openBeanWithdraw(); else setBeanExchangeOpen(true) }}>{profile.avatarDataUrl ? <img src={profile.avatarDataUrl} alt="" /> : <AvatarMark initials={profile.initials} size="md" isDemoUser />}</ProfileQuickPanel></>}
    />}
    rightPanel={renderClientDrawer(client.drawer)}
    rightPanelWidth="var(--client-profile-drawer-width)"
    overlayLayer={<ClientOverlays {...client.overlays} />}
  >
    <ClientContent {...client.content} />
  </WindowsClientFrame>

  const minimized = windowSessionState === 'minimized'
  return <div className={`game-client-session-surface client-appearance--${appearance}`}>
    <div className={`game-client-window${maximized ? ' is-maximized' : ''}`} hidden={minimized}>
      {clientWindow}
    </div>
    {minimized && <div className="game-client-session-taskbar" aria-label="超速电竞已最小化到托盘">
      <button type="button" className="game-client-session-app" aria-label="从托盘恢复超速电竞" title="超速电竞" onClick={() => setWindowSessionState('open')}><Gamepad2 size={18} /></button>
    </div>}
  </div>
}
