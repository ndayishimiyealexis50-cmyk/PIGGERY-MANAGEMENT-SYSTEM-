import { useEffect, useState } from 'react';
import { C, S } from '../utils/constants';
import Pigs from './Pigs';
import FeedLog from './FeedLog';
import StockManager from './StockManager';
import VaccinationTracker from '../components/VaccinationTracker';
import TaskManager from '../components/TaskManager';
import ReproductionModule from './ReproductionModule';
import { subscribeFarmPigs } from '../lib/farmPigs';
import { subscribeFarmCollection } from '../lib/farmCollections';

const PAGES = [
  { id: 'pigs', label: '🐖 Pigs' },
  { id: 'feeds', label: '🌾 Feed' },
  { id: 'stock', label: '📦 Stock' },
  { id: 'vaccinations', label: '💉 Vaccinations' },
  { id: 'tasks', label: '✅ Tasks' },
  { id: 'reproductions', label: '🐣 Reproduction' },
];

export default function FarmAdminWorkspace({ user, logout }) {
  const [page, setPage] = useState('pigs');
  const [records, setRecords] = useState([]);
  const [pigs, setPigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const farmId = user.farmId;

  useEffect(() => {
    setRecords([]);
    setPigs([]);
    setError('');
    setLoading(true);
    if (!farmId) {
      setError('No approved farm is linked to this account.');
      setLoading(false);
      return undefined;
    }

    let hasError = false;
    const handleError = err => {
      hasError = true;
      console.error(`Farm ${page} subscription failed:`, err);
      setError(`Could not load this farm's ${page}: ${err.message}`);
      setLoading(false);
    };

    if (page === 'pigs') {
      return subscribeFarmPigs(farmId, nextPigs => {
        setRecords(nextPigs);
        setError('');
        setLoading(false);
      }, handleError);
    }

    const loadedSources = new Set();
    const handleData = (source, nextRecords) => {
      if (hasError) return;
      if (source === 'pigs') setPigs(nextRecords);
      else setRecords(nextRecords);
      setError('');
      loadedSources.add(source);
      if (loadedSources.size === 2) setLoading(false);
    };

    const unsubscribeCollection = subscribeFarmCollection(farmId, page, next => handleData(page, next), handleError);
    const unsubscribePigs = subscribeFarmPigs(farmId, next => handleData('pigs', next), handleError);
    return () => {
      unsubscribeCollection();
      unsubscribePigs();
    };
  }, [farmId, page]);

  function renderPage() {
    if (page === 'pigs') {
      return <Pigs pigs={records} setPigs={setRecords} logs={[]} farmId={farmId} manageSubscription={false} />;
    }
    if (page === 'feeds') {
      return <FeedLog feeds={records} setFeeds={setRecords} pigs={pigs} logs={[]} sales={[]} expenses={[]} incomes={[]} allData={{}} user={user} farmId={farmId} manageSubscription={false} />;
    }
    if (page === 'stock') {
      return <StockManager stock={records} setStock={setRecords} feeds={[]} pigs={pigs} farmId={farmId} manageSubscription={false} />;
    }
    if (page === 'vaccinations') {
      return <VaccinationTracker pigs={pigs} users={[]} vaccinations={records} setVaccinations={setRecords} user={user} farmId={farmId} />;
    }
    if (page === 'tasks') {
      return <TaskManager user={user} users={[]} tasks={records} setTasks={setRecords} feeds={[]} farmId={farmId} />;
    }
    return <ReproductionModule pigs={pigs} reproductions={records} setReproductions={setRecords} feeds={[]} sales={[]} logs={[]} expenses={[]} incomes={[]} stock={[]} farmId={farmId} />;
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', color: 'var(--text)', fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif" }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '12px 18px', background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <div>
          <div style={{ fontSize: 11, color: C.accent, fontWeight: 800, letterSpacing: 1.2, textTransform: 'uppercase' }}>Farm admin</div>
          <div style={{ fontSize: 13, fontWeight: 700 }}>{user.farmRequest?.farmName || user.email}</div>
        </div>
        <button onClick={logout} style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', background: 'transparent' }}>Sign out</button>
      </header>
      <nav aria-label="Farm pages" style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '10px 18px', background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        {PAGES.map(item => (
          <button key={item.id} onClick={() => setPage(item.id)} aria-current={page === item.id ? 'page' : undefined}
            style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, whiteSpace: 'nowrap', color: page === item.id ? 'var(--primary-text)' : 'var(--text)', background: page === item.id ? 'var(--primary)' : 'transparent' }}>
            {item.label}
          </button>
        ))}
      </nav>
      <main style={{ maxWidth: 1100, margin: '0 auto', padding: 18 }}>
        {loading && <div role="status" style={{ ...S.card, color: C.muted }}>Loading this farm's {page}…</div>}
        {error && <div role="alert" style={{ ...S.card, color: C.red }}>{error}</div>}
        {!loading && !error && renderPage()}
      </main>
    </div>
  );
}
