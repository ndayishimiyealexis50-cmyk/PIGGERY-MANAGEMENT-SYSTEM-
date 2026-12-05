import { useCallback, useEffect, useState } from 'react';
import { deleteField, doc, getDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';

const COLLECTIONS = [
  'pigs',
  'feeds',
  'sales',
  'logs',
  'expenses',
  'incomes',
  'vaccinations',
  'tasks',
  'assessments',
  'reproductions',
  'stock',
  'salaries',
  'advances',
  'bonusRequests',
  'salaryConfigs',
  'pendingPigs',
  'auditLogs',
];
const WORKER_COLLECTIONS = new Set(['salaries', 'salaryConfigs', 'advances', 'bonusRequests']);
const CHUNK_SIZE = 400;

function addAlias(index, value, uid) {
  if (value === undefined || value === null || String(value).trim() === '') return;
  const alias = String(value).trim().toLowerCase();
  if (!index.has(alias)) index.set(alias, new Set());
  index.get(alias).add(uid);
}

function createWorkerIndex(users) {
  const index = new Map();
  for (const user of users || []) {
    const uid = user?.uid || user?.id;
    if (!uid) continue;
    addAlias(index, user.uid, uid);
    addAlias(index, user.id, uid);
    addAlias(index, user.email, uid);
  }
  return index;
}

function findWorkerUid(record, workerIndex) {
  const aliases = [record.workerId, record.workerEmail, record.email];
  const matches = new Set();
  for (const alias of aliases) {
    if (alias === undefined || alias === null) continue;
    for (const uid of workerIndex.get(String(alias).trim().toLowerCase()) || []) {
      matches.add(uid);
    }
  }
  return matches.size === 1 ? matches.values().next().value : null;
}

async function inspectMigration(users) {
  const farmSnapshot = await getDoc(doc(db, 'farmiq', 'farm'));
  if (!farmSnapshot.exists()) throw new Error('The farmiq/farm document does not exist.');

  const source = farmSnapshot.data();
  const workerIndex = createWorkerIndex(users);
  const plans = [];
  const unmatched = [];
  const invalid = [];
  const legacyPayrollFields = ['salaries', 'salaryConfigs'].filter(name =>
    Object.prototype.hasOwnProperty.call(source, name)
  );

  for (const name of COLLECTIONS) {
    if (source[name] !== undefined && !Array.isArray(source[name])) {
      invalid.push({ collection: name, id: 'source', reason: 'Source field is not an array.' });
    }
    const records = Array.isArray(source[name]) ? source[name] : [];
    const seenIds = new Set();
    const candidates = [];

    records.forEach((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        invalid.push({ collection: name, id: `index ${index}`, reason: 'Record is not an object.' });
        return;
      }
      if (item.id === undefined || item.id === null || String(item.id).trim() === '') {
        invalid.push({ collection: name, id: `index ${index}`, reason: 'Record has no id.' });
        return;
      }

      const id = String(item.id);
      if (id.includes('/')) {
        invalid.push({ collection: name, id, reason: 'Document id cannot contain a slash.' });
        return;
      }
      if (seenIds.has(id)) {
        invalid.push({ collection: name, id, reason: 'Duplicate id in source array.' });
        return;
      }
      seenIds.add(id);

      const data = { ...item, id };
      if (WORKER_COLLECTIONS.has(name)) {
        const workerId = findWorkerUid(data, workerIndex);
        if (!workerId) {
          unmatched.push({
            collection: name,
            id,
            workerId: data.workerId ?? '',
            email: data.workerEmail || data.email || '',
          });
          return;
        }
        data.workerId = workerId;
      }
      candidates.push({ id, data });
    });

    let existingCount = 0;
    for (let offset = 0; offset < candidates.length; offset += CHUNK_SIZE) {
      const chunk = candidates.slice(offset, offset + CHUNK_SIZE);
      const refs = chunk.map(record => doc(db, name, record.id));
      const snapshots = await Promise.all(refs.map(ref => getDoc(ref)));
      existingCount += snapshots.filter(snapshot => snapshot.exists()).length;
    }
    plans.push({
      name,
      sourceCount: records.length,
      candidates,
      existingCount,
    });
  }

  return { plans, unmatched, invalid, legacyPayrollFields };
}

function summarizePlans(plans, unmatched, invalid) {
  const unmatchedByCollection = new Map();
  const invalidByCollection = new Map();
  unmatched.forEach(record => unmatchedByCollection.set(
    record.collection, (unmatchedByCollection.get(record.collection) || 0) + 1,
  ));
  invalid.forEach(record => invalidByCollection.set(
    record.collection, (invalidByCollection.get(record.collection) || 0) + 1,
  ));
  return plans.map(plan => ({
    collection: plan.name,
    source: plan.sourceCount,
    existing: plan.existingCount,
    unmatched: unmatchedByCollection.get(plan.name) || 0,
    invalid: invalidByCollection.get(plan.name) || 0,
    toCopy: plan.candidates.length - plan.existingCount,
  }));
}

export default function MigrateData({ users = [], usersLoaded, isAdmin }) {
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState([]);
  const [unmatched, setUnmatched] = useState([]);
  const [invalid, setInvalid] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const preview = useCallback(async () => {
    setBusy(true);
    setError('');
    setResult(null);
    try {
      const inspection = await inspectMigration(users);
      setSummary(summarizePlans(inspection.plans, inspection.unmatched, inspection.invalid));
      setUnmatched(inspection.unmatched);
      setInvalid(inspection.invalid);
    } catch (e) {
      setError(e.message || 'Could not preview the migration.');
    } finally {
      setBusy(false);
    }
  }, [users]);

  useEffect(() => {
    if (usersLoaded) preview();
  }, [preview, usersLoaded]);

  async function applyMigration() {
    if (!window.confirm('Copy eligible records into their collections? After all payroll records are migrated, the legacy salaries and salaryConfigs arrays will be removed from farmiq/farm so workers cannot read other workers’ payroll data. Other farm data will remain unchanged.')) return;
    setBusy(true);
    setError('');
    setResult(null);
    let collectionResults = [];
    let currentCollectionResult = null;
    let inspection;
    try {
      inspection = await inspectMigration(users);
      setSummary(summarizePlans(inspection.plans, inspection.unmatched, inspection.invalid));
      setUnmatched(inspection.unmatched);
      setInvalid(inspection.invalid);
      for (const plan of inspection.plans) {
        currentCollectionResult = { collection: plan.name, copied: 0, skipped: 0 };
        for (let offset = 0; offset < plan.candidates.length; offset += CHUNK_SIZE) {
          const chunk = plan.candidates.slice(offset, offset + CHUNK_SIZE);
          const refs = chunk.map(record => doc(db, plan.name, record.id));
          const snapshots = await Promise.all(refs.map(ref => getDoc(ref)));
          const batch = writeBatch(db);
          let writes = 0;
          let chunkCopied = 0;
          let chunkSkipped = 0;
          snapshots.forEach((snapshot, index) => {
            if (snapshot.exists()) {
              chunkSkipped++;
              return;
            }
            batch.set(refs[index], chunk[index].data);
            chunkCopied++;
            writes++;
          });
          if (writes) await batch.commit();
          currentCollectionResult.copied += chunkCopied;
          currentCollectionResult.skipped += chunkSkipped;
          setResult({
            collections: [...collectionResults, { ...currentCollectionResult }],
            unmatched: inspection.unmatched.length,
            invalid: inspection.invalid.length,
          });
        }
        collectionResults.push(currentCollectionResult);
        currentCollectionResult = null;
      }

      const payrollCollections = new Set(['salaries', 'salaryConfigs']);
      const payrollIssues = [...inspection.unmatched, ...inspection.invalid]
        .some(record => payrollCollections.has(record.collection));
      const removedPayrollFields = inspection.legacyPayrollFields.length && !payrollIssues
        ? inspection.legacyPayrollFields
        : [];
      if (removedPayrollFields.length) {
        await updateDoc(doc(db, 'farmiq', 'farm'), Object.fromEntries(
          removedPayrollFields.map(field => [field, deleteField()])
        ));
      }

      setSummary(summarizePlans(inspection.plans, inspection.unmatched, inspection.invalid));
      setUnmatched(inspection.unmatched);
      setInvalid(inspection.invalid);
      setResult({
        collections: collectionResults,
        unmatched: inspection.unmatched.length,
        invalid: inspection.invalid.length,
        removedPayrollFields,
        retainedPayrollFields: inspection.legacyPayrollFields.filter(field => !removedPayrollFields.includes(field)),
      });
    } catch (e) {
      setError(e.message || 'Migration failed. Some earlier batches may already have been copied.');
      if (inspection && (collectionResults.length || currentCollectionResult)) {
        setResult({
          collections: currentCollectionResult
            ? [...collectionResults, currentCollectionResult]
            : collectionResults,
          unmatched: inspection.unmatched.length,
          invalid: inspection.invalid.length,
          partial: true,
        });
      }
    } finally {
      setBusy(false);
    }
  }

  if (!isAdmin) return null;

  return (
    <section style={{ maxWidth: 1000, margin: '0 auto', padding: 24 }}>
      <h1 style={{ margin: '0 0 8px' }}>Migrate Data</h1>
      <p style={{ margin: '0 0 20px', color: 'var(--muted, #64748b)' }}>
        Preview copies records from <code>farmiq/farm</code> into separate collections. When all salary and salary configuration records are eligible, applying the migration removes only those legacy arrays from the shared source document.
      </p>

      <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
        <button type="button" onClick={preview} disabled={busy || !usersLoaded}>
          {busy ? 'Working…' : 'Refresh preview'}
        </button>
        <button type="button" onClick={applyMigration} disabled={busy || !usersLoaded || !summary.length}>
          Apply migration
        </button>
      </div>

      {!usersLoaded && <p>Loading user profiles before matching salary and request records…</p>}
      {error && <p role="alert" style={{ color: 'var(--danger, #b91c1c)' }}>{error}</p>}

      {!!summary.length && (
        <div style={{ overflowX: 'auto', marginBottom: 24 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr>{['Collection', 'Source records', 'To copy', 'Already exists', 'Unmatched workers', 'Invalid'].map(label => (
                <th key={label} style={{ padding: 10, borderBottom: '1px solid var(--border, #cbd5e1)' }}>{label}</th>
              ))}</tr>
            </thead>
            <tbody>
              {summary.map(row => (
                <tr key={row.collection}>
                  <td style={{ padding: 10 }}>{row.collection}</td>
                  <td style={{ padding: 10 }}>{row.source}</td>
                  <td style={{ padding: 10 }}>{row.toCopy}</td>
                  <td style={{ padding: 10 }}>{row.existing}</td>
                  <td style={{ padding: 10 }}>{row.unmatched}</td>
                  <td style={{ padding: 10 }}>{row.invalid}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {result && (
        <section aria-live="polite">
          <h2>{result.partial ? 'Partial migration result' : 'Migration result'}</h2>
          <ul>
            {result.collections.map(row => (
              <li key={row.collection}>{row.collection}: copied {row.copied}, skipped existing {row.skipped}</li>
            ))}
          </ul>
          <p>Unmatched worker records: {result.unmatched}. Invalid records: {result.invalid}.</p>
          {!!result.removedPayrollFields?.length && <p>Removed legacy payroll data from farmiq/farm: {result.removedPayrollFields.join(', ')}.</p>}
          {!!result.retainedPayrollFields?.length && <p role="alert">Legacy payroll data was retained because some records are unmatched or invalid: {result.retainedPayrollFields.join(', ')}. Resolve those records and apply the migration again.</p>}
        </section>
      )}

      {!!unmatched.length && (
        <section>
          <h2>Unmatched worker records</h2>
          <ul>{unmatched.map((row, index) => (
            <li key={`${row.collection}-${row.id}-${index}`}>
              {row.collection}/{row.id} — workerId: {row.workerId || '(none)'}; email: {row.email || '(none)'}
            </li>
          ))}</ul>
        </section>
      )}
      {!!invalid.length && (
        <section>
          <h2>Records not eligible for migration</h2>
          <ul>{invalid.map((row, index) => (
            <li key={`${row.collection}-${row.id}-${index}`}>{row.collection}/{row.id}: {row.reason}</li>
          ))}</ul>
        </section>
      )}
    </section>
  );
}
