import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

test('project-name migration preserves listings and API saves only authorized changes', async () => {
  const db = new DatabaseSync(':memory:');
  const migrations = readdirSync(new URL('../drizzle/', import.meta.url)).filter((name) => name.endsWith('.sql')).sort();
  for (const name of migrations.slice(0, -1)) db.exec(readFileSync(new URL(`../drizzle/${name}`, import.meta.url), 'utf8'));
  db.exec("INSERT INTO profiles (id, name, normalized_name, password_hash, password_salt) VALUES (1, 'QA Owner', 'qa owner', '', ''), (2, 'QA Other', 'qa other', '', '')");
  db.exec("INSERT INTO listings (id, owner_id, owner_name, title, location, price, is_locked) VALUES (900001, 1, 'QA Owner', 'Original title', 'BGC', 27000000, 0)");
  db.exec(readFileSync(new URL(`../drizzle/${migrations.at(-1)}`, import.meta.url), 'utf8'));
  assert.equal(db.prepare('SELECT project_name FROM listings WHERE id = 900001').get().project_name, '');
  db.exec("INSERT INTO sessions (id, profile_id, expires_at) VALUES ('qa-owner', 1, '2099-01-01'), ('qa-other', 2, '2099-01-01')");
  const DB = { prepare(sql) {
    let params = [];
    return {
      bind(...values) { params = values; return this; },
      async raw() { const stmt = db.prepare(sql); stmt.setReturnArrays(true); return stmt.all(...params); },
      async all() { return { results: db.prepare(sql).all(...params), success: true }; },
      async run() { const result = db.prepare(sql).run(...params); return { success: true, meta: { changes: Number(result.changes) } }; },
    };
  }};
  const { default: worker } = await import('../dist/server/index.js');
  async function patch(session, projectName) {
    return worker.fetch(new Request('http://localhost/api/listings', { method: 'PATCH', headers: { 'content-type': 'application/json', cookie: `cbd_profile_session=${session}` }, body: JSON.stringify({ id: 900001, action: 'project-name', changes: { projectName } }) }), { DB, BUCKET: {}, ASSETS: { fetch: async () => new Response('', { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
  }
  const denied = await patch('qa-other', 'Unauthorized');
  assert.equal(denied.status, 403, await denied.text());
  assert.equal((await patch('qa-owner', 'Admiral Baysuites')).status, 200);
  const row = db.prepare('SELECT project_name, title, price FROM listings WHERE id = 900001').get();
  assert.equal(row.project_name, 'Admiral Baysuites');
  assert.equal(row.title, 'Original title');
  assert.equal(row.price, 27000000);
  assert.equal((await patch('qa-owner', 'x'.repeat(121))).status, 400);
  assert.equal((await patch('qa-owner', '')).status, 200);
  assert.equal(db.prepare('SELECT project_name FROM listings WHERE id = 900001').get().project_name, '');
  async function statusPatch(session, status, id = 900001) {
    return worker.fetch(new Request('http://localhost/api/listings', { method: 'PATCH', headers: { 'content-type': 'application/json', cookie: `cbd_profile_session=${session}` }, body: JSON.stringify({ id, status }) }), { DB, BUCKET: {}, ASSETS: { fetch: async () => new Response('', { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
  }
  for (const status of ['Sold', 'Leased', 'Reserved', 'Inactive', 'Active']) {
    assert.equal((await statusPatch('qa-other', status)).status, 200);
    assert.equal(db.prepare('SELECT listing_status FROM listings WHERE id = 900001').get().listing_status, status);
  }
  assert.equal((await statusPatch('missing-session', 'Sold')).status, 401);
  assert.equal((await statusPatch('qa-other', 'Invalid')).status, 400);
  assert.equal((await statusPatch('qa-other', 'Sold', 999999)).status, 404);
  db.exec('UPDATE listings SET is_locked = 1 WHERE id = 900001');
  assert.equal((await statusPatch('qa-other', 'Sold')).status, 404);
  assert.equal((await statusPatch('qa-owner', 'Sold')).status, 200);
  db.exec('UPDATE listings SET is_locked = 0 WHERE id = 900001');
  db.close();
});
