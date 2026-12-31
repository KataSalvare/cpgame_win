import { homepageClubs } from './data/mockData'

export const clubNameFor = (id: string) => homepageClubs.find(club => club.id === id)?.name

export const PENDING_SEARCH_USER_KEY = 'game-companion-pending-search-user'
