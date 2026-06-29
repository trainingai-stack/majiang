export declare const setStorage: (key: string, value: any) => void;
export declare const getStorage: <T = any>(key: string) => T | null;
export declare const removeStorage: (key: string) => void;
export declare const clearStorage: () => void;
export declare const getToken: () => string | null;
export declare const setToken: (token: string) => void;
export declare const removeToken: () => void;
export declare const getUserInfo: <T = any>() => T | null;
export declare const setUserInfo: (userInfo: any) => void;
export declare const removeUserInfo: () => void;
export declare const isLoggedIn: () => boolean;
//# sourceMappingURL=storage.d.ts.map