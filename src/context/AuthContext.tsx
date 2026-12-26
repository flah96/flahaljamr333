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
import { auth, googleProvider, testConnection, verifyAdminAccess } from '../lib/firebase';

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
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!active) return;
      if (!currentUser) {
        setUser(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      setAuthReady(false);
      const result = await verifyAdminAccess(currentUser.emailVerified);
      if (!active) return;

      if (result === 'authorized') {
        setUser(currentUser);
        setIsAdmin(true);
        setAuthError(null);
      } else if (result === 'denied') {
        await signOut(auth);
        if (!active) return;
        setUser(null);
        setIsAdmin(false);
      } else {
        setUser(currentUser);
        setIsAdmin(false);
        setAuthError('تعذر التحقق من صلاحية الحساب بسبب ضعف الاتصال. حاول مرة أخرى.');
      }
      setAuthReady(true);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInAdmin = async () => {
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const result = await verifyAdminAccess(cred.user.emailVerified);
      if (result === 'authorized') {
        setUser(cred.user);
        setIsAdmin(true);
      } else if (result === 'denied') {
        await signOut(auth);
        setUser(null);
        setIsAdmin(false);
        setAuthError('عذراً، هذا الحساب غير مصرح له بإدارة سدنويا.');
      } else {
        setIsAdmin(false);
        setAuthError('تعذر التحقق من صلاحية الحساب بسبب ضعف الاتصال. حاول مرة أخرى.');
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
    setIsAdmin(false);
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
