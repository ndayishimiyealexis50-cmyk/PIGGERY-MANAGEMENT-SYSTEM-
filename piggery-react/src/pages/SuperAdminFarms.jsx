import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function SuperAdminFarms({ user, logout }) {
  const [requests, setRequests] = useState([]);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const pendingQuery = query(
      collection(db, 'farmRequests'),
      where('status', '==', 'pending')
    );
    return onSnapshot(
      pendingQuery,
      snapshot => {
        setRequests(snapshot.docs
          .map(item => ({ ...item.data(), id: item.id }))
          .sort((a, b) => (a.createdAt?.toMillis?.() || 0) - (b.createdAt?.toMillis?.() || 0)));
        setError('');
      },
      err => setError(`Could not load farm requests: ${err.message}`)
    );
  }, []);

  async function decide(request, decision) {
    setBusyId(request.id);
    setError('');
    try {
      const requestRef = doc(db, 'farmRequests', request.id);
      const batch = writeBatch(db);
      const review = {
        status: decision,
        reviewedBy: user.uid,
        reviewedAt: serverTimestamp(),
      };

      if (decision === 'approved') {
        const farmRef = doc(collection(db, 'farms'));
        const memberRef = doc(db, 'farms', farmRef.id, 'members', request.requestedBy);
        batch.set(farmRef, {
          farmName: request.farmName,
          ownerUid: request.requestedBy,
          createdBy: user.uid,
          createdAt: serverTimestamp(),
        });
        batch.set(memberRef, {
          userId: request.requestedBy,
          role: 'farm_admin',
          status: 'active',
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
        });
        batch.update(requestRef, { ...review, farmId: farmRef.id });
      } else {
        batch.update(requestRef, review);
      }

      await batch.commit();
    } catch (e) {
      setError(`Could not ${decision} this request: ${e.message}`);
    } finally {
      setBusyId('');
    }
  }

  return (
    <main style={{ minHeight: '100vh', padding: '28px 18px', background: 'var(--background)', color: 'var(--text)', fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif" }}>
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 24 }}>
          <div>
            <div style={{ color: 'var(--primary)', fontSize: 11, fontWeight: 800, letterSpacing: 1.5, textTransform: 'uppercase' }}>Super admin</div>
            <h1 style={{ margin: '6px 0', fontSize: 24 }}>Farm requests</h1>
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>{user.email}</div>
          </div>
          <button onClick={logout} style={{ padding: '9px 14px', border: '1px solid var(--border)', borderRadius: 8, background: 'var(--surface)', color: 'var(--text)' }}>Sign out</button>
        </header>

        {error && <p role="alert" style={{ padding: 12, borderRadius: 8, background: '#fef2f2', color: '#b91c1c' }}>{error}</p>}
        {!requests.length && !error && <p style={{ color: 'var(--text-muted)' }}>No pending farm requests.</p>}

        <div style={{ display: 'grid', gap: 12 }}>
          {requests.map(request => (
            <article key={request.id} style={{ padding: 18, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 12 }}>
              <h2 style={{ margin: '0 0 8px', fontSize: 17 }}>{request.farmName}</h2>
              <div style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.7 }}>
                <div>Requester: {request.requesterName}</div>
                <div>Email: {request.requesterEmail}</div>
                <div>Request ID: {request.requestedBy}</div>
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                <button disabled={busyId === request.id} onClick={() => decide(request, 'approved')} style={{ padding: '9px 14px', border: 0, borderRadius: 8, background: 'var(--primary)', color: 'var(--primary-text)', fontWeight: 700 }}>
                  {busyId === request.id ? 'Saving…' : 'Approve + assign farm admin'}
                </button>
                <button disabled={busyId === request.id} onClick={() => decide(request, 'rejected')} style={{ padding: '9px 14px', border: '1px solid var(--border)', borderRadius: 8, background: 'transparent', color: 'var(--text)' }}>
                  Reject
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
