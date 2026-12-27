import React, { useState } from 'react';
import { uid } from '../utils/helpers';
import { fsSet } from '../lib/firestore';
import { safeSubmit } from '../utils/safeSubmit';

const JOB_PAGES = {
  farm_manager:   ['dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry', 'health', 'tasks'],
  sales_officer:  ['saleentry', 'buyentry'],
  feed_officer:   ['feedentry', 'buyentry'],
  pig_caretaker:  ['dailyentry', 'feedentry', 'pigentry'],
  health_officer: ['health', 'dailyentry'],
  data_entry:     ['dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry'],
};

export default function WHome({ user, setPage, logout, advances, setAdvances }) {
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const myAdvances = (advances || []).filter(a => a.workerId === (user?.uid || user?.id));

  const btn = { padding: '14px 16px', borderRadius: 12, border: 'none', background: 'var(--primary-soft)', color: 'var(--primary)', fontWeight: 600, fontSize: 15, textAlign: 'left', cursor: 'pointer' };

  async function submitAdvance() {
    if (!amount || parseFloat(amount) <= 0) return alert('Enter a valid amount.');
    const rec = {
      id: uid(),
      workerId: user?.uid || user?.id,
      workerName: user?.name || user?.email,
      amount: parseFloat(amount),
      reason: reason || '',
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };
    const updated = [rec, ...(advances || [])];
    const result = await safeSubmit(() => fsSet('advances', updated, { throwOnError: true }), {
      requestKey: `salary-advance:${JSON.stringify({ workerId: rec.workerId, amount: rec.amount, reason: rec.reason })}`,
      onSavingChange: setSaving,
      successText: 'Request sent',
    });
    if (!result.ok) return;
    setAdvances?.(updated);
    setAmount(''); setReason(''); setShowForm(false);
  }

  const statusColor = s => s === 'approved' ? '#16a34a' : s === 'rejected' ? '#dc2626' : '#d97706';

  const allButtons = [
    { label: '📋 Daily Report', page: 'dailyentry' },
    { label: '🌾 Feed Entry', page: 'feedentry' },
    { label: '💰 Sale Entry', page: 'saleentry' },
    { label: '🛒 Buy Entry', page: 'buyentry' },
    { label: '🐷 Register Pig', page: 'pigentry' },
    { label: '🏥 Health', page: 'health' },
    { label: '✅ Tasks', page: 'tasks' },
  ];
  const allowed = JOB_PAGES[user?.jobTitle] || ['dailyentry', 'feedentry', 'saleentry', 'buyentry', 'pigentry'];
  const buttons = allButtons.filter(b => allowed.includes(b.page));
  const roleName = user?.jobTitle?.replace(/_/g, ' ') || 'Worker';

  return (
    <div style={{ padding: 16, fontFamily: 'sans-serif' }}>
      <div style={{ background: 'var(--primary-dark)', borderRadius: 16, padding: 20, color: '#fff', marginBottom: 16 }}>
        <div style={{ fontWeight: 700, fontSize: 18 }}>👋 Welcome, {user?.name || 'Worker'}</div>
        <div style={{ fontSize: 14, fontWeight: 600, textTransform: 'capitalize' }}>{roleName}</div>
        <div style={{ fontSize: 13, opacity: 0.8 }}>{user?.email}</div>
      </div>

      {buttons.map(b => (
        <button key={b.page} onClick={() => setPage(b.page)} style={{ ...btn, width: '100%', marginBottom: 8, display: 'block' }}>
          {b.label}
        </button>
      ))}

      <button onClick={() => setShowForm(!showForm)} style={{ ...btn, width: '100%', marginBottom: 8, background: '#fff3cd', color: '#856404', display: 'block' }}>
        💵 Request Salary Advance
      </button>

      {showForm && (
        <div style={{ background: '#fff', borderRadius: 12, padding: 16, marginBottom: 12, boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <div style={{ fontWeight: 600, marginBottom: 10 }}>Advance Request</div>
          <input type="number" placeholder="Amount (RWF)" value={amount} onChange={e => setAmount(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ddd', marginBottom: 8, boxSizing: 'border-box' }} />
          <input type="text" placeholder="Reason (optional)" value={reason} onChange={e => setReason(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ddd', marginBottom: 8, boxSizing: 'border-box' }} />
          <button onClick={submitAdvance} disabled={saving}
            style={{ ...btn, background: 'var(--primary-dark)', color: '#fff', width: '100%' }}>
            {saving ? 'Saving...' : '✅ Submit Request'}
          </button>
        </div>
      )}

      {myAdvances.length > 0 && (
        <div style={{ background: '#fff', borderRadius: 12, padding: 16, marginBottom: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 10 }}>My Advance Requests</div>
          {myAdvances.map(a => (
            <div key={a.id} style={{ padding: 10, borderRadius: 8, background: '#f9f9f9', marginBottom: 8 }}>
              <div style={{ fontWeight: 600 }}>{a.amount?.toLocaleString()} RWF</div>
              <div style={{ fontSize: 12, color: '#666' }}>{a.reason || 'No reason'}</div>
              <div style={{ fontSize: 12, color: statusColor(a.status), fontWeight: 600 }}>
                {a.status === 'pending' ? '⏳ Pending' : a.status === 'approved' ? '✅ Approved' : '❌ Rejected'}
              </div>
              {a.rejectionReason && <div style={{ fontSize: 11, color: '#dc2626' }}>Reason: {a.rejectionReason}</div>}
            </div>
          ))}
        </div>
      )}

      <button onClick={logout} style={{ ...btn, width: '100%', background: '#fff5f5', color: '#c0392b', border: '1px solid #fee', display: 'block' }}>
        🚪 Sign Out
      </button>
    </div>
  );
}
