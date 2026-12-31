import { SideDrawer as RightDrawer } from '@/themes/grayscale-prototype/components/SideDrawer'
import { walletEntries } from './data/accountMockData'
import { OrderDetailPanel } from './pages/orders/OrderDetailPanel'
import { WalletLedgerPanel } from './pages/wallet/WalletLedgerPanel'
import { CompanionDetailPage } from './pages/CompanionDetailPage'
import { companions, directoryCompanions, servicesByCompanion } from './data/mockData'
import { CouponsPage } from './pages/wallet/CouponsPage'
import { PremiumCardDetailPage } from './pages/wallet/PremiumCardDetailPage'
import { PremiumCardsPage } from './pages/wallet/PremiumCardsPage'
import { ClubGroupsPanel } from './pages/ClubGroupsPanel'
import { ClubReviewsPanel } from './pages/ClubReviewsPanel'
import { AnnouncementsPage } from './pages/AnnouncementsPage'
import { CompanionProfileCard } from './components/CompanionProfileCard'
import { clubAnnouncementCategories, clubAnnouncements } from './data/announcementMockData'
import { WorkbenchOrderDetailPanel } from './components/WorkbenchOrderDetailPanel'
import { ExamOrderDetailPanel } from './components/ExamOrderDetailPanel'
import { type ClientModel } from './hooks/useClientLogic'

export function renderClientDrawer({
  pageState, setPageState, setSelectedOrderId, setSelectedPremiumCardId, setPremiumCardToast,
  selectedSearchUser, setSelectedSearchUser, selectedRankingUser, setSelectedRankingUser,
  setPlatformSupportOpen, setClubSupportSelectionOpen, setExamCandidateOrderRecords,
  setExamProctorOrderRecords, selectedExamOrder, setSelectedExamOrder, setCompanionChatOpen,
  setChatCompanionId, setChatConversationOverride, setClubGroupApplication, setCheckoutRechargeOpen,
  setRechargeReturnLabel, readAnnouncementIds, setReadAnnouncementIds, markAnnouncementsRead, navigation,
  account, workbench, selectedExamOrderRecord, social, openGiftPanel, selectedOrder, selectedPremiumCard,
  showPremiumCardDetail, selectedSearchProfile,
}: ClientModel['drawer']) {
  const premiumCardsDrawer = navigation.panel === 'club-cards' || navigation.panel === 'my-cards'
    ? <RightDrawer mode="inline" title={showPremiumCardDetail ? '尊享卡明细' : navigation.panel === 'club-cards' ? '尊享卡' : '我的尊享卡'} onBack={showPremiumCardDetail ? () => setSelectedPremiumCardId(null) : undefined} onClose={() => { setSelectedPremiumCardId(null); navigation.closePanel() }} className="game-companion-drawer" width="100%">{showPremiumCardDetail && selectedPremiumCard ? <PremiumCardDetailPage transactions={account.premiumCardTransactions.filter((entry) => entry.cardId === selectedPremiumCard.id)} /> : <PremiumCardsPage pageState={pageState} onRetry={() => setPageState('normal')} clubId={navigation.clubId} ownedOnly={navigation.panel === 'my-cards'} balance={account.diamondBalance} ownedIds={account.ownedPremiumCardIds} cardBalances={account.premiumCardBalances} onBack={navigation.closePanel} onRecharge={() => navigation.goToPage('recharge', navigation.panel === 'my-cards' ? 'my-cards' : 'club-cards')} onPurchase={account.purchasePremiumCard} onTopUp={account.rechargePremiumCard} onOpenDetails={setSelectedPremiumCardId} onNotify={setPremiumCardToast} />}</RightDrawer>
    : null
  return selectedSearchUser?.companionId ? (() => {
      const companion = directoryCompanions.find((item) => item.id === selectedSearchUser.companionId)
      return companion ? <RightDrawer mode="inline" className="game-companion-drawer game-companion-drawer--immersive" width="100%"><CompanionDetailPage
        companion={companion}
        pageState={pageState}
        presentation="panel"
        onClose={() => setSelectedSearchUser(null)}
        onBack={() => setSelectedSearchUser(null)}
        onRetry={() => setPageState('normal')}
        onOrder={navigation.beginOrder}
        followed={social.followedProfileIds.includes(companion.id)}
        blocked={social.blockedProfileIds.includes(companion.id)}
        note={social.profileNotes[companion.id] ?? ''}
        onSaveNote={(note) => social.setProfileNote(companion.id, note)}
        onShare={(friendIds) => social.shareCompanionToFriends(companion.id, friendIds)}
        onToggleFollow={() => social.toggleProfileFollow(companion.id)}
        onBlock={() => social.blockProfile(companion.id)}
        onGift={(anchor) => openGiftPanel([], { id: companion.id, name: companion.name, initials: companion.initials, profileId: companion.id.replace('companion-', 'P-') }, anchor)}
        onChat={() => { setSelectedSearchUser(null); setChatCompanionId(companion.id); setChatConversationOverride(null); social.startDirectMessageWithCompanion(companion.id) }}
      /></RightDrawer> : null
    })() : selectedSearchProfile ? <RightDrawer mode="inline" className="game-companion-drawer game-companion-drawer--immersive" width="100%"><div className="client-content companion-detail-page companion-detail-page--panel"><CompanionProfileCard profile={selectedSearchProfile} immersive onClose={() => setSelectedSearchUser(null)} /></div></RightDrawer> : navigation.page === 'ranking' && selectedRankingUser ? (() => {
      const companion = companions.find((item) => item.name === selectedRankingUser)
      return <RightDrawer mode="inline" className="game-companion-drawer game-companion-drawer--immersive" width="100%">{companion ? <CompanionDetailPage
        key={companion.id}
        companion={companion}
        pageState={pageState}
        presentation="panel"
        onClose={() => setSelectedRankingUser(null)}
        onBack={() => setSelectedRankingUser(null)}
        onRetry={() => setPageState('normal')}
        onOrder={navigation.beginOrder}
        followed={social.followedProfileIds.includes(companion.id)}
        blocked={social.blockedProfileIds.includes(companion.id)}
        note={social.profileNotes[companion.id] ?? ''}
        onSaveNote={(note) => social.setProfileNote(companion.id, note)}
        onShare={(friendIds) => social.shareCompanionToFriends(companion.id, friendIds)}
        onToggleFollow={() => social.toggleProfileFollow(companion.id)}
        onBlock={() => social.blockProfile(companion.id)}
        onGift={(anchor) => openGiftPanel([], { id: companion.id, name: companion.name, initials: companion.initials, profileId: companion.id.replace('companion-', 'P-') }, anchor)}
        onChat={() => { social.startDirectMessageWithCompanion(companion.id); navigation.goToPage('messages') }}
      /> : <div className="client-content companion-detail-page companion-detail-page--panel"><CompanionProfileCard key={selectedRankingUser} profile={{ name: selectedRankingUser, initials: selectedRankingUser, status: '在线', gender: '未知', age: 0, userId: `ranking-${selectedRankingUser}`, rating: 0, tags: [], intro: '暂无简介' }} immersive onClose={() => setSelectedRankingUser(null)} /></div>}</RightDrawer>
    })() : navigation.page === 'orders' && pageState === 'normal' && selectedExamOrderRecord && selectedExamOrder ? <RightDrawer mode="inline" title="考核订单详情" onClose={() => setSelectedExamOrder(null)} className="game-order-drawer" width="100%"><ExamOrderDetailPanel order={selectedExamOrderRecord} role={selectedExamOrder.role} onPay={() => navigation.goToPage('checkout')} onCancel={() => setExamCandidateOrderRecords(current => current.map(order => order.id === selectedExamOrderRecord.id ? { ...order, status: '已取消' } : order))} onContact={() => setPlatformSupportOpen(true)} onChat={() => { setChatCompanionId(null); setChatConversationOverride({ title: selectedExamOrderRecord.person, initials: selectedExamOrderRecord.initials }); social.startDirectMessageToUser(`exam-person-${selectedExamOrderRecord.personId}`, selectedExamOrderRecord.person, selectedExamOrderRecord.initials, `你好，关于考核订单 ${selectedExamOrderRecord.id}，我们可以在这里沟通。`); setCompanionChatOpen(true) }} onSubmit={(submission) => setExamProctorOrderRecords(current => current.map(order => order.id === selectedExamOrderRecord.id ? { ...order, status: '审核中', submission } : order))} /></RightDrawer> : (navigation.page === 'workbench' || navigation.page === 'orders') && pageState === 'normal' && workbench.selectedOrder ? <RightDrawer mode="inline" title="订单详情" onClose={() => { workbench.setSelectedOrderId(null); if (navigation.page === 'orders') window.location.hash = 'page=orders&orderTab=receiving' }} className="game-order-drawer" width="100%"><WorkbenchOrderDetailPanel logic={workbench} onChat={(order) => { setChatCompanionId(null); setChatConversationOverride({ title: order.player, initials: order.playerInitials }); social.startDirectMessageToUser(`workbench-player-${order.player}`, order.player, order.playerInitials); setCompanionChatOpen(true) }} /></RightDrawer> : navigation.panel === 'club-reviews' && navigation.page === 'club-detail' ? <RightDrawer mode="inline" title="俱乐部评价" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><ClubReviewsPanel /></RightDrawer> : navigation.panel === 'club-announcements' && navigation.page === 'club-detail' ? <RightDrawer mode="inline" title="俱乐部公告" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><AnnouncementsPage kind="club" clubName={navigation.club.name} announcements={clubAnnouncements.filter((item) => !item.clubId || item.clubId === navigation.clubId)} categories={clubAnnouncementCategories} pageState={pageState} readIds={readAnnouncementIds} onRead={(id) => setReadAnnouncementIds((ids) => ids.includes(id) ? ids : [...ids, id])} onReadAll={() => markAnnouncementsRead(clubAnnouncements.filter((item) => !item.clubId || item.clubId === navigation.clubId))} onRetry={() => setPageState('normal')} presentation="panel" /></RightDrawer> : navigation.panel === 'club-groups' && navigation.page === 'club-detail' ? <RightDrawer mode="inline" title="俱乐部群聊" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><ClubGroupsPanel groups={social.clubGroups.filter((group) => group.clubId === navigation.clubId)} onRequestJoin={setClubGroupApplication} onOpenChat={(groupId) => { social.openClubGroupChat(groupId); navigation.goToPage('messages') }} /></RightDrawer> : navigation.panel === 'diamond-ledger' ? <RightDrawer mode="inline" title="金豆明细" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><WalletLedgerPanel entries={account.diamondTransactions} /></RightDrawer> : navigation.panel === 'bean-ledger' ? <RightDrawer mode="inline" title="糖豆明细" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><WalletLedgerPanel entries={account.beanTransactions} pendingEntries={walletEntries.pendingBeans} /></RightDrawer> : premiumCardsDrawer ? premiumCardsDrawer : navigation.panel === 'coupons' ? <RightDrawer mode="inline" title="我的优惠券" onClose={navigation.closePanel} className="game-companion-drawer" width="100%"><CouponsPage pageState={pageState} onRetry={() => setPageState('normal')} coupons={account.coupons} onBack={navigation.closePanel} /></RightDrawer> : (navigation.page === 'club-detail' || navigation.page === 'talents') && navigation.companion ? <RightDrawer
      mode="inline"
      className="game-companion-drawer game-companion-drawer--immersive"
      width="100%"
    ><CompanionDetailPage
        companion={navigation.companion}
        pageState={pageState}
        presentation="panel"
        onClose={navigation.closeCompanion}
        onBack={navigation.closeCompanion}
        onRetry={() => setPageState('normal')}
        onOrder={navigation.beginOrder}
        followed={social.followedProfileIds.includes(navigation.companion.id)}
        blocked={social.blockedProfileIds.includes(navigation.companion.id)}
        note={social.profileNotes[navigation.companion.id] ?? ''}
        onSaveNote={(note) => social.setProfileNote(navigation.companion!.id, note)}
        onShare={(friendIds) => social.shareCompanionToFriends(navigation.companion!.id, friendIds)}
        onToggleFollow={() => social.toggleProfileFollow(navigation.companion!.id)}
        onBlock={() => social.blockProfile(navigation.companion!.id)}
        onGift={(anchor) => openGiftPanel([], { id: navigation.companion!.id, name: navigation.companion!.name, initials: navigation.companion!.initials, profileId: navigation.companion!.id.replace('companion-', 'P-') }, anchor)}
        onChat={() => {
          social.startDirectMessageWithCompanion(navigation.companion!.id)
          navigation.goToPage('messages')
        }}
      /></RightDrawer> : navigation.page === 'orders' && pageState === 'normal' && selectedOrder ? <RightDrawer
        mode="inline"
        title="订单详情"
        onClose={() => { setSelectedOrderId(null); window.location.hash = 'page=orders' }}
        className="game-order-drawer game-order-drawer--client"
        width="100%"
      ><OrderDetailPanel coupons={account.coupons} onOpenSupport={() => setClubSupportSelectionOpen(true)} onSaveReview={account.saveOrderReview} key={selectedOrder.id} order={selectedOrder} companion={companions.find((item) => item.id === selectedOrder.companionId)} diamondBalance={account.diamondBalance} onContact={() => { setChatCompanionId(selectedOrder.companionId); setChatConversationOverride(null); social.startDirectMessageWithCompanion(selectedOrder.companionId); setCompanionChatOpen(true) }} onOpenRecharge={() => { setRechargeReturnLabel('返回订单'); setCheckoutRechargeOpen(true) }} onRequestEarlyEnd={account.requestEarlyEnd} onRenewOrder={account.renewOrder} onReorder={() => {
        const services = servicesByCompanion[selectedOrder.companionId] ?? []
        const matchingService = services.find((service) => service.playName === selectedOrder.serviceName && account.getGameName(service.gameId) === selectedOrder.gameName)
          ?? services.find((service) => service.playName === selectedOrder.serviceName)
          ?? services[0]
        if (matchingService) navigation.beginOrder(matchingService.id, selectedOrder.companionId, 'cascade')
      }} onUpdateStatus={account.updateOrderStatus} onPayPendingOrder={account.payPendingOrder} /></RightDrawer> : undefined
}
