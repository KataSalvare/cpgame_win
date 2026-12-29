export const TITLEBAR_ICON_SIZE = 20

const artwork = {
  microphone: (
    <>
      <rect x="8" y="3" width="8" height="12" rx="4" />
      <path d="M4.5 11a7.5 7.5 0 0 0 15 0M12 18.5V21M9 21h6" />
    </>
  ),
  toolbox: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2.5" />
      <path d="M8 7V5a1.5 1.5 0 0 1 1.5-1.5h5A1.5 1.5 0 0 1 16 5v2M3 12h6.5m5 0H21" />
      <rect x="9.5" y="10.5" width="5" height="4" rx="1" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none" />
      <path d="M12 11v6" />
    </>
  ),
  logout: (
    <path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6M9 12h12m-4.5-4.5L21 12l-4.5 4.5" />
  ),
  document: (
    <>
      <path d="M5 5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM14 3v5h5" />
      <path d="M9 12h6M9 16h4" />
    </>
  ),
  privacy: (
    <>
      <path d="M12 3q3.5 2.5 8 3v5c0 4.5-3 8-8 10-5-2-8-5.5-8-10V6q4.5-.5 8-3z" />
      <path d="M8.5 12l2.5 2.5 5-5" />
    </>
  ),
  folder: (
    <path d="M3 17V6a2 2 0 0 1 2-2h4l3 3h5a2 2 0 0 1 2 2v2M3 17l2-5q.5-1 2-1h12.5q2 0 1.5 2l-2 5q-.5 2-2.5 2H5q-2.5 0-2-3z" />
  ),
  copy: (
    <>
      <rect x="8.5" y="8.5" width="12" height="12" rx="2" />
      <path d="M15.5 5.5a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2" />
    </>
  ),
  edit: (
    <path d="M4 16 16 4a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L8 20l-5 1zM14 6l4 4" />
  ),
  'chevron-right': <path d="m9 5 7 7-7 7" />,
  'chevron-down': <path d="m5 9 7 7 7-7" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="7" />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  reset: (
    <path d="M4 9a8.5 8.5 0 1 1-.5 5M4 3.5V9h5.5" />
  ),
  recommend: (
    <path d="M10 3q1 6 7 7.5-6 1.5-7 7.5-1-6-7-7.5Q9 9 10 3zM18 14q.5 3 3 3.5-2.5.5-3 3.5-.5-3-3-3.5 2.5-.5 3-3.5z" />
  ),
  popular: (
    <path d="M12 3c1 5-4 6-4 10q-2-1-2-4c-5 7 0 12 6 12s11-6 6-12q0 3-2 4c1-5-1-8-4-10zM9 18q0-2 3-5 3 3 3 5" />
  ),
  wealth: (
    <path d="M3 10l4-6h10l4 6-9 11zM3 10h18M9 10l3 11 3-11-3-6z" />
  ),
  club: (
    <path d="M4 20V8q0-1 1-1.5l6-3q1-.5 2 0l6 3q1 .5 1 1.5v12zM8 10h2m4 0h2M9.5 20v-5h5v5" />
  ),
  onboarding: (
    <path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h6M21 12H9m4.5-4.5L9 12l4.5 4.5" />
  ),
  gift: (
    <>
      <rect x="3" y="8" width="18" height="5" rx="1.5" />
      <path d="M5 13v5.5A2.5 2.5 0 0 0 7.5 21h9a2.5 2.5 0 0 0 2.5-2.5V13M12 8v13M12 8H8a2.5 2.5 0 1 1 0-5q2.5 0 4 5zm0 0h4a2.5 2.5 0 1 0 0-5q-2.5 0-4 5z" />
    </>
  ),
  social: (
    <>
      <circle cx="9" cy="7.5" r="3.5" />
      <path d="M3 19.5c0-3.5 2.5-5.5 6-5.5s6 2 6 5.5zM15 4.5a3.5 3.5 0 0 1 0 6.5M17 14q4 1 4 5.5h-2.5" />
    </>
  ),
  history: (
    <path d="M4 9a8.5 8.5 0 1 1-.5 5M4 3.5V9h5M12.5 8V12l3 2" />
  ),
  lock: (
    <>
      <rect x="4.5" y="10" width="15" height="11" rx="2.5" />
      <path d="M7.5 10V7.5a4.5 4.5 0 0 1 9 0V10M12 14v3" />
    </>
  ),
  blacklist: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m6 6 12 12" />
    </>
  ),
  upload: (
    <path d="M3 14v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4M12 15V3M7.5 7.5 12 3l4.5 4.5" />
  ),
  trash: (
    <path d="M3 7h18M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3M5 7l1 12q0 2 2 2h8q2 0 2-2l1-12M10 11v6M14 11v6" />
  ),
  update: (
    <path d="M12 3v11M7.5 9.5 12 14l4.5-4.5M3.5 14v4a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-4" />
  ),
  record: (
    <>
      <rect x="3" y="5.5" width="12" height="13" rx="3" />
      <path d="M15 10l5-3q1-.5 1 1v8q0 1.5-1 1l-5-3" />
      <circle cx="9" cy="12" r="1.5" fill="currentColor" stroke="none" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9.5a3 3 0 0 1 6 0c0 2.5-3 2.5-3 4" />
      <circle cx="12" cy="16.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  moon: (
    <path d="M20.5 14A9 9 0 1 1 10 3.5 8 8 0 0 0 20.5 14z" />
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4.5" />
      <path d="M12 3v1M12 20v1M3 12h1M20 12h1M5.5 5.5l1 1M17.5 17.5l1 1M5.5 18.5l1-1M17.5 6.5l1-1" />
    </>
  ),
  settings: (
    <>
      <path d="M3 5.5h4M11 5.5h10M3 12h10M17 12h4M3 18.5h4M11 18.5h10" />
      <circle cx="9" cy="5.5" r="2" />
      <circle cx="15" cy="12" r="2" />
      <circle cx="9" cy="18.5" r="2" />
    </>
  ),
  support: (
    <>
      <path d="M3.5 14v-2a8.5 8.5 0 0 1 17 0v2M3.5 14q0-2.5 3-2.5H8v6H6.5q-3 0-3-2.5zM20.5 14q0-2.5-3-2.5H16v6h1.5q3 0 3-2.5z" />
      <path d="M19 17.5q-1 3-5 3h-2" />
    </>
  ),
  notification: (
    <>
      <path d="M6 10a6 6 0 0 1 12 0v3l2 3q.5 1-1 1H5q-1.5 0-1-1l2-3zM12 3v1" />
      <path d="M10 20q2 2 4 0" />
    </>
  ),
  minimize: <path d="M4 12h16" />,
  maximize: <rect x="5" y="5" width="14" height="14" rx="1.5" />,
  restore: (
    <>
      <rect x="3.5" y="8.5" width="12" height="12" rx="1.5" />
      <path d="M8.5 5a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 20.5 5v9a1.5 1.5 0 0 1-1.5 1.5" />
    </>
  ),
  close: <path d="M5 5l14 14M19 5 5 19" />,
  home: (
    <path d="M4 11q0-1 1-2l5.5-4.5q1.5-1.5 3 0L19 9q1 1 1 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9.5 20v-4.5a2.5 2.5 0 0 1 5 0V20" />
  ),
  ranking: (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H3v1a5 5 0 0 0 5 5M17 6h4v1a5 5 0 0 1-5 5" />
      <path d="M12 14v6M7 20h10" />
    </>
  ),
  talents: (
    <path d="M11 4q1-2 2 0l2 4.5 5 .5q2.5 .5 .5 2.5L17 15l1 4.5q.5 2.5-2 1L12 18l-4 2.5q-2.5 1.5-2-1L7 15l-3.5-3.5Q1.5 9.5 4 9l5-.5z" />
  ),
  announcements: (
    <>
      <path d="M5 9h3l7.5-4v13L8 14H5a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2zM8 9v5M5.5 14l1 5a1.5 1.5 0 0 0 3-.5l-1-4" />
      <path d="M19 8a5 5 0 0 1 0 7" />
    </>
  ),
  woodpecker: (
    <>
      <path d="M12 3q3.5 2.5 8 3v5c0 4.5-3 8-8 10-5-2-8-5.5-8-10V6q4.5-.5 8-3z" />
      <path d="M12 8v4.5" />
      <circle cx="12" cy="16" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  messages: (
    <>
      <path d="M7 4.5h10a4 4 0 0 1 4 4V13a4 4 0 0 1-4 4h-6l-5 3.5V17a4 4 0 0 1-3-4V8.5a4 4 0 0 1 4-4z" />
      <path d="M8 10h8M8 13h5" />
    </>
  ),
  'voice-room': (
    <>
      <path d="M3.5 14v-2a8.5 8.5 0 0 1 17 0v2" />
      <path d="M3.5 14q0-2.5 3-2.5H8V19H6.5q-3 0-3-2.5zM20.5 14q0-2.5-3-2.5H16V19h1.5q3 0 3-2.5z" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="7" r="3.5" />
      <path d="M4.5 18.5c0-3 3.5-5 7.5-5s7.5 2 7.5 5a1.5 1.5 0 0 1-1.5 1.5H6a1.5 1.5 0 0 1-1.5-1.5z" />
    </>
  ),
  wallet: (
    <>
      <path d="M20 11V9a2 2 0 0 0-2-2H5a2 2 0 0 1 0-4h11M3 5v12a3 3 0 0 0 3 3h12a2 2 0 0 0 2-2v-2" />
      <path d="M21 11h-5a2.5 2.5 0 0 0 0 5h5z" />
      <circle cx="16.5" cy="13.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  orders: (
    <>
      <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-3.5-2-3.5 2-3.5-2z" />
      <path d="M9 8h6M9 12h4" />
    </>
  ),
  workbench: (
    <>
      <path d="M8 6h8q3 0 4 4l1 6q.5 3.5-3 2.5L15 16H9l-3 2.5q-3.5 1-3-2.5l1-6q1-4 4-4z" />
      <path d="M6.5 11h4M8.5 9v4" />
      <circle cx="14.5" cy="12.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="17" cy="10" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  'club-admin': (
    <>
      <path d="M3 9V7l9-4 9 4v2zM3 20h18" />
      <path d="M5.5 9v11M12 9v11M18.5 9v11" />
    </>
  ),
}

export type MenuIconName = keyof typeof artwork

export function MenuIcon({ name, size = 16 }: { name: MenuIconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{artwork[name]}</svg>
}
