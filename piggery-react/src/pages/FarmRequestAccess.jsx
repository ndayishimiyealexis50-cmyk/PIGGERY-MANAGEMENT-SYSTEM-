import { useState } from 'react';
import { submitFarmRequest } from '../lib/farmRequests';

export default function FarmRequestAccess({ user, logout }) {
  const [farmName, setFarmName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function requestFarm(event) {
    event.preventDefault();
    setError('');
    setSaving(true);
    try {
      await submitFarmRequest(user, {
        name: user.name || user.displayName || user.email?.split('@')[0],
        farmName,
      });
    } catch (e) {
      setError(e.message || 'Could not submit the farm request.');
    } finally {
      setSaving(false);
    }
  }

  const status = user.farmRequestStatus;
  const approved = user.role === 'farm_admin';
  const approvedButUnverified = status === 'approved' && !approved;
  const rejected = status === 'rejected';

  return (
    <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'var(--background)', color: 'var(--text)', fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif" }}>
      <section style={{ width: '100%', maxWidth: 520, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 16, padding: 24 }}>
        <div style={{ fontSize: 28, marginBottom: 8 }}>🐷</div>
        <h1 style={{ fontSize: 21, margin: '0 0 8px' }}>Farm access</h1>
        <p style={{ color: 'var(--text-muted)', lineHeight: 1.6 }}>
          Signed in as <strong>{user.email}</strong>
        </p>

        {!status && !approved && !rejected && (
          <form onSubmit={requestFarm}>
            <label htmlFor="farm-name" style={{ display: 'block', margin: '18px 0 6px', fontWeight: 700 }}>Farm name</label>
            <input id="farm-name" value={farmName} onChange={e => setFarmName(e.target.value)} required maxLength={120} style={{ width: '100%', boxSizing: 'border-box', padding: 11, border: '1px solid var(--border)', borderRadius: 8 }} />
            {error && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}
            <button type="submit" disabled={saving} style={{ marginTop: 16, padding: '10px 16px', border: 0, borderRadius: 8, background: 'var(--primary)', color: 'var(--primary-text)', fontWeight: 700 }}>
              {saving ? 'Submitting…' : 'Request this farm'}
            </button>
          </form>
        )}

        {status === 'pending' && (
          <p role="status" style={{ marginTop: 20, padding: 14, borderRadius: 8, background: 'var(--primary-soft)', lineHeight: 1.6 }}>
            Your request to create <strong>{user.farmRequest?.farmName}</strong> is pending review by a super admin. You cannot access farm data while it is pending.
          </p>
        )}

        {rejected && (
          <p role="status" style={{ marginTop: 20, padding: 14, borderRadius: 8, background: 'var(--primary-soft)', lineHeight: 1.6 }}>
            Your farm request was rejected. Contact a super admin if you believe this was a mistake.
          </p>
        )}

        {approved && (
          <p role="status" style={{ marginTop: 20, padding: 14, borderRadius: 8, background: 'var(--primary-soft)', lineHeight: 1.6 }}>
            Your farm was approved and you were assigned the farm admin role. Farm data access will be enabled after tenant-scoped data access is implemented.
          </p>
        )}
        {approvedButUnverified && (
          <p role="status" style={{ marginTop: 20, padding: 14, borderRadius: 8, background: 'var(--primary-soft)', lineHeight: 1.6 }}>
            Your request was approved, but farm membership could not be verified. Contact a super admin before continuing.
          </p>
        )}

        <button onClick={logout} style={{ marginTop: 20, padding: '9px 14px', border: '1px solid var(--border)', borderRadius: 8, background: 'transparent', color: 'var(--text)' }}>Sign out</button>
      </section>
    </main>
  );
}
