// src/context/AuthContext.jsx
// Auth context with LIVE profile updates: when a manager/admin changes a
// user's role in Firestore, the change appears instantly (no re-login).

import { setActor } from '../lib/notify';
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from 'react';
import {
  onAuthStateChanged,
  signOut,
  signInWithRedirect,
  getRedirectResult,
} from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  ensureUserProfile,
  isAdminEmail,
} from '../lib/firebase';

// ⚠️ Must match the collection that ensureUserProfile() and your approval
// code write to. Change this if your profiles live somewhere else.
const USERS_COLLECTION = 'users';
const CACHE_KEY = 'farmiq_user_cache';

const AuthContext = createContext(null);

function buildProfile(profile, fbUser, forceAdmin) {
  return {
    ...profile,
    uid:      fbUser.uid,
    email:    fbUser.email,
    role:     forceAdmin ? 'admin' : (profile.role?.toLowerCase() || 'worker'),
    approved: forceAdmin ? true : (profile.approved || false),
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [loading, setLoading]                = useState(true);
  const [pendingApproval, setPendingApproval] = useState(false);
  const profileUnsubRef = useRef(null);

  useEffect(() => { setActor(user); }, [user]);

  const stopProfileListener = () => {
    if (profileUnsubRef.current) {
      profileUnsubRef.current();
      profileUnsubRef.current = null;
    }
  };

  useEffect(() => {
    getRedirectResult(auth)
      .then(async result => {
        if (result?.user) await ensureUserProfile(result.user);
      })
      .catch(e => {
        if (e?.code !== 'auth/no-auth-event') {
          console.warn('getRedirectResult error:', e?.code, e?.message);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, async fbUser => {
      stopProfileListener();

      if (!fbUser) {
        try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* */ }
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const forceAdmin = isAdminEmail(fbUser.email);
        const profile    = await ensureUserProfile(fbUser);

        if (!profile) {
          try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* */ }
          await signOut(auth);
          setUser(null);
          setLoading(false);
          return;
        }

        // Blocks removed workers
        if (!forceAdmin && profile.removed) {
          try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* */ }
          await signOut(auth);
          window.__workerRemoved = true;
          alert('Your account has been removed. Contact the admin.');
          window.dispatchEvent(
            new CustomEvent('farmiq_auth_blocked', { detail: { reason: 'removed' } })
          );
          setUser(null);
          setLoading(false);
          return;
        }
        window.__workerRemoved = false;

        // Blocks unapproved workers
        if (!profile.approved && !forceAdmin) {
          try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* */ }
          await signOut(auth);
          setPendingApproval(true);
          window.dispatchEvent(
            new CustomEvent('farmiq_auth_blocked', { detail: { reason: 'pending' } })
          );
          setUser(null);
          setLoading(false);
          return;
        }

        const resolved = buildProfile(profile, fbUser, forceAdmin);
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(resolved)); } catch (e) { /* */ }
        setUser(resolved);
        setLoading(false);

        // ── LIVE listener: role / approval / removal changes apply instantly ──
        profileUnsubRef.current = onSnapshot(
          doc(db, USERS_COLLECTION, fbUser.uid),
          snap => {
            if (!snap.exists()) return;
            const live = snap.data();

            if (!forceAdmin && (live.removed || live.approved === false)) {
              try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* */ }
              signOut(auth);
              return;
            }

            const next = buildProfile(live, fbUser, forceAdmin);
            try { localStorage.setItem(CACHE_KEY, JSON.stringify(next)); } catch (e) { /* */ }
            setUser(next);
          },
          err => console.warn('Profile listener error:', err?.code, err?.message)
        );
      } catch (e) {
        console.error('Auth profile resolution error:', e);
        try { localStorage.removeItem(CACHE_KEY); } catch (e2) { /* */ }
        await signOut(auth);
        setUser(null);
        setLoading(false);
      }
    });

    return () => {
      stopProfileListener();
      unsubscribe();
    };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    await signInWithRedirect(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    stopProfileListener();
    try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* */ }
    await signOut(auth);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        pendingApproval,
        setPendingApproval,
        loginWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
