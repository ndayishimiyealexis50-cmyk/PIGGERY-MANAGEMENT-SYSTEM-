import { collection, deleteDoc, doc, onSnapshot, setDoc, updateDoc } from 'firebase/firestore';
import { db } from './firebase';
import { uid } from '../utils/helpers';

const FARM_COLLECTIONS = new Set([
  'feeds',
  'stock',
  'vaccinations',
  'tasks',
  'reproductions',
]);

function farmCollectionPath(farmId, collectionName) {
  if (!farmId || !FARM_COLLECTIONS.has(collectionName)) {
    throw new Error(`Unsupported farm collection: ${collectionName}`);
  }
  return collection(db, 'farms', farmId, collectionName);
}

export function subscribeFarmCollection(farmId, collectionName, onData, onError) {
  return onSnapshot(
    farmCollectionPath(farmId, collectionName),
    snapshot => onData(snapshot.docs.map(item => ({ id: item.id, ...item.data() }))),
    onError,
  );
}

export async function addFarmRecord(farmId, collectionName, record) {
  const recordId = record.id || uid();
  await setDoc(doc(farmCollectionPath(farmId, collectionName), recordId), {
    ...record,
    id: recordId,
  });
  return recordId;
}

export function updateFarmRecord(farmId, collectionName, recordId, patch) {
  const { id: _id, ...safePatch } = patch;
  return updateDoc(doc(farmCollectionPath(farmId, collectionName), recordId), safePatch);
}

export function deleteFarmRecord(farmId, collectionName, recordId) {
  return deleteDoc(doc(farmCollectionPath(farmId, collectionName), recordId));
}
