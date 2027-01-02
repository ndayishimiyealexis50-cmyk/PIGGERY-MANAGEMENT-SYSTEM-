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
  if (['admin', 'farm_admin', 'super_admin'].includes(cleanRole)) {
    throw new Error('Administrative roles can only be granted through super-admin approval.');
  }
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
