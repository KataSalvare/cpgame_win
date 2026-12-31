import { CheckoutPage } from './pages/orders/CheckoutPage'
import { OrdersPage } from './pages/orders/OrdersPage'
import { PersonalCenterPage } from './pages/profile/PersonalCenterPage'
import { WalletPage } from './pages/wallet/WalletPage'
import { navigateToClientOverlay } from './profileNavigation'
import { ClubDetailPage } from './pages/ClubDetailPage'
import { RankingPage } from './pages/RankingPage'
import { TalentsPage } from './pages/TalentsPage'
import { HomePage } from './pages/HomePage'
import { MessagesPage } from './pages/messages/MessagesPage'
import { VoiceRoomsPage } from './pages/voice-room/VoiceRoomsPage'
import { servicesByCompanion } from './data/mockData'
import { CouponsPage } from './pages/wallet/CouponsPage'
import { PremiumCardsPage } from './pages/wallet/PremiumCardsPage'
import { premiumCards } from './data/storeMockData'
import { AnnouncementsPage } from './pages/AnnouncementsPage'
import { WoodpeckerPage } from './pages/WoodpeckerPage'
import { clubAnnouncementCategories, clubAnnouncements, platformAnnouncementCategories, platformAnnouncements } from './data/announcementMockData'
import { WorkbenchPage } from './pages/WorkbenchPage'
import { type ClientModel } from './hooks/useClientLogic'

export function ClientContent({
  props, navigate, profileIdentityInfoRoute, setPageState, profile, saveProfile, boundPhone,
  setBoundPhone, endedDeviceIds, setEndedDeviceIds, selectedOrderId, setSelectedOrderId,
  setSelectedPremiumCardId, setPremiumCardToast, personalCenterRequest, setSelectedSearchUser,
  setSelectedRankingUser, setPlatformSupportOpen, setClubSupportSelectionOpen, onboardingApplications,
  setOnboardingApplications, examCandidateOrderRecords, setExamCandidateOrderRecords,
  examProctorOrderRecords, setExamProctorOrderRecords, selectedExamOrder, setSelectedExamOrder,
  setCompanionChatOpen, setChatCompanionId, setChatConversationOverride, setCheckoutRechargeOpen,
  setRechargeReturnLabel, checkoutRechargePromptDismissed, setCheckoutRechargePromptDismissed,
  setBeanExchangeOpen, readAnnouncementIds, setReadAnnouncementIds, markAnnouncementsRead, navigation,
  clubVoiceId, activeVoiceServer, setActiveVoiceServer, setStandaloneMinimized, account, workbench,
  voiceCallNotifications, social, leaveVoiceRoomPage, requestVoiceRoomEntry, selectClubTab, exitClubHall,
  openGiftPanel, openClubSupportChat, openVoiceCallNotification, openRoom, blockedProfiles, match,
  openMatchPanel, orderService, checkoutCompanions, rechargeBackdropPage, isWalletPage, backdropState,
  preferences, openSettings,
}: ClientModel['content']) {
  const voiceRoom = <VoiceRoomsPage
    embedded={navigation.inClubHall}
    onOpenVoiceRoom={openRoom}
    onSwitchServer={(source) => { social.switchVoiceServer(source); setActiveVoiceServer(source) }}
    settings={preferences.settings}
    onChangeSettings={preferences.changeSettings}
    onOpenSettings={openSettings}
    logic={social}
    ownerSource={activeVoiceServer}
    userPerspective={props.entryView === 'club-voice-room-user'}
    customerServicePerspective={props.entryView === 'club-voice-room-customer-service'}
    callNotificationCount={voiceCallNotifications.length}
    onOpenCallNotifications={openVoiceCallNotification}
    pageState={backdropState}
    onRetry={() => setPageState('normal')}
    onOrder={navigation.beginOrder}
    onExitVoice={navigation.inClubHall ? exitClubHall : leaveVoiceRoomPage}
    onOpenClubSupport={openClubSupportChat}
    onChatWithCompanion={(id) => {
      social.startDirectMessageWithCompanion(id)
      if (!navigation.inClubHall) {
        setStandaloneMinimized(true)
        window.sessionStorage.setItem('voice-room-minimized', 'true')
      }
      navigation.goToPage('messages')
    }}
    onOpenGift={openGiftPanel}
  />
  return <>
    {rechargeBackdropPage === 'ranking' ? <RankingPage profile={profile} pageState={backdropState} onRetry={() => setPageState('normal')} onOpenUser={(name) => { setSelectedSearchUser(null); setSelectedRankingUser(name) }} /> : rechargeBackdropPage === 'workbench' ? <WorkbenchPage onEnterMatchRoom={() => requestVoiceRoomEntry()} logic={workbench} pageState={backdropState} onRetry={() => setPageState('normal')} balance={account.beanBalance} availableBeanBalance={account.availableBeanBalance} pendingBeanSettlementBalance={account.pendingBeanSettlementBalance} entries={account.beanTransactions} onWithdraw={account.withdrawBeans} onOpenExchange={() => setBeanExchangeOpen(true)} onContactMatch={(request) => { setChatCompanionId(null); setChatConversationOverride({ title: request.player, initials: request.playerInitials }); social.startDirectMessageToUser(`workbench-match-${request.id}`, request.player, request.playerInitials, `你好，关于匹配请求 ${request.id}，我们可以在这里沟通。`); setCompanionChatOpen(true) }} initialTab={navigation.applyService ? '服务管理' : props.entryView === 'workbench-matches' ? '匹配请求' : props.entryView === 'workbench-orders' ? '订单' : props.entryView === 'workbench-services' || props.entryView === 'workbench-apply-service' ? '服务管理' : '总览'} initialApplicationOpen={navigation.applyService} onTabChange={(tab) => { const tabValue = tab === '匹配请求' ? 'matches' : tab === '订单' ? 'orders' : tab === '服务管理' ? 'services' : tab === '总览' ? '' : null; if (tabValue === null) return; window.location.hash = tabValue ? `page=workbench&workbenchTab=${tabValue}` : 'page=workbench' }} onApplicationClose={() => { window.location.hash = 'page=workbench&workbenchTab=services' }} /> : rechargeBackdropPage === 'woodpecker' ? <WoodpeckerPage profile={profile} pageState={backdropState} onRetry={() => setPageState('normal')} /> : rechargeBackdropPage === 'announcements' ? <AnnouncementsPage kind="platform" announcements={platformAnnouncements} categories={platformAnnouncementCategories} pageState={backdropState} readIds={readAnnouncementIds} onRead={(id) => setReadAnnouncementIds((ids) => ids.includes(id) ? ids : [...ids, id])} onReadAll={() => markAnnouncementsRead(platformAnnouncements)} onRetry={() => setPageState('normal')} /> : rechargeBackdropPage === 'club-announcements' ? <AnnouncementsPage kind="club" clubName={navigation.club.name} announcements={clubAnnouncements.filter((item) => !item.clubId || item.clubId === navigation.clubId)} categories={clubAnnouncementCategories} pageState={backdropState} readIds={readAnnouncementIds} onRead={(id) => setReadAnnouncementIds((ids) => ids.includes(id) ? ids : [...ids, id])} onReadAll={() => markAnnouncementsRead(clubAnnouncements.filter((item) => !item.clubId || item.clubId === navigation.clubId))} onRetry={() => setPageState('normal')} onBack={() => navigation.goToPage('club-detail')} /> : rechargeBackdropPage === 'messages' ? <MessagesPage sendMode={preferences.settings.chatSendMode} onOpenVoiceRoom={openRoom} orders={account.orders} logic={social} pageState={backdropState} onRetry={() => setPageState('normal')} onOrder={navigation.beginOrder} onOpenGift={openGiftPanel} /> : rechargeBackdropPage === 'voice-room' ? voiceRoom : rechargeBackdropPage === 'profile' ? <PersonalCenterPage
      key={personalCenterRequest.version}
      initialSection={personalCenterRequest.section}
      initialRecruitmentOpen={personalCenterRequest.recruitmentOpen}
      initialClubApplicationOpen={props.entryView === 'profile-club-onboarding'}
      initialSecurityView={profileIdentityInfoRoute ? 'real-name' : personalCenterRequest.securityView}
      initialSocialTab={personalCenterRequest.socialTab}
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      profile={profile}
      onSaveProfile={saveProfile}
      orders={account.orders}
      diamondBalance={account.diamondBalance}
      beanBalance={account.beanBalance}
      onOpenWallet={() => navigation.goToPage('wallet')}
      onOpenOrders={() => navigation.goToPage('orders')}
      onOpenFriends={() => { navigation.goToPage('messages'); window.setTimeout(() => { window.location.hash = 'page=messages&tab=friends' }, 100) }}
      onOpenClub={navigation.openClub}
      boundPhone={boundPhone}
      onSaveBoundPhone={setBoundPhone}
      endedDeviceIds={endedDeviceIds}
      onEndDevice={(deviceId) => setEndedDeviceIds((ids) => ids.includes(deviceId) ? ids : [...ids, deviceId])}
      blockedProfiles={blockedProfiles}
      onUnblockProfile={social.unblockProfile}
      onAssessmentChat={(id) => { setChatCompanionId(id); social.startDirectMessageWithCompanion(id); setCompanionChatOpen(true) }}
      onAssessmentRecharge={() => navigation.goToPage('recharge', 'profile')}
      onAssessmentPay={account.payAssessment}
      onboardingApplications={onboardingApplications}
      onSubmitOnboarding={(submission) => setOnboardingApplications(records => [{ ...submission, id: `application-${Date.now()}`, submittedAt: new Date().toISOString() }, ...records])}
      onNotify={setPremiumCardToast}
      onOpenSupport={() => { setPlatformSupportOpen(true); navigateToClientOverlay('platform-support') }}
      onLogout={() => navigate('/game-companion-login')}
    /> : isWalletPage ? <WalletPage
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      diamondBalance={account.diamondBalance}
      beanBalance={account.beanBalance}
      availableBeanBalance={account.availableBeanBalance}
      pendingBeanSettlementBalance={account.pendingBeanSettlementBalance}
      availableCouponCount={account.coupons.filter((coupon) => coupon.status === '可用').length}
      ownedPremiumCardCount={account.ownedPremiumCardIds.length}
      onOpenRecharge={navigation.openDiamondRecharge}
      onOpenDiamondDetails={() => navigation.openWalletLedger('diamond')}
      onOpenBeanDetails={() => navigation.openWalletLedger('bean')}
      onWithdrawBeans={navigation.openBeanWithdraw}
      onExchangeBeans={() => { window.location.hash = 'page=wallet&panel=bean-exchange' }}
      onOpenCoupons={() => navigation.goToPage('coupons')}
      onOpenPremiumCards={() => navigation.goToPage('my-cards')}
    /> : rechargeBackdropPage === 'coupons' ? <CouponsPage
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      coupons={account.coupons}
      onBack={() => navigation.goToPage('wallet')}
    /> : rechargeBackdropPage === 'club-cards' || rechargeBackdropPage === 'my-cards' ? <PremiumCardsPage
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      clubId={navigation.clubId}
      ownedOnly={rechargeBackdropPage === 'my-cards'}
      balance={account.diamondBalance}
      ownedIds={account.ownedPremiumCardIds}
      cardBalances={account.premiumCardBalances}
      onBack={() => navigation.goToPage(rechargeBackdropPage === 'my-cards' ? 'wallet' : 'club-detail')}
      onRecharge={() => navigation.goToPage('recharge', navigation.panel === 'my-cards' ? 'my-cards' : 'club-cards')}
      onPurchase={account.purchasePremiumCard}
      onTopUp={account.rechargePremiumCard}
      onOpenDetails={setSelectedPremiumCardId}
      onNotify={setPremiumCardToast}
    /> : rechargeBackdropPage === 'orders' ? <OrdersPage coupons={account.coupons} onOpenSupport={() => setClubSupportSelectionOpen(true)} onSaveReview={account.saveOrderReview}
      pageState={backdropState}
      initialTab={props.entryView === 'orders-receiving' || props.entryView === 'receiving-order-detail' ? '我的接单' : props.entryView === 'orders-exam-candidate' ? '考生订单' : props.entryView === 'orders-exam-proctor' ? '考官订单' : '我的下单'}
      onTabChange={(tab) => { const value = tab === '我的接单' ? 'receiving' : tab === '考生订单' ? 'exam-candidate' : tab === '考官订单' ? 'exam-proctor' : ''; window.location.hash = value ? `page=orders&orderTab=${value}` : 'page=orders' }}
      onRetry={() => setPageState('normal')}
      orders={account.orders}
      selectedOrderId={selectedOrderId}
      diamondBalance={account.diamondBalance}
      onSelectOrder={(orderId) => { setSelectedOrderId(orderId); if (orderId) window.location.hash = `page=orders&detail=client&order=${encodeURIComponent(orderId)}` }}
      onRequestEarlyEnd={account.requestEarlyEnd}
      onRenewOrder={account.renewOrder}
      onOpenRecharge={() => { setRechargeReturnLabel('返回订单'); setCheckoutRechargeOpen(true) }}
      workbench={workbench}
      examCandidateOrders={examCandidateOrderRecords}
      examProctorOrders={examProctorOrderRecords}
      selectedExamOrderId={selectedExamOrder?.id ?? null}
      onSelectExamOrder={(order, role) => { setSelectedExamOrder(order && role ? { id: order.id, role } : null); setSelectedOrderId(null); workbench.setSelectedOrderId(null) }}
      onCancelExamOrder={(orderId) => setExamCandidateOrderRecords(current => current.map(order => order.id === orderId ? { ...order, status: '已取消' } : order))}
      onSubmitExamMaterials={(orderId, submission) => setExamProctorOrderRecords(current => current.map(order => order.id === orderId ? { ...order, status: '审核中', submission } : order))}
      onPayExamOrder={() => navigation.goToPage('checkout')}
      onReorder={(order) => {
        const services = servicesByCompanion[order.companionId] ?? []
        const matchingService = services.find((service) => service.playName === order.serviceName && service.levelName === order.levelName && account.getGameName(service.gameId) === order.gameName)
          ?? services.find((service) => service.playName === order.serviceName && account.getGameName(service.gameId) === order.gameName)
          ?? services.find((service) => service.playName === order.serviceName)
          ?? services[0]
        if (matchingService) navigation.beginOrder(matchingService.id, order.companionId, 'cascade')
      }}
      onUpdateStatus={account.updateOrderStatus}
      onPayPendingOrder={account.payPendingOrder}
    /> : rechargeBackdropPage === 'checkout' ? <CheckoutPage
      key={orderService?.service.id ?? 'missing-service'}
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      orderService={orderService ? { ...orderService, gameName: account.getGameName(orderService.service.gameId) } : null}
      orderSelectionMode={navigation.orderSelectionMode}
      availableServices={servicesByCompanion[navigation.companionId ?? ''] ?? []}
      selectedCompanions={checkoutCompanions}
      diamondBalance={account.diamondBalance}
      coupons={account.coupons}
      onUseCoupon={account.useCoupon}
      paymentCards={premiumCards.filter((card) => card.clubId === orderService?.companion.clubId && account.ownedPremiumCardIds.includes(card.id)).map((card) => ({ id: card.id, name: card.name, balance: account.premiumCardBalances[card.id] ?? 0, serviceDiscountRate: card.serviceDiscountRate }))}
      onBack={() => navigation.goToPage(navigation.returnTo === 'talents' ? 'talents' : 'club-detail')}
      hideRechargePrompt={checkoutRechargePromptDismissed}
      onResetRechargePrompt={() => setCheckoutRechargePromptDismissed(false)}
      onOpenWallet={() => { setCheckoutRechargePromptDismissed(true); navigation.goToPage('recharge', 'checkout') }}
      onSelectService={(serviceId) => navigation.beginOrder(serviceId, navigation.companionId ?? '', navigation.orderSelectionMode)}
      onCommunicate={(companionId) => { setChatCompanionId(companionId); social.startDirectMessageWithCompanion(companionId); setCompanionChatOpen(true) }}
      onComplete={(quantity, amount, remark, _selectedCompanions, tipAmount, paymentSource, premiumCardId, couponId) => {
        if (!orderService) return null
        return account.completePayment(orderService.service, orderService.companion, account.getGameName(orderService.service.gameId), quantity, amount, remark, checkoutCompanions, tipAmount, paymentSource, premiumCardId, couponId)?.id ?? null
      }}
      onOpenOrders={() => navigation.goToPage('orders')}
    /> : rechargeBackdropPage === 'talents' ? <TalentsPage
      pageState={backdropState}
      onRetry={() => setPageState('normal')}
      onOpenCompanion={navigation.openCompanion}
      onChatWithCompanion={(companionId) => {
        social.startDirectMessageWithCompanion(companionId)
        navigation.goToPage('messages')
      }}
    /> : rechargeBackdropPage === 'club-detail' ? <ClubDetailPage
      key={navigation.clubId}
      club={navigation.club}
      pageState={backdropState}
      onBack={navigation.goHome}
      onOpenCompanion={navigation.openCompanion}
      onChatWithCompanion={(companionId) => {
        social.startDirectMessageWithCompanion(companionId)
        navigation.goToPage('messages')
      }}
      hall={navigation.inClubHall ? voiceRoom : null}
      connected={clubVoiceId === navigation.clubId && social.isInVoice}
      activeTab={navigation.clubTab}
      onSelectTab={selectClubTab}
      onOpenClubGroups={navigation.openClubGroups}
      onOpenMatch={() => { match.chooseClub(navigation.clubId); openMatchPanel(true) }}
      onOpenClubSupport={() => { setClubSupportSelectionOpen(true); navigateToClientOverlay('club-support') }}
      onOpenPremiumCards={() => navigation.goToPage('club-cards')}
      onOpenAnnouncements={navigation.openClubAnnouncements}
      onOpenClubReviews={navigation.openClubReviews}
      social={social}
      onRetry={() => setPageState('normal')}
    /> : <HomePage
      followedClubIds={social.followedClubIds}
      pageState={backdropState}
      onOpenClub={navigation.openClub}
      onBrowseClub={requestVoiceRoomEntry}
      onSelfOrderClub={(clubId) => { match.chooseClub(clubId); openMatchPanel(true) }}
      onRetry={() => setPageState('normal')}
    />}
    </>
}
