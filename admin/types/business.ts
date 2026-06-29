export interface Pagination {
  page: number
  pageSize: number
  total: number
}

export interface PageResult<T> {
  items: T[]
  pagination: Pagination
}

export interface DashboardStats {
  totalUsers: number
  verifiedUsers: number
  todayUsers: number
  totalMerchants: number
  pendingMerchants: number
  todayOrders: number
  todayPaidAmount: number
  activeGames: number
}

export interface MerchantRow {
  id: string
  userId: string
  name: string
  address: string
  phone: string
  description?: string | null
  businessHours?: string | null
  legalPersonName?: string | null
  legalPersonId?: string | null
  licenseUrl?: string | null
  rejectReason?: string | null
  logo?: string | null
  status: string
  rating: number
  reviewCount: number
  createdAt: string
  updatedAt: string
  ownerPhone?: string | null
  roomCount: number
}

export interface MerchantRoomRow {
  id: string
  name: string
  capacity: number
  facilities?: string | null
  hourlyPrice: number
  sessionPrice?: number | null
  status: string
  description?: string | null
  createdAt: string
}

export interface MerchantReviewRow {
  id: string
  rating: number
  environmentRating?: number | null
  serviceRating?: number | null
  facilityRating?: number | null
  comment?: string | null
  images?: string | null
  reply?: string | null
  repliedAt?: string | null
  createdAt: string
  userPhone?: string | null
  userNickname?: string | null
}

export interface MerchantStats {
  roomCount: number
  orderCount: number
  paidOrderCount: number
  pendingOrderCount: number
  totalAmount: number
  reviewCount: number
  avgRating: number
}

export interface MerchantDetail {
  merchant: MerchantRow
  rooms: MerchantRoomRow[]
  reviews: MerchantReviewRow[]
  stats: MerchantStats
}

export interface MerchantInput {
  ownerPhone: string
  name: string
  phone: string
  address: string
  status: string
  description?: string
  businessHours?: string
  legalPersonName?: string
  legalPersonId?: string
  licenseUrl?: string
  logo?: string
}

export interface UserRow {
  id: string
  phone: string
  nickname?: string | null
  avatar?: string | null
  gender?: string | null
  age?: number | null
  region?: string | null
  isVerified: number | boolean
  creditScore: number
  gamePreference?: string | null
  skillLevel?: string | null
  totalGames: number
  createdAt: string
}

export interface OrderRow {
  id: string
  orderNo: string
  status: string
  scheduledDate: string
  startTime: string
  endTime: string
  finalPrice: number
  checkinCode?: string | null
  checkedInAt?: string | null
  createdAt: string
  userPhone?: string | null
  merchantName?: string | null
  roomName?: string | null
  paymentStatus?: string | null
}

export interface GameRow {
  id: string
  title: string
  gameType: string
  status: string
  maxPlayers: number
  currentPlayers: number
  location?: string | null
  scheduledTime: string
  createdAt: string
  creatorPhone?: string | null
  merchantName?: string | null
  roomName?: string | null
}

export interface QuickMatchTemplateRow {
  id: string
  name: string
  templateType: string
  quickMode?: string | null
  title?: string | null
  gameType: string
  playMode?: string | null
  maxPlayers: number
  duration?: number | null
  deposit?: number | null
  fee?: number | null
  isPrivate: number | boolean
  isEnabled: number | boolean
  requireVerified: number | boolean
  minCreditScore?: number | null
  gender?: string | null
  skillLevel?: string | null
  description?: string | null
  matchDescription?: string | null
  personalityTags: string[]
  playStyleTags: string[]
  activeTimeTags: string[]
  preferredGameTypes: string[]
  lifestyleTags: string[]
  sortOrder: number
  createdAt: string
  updatedAt: string
}

export interface QuickMatchTemplateInput {
  name: string
  templateType: string
  quickMode?: string
  title?: string
  gameType: string
  playMode?: string
  maxPlayers: number
  duration?: number | null
  deposit?: number | null
  fee?: number | null
  isPrivate?: boolean
  isEnabled?: boolean
  requireVerified?: boolean
  minCreditScore?: number | null
  gender?: string
  skillLevel?: string
  description?: string
  matchDescription?: string
  personalityTags?: string[]
  playStyleTags?: string[]
  activeTimeTags?: string[]
  preferredGameTypes?: string[]
  lifestyleTags?: string[]
  sortOrder?: number
}

export interface MatchRules {
  pendingExpireMinutes: number
  matchedGameExpireMinutes: number
  autoCancelEnabled: boolean
}

export interface MatchingPoolRow {
  id: string
  userId: string
  userPhone?: string | null
  userNickname?: string | null
  matchType: string
  status: string
  gameType?: string | null
  provinceCode?: string | null
  cityCode?: string | null
  districtCode?: string | null
  gender?: string | null
  skillLevel?: string | null
  matchedWith?: string | null
  matchedPhone?: string | null
  gameId?: string | null
  gameTitle?: string | null
  gameStatus?: string | null
  expiresAt: string
  createdAt: string
  updatedAt: string
}

export interface PlatformOptionRow {
  id: string
  category: string
  value: string
  label: string
  sortOrder: number
  isEnabled: number | boolean
  createdAt: string
  updatedAt: string
}

export interface PlatformOptionInput {
  category: string
  value: string
  label: string
  sortOrder?: number
  isEnabled?: boolean
}
