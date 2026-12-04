import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Authenticate with Application Default Credentials. Run without --apply first
// to preview; use --apply to create documents that do not already exist.
const apply = process.argv.includes('--apply');
const unknownArgs = process.argv.slice(2).filter(arg => arg !== '--apply');
if (unknownArgs.length) {
  throw new Error(`Unknown argument(s): ${unknownArgs.join(', ')}`);
}

const projectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT;
const app = initializeApp({
  credential: applicationDefault(),
  ...(projectId ? { projectId } : {}),
});
const db = getFirestore(app);
const sourceRef = db.collection('farmiq').doc('farm');

function normalized(value) {
  return typeof value === 'string' ? value.trim().toLocaleLowerCase() : '';
}

function resolveWorkerUid(record, collectionName, index, usersByUid, usersByName, usersByEmail) {
  const workerId = String(record.workerId ?? '');
  const uidMatches = usersByUid.get(workerId);
  if (uidMatches?.size === 1) return uidMatches.values().next().value;
  if (uidMatches?.size > 1) {
    throw new Error(`${collectionName}[${index}] has an ambiguous workerId: ${workerId}`);
  }

  const email = normalized(record.workerEmail || record.email);
  if (email && usersByEmail.has(email)) {
    const matches = usersByEmail.get(email);
    if (matches.size === 1) return matches.values().next().value;
    throw new Error(`${collectionName}[${index}] has an ambiguous worker email: ${email}`);
  }

  const name = normalized(record.workerName || record.worker);
  if (name && usersByName.has(name)) {
    const matches = usersByName.get(name);
    if (matches.size === 1) return matches.values().next().value;
    throw new Error(`${collectionName}[${index}] has an ambiguous worker name: ${record.workerName || record.worker}`);
  }

  throw new Error(
    `Cannot map ${collectionName}[${index}] (id ${record.id}) to a user UID. ` +
    'Match its workerId, workerEmail, or workerName to a users/{uid} profile.',
  );
}

function addAlias(index, key, uid) {
  if (!key) return;
  const normalizedKey = normalized(key);
  if (!normalizedKey) return;
  if (!index.has(normalizedKey)) index.set(normalizedKey, new Set());
  index.get(normalizedKey).add(uid);
}

function addUidAlias(index, key, uid) {
  if (key === undefined || key === null || String(key) === '') return;
  const alias = String(key);
  if (!index.has(alias)) index.set(alias, new Set());
  index.get(alias).add(uid);
}

async function main() {
  const [farmSnapshot, userSnapshot] = await Promise.all([
    sourceRef.get(),
    db.collection('users').get(),
  ]);
  if (!farmSnapshot.exists) throw new Error('Source document farmiq/farm does not exist');

  const usersByUid = new Map();
  const usersByName = new Map();
  const usersByEmail = new Map();
  for (const userDoc of userSnapshot.docs) {
    const user = userDoc.data();
    addUidAlias(usersByUid, userDoc.id, userDoc.id);
    for (const alias of [user.uid, user.id]) {
      addUidAlias(usersByUid, alias, userDoc.id);
    }
    addAlias(usersByName, user.name, userDoc.id);
    addAlias(usersByEmail, user.email, userDoc.id);
  }

  const sourceData = farmSnapshot.data();
  const arrays = Object.entries(sourceData).filter(([, value]) => Array.isArray(value));
  const records = arrays.map(([collectionName, items]) => {
    const ids = new Set();
    const documents = items.map((item, index) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error(`${collectionName}[${index}] is not a record object`);
      }
      if (item.id === undefined || item.id === null || String(item.id).trim() === '') {
        throw new Error(`${collectionName}[${index}] is missing an id`);
      }
      const id = String(item.id);
      if (id.includes('/')) throw new Error(`${collectionName}[${index}] has an invalid document id`);
      if (ids.has(id)) throw new Error(`${collectionName} contains duplicate record id ${id}`);
      ids.add(id);

      const data = { ...item, id };
      if (collectionName === 'salaries' || collectionName === 'advances') {
        data.workerId = resolveWorkerUid(
          data, collectionName, index, usersByUid, usersByName, usersByEmail,
        );
      }
      return { id, data };
    });
    return { collectionName, documents };
  });

  console.log(`${apply ? 'Applying' : 'Dry run:'} ${records.reduce((n, group) => n + group.documents.length, 0)} records across ${records.length} collections.`);

  for (const { collectionName, documents } of records) {
    if (!apply) {
      console.log(`${collectionName}: ${documents.length} records to copy`);
      continue;
    }

    const collectionRef = db.collection(collectionName);
    let copied = 0;
    let skipped = 0;
    for (let offset = 0; offset < documents.length; offset += 450) {
      const chunk = documents.slice(offset, offset + 450);
      const refs = chunk.map(({ id }) => collectionRef.doc(id));
      const existing = await db.getAll(...refs);
      const batch = db.batch();
      let writes = 0;
      for (let i = 0; i < chunk.length; i++) {
        if (existing[i].exists) {
          skipped++;
          continue;
        }
        batch.create(refs[i], chunk[i].data);
        copied++;
        writes++;
      }
      if (writes) await batch.commit();
    }
    console.log(`${collectionName}: copied ${copied}, skipped existing ${skipped}`);
  }

  if (!apply) console.log('No data was written. Re-run with --apply to copy the records.');
  else console.log('Source document farmiq/farm was left unchanged.');
}

main()
  .catch(error => {
    console.error('Farm array migration failed:', error);
    process.exitCode = 1;
  })
  .finally(() => app.delete());
