const card = {
  padding: 12,
  borderRadius: 12,
  background: 'rgba(128,128,128,0.12)',
  border: '1px solid rgba(128,128,128,0.25)',
}

import React, { useEffect, useState } from 'react';
import { where } from 'firebase/firestore';
import { auth } from '../lib/firebase';
import { subscribeCollection } from '../lib/db';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function MySalary({ user }) {
  const [ownSalaries, setOwnSalaries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const workerUid = auth.currentUser?.uid;
    setOwnSalaries([]);
    setLoadError('');
    if (!workerUid) {
      setLoading(false);
      return;
    }

    setLoading(true);
    return subscribeCollection(
      'salaries',
      records => {
        setOwnSalaries(records.filter(record => record.workerId === workerUid));
        setLoading(false);
      },
      [where('workerId', '==', workerUid)],
      error => {
        console.error('Unable to load salary records:', error);
        setLoadError('Salary records could not be loaded. Please try again later.');
        setLoading(false);
      },
    );
  }, [user?.uid, user?.id]);

  const workerUid = auth.currentUser?.uid;
  const mine = (ownSalaries || [])
    .filter(s => s.workerId === workerUid)
    .slice()
    .sort((a, b) => {
      const periodA = `${a.year || ''}-${String(a.month || '').padStart(2, '0')}`;
      const periodB = `${b.year || ''}-${String(b.month || '').padStart(2, '0')}`;
      return periodB.localeCompare(periodA) || String(b.dueDate || '').localeCompare(String(a.dueDate || ''));
    });
  const amt = s => Number(s.net ?? s.amount ?? 0);
  const total = list => list.reduce((sum, s) => sum + amt(s), 0);
  const paid = mine.filter(s => s.status?.toLowerCase() === 'paid');
  const pending = mine.filter(s => !['paid', 'failed'].includes(s.status?.toLowerCase()));
  const day = d => (d ? String(d).slice(0, 10) : '—');
  const period = s => {
    const month = Number(s.month);
    if (month >= 1 && month <= 12 && s.year) return `${MONTHS[month - 1]} ${s.year}`;
    return s.dueDate ? String(s.dueDate).slice(0, 7) : 'Salary';
  };
  const statusBadge = status => {
    const normalized = status?.toLowerCase();
    if (normalized === 'paid') return { label: 'Paid', color: '#16a34a', background: 'rgba(22,163,74,.12)' };
    if (normalized === 'failed') return { label: 'Failed', color: '#dc2626', background: 'rgba(220,38,38,.12)' };
    return { label: 'Pending', color: '#d97706', background: 'rgba(217,119,6,.12)' };
  };

  return (
    <div style={{ padding: 16 }}>
      <h2 style={{ margin: '0 0 12px' }}>My Salary</h2>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
        <div style={{ ...card, flex: 1 }}>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Pending</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#f59e0b' }}>{total(pending).toLocaleString()} RWF</div>
        </div>
        <div style={{ ...card, flex: 1 }}>
          <div style={{ fontSize: 12, opacity: 0.7 }}>Paid</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#16a34a' }}>{total(paid).toLocaleString()} RWF</div>
        </div>
      </div>
      {loadError && <div role="alert" style={{ ...card, color: '#dc2626' }}>{loadError}</div>}
      {loading && <div style={card}>Loading salary records…</div>}
      {!loading && !loadError && mine.length === 0 && <div style={card}>No salary records yet.</div>}
      {mine.map((s, i) => {
        const badge = statusBadge(s.status);
        return (
          <div key={s.id || i} style={{ ...card, marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{amt(s).toLocaleString()} RWF</strong>
              <span style={{ padding: '3px 10px', borderRadius: 999, fontSize: 12, fontWeight: 700, color: badge.color, background: badge.background }}>
                {badge.label}
              </span>
            </div>
            <div style={{ fontSize: 12, opacity: 0.75, marginTop: 6 }}>
              <div>{period(s)}</div>
              <div>Paid date: {day(s.paidAt)}</div>
            </div>
          </div>
        );
      })}
    </div>
  )
}
