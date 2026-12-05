import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';

function requireRecordId(id) {
  if (typeof id !== 'string' || !id.trim()) {
    throw new TypeError('Record id must be a non-empty string');
  }
  return id;
}

function recordRef(col, id) {
  return doc(collection(db, col), requireRecordId(id));
}

export async function addRecord(col, item) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw new TypeError('Record must be an object');
  }
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Cannot add a record without an authenticated user');

  const id = requireRecordId(item.id);
  return setDoc(recordRef(col, id), {
    ...item,
    id,
    createdBy: uid,
    createdAt: new Date().toISOString(),
  });
}

export async function updateRecord(col, id, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new TypeError('Record patch must be an object');
  }
  const recordId = requireRecordId(id);
  const { id: _id, createdBy: _createdBy, createdAt: _createdAt, ...fields } = patch;
  return updateDoc(recordRef(col, recordId), fields);
}

export async function deleteRecord(col, id) {
  return deleteDoc(recordRef(col, id));
}

export function subscribeCollection(col, cb, constraints = [], onError) {
  const collectionRef = collection(db, col);
  const target = constraints.length ? query(collectionRef, ...constraints) : collectionRef;
  return onSnapshot(target, snapshot => {
    cb(snapshot.docs.map(record => ({ ...record.data(), id: record.id })));
  }, onError);
}
