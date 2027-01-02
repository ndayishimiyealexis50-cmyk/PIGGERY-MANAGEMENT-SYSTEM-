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
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
} from '../lib/firebase';

const CACHE_KEY = 'farmiq_user_cache';

const AuthContext = createContext(null);
const isPermissionDenied = error => error?.code === 'permission-denied';

function buildProfile(profile, fbUser) {
  const storedRole = profile.role?.toLowerCase();
  return {
    ...profile,
    uid:      fbUser.uid,
    email:    fbUser.email,
    role:     ['admin', 'farm_admin', 'super_admin'].includes(storedRole)
      ? 'worker'
      : (storedRole || 'worker'),
    approved: profile.approved || false,
  };
}

function buildFarmRequestUser(request, fbUser, role = 'farm_requester') {
  return {
    uid: fbUser.uid,
    email: fbUser.email,
    name: request.requesterName || fbUser.displayName || fbUser.email?.split('@')[0] || '',
    role,
    farmId: request.farmId || null,
    farmRequest: request,
    farmRequestStatus: request.status || null,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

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
    getRedirectResult(auth).catch(e => {
      if (e?.code !== 'auth/no-auth-event') {
        console.warn('getRedirectResult error:', e?.code, e?.message);
      }
    });

    const resolveRequest = async (request, fbUser) => {
      const requestUser = buildFarmRequestUser(request, fbUser);
      if (request.status === 'approved' && request.farmId) {
        try {
          const memberSnap = await getDoc(
            doc(db, 'farms', request.farmId, 'members', fbUser.uid)
          );
          if (
            memberSnap.exists() &&
            memberSnap.data().role === 'farm_admin' &&
            memberSnap.data().status === 'active'
          ) {
            requestUser.role = 'farm_admin';
            requestUser.approved = true;
          }
        } catch (e) {
          if (!isPermissionDenied(e)) throw e;
          console.warn('Farm membership is not readable until the rules draft is applied.');
        }
      }
      setPendingApproval(request.status === 'pending');
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(requestUser)); } catch (e) { /* */ }
      setUser(requestUser);
      setLoading(false);
    };

    const unsubscribe = onAuthStateChanged(auth, async fbUser => {
      stopProfileListener();
      setPendingApproval(false);

      if (!fbUser) {
        try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* */ }
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const superAdminRef = doc(db, 'superAdmins', fbUser.uid);
        let isSuperAdmin = false;
        try {
          isSuperAdmin = (await getDoc(superAdminRef)).exists();
        } catch (e) {
          if (!isPermissionDenied(e)) throw e;
          console.warn('Super admin lookup is not allowed by the currently deployed rules.');
        }
        if (isSuperAdmin) {
          const superAdmin = {
            uid: fbUser.uid,
            email: fbUser.email,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || '',
            role: 'super_admin',
            isSuperAdmin: true,
            approved: true,
          };
          try { localStorage.setItem(CACHE_KEY, JSON.stringify(superAdmin)); } catch (e) { /* */ }
          setUser(superAdmin);
          setLoading(false);
          profileUnsubRef.current = onSnapshot(superAdminRef, snap => {
            if (!snap.exists()) signOut(auth);
          });
          return;
        }

        const requestRef = doc(db, 'farmRequests', fbUser.uid);
        let requestSnap = null;
        try {
          requestSnap = await getDoc(requestRef);
        } catch (e) {
          if (!isPermissionDenied(e)) throw e;
          console.warn('Farm request lookup is not allowed by the currently deployed rules.');
        }
        if (requestSnap?.exists()) {
          await resolveRequest(requestSnap.data(), fbUser);
          profileUnsubRef.current = onSnapshot(
            requestRef,
            async snap => {
              if (!snap.exists()) {
                setUser({
                  uid: fbUser.uid,
                  email: fbUser.email,
                  name: fbUser.displayName || fbUser.email?.split('@')[0] || '',
                  role: 'farm_request_required',
                });
                setPendingApproval(false);
                return;
              }
              try {
                await resolveRequest(snap.data(), fbUser);
              } catch (e) {
                console.error('Farm membership check failed:', e);
              }
            },
            err => console.error('Farm request listener error:', err)
          );
          return;
        }

        let profile = null;
        try {
          const profileSnap = await getDoc(doc(db, 'users', fbUser.uid));
          profile = profileSnap.exists() ? profileSnap.data() : null;
        } catch (e) {
          if (!isPermissionDenied(e)) throw e;
          console.warn('Legacy profile lookup is not allowed by the currently deployed rules.');
        }
        if (profile?.removed) {
          try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* */ }
          await signOut(auth);
          window.__workerRemoved = true;
          setUser(null);
          setLoading(false);
          return;
        }
        window.__workerRemoved = false;

        if (!profile?.approved) {
          const requestUser = {
            uid: fbUser.uid,
            email: fbUser.email,
            name: profile?.name || fbUser.displayName || fbUser.email?.split('@')[0] || '',
            role: 'farm_request_required',
          };
          setUser(requestUser);
          setLoading(false);
          profileUnsubRef.current = onSnapshot(
            requestRef,
            async snap => {
              if (!snap.exists()) return;
              try {
                await resolveRequest(snap.data(), fbUser);
              } catch (e) {
                console.error('Farm membership check failed:', e);
              }
            },
            err => console.error('Farm request listener error:', err)
          );
          return;
        }

        const resolved = buildProfile(profile, fbUser);
        try { localStorage.setItem(CACHE_KEY, JSON.stringify(resolved)); } catch (e) { /* */ }
        setUser(resolved);
        setLoading(false);

        profileUnsubRef.current = onSnapshot(
          doc(db, 'users', fbUser.uid),
          snap => {
            if (!snap.exists()) return;
            const live = snap.data();
            if (live.removed || live.approved === false) {
              try { localStorage.removeItem(CACHE_KEY); } catch (e) { /* */ }
              signOut(auth);
              return;
            }
            const next = buildProfile(live, fbUser);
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
