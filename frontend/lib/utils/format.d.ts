export declare const formatTime: (date: Date | string | number) => string;
export declare const formatDate: (date: Date | string | number) => string;
export declare const formatTimeOnly: (date: Date | string | number) => string;
export declare const formatRelativeTime: (date: Date | string | number) => string;
export declare const formatPrice: (price: number) => string;
export declare const formatDistance: (distance: number) => string;
export declare const formatDuration: (minutes: number) => string;
export declare const getGameTypeText: (type: string) => string;
export declare const getSkillLevelText: (level: string) => string;
export declare const getGameStatusText: (status: string) => string;
export declare const getOrderStatusText: (status: string) => string;
export declare const getRoomStatusText: (status: string) => string;
export declare const getMerchantStatusText: (status: string) => string;
export declare const getCreditLevel: (score: number) => {
    level: string;
    color: string;
};
export declare const maskPhone: (phone: string) => string;
export declare const maskIdCard: (idCard: string) => string;
//# sourceMappingURL=format.d.ts.map