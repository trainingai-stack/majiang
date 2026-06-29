"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthProvider = AuthProvider;
exports.useAuth = useAuth;
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
const taro_1 = require("@tarojs/taro");
const storage_1 = require("../utils/storage");
const request_1 = require("../utils/request");
const AuthContext = (0, react_1.createContext)(undefined);
function AuthProvider({ children }) {
    const [user, setUser] = (0, react_1.useState)(null);
    const [token, setTokenState] = (0, react_1.useState)(null);
    const [isLoading, setIsLoading] = (0, react_1.useState)(true);
    (0, react_1.useEffect)(() => {
        const storedToken = (0, storage_1.getToken)();
        const storedUser = (0, storage_1.getUserInfo)();
        if (storedToken && storedUser) {
            setTokenState(storedToken);
            setUser(storedUser);
        }
        setIsLoading(false);
    }, []);
    const login = (newToken, newUser) => {
        (0, storage_1.setToken)(newToken);
        (0, storage_1.setUserInfo)(newUser);
        setTokenState(newToken);
        setUser(newUser);
    };
    const logout = () => {
        (0, storage_1.removeToken)();
        (0, storage_1.removeUserInfo)();
        setTokenState(null);
        setUser(null);
        taro_1.default.reLaunch({ url: '/pages/auth/login' });
    };
    const updateUser = (userData) => {
        if (user) {
            const updatedUser = Object.assign(Object.assign({}, user), userData);
            (0, storage_1.setUserInfo)(updatedUser);
            setUser(updatedUser);
        }
    };
    const refreshUser = async () => {
        try {
            const userData = await request_1.default.get('/api/auth/me');
            (0, storage_1.setUserInfo)(userData);
            setUser(userData);
        }
        catch (error) {
            console.error('Failed to refresh user:', error);
        }
    };
    return ((0, jsx_runtime_1.jsx)(AuthContext.Provider, { value: {
            user,
            token,
            isLoggedIn: !!token,
            isLoading,
            login,
            logout,
            updateUser,
            refreshUser
        }, children: children }));
}
function useAuth() {
    const context = (0, react_1.useContext)(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
exports.default = AuthContext;
//# sourceMappingURL=auth.js.map