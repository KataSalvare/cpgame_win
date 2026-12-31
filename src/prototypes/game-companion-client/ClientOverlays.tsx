import { Headphones } from 'lucide-react'
import { DialogPanel, NotificationToast } from '@/components/WindowsClient'
import { ConfirmationDialog } from '@/prototypes/game-companion-client/components/ConfirmationDialog'
import { BeanExchangePanel } from './pages/wallet/BeanExchangePanel'
import { BeanWithdrawPanel } from './pages/wallet/BeanWithdrawPanel'
import { closeClientOverlay } from './profileNavigation'
import { AvatarMark } from './components/AvatarMark'
import { GiftPanel } from './components/GiftPanel'
import { GiftAnimation } from './components/GiftAnimation'
import { ClubSupportChatPanel } from './components/chat/ClubSupportChatPanel'
import { ClubSupportSelectionDialog } from './components/chat/ClubSupportSelectionDialog'
import { VoiceRoomPasswordDialog } from './pages/voice-room/VoiceRoomPasswordDialog'
import { clubs, servicesByCompanion } from './data/mockData'
import { RechargePage } from './pages/wallet/RechargePage'
import { ClubGroupApplicationDialog } from './components/ClubGroupApplicationDialog'
import { FeedbackToast } from './components/FeedbackToast'
import { MatchPanel } from './pages/MatchPanel'
import { GlobalSearchPanel } from './components/GlobalSearchPanel'
import { UserNameWithLevel } from './components/UserNameWithLevel'
import { IdentityVerificationFlow } from './pages/IdentityVerificationFlow'
import { PlatformSupportDialog } from './components/PlatformSupportDialog'
import { HelpCenterDialog } from './components/HelpCenterDialog'
import { SystemSettingsDialog } from './components/SystemSettingsDialog'
import { latestVersion } from './data/systemSettingsMockData'
import { WorkbenchNotifications } from './components/WorkbenchNotifications'
import { WorkbenchOrderActionDialog } from './components/WorkbenchOrderActionDialog'
import clubAdminDashboardReference from './assets/club-admin-dashboard-reference.webp'
import { type ClientModel } from './hooks/useClientLogic'
import { clubNameFor, PENDING_SEARCH_USER_KEY } from './clientConstants'

const updateNotes = [
  '优化首页浏览体验', '优化游戏筛选体验', '优化俱乐部信息展示', '优化陪玩资料展示', '优化搜索体验',
  '优化消息展示', '优化好友列表体验', '优化语音房体验', '优化订单信息展示', '优化个人中心体验',
  '优化钱包页面展示', '优化通知提醒', '优化设置页面体验', '提升客户端运行稳定性', '修复部分已知问题',
]

export function ClientOverlays({
  props, navigate, profileIdentityRoute, profileIdentityFlowRoute, pageState, setPageState,
  setSettingsTab, pendingVoiceRoomEntry, setPendingVoiceRoomEntry, premiumCardToast, setPremiumCardToast,
  quickLogoutOpen, setQuickLogoutOpen, giftAnimation, setGiftAnimation, giftToast, setGiftToast,
  matchPanelOpen, setMatchPanelOpen, hideMatchClubSelector, webviewDialog, setWebviewDialog,
  globalSearchOpen, setGlobalSearchOpen, closeSearch, setSelectedSearchUser, platformSupportOpen,
  helpCenterOpen, clubSupportSelectionOpen, setClubSupportSelectionOpen, clubSupportChatOpen,
  setClubSupportChatOpen, companionChatOpen, setCompanionChatOpen, setChatCompanionId,
  setChatConversationOverride, clubAdminPreviewOpen, setClubAdminPreviewOpen, clubGroupApplication,
  setClubGroupApplication, clubGroupApplicationNotice, setClubGroupApplicationNotice,
  closePlatformSupport, closeHelpCenter, closeClientNotifications, isMatching, setIsMatching,
  setMatchCandidatesAvailable, checkoutRechargeOpen, setCheckoutRechargeOpen, rechargeReturnLabel,
  setRechargeReturnLabel, giftPanelOpen, setGiftPanelOpen, giftRecipients, fixedGiftRecipient,
  giftAnchor, giftPanelKey, beanExchangeOpen, setBeanExchangeOpen, navigation, closeSettings,
  clubVoiceId, setClubVoiceId, activeVoiceServer, minimizedVoiceLeaveOpen, setMinimizedVoiceLeaveOpen,
  account, workbench, noticeMode, setNotificationsRead, voiceCallNotifications,
  setVoiceCallNotifications, pendingRoomEntry, setPendingRoomEntry, roomEntryError, setRoomEntryError,
  voiceCallDialogOpen, setVoiceCallDialogOpen, selectedVoiceCallId, setSelectedVoiceCallId, social,
  clearMinimizedVoice, confirmVoiceRoomEntry, companionChatConversation, openGiftPanel,
  expandFloatingChat, openVoiceCallNotification, pendingChannel, completeRoomEntry, openRoom,
  enterVoiceCallRoom, match, rechargeBackdropPage, rechargeLabels, isRechargeModalOpen,
  closeRechargeModal, globalSearchUsers, searchableVoiceRooms, appearance, changeAppearance,
  updateReminderClosed, updateStarted, updateProgress, windowCloseDialogOpen, windowCloseChoice,
  setWindowCloseChoice, skipWindowClosePromptToday, setSkipWindowClosePromptToday, preferences,
  settingsTab, settingsUpdateOpen, setSettingsUpdateOpen, confirmWindowClose, cancelWindowClose,
  closeUpdate, startUpdate, installUpdate,
}: ClientModel['overlays']) {
  return <>
      {webviewDialog && <DialogPanel
        overlayId={webviewDialog === '邀请' ? 'client-invite' : 'client-boss-transfer'}
        title={webviewDialog}
        className="client-webview-dialog"
        onClose={() => setWebviewDialog(null)}
        onEscape={() => setWebviewDialog(null)}
      >
        <div className="client-webview-placeholder">webview加载H5页面</div>
      </DialogPanel>}
      <ClubGroupApplicationDialog group={clubGroupApplication} onClose={() => setClubGroupApplication(null)} onApply={(group, reason) => { social.applyToClubGroup(group.id, reason); setClubGroupApplicationNotice(`已提交加入「${group.name}」的申请`) }} />
      {clubGroupApplicationNotice && <FeedbackToast message={clubGroupApplicationNotice} variant="success" onDismiss={() => setClubGroupApplicationNotice('')} />}
      {settingsTab && <SystemSettingsDialog session={preferences} tab={settingsTab}
        appearance={appearance} onChangeAppearance={changeAppearance}
        onTabChange={setSettingsTab} onClose={closeSettings}
        onLogout={() => navigate('/game-companion-login')} onUpdate={() => setSettingsUpdateOpen(true)} />}
      {(settingsUpdateOpen || props.entryView === 'update-reminder' && !updateReminderClosed) && <DialogPanel
        overlayId="client-update-reminder" className="client-update-reminder-dialog" title="更新提醒"
        onClose={closeUpdate} onEscape={closeUpdate} width={440}
        footer={(!updateStarted || updateProgress >= 100) && <>
          <button type="button" className="client-button client-button--secondary" onClick={closeUpdate}>{updateStarted ? '稍后安装' : '稍后提醒'}</button>
          <button type="button" className="client-button client-button--primary" onClick={updateStarted ? installUpdate : startUpdate}>{updateStarted ? '立即安装' : '立即更新'}</button>
        </>}>
        <p className="client-update-version">发现新版本 {latestVersion}</p>
        <div className="client-update-notes" role="region" aria-label="更新内容" tabIndex={0}>{updateNotes.map((note, index) => <p key={note}>{index + 1}. {note}</p>)}</div>
        {updateStarted > 0 && (updateProgress >= 100 ? <p className="client-update-download" role="status">下载完成，请安装新版本。</p> : <div className="client-update-download"><div className="client-update-download__label"><span>正在下载更新</span><span>{updateProgress}%</span></div><div className="client-update-download__track" role="progressbar" aria-label="下载更新" aria-valuemin={0} aria-valuemax={100} aria-valuenow={updateProgress}><span style={{ width: `${updateProgress}%` }} /></div></div>)}
      </DialogPanel>}
      {windowCloseDialogOpen && <ConfirmationDialog overlayId="client-window-close" title="关闭超速电竞" onCancel={cancelWindowClose} onConfirm={confirmWindowClose} confirmLabel="确定">
        <div className="window-close-options" role="radiogroup" aria-label="关闭方式">
          <label className={`window-close-option${windowCloseChoice === 'minimize' ? ' is-selected' : ''}`}><input type="radio" name="window-close-choice" value="minimize" checked={windowCloseChoice === 'minimize'} onChange={() => setWindowCloseChoice('minimize')} /><span>最小化到托盘</span></label>
          <label className={`window-close-option${windowCloseChoice === 'exit' ? ' is-selected' : ''}`}><input type="radio" name="window-close-choice" value="exit" checked={windowCloseChoice === 'exit'} onChange={() => setWindowCloseChoice('exit')} /><span>退出超速电竞</span></label>
        </div>
        <label className="window-close-skip"><input type="checkbox" checked={skipWindowClosePromptToday} onChange={(event) => setSkipWindowClosePromptToday(event.target.checked)} /><span>今日不再提示</span></label>
      </ConfirmationDialog>}
      {minimizedVoiceLeaveOpen && <ConfirmationDialog overlayId="voice-minimized-leave" title="退出语音房" message="退出房间后将断开语音连接，确定退出吗？" confirmLabel="退出房间" onCancel={() => setMinimizedVoiceLeaveOpen(false)} onConfirm={() => { social.leaveVoice(); setMinimizedVoiceLeaveOpen(false); setClubVoiceId(null); clearMinimizedVoice() }} />}
      {pendingVoiceRoomEntry && <ConfirmationDialog overlayId="voice-room-entry-confirm" title="切换语音房" message={<>你当前正在 <strong>{clubVoiceId ? clubNameFor(clubVoiceId) : activeVoiceServer === 'personal' ? '我的房间' : navigation.club.name}</strong> 的语音房，切换至 <strong>{pendingVoiceRoomEntry.clubName}</strong> 会<strong>离开当前语音房、断开语音连接</strong>，是否确认切换？</>} confirmLabel="确认" onCancel={() => setPendingVoiceRoomEntry(null)} onConfirm={confirmVoiceRoomEntry} />}
      {quickLogoutOpen && <ConfirmationDialog overlayId="quick-logout-confirmation" title="退出登录" message="确认退出当前账号并返回登陆页吗？" confirmLabel="确认退出" onCancel={() => setQuickLogoutOpen(false)} onConfirm={() => navigate('/game-companion-login')} />}
      {giftAnimation > 0 && <GiftAnimation key={`gift-animation-${giftAnimation}`} onFinished={() => setGiftAnimation(0)} />}
      {giftToast > 0 && <NotificationToast variant="success" message="赠送成功！" />}
      {premiumCardToast && <NotificationToast variant="success" message={premiumCardToast} onDismiss={() => setPremiumCardToast(null)} />}
      {workbench.orderAction && <WorkbenchOrderActionDialog key={`${workbench.orderAction.id}-${workbench.orderAction.action}`} logic={workbench} />}
      {clubAdminPreviewOpen && <DialogPanel overlayId="club-admin-dashboard-preview" title="俱乐部后台" onClose={() => setClubAdminPreviewOpen(false)} width={1680} className="club-admin-preview-dialog">
        <div className="club-admin-preview-dialog__image-wrap">
          <img src={clubAdminDashboardReference} alt="俱乐部后台工作台示例" />
          <span className="club-admin-preview-dialog__watermark">使用webview直接加载俱乐部后台，并带入用户登录token。需要持久化，关闭弹窗再次打开，能停留在原有菜单上</span>
        </div>
      </DialogPanel>}
      <PlatformSupportDialog open={platformSupportOpen} onClose={closePlatformSupport} />
      <HelpCenterDialog open={helpCenterOpen} onClose={closeHelpCenter} />
      {globalSearchOpen && <GlobalSearchPanel
        clubs={clubs}
        rooms={searchableVoiceRooms}
        users={globalSearchUsers}
        onClose={closeSearch}
        onOpenClub={(clubId) => { setSelectedSearchUser(null); setGlobalSearchOpen(false); navigation.openClub(clubId) }}
        onOpenRoom={(roomId) => { setSelectedSearchUser(null); setGlobalSearchOpen(false); social.selectVoiceRoom(roomId); navigation.goToPage('voice-room') }}
        onOpenUser={(user) => {
          setGlobalSearchOpen(false)
          setSelectedSearchUser(user)
          window.sessionStorage.setItem(PENDING_SEARCH_USER_KEY, JSON.stringify(user))
          navigation.goToPage('messages')
        }}
      />}
      {clubSupportSelectionOpen && <ClubSupportSelectionDialog onClose={() => { setClubSupportSelectionOpen(false); if (props.entryView === 'club-support') window.location.hash = 'page=messages' }} onConsult={() => { setClubSupportSelectionOpen(false); social.markConversationRead('direct-club-support'); setClubSupportChatOpen(true) }} />}
      {clubSupportChatOpen && <ClubSupportChatPanel sendMode={preferences.settings.chatSendMode} onOpenGift={(recipient, anchor) => openGiftPanel([], recipient, anchor)} onExpand={expandFloatingChat} onRecall={(messageId) => social.recallChatMessage('direct-club-support', messageId)} conversation={social.conversations.find((item) => item.id === 'direct-club-support')} orders={account.orders} onClose={() => { setClubSupportChatOpen(false); closeClientOverlay('club-support') }} onSend={(kind, content, duration, replyTo) => social.sendChatMessageToConversation('direct-club-support', kind, content, duration, replyTo)} onSendOrder={(order) => social.sendSupportCardToConversation('direct-club-support', order)} onReview={(messageId, rating, submitted) => social.updateSupportReviewInConversation('direct-club-support', messageId, rating, submitted)} />}
      {companionChatOpen && companionChatConversation && <ClubSupportChatPanel sendMode={preferences.settings.chatSendMode} onOpenGift={(recipient, anchor) => openGiftPanel([], recipient, anchor)} onExpand={expandFloatingChat} onRecall={(messageId) => social.recallChatMessage(companionChatConversation.id, messageId)} conversation={companionChatConversation} orders={account.orders} onClose={() => { setCompanionChatOpen(false); setChatCompanionId(null); setChatConversationOverride(null) }} onSend={(kind, content, duration, replyTo) => social.sendChatMessageToConversation(companionChatConversation.id, kind, content, duration, replyTo)} onSendOrder={(order) => social.sendSupportCardToConversation(companionChatConversation.id, order)} onReview={(messageId, rating, submitted) => social.updateSupportReviewInConversation(companionChatConversation.id, messageId, rating, submitted)} />}
      <MatchPanel
      open={matchPanelOpen}
      hideClubSelector={hideMatchClubSelector}
      matching={isMatching}
      onCandidatesAvailable={setMatchCandidatesAvailable}
      logic={match}
      onMinimize={() => setMatchPanelOpen(false)}
      onRestore={() => setMatchPanelOpen(true)}
      onStartMatching={() => setIsMatching(true)}
      onGoToVoiceRoom={() => { setIsMatching(true); setMatchPanelOpen(false); navigation.goToPage('voice-room'); const params = new URLSearchParams(window.location.hash.slice(1)); params.set('tool', 'quick-match'); window.location.hash = params.toString() }}
      onCancel={() => { setIsMatching(false); setMatchPanelOpen(false); navigation.goHome() }}
      onContactCompanion={(companion) => {
        setChatCompanionId(null)
        setChatConversationOverride({ title: companion.name, initials: companion.initials })
        social.startDirectMessageToUser(companion.id, companion.name, companion.initials, `你好，我想和你聊聊本次匹配的服务。`)
        setCompanionChatOpen(true)
      }}
      onChooseCompanions={(companionIds) => {
        const selected = match.selectedService
        const servicesFor = (id: string) => servicesByCompanion[id] ?? []
        const serviceFor = (id: string) => {
          const services = servicesFor(id)
          return services.find((item) => item.gameId === match.gameId && item.playName === selected?.playName && item.levelName === selected?.levelName && item.unit === selected?.unit)
            ?? services.find((item) => item.gameId === match.gameId && item.playName === selected?.playName)
            ?? services.find((item) => item.gameId === match.gameId)
            ?? services[0]
        }
        const primaryId = companionIds.find((id) => serviceFor(id)) ?? companionIds[0]
        const service = serviceFor(primaryId) ?? selected
        if (!service) return
        setMatchPanelOpen(false)
        setIsMatching(false)
        navigation.beginMatchOrder(service.id, [primaryId, ...companionIds.filter((id) => id !== primaryId)])
      }}
      />
      {navigation.page === 'wallet' && navigation.panel === 'bean-withdraw' && <BeanWithdrawPanel balance={account.availableBeanBalance} onWithdraw={account.withdrawBeans} onClose={navigation.closePanel} />}
      {(beanExchangeOpen || navigation.panel === 'bean-exchange') && <BeanExchangePanel beanBalance={account.availableBeanBalance} onExchange={account.exchangeBeans} onClose={() => { setBeanExchangeOpen(false); if (navigation.page === 'wallet' && navigation.panel === 'bean-exchange') window.location.hash = 'page=wallet' }} />}
      {isRechargeModalOpen && <RechargePage presentation="modal" pageState={pageState} onRetry={() => setPageState('normal')} diamondBalance={account.diamondBalance} coupons={account.coupons} onBack={closeRechargeModal} backLabel={checkoutRechargeOpen ? rechargeReturnLabel : rechargeLabels[rechargeBackdropPage] ?? '返回钱包'} onComplete={account.completeRecharge} />}
      <GiftPanel onSuccess={(gift, quantity, recipient) => {
        setGiftToast((value) => value + 1)
        setGiftAnimation((value) => value + 1)
        if (giftAnchor?.closest('.chat-composer') && social.selectedConversation?.kind === 'direct') {
          social.sendChatGiftMessage({ id: gift.id, name: gift.name, quantity })
        } else if (giftAnchor?.closest('.room-chat-composer')) {
          social.sendRoomGiftMessage(`你 给 ${recipient.name} 赠送了 ${gift.name} ×${quantity}`)
        }
      }} key={giftPanelKey} open={giftPanelOpen} recipients={giftRecipients} fixedRecipient={fixedGiftRecipient} anchor={giftAnchor} balance={account.diamondBalance} onClose={() => setGiftPanelOpen(false)} onPay={(gift, quantity, recipient, amount) => account.payGift(`${gift.name} × ${quantity}`, recipient.name, amount)} onRecharge={() => { setGiftPanelOpen(false); setRechargeReturnLabel('返回送礼'); setCheckoutRechargeOpen(true) }} />
      {pendingRoomEntry && pendingChannel && <VoiceRoomPasswordDialog
        key={pendingChannel.id}
        channel={pendingChannel}
        onClose={() => setPendingRoomEntry(null)}
        onConfirm={() => completeRoomEntry(pendingRoomEntry)}
      />}
      {roomEntryError && <NotificationToast message={roomEntryError} onDismiss={() => setRoomEntryError('')} />}
      <WorkbenchNotifications logic={workbench} mode={pendingRoomEntry ? 'closed' : noticeMode} voiceCallNotifications={voiceCallNotifications} voiceInvitations={social.voiceInvitations} onMarkAllRead={() => setNotificationsRead(true)} onClose={closeClientNotifications} onOpenVoiceCall={openVoiceCallNotification} onIgnoreVoiceCall={() => setVoiceCallNotifications([])} onIgnoreVoiceInvitation={social.ignoreVoiceInvitation} onAcceptVoiceInvitation={invitation => openRoom(invitation.roomId, invitation.channelId ?? social.voiceRooms.find(room => room.id === invitation.roomId)?.channels[0]?.id ?? '', { invitation })} />
      {!pendingRoomEntry && voiceCallDialogOpen && voiceCallNotifications.length > 0 && <DialogPanel overlayId="voice-call-notification" title="呼叫通知" onClose={() => setVoiceCallDialogOpen(false)} width={500} footer={<><button type="button" className="client-button client-button--secondary" onClick={() => setVoiceCallDialogOpen(false)}>稍后</button><button type="button" className="client-button client-button--primary" onClick={() => enterVoiceCallRoom(selectedVoiceCallId)}>加入房间</button></>}>
        <div className="support-queue-summary"><Headphones size={18} /><strong>{voiceCallNotifications.length} 位好友邀请你加入语音房</strong></div>
        <div className="voice-call-invite-list" role="radiogroup" aria-label="选择要加入的用户房间">{voiceCallNotifications.map((invite) => <label className={`voice-call-invite${selectedVoiceCallId === invite.id ? ' is-selected' : ''}`} key={invite.id}>
          <input type="radio" name="voice-call-invite" value={invite.id} checked={selectedVoiceCallId === invite.id} onChange={() => setSelectedVoiceCallId(invite.id)} />
          <AvatarMark initials={invite.callerInitials} size="sm" />
          <span className="voice-call-invite__content"><strong><UserNameWithLevel name={invite.callerName} identityId={invite.callerName} /></strong><small>{invite.roomName} · {invite.channelName}</small></span>
          <span className="voice-call-invite__action">加入</span>
        </label>)}</div>
      </DialogPanel>}
      {props.entryView === 'identity-verification' && (!profileIdentityRoute || profileIdentityFlowRoute) && <IdentityVerificationFlow onClose={profileIdentityFlowRoute ? () => window.location.hash = 'page=profile' : undefined} />}
    </>
}
