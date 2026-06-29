export type ImChannelType = 'room' | 'direct';
export type ImMessageType = 'text' | 'image' | 'video' | 'emoji' | 'voice';
export type ImMessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed' | 'revoked';
export type VoiceSignalType = 'offer' | 'answer' | 'ice-candidate' | 'mute' | 'unmute';
export type DirectGreetingStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';
export type ImReconnectState = 'connected' | 'disconnected' | 'reconnecting' | 'failed';
export interface ImMessageReceipt {
    userId: string;
    deliveredAt?: string;
    readAt?: string;
}
export interface ImMessageAttachment {
    url: string;
    name?: string;
    size?: number;
    mimeType?: string;
    width?: number;
    height?: number;
    duration?: number;
    thumbnailUrl?: string;
}
export interface ImChannel {
    id: string;
    type: ImChannelType;
    title?: string;
    createdBy: string;
    participantIds: string[];
    maxParticipants?: number;
    metadata?: Record<string, unknown>;
    createdAt: string;
    updatedAt: string;
}
export interface ImMessage {
    id: string;
    channelId: string;
    senderId: string;
    clientMessageId?: string;
    messageType: ImMessageType;
    content: string;
    attachments?: ImMessageAttachment[];
    status: ImMessageStatus;
    receipts: ImMessageReceipt[];
    revokedAt?: string;
    revokedBy?: string;
    createdAt: string;
    updatedAt: string;
}
export interface VoiceCall {
    id: string;
    channelId: string;
    createdBy: string;
    participantIds: string[];
    status: 'ringing' | 'active' | 'ended';
    startedAt: string;
    endedAt?: string;
}
export interface CreateRoomPayload {
    title?: string;
    participantIds?: string[];
    maxParticipants?: number;
    metadata?: Record<string, unknown>;
}
export interface CreateDirectChannelPayload {
    peerId: string;
    metadata?: Record<string, unknown>;
}
export interface DirectGreetingRequest {
    id: string;
    channelId: string;
    requesterId: string;
    targetId: string;
    message?: string;
    status: DirectGreetingStatus;
    createdAt: string;
    updatedAt: string;
    respondedAt?: string;
}
export interface DirectPrivacySettings {
    userId: string;
    allowStrangerMessages: boolean;
    blockNonFriendMessages: boolean;
    updatedAt: string;
}
export interface BlockedUser {
    ownerId: string;
    targetUserId: string;
    reason?: string;
    blockedAt?: string;
    unblockedAt?: string;
}
export interface SendMessagePayload {
    content: string;
    messageType?: ImMessageType;
    attachments?: ImMessageAttachment[];
    clientMessageId?: string;
}
export interface MediaUploadTicket {
    mediaId: string;
    uploadUrl: string;
    fileUrl: string;
    thumbnailUrl?: string;
    expiresAt: string;
}
export interface VoiceSignalPayload {
    channelId: string;
    callId: string;
    targetUserId: string;
    signalType: VoiceSignalType;
    payload?: Record<string, unknown>;
}
export interface ImSocketHandlers {
    onReady?: (data: {
        userId: string;
        connectedAt: string;
    }) => void;
    onReconnectState?: (data: {
        state: ImReconnectState;
        attempt: number;
        nextDelayMs?: number;
    }) => void;
    onPong?: (data: {
        userId: string;
        nonce?: string;
        serverTime: string;
    }) => void;
    onMessage?: (message: ImMessage) => void;
    onMessageStatus?: (data: {
        channelId: string;
        messageId: string;
        clientMessageId?: string;
        status: ImMessageStatus;
        updatedAt: string;
    }) => void;
    onMessageRead?: (data: {
        channelId: string;
        messageId: string;
        userId: string;
        readAt: string;
        status: ImMessageStatus;
        updatedAt: string;
    }) => void;
    onMessageRevoked?: (message: ImMessage) => void;
    onDirectGreeting?: (event: string, request: DirectGreetingRequest) => void;
    onChannelEvent?: (event: string, data: unknown) => void;
    onVoiceCallStarted?: (call: VoiceCall) => void;
    onVoiceCallEnded?: (call: VoiceCall) => void;
    onVoiceSignal?: (data: VoiceSignalPayload & {
        fromUserId: string;
        sentAt: string;
    }) => void;
    onError?: (error: unknown) => void;
    onClose?: () => void;
}
export interface ImSocketOptions {
    autoReconnect?: boolean;
    maxReconnectAttempts?: number;
    reconnectBaseDelayMs?: number;
    heartbeatIntervalMs?: number;
}
export declare const imApi: {
    listChannels(): Promise<ImChannel[]>;
    getChannel(channelId: string): Promise<ImChannel>;
    createRoom(data: CreateRoomPayload): Promise<ImChannel>;
    createDirectChannel(data: CreateDirectChannelPayload): Promise<ImChannel>;
    listDirectGreetings(direction?: "incoming" | "outgoing" | "all"): Promise<DirectGreetingRequest[]>;
    createDirectGreeting(data: {
        peerId: string;
        message?: string;
    }): Promise<DirectGreetingRequest>;
    respondDirectGreeting(requestId: string, action: "accept" | "decline"): Promise<DirectGreetingRequest>;
    getPrivacySettings(): Promise<DirectPrivacySettings>;
    updatePrivacySettings(data: Partial<Pick<DirectPrivacySettings, "allowStrangerMessages" | "blockNonFriendMessages">>): Promise<DirectPrivacySettings>;
    listBlockedUsers(): Promise<BlockedUser[]>;
    blockUser(data: {
        targetUserId: string;
        reason?: string;
    }): Promise<BlockedUser>;
    unblockUser(targetUserId: string): Promise<BlockedUser>;
    joinRoom(channelId: string): Promise<ImChannel>;
    leaveRoom(channelId: string): Promise<ImChannel>;
    listMessages(channelId: string, limit?: number): Promise<ImMessage[]>;
    sendMessage(channelId: string, data: SendMessagePayload): Promise<ImMessage>;
    markMessageRead(channelId: string, messageId: string): Promise<ImMessage>;
    revokeMessage(channelId: string, messageId: string): Promise<ImMessage>;
    createMediaUpload(channelId: string, data: {
        fileName: string;
        mediaType: "image" | "video" | "voice";
    }): Promise<MediaUploadTicket>;
    createCall(channelId: string): Promise<VoiceCall>;
    endCall(callId: string): Promise<VoiceCall>;
};
export declare function createImSocket(handlers?: ImSocketHandlers, options?: ImSocketOptions): {
    joinChannel(channelId: string): void;
    leaveChannel(channelId: string): void;
    sendText(channelId: string, data: SendMessagePayload): void;
    markRead(channelId: string, messageId: string): void;
    setTyping(channelId: string, isTyping: boolean): void;
    startCall(channelId: string): void;
    endCall(callId: string): void;
    sendVoiceSignal(data: VoiceSignalPayload): void;
    close(): void;
};
export default imApi;
//# sourceMappingURL=im.d.ts.map