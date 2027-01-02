import { useEffect, useState } from 'react';
import { C, S } from '../utils/constants';
import Pigs from './Pigs';
import { subscribeFarmPigs } from '../lib/farmPigs';

export default function FarmAdminPigs({ user, logout }) {
  const [pigs, setPigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user.farmId) {
      setError('No approved farm is linked to this account.');
      setLoading(false);
      return undefined;
    }

    return subscribeFarmPigs(
      user.farmId,
      records => {
        setPigs(records);
        setError('');
        setLoading(false);
      },
      err => {
        console.error('Farm pig subscription failed:', err);
        setError(`Could not load this farm's pigs: ${err.message}`);
        setLoading(false);
      }
    );
  }, [user.farmId]);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', color: 'var(--text)', fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif" }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 18px', background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <div>
          <div style={{ fontSize: 11, color: C.accent, fontWeight: 800, letterSpacing: 1.2, textTransform: 'uppercase' }}>Farm admin</div>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{user.farmRequest?.farmName || user.email}</div>
        </div>
        <button onClick={logout} style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', background: 'transparent' }}>Sign out</button>
      </header>
      <main style={{ maxWidth: 1100, margin: '0 auto', padding: 18 }}>
        {loading && <div role="status" style={{ ...S.card, color: C.muted }}>Loading this farm's pigs…</div>}
        {error && <div role="alert" style={{ ...S.card, color: C.red }}>{error}</div>}
        {!loading && !error && (
          <Pigs
            pigs={pigs}
            setPigs={setPigs}
            logs={[]}
            farmId={user.farmId}
            manageSubscription={false}
          />
        )}
      </main>
    </div>
  );
}
