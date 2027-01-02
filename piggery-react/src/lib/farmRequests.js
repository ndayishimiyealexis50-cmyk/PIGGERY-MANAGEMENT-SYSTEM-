import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from './firebase';

export async function submitFarmRequest(user, { name, farmName }) {
  const uid = user?.uid;
  const cleanName = String(name || '').trim();
  const cleanFarmName = String(farmName || '').trim();

  if (!uid) throw new Error('Sign in before requesting a farm.');
  if (!cleanName) throw new Error('Enter your name.');
  if (!cleanFarmName) throw new Error('Enter the farm name.');

  await setDoc(doc(db, 'farmRequests', uid), {
    requestedBy: uid,
    requesterEmail: user.email || '',
    requesterName: cleanName,
    farmName: cleanFarmName,
    status: 'pending',
    createdAt: serverTimestamp(),
  });
}
