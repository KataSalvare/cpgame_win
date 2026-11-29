import systemNotificationIcon from '../assets/generated/system-notification-soft.webp'

export function SystemNotificationIcon() {
  return <span className="fixed-notification-icon fixed-notification-icon--system" aria-hidden="true"><img src={systemNotificationIcon} alt="" /></span>
}
