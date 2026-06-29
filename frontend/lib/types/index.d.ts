export declare enum UserRole {
    USER = "USER",
    MERCHANT = "MERCHANT",
    ADMIN = "ADMIN"
}
export declare enum GameType {
    SICHUAN = "SICHUAN",
    GUOBIAO = "GUOBIAO",
    GUANGDONG = "GUANGDONG",
    OTHER = "OTHER"
}
export declare enum SkillLevel {
    BEGINNER = "BEGINNER",
    INTERMEDIATE = "INTERMEDIATE",
    EXPERT = "EXPERT"
}
export declare enum GameStatus {
    PENDING = "PENDING",
    ONGOING = "ONGOING",
    FINISHED = "FINISHED",
    CANCELLED = "CANCELLED"
}
export declare enum OrderStatus {
    PENDING_PAYMENT = "PENDING_PAYMENT",
    PENDING_CHECKIN = "PENDING_CHECKIN",
    ONGOING = "ONGOING",
    COMPLETED = "COMPLETED",
    CANCELLED = "CANCELLED",
    REFUNDED = "REFUNDED"
}
export declare enum RoomStatus {
    AVAILABLE = "AVAILABLE",
    RESERVED = "RESERVED",
    IN_USE = "IN_USE",
    MAINTENANCE = "MAINTENANCE"
}
export declare enum MerchantStatus {
    PENDING = "PENDING",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED",
    SUSPENDED = "SUSPENDED"
}
export interface User {
    id: string;
    phone: string;
    nickname: string;
    avatar: string;
    gender: string;
    age: number;
    region: string;
    bio: string;
    realName: string;
    isVerified: boolean;
    isAvatarVerified: boolean;
    role: UserRole;
    creditScore: number;
    gamePreference: GameType;
    skillLevel: SkillLevel;
    personalityTags?: string[];
    playStyleTags?: string[];
    activeTimeTags?: string[];
    preferredGameTypes?: string[];
    lifestyleTags?: string[];
    totalGames: number;
    winCount: number;
    totalScore: number;
    createdAt: string;
    updatedAt: string;
    merchant?: Merchant;
}
export interface Merchant {
    id: string;
    userId: string;
    name: string;
    logo: string;
    description: string;
    address: string;
    latitude: number;
    longitude: number;
    phone: string;
    businessHours: string;
    licenseUrl: string;
    status: MerchantStatus;
    rating: number;
    reviewCount: number;
    createdAt: string;
    updatedAt: string;
    user?: User;
    rooms?: Room[];
}
export interface Room {
    id: string;
    merchantId: string;
    name: string;
    capacity: number;
    facilities: string;
    hourlyPrice: number;
    sessionPrice: number;
    status: RoomStatus;
    description: string;
    images: string;
    createdAt: string;
    updatedAt: string;
    merchant?: Merchant;
    timeSlots?: TimeSlot[];
}
export interface TimeSlot {
    id: string;
    roomId: string;
    startTime: string;
    endTime: string;
    price: number;
    isAvailable: boolean;
}
export interface Game {
    id: string;
    creatorId: string;
    title: string;
    gameType: GameType;
    maxPlayers: number;
    currentPlayers: number;
    location: string;
    latitude: number;
    longitude: number;
    roomId: string;
    scheduledTime: string;
    duration: number;
    deposit: number;
    fee: number;
    isPrivate: boolean;
    password: string;
    status: GameStatus;
    description: string;
    imChannelId?: string;
    merchantId?: string;
    merchant?: Partial<Merchant>;
    room?: Partial<Room>;
    createdAt: string;
    updatedAt: string;
    participants?: GameParticipant[];
    chatMessages?: ChatMessage[];
    security?: GameSecuritySummary;
}
export interface GameSecurityEvent {
    id: string;
    gameId: string;
    userId?: string;
    eventType: string;
    severity: 'INFO' | 'NOTICE' | 'WARNING' | 'HIGH';
    title: string;
    detail?: string;
    createdAt: string;
    user?: User;
}
export interface GameSecuritySummary {
    enabled: boolean;
    statusText: string;
    riskLevel: 'NORMAL' | 'WARNING' | 'HIGH';
    totalEvents: number;
    warningEvents: number;
    summary: string;
    alerts: GameSecurityEvent[];
    recentEvents: GameSecurityEvent[];
}
export interface GameSettlementItem {
    id: string;
    gameId: string;
    participantId: string;
    userId: string;
    baseScore: number;
    bonusScore: number;
    penaltyScore: number;
    totalScore: number;
    rank?: number;
    isWinner: boolean;
    detail?: Record<string, any> | null;
    user?: Pick<User, 'id' | 'nickname' | 'avatar'>;
}
export interface GameReplayEvent {
    id: string;
    source: 'security' | 'replay';
    eventType: string;
    title: string;
    detail?: string;
    userId?: string;
    user?: Pick<User, 'id' | 'nickname' | 'avatar'>;
    payload?: Record<string, any> | null;
    occurredAt: string;
}
export interface GameParticipant {
    id: string;
    gameId: string;
    userId: string;
    isCreator: boolean;
    isReady: boolean;
    joinedAt: string;
    score: number;
    isWinner: boolean;
    user?: User;
}
export interface GameInvitation {
    id: string;
    gameId: string;
    inviterId: string;
    inviteeId: string;
    status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED' | 'CANCELLED';
    message?: string;
    expiresAt: string;
    respondedAt?: string;
    createdAt: string;
    updatedAt: string;
    invitee?: User;
    inviter?: User;
    game?: Game;
}
export interface ChatMessage {
    id: string;
    gameId: string;
    userId: string;
    content: string;
    messageType: string;
    createdAt: string;
    user?: User;
}
export interface Order {
    id: string;
    orderNo: string;
    userId: string;
    merchantId: string;
    roomId: string;
    timeSlotId: string;
    scheduledDate: string;
    startTime: string;
    endTime: string;
    duration: number;
    originalPrice: number;
    discountAmount: number;
    finalPrice: number;
    deposit: number;
    status: OrderStatus;
    checkinCode: string;
    checkedInAt: string;
    remark: string;
    createdAt: string;
    updatedAt: string;
    user?: User;
    merchant?: Merchant;
    room?: Room;
    timeSlot?: TimeSlot;
    payment?: Payment;
}
export interface Payment {
    id: string;
    paymentNo: string;
    userId: string;
    orderId: string;
    gameId: string;
    amount: number;
    type: string;
    method: string;
    status: string;
    transactionId: string;
    paidAt: string;
    createdAt: string;
    updatedAt: string;
}
export interface Review {
    id: string;
    gameId: string;
    reviewerId: string;
    receiverId: string;
    rating: number;
    tags: string;
    comment: string;
    createdAt: string;
    user?: User;
}
export interface MerchantReview {
    id: string;
    merchantId: string;
    userId: string;
    orderId: string;
    rating: number;
    environmentRating: number;
    serviceRating: number;
    facilityRating: number;
    comment: string;
    images: string;
    reply: string;
    repliedAt: string;
    createdAt: string;
    updatedAt: string;
    user?: User;
}
export interface Blacklist {
    id: string;
    ownerId: string;
    targetId: string;
    reason: string;
    createdAt: string;
    target?: User;
}
export interface CreditRecord {
    id: string;
    userId: string;
    delta: number;
    scoreAfter: number;
    reason: string;
    sourceType: string;
    sourceId?: string;
    createdAt: string;
}
export interface UserReport {
    id: string;
    reporterId: string;
    targetId: string;
    gameId?: string;
    reason: string;
    description?: string;
    evidence?: string;
    status: string;
    creditDelta: number;
    handledAt?: string;
    createdAt: string;
    updatedAt: string;
    reporter?: User;
    target?: User;
}
export interface AvatarAudit {
    id: string;
    userId: string;
    avatarUrl: string;
    status: 'PENDING' | 'APPROVED' | 'REJECTED';
    reason?: string;
    reviewerId?: string;
    reviewedAt?: string;
    createdAt: string;
    updatedAt: string;
}
export interface FriendContact {
    id: string;
    ownerId: string;
    targetId: string;
    remark?: string;
    groupName?: string;
    tags: string[];
    source?: string;
    lastPlayedAt?: string;
    createdAt: string;
    updatedAt: string;
    target?: Partial<User>;
}
export interface ClubMember {
    id: string;
    clubId: string;
    userId: string;
    role: 'OWNER' | 'ADMIN' | 'MEMBER';
    status: 'ACTIVE' | 'LEFT' | 'REMOVED';
    nickname?: string;
    displayName?: string;
    joinedAt: string;
    updatedAt: string;
    user?: Partial<User>;
}
export interface ClubAnnouncement {
    id: string;
    clubId: string;
    authorId: string;
    title: string;
    content: string;
    createdAt: string;
    updatedAt: string;
    author?: Partial<User>;
}
export interface Club {
    id: string;
    ownerId: string;
    name: string;
    city?: string;
    description?: string;
    gameTypes: GameType[];
    defaultRule?: Record<string, any> | null;
    announcement?: string;
    memberLimit: number;
    status: 'ACTIVE' | 'DISBANDED';
    memberCount: number;
    myRole?: 'OWNER' | 'ADMIN' | 'MEMBER' | null;
    isJoined: boolean;
    owner?: Partial<User>;
    members?: ClubMember[];
    announcements?: ClubAnnouncement[];
    createdAt: string;
    updatedAt: string;
}
export interface UserPostComment {
    id: string;
    postId: string;
    userId: string;
    content: string;
    createdAt: string;
    user?: Pick<User, 'id' | 'nickname' | 'avatar'>;
}
export interface UserPostScoreSummary {
    title: string;
    gameType: GameType;
    status: GameStatus;
    scheduledTime: string;
    players: Array<{
        userId: string;
        nickname: string;
        avatar?: string;
        score?: number;
        isWinner?: boolean;
    }>;
}
export interface UserPost {
    id: string;
    authorId: string;
    content: string;
    images: string[];
    visibility: 'PUBLIC' | 'FRIENDS' | 'PRIVATE';
    gameId?: string;
    scoreSummary?: UserPostScoreSummary | null;
    createdAt: string;
    updatedAt: string;
    author?: Pick<User, 'id' | 'nickname' | 'avatar' | 'creditScore' | 'isVerified'>;
    game?: Pick<Game, 'id' | 'title' | 'gameType' | 'status' | 'scheduledTime'>;
    comments?: UserPostComment[];
    isLiked: boolean;
    likeCount: number;
    commentCount: number;
}
export interface Coupon {
    id: string;
    merchantId: string;
    name: string;
    type: string;
    value: number;
    minAmount: number;
    startTime: string;
    endTime: string;
    totalCount: number;
    usedCount: number;
    perUserLimit: number;
}
export interface ApiResponse<T = any> {
    data: T;
    error?: string;
    message?: string;
}
export interface Pagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}
export interface PaginatedResponse<T> {
    list: T[];
    pagination: Pagination;
}
//# sourceMappingURL=index.d.ts.map