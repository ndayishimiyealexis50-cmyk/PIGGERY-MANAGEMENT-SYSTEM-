import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';

function requireFarmId(farmId) {
  if (typeof farmId !== 'string' || !farmId.trim()) {
    throw new TypeError('An active farm ID is required.');
  }
  return farmId;
}

function requirePigId(pigId) {
  if (typeof pigId !== 'string' || !pigId.trim()) {
    throw new TypeError('Pig ID must be a non-empty string.');
  }
  return pigId;
}

function pigRef(farmId, pigId) {
  return doc(db, 'farms', requireFarmId(farmId), 'pigs', requirePigId(pigId));
}

export function subscribeFarmPigs(farmId, onPigs, onError) {
  return onSnapshot(
    collection(db, 'farms', requireFarmId(farmId), 'pigs'),
    snapshot => onPigs(snapshot.docs.map(item => ({ ...item.data(), id: item.id }))),
    onError
  );
}

export function addFarmPig(farmId, pig) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in before adding a pig.');
  if (!pig || typeof pig !== 'object' || Array.isArray(pig)) {
    throw new TypeError('Pig record must be an object.');
  }
  const id = requirePigId(pig.id);
  return setDoc(pigRef(farmId, id), {
    ...pig,
    id,
    createdBy: uid,
    createdAt: new Date().toISOString(),
  });
}

export function updateFarmPig(farmId, pigId, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new TypeError('Pig patch must be an object.');
  }
  const { id: _id, createdBy: _createdBy, createdAt: _createdAt, ...fields } = patch;
  return updateDoc(pigRef(farmId, pigId), fields);
}

export function deleteFarmPig(farmId, pigId) {
  return deleteDoc(pigRef(farmId, pigId));
}
