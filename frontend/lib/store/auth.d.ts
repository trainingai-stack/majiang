import { ReactNode } from 'react';
import { User } from '../types';
interface AuthContextType {
    user: User | null;
    token: string | null;
    isLoggedIn: boolean;
    isLoading: boolean;
    login: (token: string, user: User) => void;
    logout: () => void;
    updateUser: (user: Partial<User>) => void;
    refreshUser: () => Promise<void>;
}
declare const AuthContext: import("react").Context<AuthContextType>;
export declare function AuthProvider({ children }: {
    children: ReactNode;
}): import("react/jsx-runtime").JSX.Element;
export declare function useAuth(): AuthContextType;
export default AuthContext;
//# sourceMappingURL=auth.d.ts.map