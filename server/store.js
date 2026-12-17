import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';
import { neon } from '@neondatabase/serverless';
import { createDemo, HttpError } from './security.js';

const schema = `
  CREATE TABLE IF NOT EXISTS vericheck_state (
    id INTEGER PRIMARY KEY,
    revision INTEGER NOT NULL,
    data JSONB NOT NULL
  )
`;

function localStore() {
  const dir = resolve('.data');
  mkdirSync(dir, { recursive: true });
  const db = new DatabaseSync(resolve(dir, 'vericheck.sqlite'));
  db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
  db.exec(schema);
  const read = db.prepare('SELECT revision, data FROM vericheck_state WHERE id = 1');
  const insert = db.prepare('INSERT INTO vericheck_state VALUES (1, 0, ?) ON CONFLICT (id) DO NOTHING');
  const write = db.prepare('UPDATE vericheck_state SET data = ?, revision = revision + 1 WHERE id = 1 AND revision = ?');
  return {
    read() {
      const row = read.get();
      return row && { revision: row.revision, data: JSON.parse(row.data) };
    },
    insert: data => insert.run(JSON.stringify(data)),
    write: (revision, data) => write.run(JSON.stringify(data), revision).changes === 1,
  };
}

async function postgresStore(url) {
  const sql = neon(url);
  try {
    await sql.query(schema);
  } catch (error) {
    // Two cold instances can race to create the same PostgreSQL catalog type.
    if (error.code !== '23505') throw error;
  }
  return {
    async read() {
      const [row] = await sql`SELECT revision, data FROM vericheck_state WHERE id = 1`;
      return row;
    },
    insert: data => sql`INSERT INTO vericheck_state VALUES (1, 0, ${JSON.stringify(data)}::jsonb) ON CONFLICT (id) DO NOTHING`,
    async write(revision, data) {
      const rows = await sql`UPDATE vericheck_state SET data = ${JSON.stringify(data)}::jsonb, revision = revision + 1
        WHERE id = 1 AND revision = ${revision} RETURNING revision`;
      return rows.length === 1;
    },
  };
}

let storePromise;
async function getStore() {
  if (!storePromise) {
    storePromise = (async () => {
      const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
      if (process.env.VERCEL && !url) throw new Error('DATABASE_URL is required on Vercel');
      return url ? postgresStore(url) : localStore();
    })().catch(error => {
      storePromise = undefined;
      throw error;
    });
  }
  return storePromise;
}

export async function readState() {
  const store = await getStore();
  const existing = await store.read();
  if (existing) return existing;
  await store.insert(await createDemo());
  return store.read();
}

export async function updateState(change) {
  const store = await getStore();
  for (let attempt = 0; attempt < 6; attempt++) {
    const { data, revision } = await readState();
    const result = await change(data, revision);
    if (result.unchanged || await store.write(revision, data)) return result;
  }
  throw new HttpError(409, 'Data sedang diperbarui. Coba lagi.');
}
