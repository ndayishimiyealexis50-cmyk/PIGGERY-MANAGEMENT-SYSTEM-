import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';

// Collections that skip the approval flow
const NO_APPROVAL = ['auditLogs', 'notifications', 'activities'];

let roleCache = { uid: null, role: '', at: 0 };
const ROLE_TTL = 30000; // 30 seconds

// Call this whenever the user's profile changes (AuthContext does it)
export function clearRoleCache() {
  roleCache = { uid: null, role: '', at: 0 };
}

async function getMyRole() {
  const uid = auth.currentUser?.uid;
  if (!uid) return '';
  if (roleCache.uid === uid && roleCache.role && Date.now() - roleCache.at < ROLE_TTL) {
    return roleCache.role;
  }
  const snap = await getDoc(doc(db, 'users', uid));
  const role = snap.exists() ? String(snap.data().role || '').toLowerCase() : '';
  roleCache = { uid, role, at: Date.now() };
  return role;
}

// Changes a person's role in the SAME document the app reads (users/{uid}).
// Use this everywhere a role is changed or assigned.
export async function setUserRole(uid, role) {
  requireRecordId(uid);
  const cleanRole = String(role || '').trim().toLowerCase();
  if (!cleanRole) throw new Error('Role is required');
  return updateDoc(doc(db, 'users', uid), { role: cleanRole });
}

function requireRecordId(id) {
  if (typeof id !== 'string' || !id.trim()) {
    throw new TypeError('Record id must be a non-empty string');
  }
  return id;
}

function recordRef(col, id) {
  return doc(collection(db, col), requireRecordId(id));
}

// New records: owner's are approved at once, everyone else's start as pending
export async function addRecord(col, item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw new TypeError('Record must be an object');
  }
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Cannot add a record without an authenticated user');

  const id = requireRecordId(item.id);
  const now = new Date().toISOString();
  const role = await getMyRole();

  let approval = {};
  if (!NO_APPROVAL.includes(col)) {
    approval =
      role === 'admin'
        ? { approvalStatus: 'approved', approvedBy: uid, approvedAt: now }
        : { approvalStatus: 'pending' };
  }

  return setDoc(recordRef(col, id), {
    ...item,
    id,
    ...approval,
    createdBy: uid,
    createdAt: now,
  });
}

export async function updateRecord(col, id, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new TypeError('Record patch must be an object');
  }
  const recordId = requireRecordId(id);
  const {
    id: _id,
    createdBy: _createdBy,
    createdAt: _createdAt,
    approvalStatus: _a,
    reviewedBy: _rb,
    reviewedAt: _ra,
    approvedBy: _ab,
    approvedAt: _aa,
    ...fields
  } = patch;
  return updateDoc(recordRef(col, recordId), fields);
}

// Step 2: manager or HR reviews a pending record
export async function reviewRecord(col, id, decision, note = '') {
  if (!['reviewed', 'rejected'].includes(decision)) {
    throw new Error('Decision must be reviewed or rejected');
  }
  return updateDoc(recordRef(col, id), {
    approvalStatus: decision,
    reviewedBy: auth.currentUser?.uid,
    reviewedAt: new Date().toISOString(),
    reviewNote: note,
  });
}

// Step 3: owner gives final approval
export async function approveRecord(col, id, decision = 'approved') {
  if (!['approved', 'rejected'].includes(decision)) {
    throw new Error('Decision must be approved or rejected');
  }
  return updateDoc(recordRef(col, id), {
    approvalStatus: decision,
    approvedBy: auth.currentUser?.uid,
    approvedAt: new Date().toISOString(),
  });
}

export async function deleteRecord(col, id) {
  return deleteDoc(recordRef(col, id));
}

export function subscribeCollection(col, cb, constraints = []) {
  const collectionRef = collection(db, col);
  const target = constraints.length ? query(collectionRef, ...constraints) : collectionRef;
  return onSnapshot(target, snapshot => {
    cb(snapshot.docs.map(record => ({ ...record.data(), id: record.id })));
  });
}
2. src/context/AuthContext.jsx (replace the whole file; it already includes the clearRoleCache lines)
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
import { clearRoleCache } from '../lib/db';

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

        // LIVE listener: role / approval / removal changes apply instantly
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
            clearRoleCache();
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
