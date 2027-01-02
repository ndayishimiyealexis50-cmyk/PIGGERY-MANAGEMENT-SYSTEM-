import {
  collection,
  doc,
  getDocs,
  onSnapshot,
  runTransaction,
  updateDoc,
} from 'firebase/firestore';
import { auth, db } from './firebase';

const TAG_RESERVATION_PREFIX = '__tag__';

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

function normalizeTag(tag) {
  const normalized = String(tag || '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,63}$/.test(normalized)) {
    throw new Error('Pig tags must use 1–64 letters, numbers, or hyphens.');
  }
  return normalized;
}

function tagReservationRef(farmId, tagKey) {
  return doc(
    db,
    'farms',
    requireFarmId(farmId),
    'pigs',
    `${TAG_RESERVATION_PREFIX}${tagKey}`
  );
}

export function subscribeFarmPigs(farmId, onPigs, onError) {
  return onSnapshot(
    collection(db, 'farms', requireFarmId(farmId), 'pigs'),
    snapshot => onPigs(snapshot.docs
      .filter(item => item.data()._tagReservation !== true)
      .map(item => ({ ...item.data(), id: item.id }))),
    onError
  );
}

export async function addFarmPigs(farmId, pigs) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Sign in before adding a pig.');
  if (!Array.isArray(pigs) || pigs.length === 0) {
    throw new TypeError('At least one pig record is required.');
  }

  const records = pigs.map(pig => {
    if (!pig || typeof pig !== 'object' || Array.isArray(pig)) {
      throw new TypeError('Pig record must be an object.');
    }
    return {
      ...pig,
      id: requirePigId(pig.id),
      tagKey: normalizeTag(pig.tag),
    };
  });

  const batchTags = new Set();
  for (const pig of records) {
    if (batchTags.has(pig.tagKey)) {
      throw new Error(`Pig tag "${pig.tag}" is repeated in this submission.`);
    }
    batchTags.add(pig.tagKey);
  }

  const farmPigs = collection(db, 'farms', requireFarmId(farmId), 'pigs');
  const existing = await getDocs(farmPigs);
  for (const item of existing.docs) {
    const data = item.data();
    if (data._tagReservation === true) continue;
    const existingTag = String(data.tag || '').trim().toLowerCase();
    if (batchTags.has(existingTag)) {
      throw new Error(`Pig tag "${data.tag}" already exists in this farm.`);
    }
  }

  const createdAt = new Date().toISOString();
  const reservations = records.map(pig => tagReservationRef(farmId, pig.tagKey));
  const pigRefs = records.map(pig => pigRef(farmId, pig.id));
  await runTransaction(db, async transaction => {
    const [reservationSnapshots, pigSnapshots] = await Promise.all([
      Promise.all(reservations.map(ref => transaction.get(ref))),
      Promise.all(pigRefs.map(ref => transaction.get(ref))),
    ]);
    const duplicateIndex = reservationSnapshots.findIndex(snapshot => snapshot.exists());
    if (duplicateIndex !== -1) {
      throw new Error(`Pig tag "${records[duplicateIndex].tag}" already exists in this farm.`);
    }
    if (pigSnapshots.some(snapshot => snapshot.exists())) {
      throw new Error('A pig record with this ID already exists in this farm.');
    }

    records.forEach((pig, index) => {
      transaction.set(reservations[index], {
        _tagReservation: true,
        tagKey: pig.tagKey,
        pigId: pig.id,
        createdBy: uid,
        createdAt,
      });
      transaction.set(pigRefs[index], {
        ...pig,
        createdBy: uid,
        createdAt,
      });
    });
  });

  return records;
}

export async function addFarmPig(farmId, pig) {
  const [createdPig] = await addFarmPigs(farmId, [pig]);
  return createdPig;
}

export function updateFarmPig(farmId, pigId, patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
    throw new TypeError('Pig patch must be an object.');
  }
  if (Object.hasOwn(patch, 'tag') || Object.hasOwn(patch, 'tagKey')) {
    throw new Error('Pig tags cannot be changed after registration.');
  }
  const { id: _id, createdBy: _createdBy, createdAt: _createdAt, ...fields } = patch;
  return updateDoc(pigRef(farmId, pigId), fields);
}

export function deleteFarmPig(farmId, pigId) {
  const ref = pigRef(farmId, pigId);
  return runTransaction(db, async transaction => {
    const pigSnapshot = await transaction.get(ref);
    if (!pigSnapshot.exists()) return;

    const pig = pigSnapshot.data();
    const tag = String(pig.tag || '').trim().toLowerCase();
    const validTagKey = /^[a-z0-9][a-z0-9-]{0,63}$/.test(tag);
    const reservation = validTagKey ? tagReservationRef(farmId, tag) : null;
    const reservationSnapshot = reservation
      ? await transaction.get(reservation)
      : null;
    if (reservationSnapshot?.exists() && reservationSnapshot.data().pigId !== pigId) {
      throw new Error('Pig tag reservation does not match this record.');
    }

    transaction.delete(ref);
    if (reservationSnapshot?.exists()) transaction.delete(reservation);
  });
}
