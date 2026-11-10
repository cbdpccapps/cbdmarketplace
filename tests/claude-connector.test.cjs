const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { build } = require('esbuild');
const { DatabaseSync } = require('node:sqlite');

const TOKEN = 'qa-connector-token-0123456789abcdefghijklmnop';

async function loadRoute() {
  const compiled = await build({
    stdin: {
      contents: `export {POST, GET} from './app/api/mcp/route'; export {drizzle} from 'drizzle-orm/d1';`,
      resolveDir: process.cwd(),
    },
    bundle: true, platform: 'node', format: 'cjs', write: false,
    plugins: [{
      name: 'mocks',
      setup(b) {
        b.onResolve({ filter: /^@\/(db|lib\/runtime-env)$/ }, (a) => ({ path: a.path, namespace: 'mock' }));
        b.onLoad({ filter: /.*/, namespace: 'mock' }, (a) => ({
          contents: a.path === '@/db'
            ? 'export function getDb(){return globalThis.connectorDb}'
            : 'export function getRuntimeEnv(){return globalThis.connectorEnv}',
        }));
      },
    }],
  });
  const m = { exports: {} };
  new Function('module', 'exports', 'require', compiled.outputFiles[0].text)(m, m.exports, require);
  return m.exports;
}

function seededDatabase(api) {
  const db = new DatabaseSync(':memory:');
  const dir = join(process.cwd(), 'drizzle');
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.sql')).sort()) db.exec(readFileSync(join(dir, name), 'utf8'));
  db.exec(`
    DELETE FROM listing_photos; DELETE FROM listings; DELETE FROM sessions; DELETE FROM profiles;
    INSERT INTO profiles (id, name, normalized_name, password_hash, password_salt) VALUES
      (1, 'Claude Viewer', 'claude viewer', '', ''), (2, 'Other Agent', 'other agent', '', '');
    INSERT INTO listings (id, owner_id, owner_name, title, project_name, location, price, area, "transaction", category,
        owner_contact, owner_contact_private, commission_info, commission_info_private, internal_notes, internal_notes_private,
        private_notes, is_locked, is_sample, created_at) VALUES
      (1, 2, 'Other Agent', 'Shared BGC office', 'One Bonifacio', 'BGC, Taguig', 250000, 300, 'For Lease', 'Office Space',
        'SECRET-CONTACT', 1, 'SECRET-COMMISSION', 1, 'Visible note', 0, 'SECRET-PRIVATE-NOTE', 0, 0, '2026-11-08 09:00:00'),
      (2, 2, 'Other Agent', 'Locked Makati lot', '', 'Makati', 90000000, 1000, 'For Sale', 'Lot Only',
        '', 1, '', 1, '', 1, '', 1, 0, '2026-11-09 09:00:00'),
      (3, 1, 'Claude Viewer', 'My own locked condo', 'Verve', 'BGC, Taguig', 30000000, 80, 'For Sale', 'Residential Condominium',
        'MY-CONTACT', 1, '', 1, '', 1, '', 1, 0, '2026-11-10 09:00:00'),
      (4, 2, 'Other Agent', 'Sample warehouse', '', 'Laguna', 1, 1, 'For Lease', 'Warehouse',
        '', 1, '', 1, '', 1, '', 0, 1, '2026-10-01 09:00:00');
  `);
  const stmt = (sql, args = []) => ({
    bind(...v) { return stmt(sql, v); },
    async raw() { const q = db.prepare(sql); q.setReturnArrays(true); return q.all(...args); },
    async all() { return { results: db.prepare(sql).all(...args), success: true }; },
    async first() { return db.prepare(sql).get(...args) ?? null; },
    async run() { db.prepare(sql).run(...args); return { results: [], success: true }; },
  });
  return api.drizzle({ prepare: (sql) => stmt(sql) });
}

test('Claude connector is read-only, token-protected and keeps listing privacy', async () => {
  const api = await loadRoute();
  globalThis.connectorDb = seededDatabase(api);
  const send = (body, token = TOKEN) => api.POST(new Request('http://local/api/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }));
  const call = async (name, args, id = 1) => {
    const response = await send({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
    assert.equal(response.status, 200);
    const reply = await response.json();
    return { ...reply.result, data: reply.result.isError ? reply.result.content[0].text : JSON.parse(reply.result.content[0].text) };
  };

  // Switched off until both secrets are set, and a short token doesn't count.
  globalThis.connectorEnv = {};
  assert.equal((await send({ jsonrpc: '2.0', id: 1, method: 'ping' })).status, 503);
  globalThis.connectorEnv = { MCP_ACCESS_TOKEN: 'short', MCP_PROFILE_NAME: 'Claude Viewer' };
  assert.equal((await send({ jsonrpc: '2.0', id: 1, method: 'ping' }, 'short')).status, 503);

  globalThis.connectorEnv = { MCP_ACCESS_TOKEN: TOKEN, MCP_PROFILE_NAME: '  claude   VIEWER ', LISTING_EDITOR_PROFILE_IDS: '1' };
  assert.equal((await send({ jsonrpc: '2.0', id: 1, method: 'ping' }, null)).status, 401);
  assert.equal((await send({ jsonrpc: '2.0', id: 1, method: 'ping' }, `${TOKEN}x`)).status, 401);
  assert.equal(api.GET().status, 405);
  assert.equal((await send('{not json')).status, 400);

  const init = await (await send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'qa', version: '1' } } })).json();
  assert.equal(init.result.protocolVersion, '2025-06-18');
  assert.equal(init.result.serverInfo.name, 'cbd-marketplace');
  assert.match(init.result.instructions, /Claude Viewer/);
  assert.equal((await send({ jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202);

  const tools = (await (await send({ jsonrpc: '2.0', id: 2, method: 'tools/list' })).json()).result.tools;
  assert.deepEqual(tools.map((t) => t.name), ['search_listings', 'get_listing']);
  assert.ok(tools.every((t) => t.annotations.readOnlyHint === true));
  const unknown = await (await send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'update_listing', arguments: { id: 1 } } })).json();
  assert.equal(unknown.error.code, -32602);

  // Another uploader's locked listing and sample listings are not returned.
  const all = await call('search_listings', {});
  assert.deepEqual(all.data.listings.map((l) => l.id), [3, 1]);
  assert.equal(all.data.total, 2);
  assert.deepEqual((await call('search_listings', { includeSamples: true })).data.listings.map((l) => l.id), [3, 1, 4]);
  assert.deepEqual((await call('search_listings', { query: 'makati' })).data.listings, []);

  // Filters.
  assert.deepEqual((await call('search_listings', { location: 'bgc', transaction: 'for lease' })).data.listings.map((l) => l.id), [1]);
  assert.deepEqual((await call('search_listings', { query: 'bonifacio office' })).data.listings.map((l) => l.id), [1]);
  assert.deepEqual((await call('search_listings', { minPrice: 1000000 })).data.listings.map((l) => l.id), [3]);
  assert.deepEqual((await call('search_listings', { addedSince: '2026-11-09' })).data.listings.map((l) => l.id), [3]);
  assert.deepEqual((await call('search_listings', { limit: 1, offset: 1 })).data.listings.map((l) => l.id), [1]);
  assert.equal((await call('search_listings', { addedSince: 'yesterday' })).isError, true);

  // Private fields stay hidden from non-uploaders; shared ones show.
  const shared = (await call('get_listing', { id: 1 })).data;
  const text = JSON.stringify(shared);
  for (const secret of ['SECRET-CONTACT', 'SECRET-COMMISSION', 'SECRET-PRIVATE-NOTE']) assert.equal(text.includes(secret), false, secret);
  assert.equal(shared.internalNotes, 'Visible note');
  assert.equal('image' in shared || 'videoUrl' in shared, false);
  assert.equal((await call('get_listing', { id: 3 })).data.ownerContact, 'MY-CONTACT');

  // Hidden and missing listings get the same answer.
  const hidden = await call('get_listing', { id: 2 });
  const missing = await call('get_listing', { id: 999 });
  assert.equal(hidden.isError, true);
  assert.equal(hidden.data.replace('2', 'N'), missing.data.replace('999', 'N'));

  // Batches answer requests only.
  const batch = await (await send([{ jsonrpc: '2.0', id: 7, method: 'ping' }, { jsonrpc: '2.0', method: 'notifications/initialized' }])).json();
  assert.deepEqual(batch, [{ jsonrpc: '2.0', id: 7, result: {} }]);

  // Missing profile switches the connector off rather than falling back.
  globalThis.connectorEnv = { MCP_ACCESS_TOKEN: TOKEN, MCP_PROFILE_NAME: 'Nobody' };
  assert.equal((await send({ jsonrpc: '2.0', id: 1, method: 'ping' })).status, 503);
});
