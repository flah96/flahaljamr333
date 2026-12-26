import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isAuthorizedAdmin, testConnection } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  authError: string | null;
  signInAdmin: () => Promise<void>;
  signOutAdmin: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isAdmin = isAuthorizedAdmin(user?.email, user?.emailVerified);

  const signInAdmin = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedAdmin(cred.user.email, cred.user.emailVerified)) {
        await signOut(auth);
        setAuthError('عذراً، هذا الحساب غير مصرح له بإدارة سدنويا.');
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'تعذر تسجيل الدخول.';
      setAuthError(
        message.includes('popup-closed')
          ? 'تم إغلاق نافذة تسجيل الدخول قبل إكمال العملية.'
          : 'حدث خطأ أثناء تسجيل الدخول بحساب Google. حاول مرة أخرى.',
      );
    }
  };

  const signOutAdmin = async () => {
    setAuthError(null);
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{ user, authReady, isAdmin, authError, signInAdmin, signOutAdmin }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
