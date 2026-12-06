import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { getFriendlyAuthError } from '../lib/firestoreErrors';
import {
  checkIsAdminUser,
  deleteUserAccountData,
  logActivity,
  syncUserProfileOnLogin,
} from '../services/firestoreService';
import { CombinedUserProfile, ThemePreference } from '../types/saathcare';
import { ConfirmDialog } from '../components/ConfirmDialog';

const SESSION_IDLE_MS = 30 * 60 * 1000; // 30 minutes inactivity timeout
const IDLE_WARNING_MS = 60 * 1000; // 60 second warning before auto logout

interface AuthContextValue {
  user: User | null;
  profile: CombinedUserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  theme: ThemePreference;
  setTheme: (theme: ThemePreference) => void;
  signInWithGoogle: (rememberMe?: boolean) => Promise<void>;
  signInWithEmail: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  registerWithEmail: (input: {
    fullName: string;
    nriCountry: string;
    email: string;
    password: string;
  }) => Promise<void>;
  sendResetPassword: (email: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  deleteAccount: (currentPassword?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function applyThemeToDom(theme: ThemePreference) {
  const root = document.documentElement;
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const useDark = theme === 'dark' || (theme === 'system' && prefersDark);
  root.classList.toggle('dark', useDark);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CombinedUserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [theme, setThemeState] = useState<ThemePreference>(() => {
    const saved = localStorage.getItem('sc_theme') as ThemePreference | null;
    return saved && ['light', 'dark', 'system'].includes(saved) ? saved : 'light';
  });

  const [sessionWarningOpen, setSessionWarningOpen] = useState(false);
  const lastActivityRef = useRef<number>(Date.now());
  const pendingSignupMetaRef = useRef<{ fullName?: string; nriCountry?: string } | null>(null);

  const setTheme = useCallback((next: ThemePreference) => {
    setThemeState(next);
    localStorage.setItem('sc_theme', next);
    applyThemeToDom(next);
  }, []);

  useEffect(() => {
    applyThemeToDom(theme);
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if (theme === 'system') applyThemeToDom('system');
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [theme]);

  const loadUserProfile = useCallback(
    async (firebaseUser: User) => {
      const meta = pendingSignupMetaRef.current || undefined;
      pendingSignupMetaRef.current = null;

      const combined = await syncUserProfileOnLogin(firebaseUser, meta);

      if (combined.publicProfile.accountStatus === 'deactivated') {
        await signOut(auth);
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
        throw new Error('This SaathCare account has been deactivated by an administrator.');
      }

      const adminFlag =
        combined.publicProfile.role === 'admin' ||
        (await checkIsAdminUser(firebaseUser.uid, firebaseUser.email, firebaseUser.emailVerified));

      setProfile(combined);
      setIsAdmin(adminFlag);

      if (combined.privateInfo?.themePreference) {
        setTheme(combined.privateInfo.themePreference);
      }
    },
    [setTheme]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        lastActivityRef.current = Date.now();
        try {
          await loadUserProfile(firebaseUser);
        } catch (err) {
          console.error('Failed loading user profile:', err);
        }
      } else {
        setUser(null);
        setProfile(null);
        setIsAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadUserProfile]);

  const logout = useCallback(async () => {
    setSessionWarningOpen(false);
    sessionStorage.removeItem('sc_session_only');
    await signOut(auth);
    setUser(null);
    setProfile(null);
    setIsAdmin(false);
  }, []);

  // Activity tracking & automatic session expiration
  useEffect(() => {
    if (!user) return;
    const markActivity = () => {
      lastActivityRef.current = Date.now();
      if (sessionWarningOpen) setSessionWarningOpen(false);
    };

    const events: (keyof WindowEventMap)[] = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, markActivity, { passive: true }));

    const interval = window.setInterval(() => {
      const idle = Date.now() - lastActivityRef.current;
      if (idle >= SESSION_IDLE_MS) {
        logout().catch(console.error);
      } else if (idle >= SESSION_IDLE_MS - IDLE_WARNING_MS) {
        setSessionWarningOpen(true);
      }
    }, 15_000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActivity));
      window.clearInterval(interval);
    };
  }, [user, sessionWarningOpen, logout]);

  const signInWithGoogle = useCallback(async (rememberMe = true) => {
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      if (!rememberMe) {
        sessionStorage.setItem('sc_session_only', '1');
      } else {
        sessionStorage.removeItem('sc_session_only');
      }
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      throw new Error(getFriendlyAuthError(error));
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string, rememberMe: boolean) => {
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      if (!rememberMe) {
        sessionStorage.setItem('sc_session_only', '1');
      } else {
        sessionStorage.removeItem('sc_session_only');
      }
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error) {
      throw new Error(getFriendlyAuthError(error));
    }
  }, []);

  const registerWithEmail = useCallback(
    async (input: { fullName: string; nriCountry: string; email: string; password: string }) => {
      try {
        await setPersistence(auth, browserLocalPersistence);
        pendingSignupMetaRef.current = {
          fullName: input.fullName.trim(),
          nriCountry: input.nriCountry.trim(),
        };
        const cred = await createUserWithEmailAndPassword(auth, input.email.trim(), input.password);
        await updateProfile(cred.user, { displayName: input.fullName.trim() });
        await sendEmailVerification(cred.user);
      } catch (error) {
        pendingSignupMetaRef.current = null;
        throw new Error(getFriendlyAuthError(error));
      }
    },
    []
  );

  const sendResetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (error) {
      throw new Error(getFriendlyAuthError(error));
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
    } catch (error) {
      throw new Error(getFriendlyAuthError(error));
    }
  }, []);

  const refreshVerificationStatus = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const updated = auth.currentUser;
    setUser(updated);
    if (updated.emailVerified) {
      await loadUserProfile(updated);
    }
    return updated.emailVerified;
  }, [loadUserProfile]);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      throw new Error('No email-authenticated user is currently signed in.');
    }
    try {
      const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
      await reauthenticateWithCredential(currentUser, credential);
      await updatePassword(currentUser, newPassword);
      await logActivity(currentUser.uid, currentUser.email, 'password_changed', 'user', currentUser.uid);
    } catch (error) {
      throw new Error(getFriendlyAuthError(error));
    }
  }, []);

  const deleteAccount = useCallback(async (currentPassword?: string) => {
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('No signed-in account found.');
    try {
      const isPasswordProvider = currentUser.providerData.some((p) => p.providerId === 'password');
      if (isPasswordProvider && currentUser.email && currentPassword) {
        const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
        await reauthenticateWithCredential(currentUser, credential);
      } else if (currentUser.providerData.some((p) => p.providerId === 'google.com')) {
        await reauthenticateWithPopup(currentUser, googleProvider);
      }

      await deleteUserAccountData(currentUser.uid);
      await deleteUser(currentUser);
      setUser(null);
      setProfile(null);
      setIsAdmin(false);
    } catch (error) {
      throw new Error(getFriendlyAuthError(error));
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await loadUserProfile(auth.currentUser);
    }
  }, [loadUserProfile]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        authReady,
        isAdmin,
        theme,
        setTheme,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendResetPassword,
        resendVerificationEmail,
        refreshVerificationStatus,
        changePassword,
        deleteAccount,
        logout,
        refreshProfile,
      }}
    >
      {children}
      <ConfirmDialog
        open={sessionWarningOpen}
        title="Session Expiring Soon"
        description="For your family data security, you will be automatically signed out in 60 seconds due to inactivity."
        confirmLabel="Stay Signed In"
        cancelLabel="Sign Out Now"
        onConfirm={() => {
          lastActivityRef.current = Date.now();
          setSessionWarningOpen(false);
        }}
        onCancel={() => {
          logout().catch(console.error);
        }}
      />
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
