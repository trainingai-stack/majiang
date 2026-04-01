export enum UserRole {
  USER = 'USER',
  MERCHANT = 'MERCHANT',
  ADMIN = 'ADMIN'
}

export enum GameType {
  SICHUAN = 'SICHUAN',
  GUOBIAO = 'GUOBIAO',
  GUANGDONG = 'GUANGDONG',
  OTHER = 'OTHER'
}

export enum SkillLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  EXPERT = 'EXPERT'
}

export enum GameStatus {
  PENDING = 'PENDING',
  ONGOING = 'ONGOING',
  FINISHED = 'FINISHED',
  CANCELLED = 'CANCELLED'
}

export enum OrderStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  PENDING_CHECKIN = 'PENDING_CHECKIN',
  ONGOING = 'ONGOING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  REFUNDED = 'REFUNDED'
}

export enum RoomStatus {
  AVAILABLE = 'AVAILABLE',
  RESERVED = 'RESERVED',
  IN_USE = 'IN_USE',
  MAINTENANCE = 'MAINTENANCE'
}

export enum MerchantStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  SUSPENDED = 'SUSPENDED'
}

export interface User {
  id: string
  phone: string
  nickname: string
  avatar: string
  gender: string
  age: number
  region: string
  bio: string
  realName: string
  isVerified: boolean
  isAvatarVerified: boolean
  role: UserRole
  creditScore: number
  gamePreference: GameType
  skillLevel: SkillLevel
  totalGames: number
  winCount: number
  totalScore: number
  createdAt: string
  updatedAt: string
  merchant?: Merchant
}

export interface Merchant {
  id: string
  userId: string
  name: string
  logo: string
  description: string
  address: string
  latitude: number
  longitude: number
  phone: string
  businessHours: string
  licenseUrl: string
  status: MerchantStatus
  rating: number
  reviewCount: number
  createdAt: string
  updatedAt: string
  user?: User
  rooms?: Room[]
}

export interface Room {
  id: string
  merchantId: string
  name: string
  capacity: number
  facilities: string
  hourlyPrice: number
  sessionPrice: number
  status: RoomStatus
  description: string
  images: string
  createdAt: string
  updatedAt: string
  merchant?: Merchant
  timeSlots?: TimeSlot[]
}

export interface TimeSlot {
  id: string
  roomId: string
  startTime: string
  endTime: string
  price: number
  isAvailable: boolean
}

export interface Game {
  id: string
  creatorId: string
  title: string
  gameType: GameType
  maxPlayers: number
  currentPlayers: number
  location: string
  latitude: number
  longitude: number
  roomId: string
  scheduledTime: string
  duration: number
  deposit: number
  fee: number
  isPrivate: boolean
  password: string
  status: GameStatus
  description: string
  merchantId?: string
  createdAt: string
  updatedAt: string
  participants?: GameParticipant[]
  chatMessages?: ChatMessage[]
}

export interface GameParticipant {
  id: string
  gameId: string
  userId: string
  isCreator: boolean
  isReady: boolean
  joinedAt: string
  score: number
  isWinner: boolean
  user?: User
}

export interface ChatMessage {
  id: string
  gameId: string
  userId: string
  content: string
  messageType: string
  createdAt: string
  user?: User
}

export interface Order {
  id: string
  orderNo: string
  userId: string
  merchantId: string
  roomId: string
  timeSlotId: string
  scheduledDate: string
  startTime: string
  endTime: string
  duration: number
  originalPrice: number
  discountAmount: number
  finalPrice: number
  deposit: number
  status: OrderStatus
  checkinCode: string
  checkedInAt: string
  remark: string
  createdAt: string
  updatedAt: string
  user?: User
  merchant?: Merchant
  room?: Room
  timeSlot?: TimeSlot
  payment?: Payment
}

export interface Payment {
  id: string
  paymentNo: string
  userId: string
  orderId: string
  gameId: string
  amount: number
  type: string
  method: string
  status: string
  transactionId: string
  paidAt: string
  createdAt: string
  updatedAt: string
}

export interface Review {
  id: string
  gameId: string
  reviewerId: string
  receiverId: string
  rating: number
  tags: string
  comment: string
  createdAt: string
  user?: User
}

export interface MerchantReview {
  id: string
  merchantId: string
  userId: string
  orderId: string
  rating: number
  environmentRating: number
  serviceRating: number
  facilityRating: number
  comment: string
  images: string
  reply: string
  repliedAt: string
  createdAt: string
  updatedAt: string
  user?: User
}

export interface Blacklist {
  id: string
  ownerId: string
  targetId: string
  reason: string
  createdAt: string
  target?: User
}

export interface Coupon {
  id: string
  merchantId: string
  name: string
  type: string
  value: number
  minAmount: number
  startTime: string
  endTime: string
  totalCount: number
  usedCount: number
  perUserLimit: number
}

export interface ApiResponse<T = any> {
  data: T
  error?: string
  message?: string
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface PaginatedResponse<T> {
  list: T[]
  pagination: Pagination
}
