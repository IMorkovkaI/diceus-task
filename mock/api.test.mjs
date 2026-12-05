import assert from 'node:assert/strict';
import { mkdtemp, rmdir, unlink } from 'node:fs/promises';
import { once } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { readApi, writeApi } from './api.mjs';
import { createBlobStore } from './blob-store.mjs';
import { initialDatabase } from './data.mjs';
import { createLocalApi } from './server.mjs';

const params = (query = '') => new URLSearchParams(query);
const policyDraft = {
  policyNo: 'ML-2026-001',
  lob: 'Marine Cargo',
  premium: 8000,
  originalPremium: 7600,
  status: 'Active',
  effective: '2026-09-01',
  expiration: '2027-09-01',
};

async function openApi(path) {
  const server = createLocalApi(path).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    url: 'http://127.0.0.1:' + server.address().port + '/api/',
    close: () =>
      new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  };
}

test('filters and pages the reference accounts while retaining the default ordering', () => {
  const first = readApi(initialDatabase, 'accounts', params());
  assert.equal(first.total, 6);
  assert.deepEqual(
    first.items.map((row) => row.id),
    ['namex', 'alliance', 'maritime', 'greenfield'],
  );
  const filtered = readApi(
    initialDatabase,
    'accounts',
    params('q=marsh&status=active&line=marine+cargo'),
  );
  assert.deepEqual(
    filtered.items.map((row) => row.id),
    ['maritime'],
  );
  const sorted = readApi(
    initialDatabase,
    'accounts',
    params('sort=premium&direction=desc&pageSize=2&page=2'),
  );
  assert.deepEqual(
    sorted.items.map((row) => row.premium),
    [1420000, 1200000],
  );
  assert.equal(readApi(initialDatabase, 'accounts', params('q=absent')).total, 0);
});

test('policy writes enforce uniqueness, date order and owner; the saved premium reaches both views', () => {
  const db = structuredClone(initialDatabase);
  const policy = writeApi(db, 'POST', 'accounts/maritime/policies', policyDraft);
  assert.deepEqual(readApi(db, 'policies/check-unique', params('policyNo=ml-2026-001')), {
    unique: false,
  });
  assert.deepEqual(
    readApi(
      db,
      'policies/check-unique',
      params({ policyNo: policy.policyNo, excludeId: policy.id }),
    ),
    { unique: true },
  );
  assert.throws(() => writeApi(db, 'POST', 'accounts/namex/policies', policyDraft), {
    status: 409,
  });
  assert.throws(() => writeApi(db, 'PATCH', 'accounts/namex/policies/' + policy.id, policyDraft), {
    status: 404,
  });
  assert.throws(
    () =>
      writeApi(db, 'PATCH', 'accounts/maritime/policies/' + policy.id, {
        expiration: policy.effective,
      }),
    { status: 422 },
  );
  const changed = writeApi(db, 'PATCH', 'accounts/maritime/policies/' + policy.id, {
    premium: 8500,
  });
  const detail = readApi(db, 'accounts/maritime/detail', params());
  assert.equal(changed.premium, 8500);
  assert.equal(detail.policies.find((row) => row.id === policy.id).premium, 8500);
  assert.equal(detail.policySummaries.at(-1).premium, 8500);
  assert.equal(readApi(db, 'accounts', params('q=54383')).items[0].premium, 875000 + 8500);
  assert.equal(readApi(initialDatabase, 'accounts', params('q=54383')).items[0].premium, 875000);
});

test('new accounts can receive submissions and retain an independent detail view', () => {
  const db = structuredClone(initialDatabase);
  const account = writeApi(db, 'POST', 'accounts', {
    name: 'West Shipping',
    broker: 'West Group',
    segment: 'Enterprise',
    line: 'Marine Cargo',
  });
  assert.deepEqual(readApi(db, 'accounts/' + account.id + '/detail', params()).policies, []);
  const attachment = {
    name: 'terms.txt',
    contentType: 'text/plain',
    content: 'data:text/plain;base64,Zm9v',
  };
  const uploaded = writeApi(db, 'POST', 'workQueue', {
    type: 'Documents Upload',
    accountId: account.id,
    details: 'New terms',
    attachment,
  });
  const overview = readApi(db, 'dashboard', params());
  assert.equal(overview.workQueue[0].id, uploaded.id);
  assert.equal(overview.workQueue[0].account, account.name);
  assert.equal(
    overview.workQueue[0].attachment.content,
    'data:application/octet-stream;base64,Zm9v',
  );
  assert.equal(readApi(db, 'session', params()).openTasks, 13);
});

test('reply and recommendation changes stay with the selected account', () => {
  const db = structuredClone(initialDatabase);
  writeApi(db, 'POST', 'accounts/maritime/communications/auto-renewal/replies', {
    body: 'Please renew.',
  });
  writeApi(db, 'PATCH', 'accounts/maritime/recommendations/discount', { applied: true });
  const detail = readApi(db, 'accounts/maritime/detail', params());
  assert.equal(detail.communications[0].replies[0].body, 'Please renew.');
  assert.equal(detail.communications[0].badge, 'Responded');
  assert.equal(detail.winnability.recommendations[0].applied, true);
  assert.equal(readApi(db, 'accounts/namex/detail', params()).communications[0].replies.length, 0);
  assert.throws(
    () =>
      writeApi(db, 'POST', 'accounts/maritime/communications/auto-renewal/replies', { body: ' ' }),
    { status: 422 },
  );
});

test('HTTP sessions isolate edits, enforce roles, return JSON errors, and survive a server restart', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'diceus-api-'));
  const path = join(directory, 'sessions.json');
  let api = await openApi(path);
  t.after(async () => {
    await api.close();
    await unlink(path);
    await rmdir(directory);
  });
  const request = (resource, cookie, { method = 'GET', role = 'underwriter', body } = {}) =>
    fetch(api.url + resource, {
      method,
      headers: {
        Cookie: cookie,
        Authorization: 'Bearer ' + role,
        'Content-Type': 'application/json',
      },
      body,
    });
  const handshake = await fetch(api.url + 'session');
  const header = handshake.headers.get('set-cookie');
  assert.match(header, /HttpOnly; SameSite=Lax/);
  const first = header.split(';')[0];
  const second = (await fetch(api.url + 'session')).headers.get('set-cookie').split(';')[0];
  assert.notEqual(first, second);
  assert.deepEqual(await handshake.json(), { ready: true, openTasks: 12 });
  const write = { method: 'POST', body: JSON.stringify(policyDraft) };
  assert.equal(
    (await request('accounts/maritime/policies', first, { ...write, role: 'viewer' })).status,
    403,
  );
  assert.equal((await request('accounts/maritime/policies', '', write)).status, 401);
  const invalid = await request('accounts/maritime/policies', first, {
    ...write,
    body: '{invalid',
  });
  assert.equal(invalid.status, 400);
  assert.equal(typeof (await invalid.json()).message, 'string');
  assert.equal((await request('accounts/maritime/policies', first, write)).status, 201);
  assert.equal((await request('accounts/maritime/policies', first, write)).status, 409);

  await api.close();
  api = await openApi(path);
  const firstDetail = await (
    await request('accounts/maritime/detail', first, { role: 'viewer' })
  ).json();
  const secondDetail = await (await request('accounts/maritime/detail', second)).json();
  assert.equal(firstDetail.policies.length, 5);
  assert.equal(secondDetail.policies.length, 4);
  const hostedRewrite = await request('index?path=accounts&q=54383', first);
  assert.equal((await hostedRewrite.json()).total, 1);
});

test('private Blob sessions replay conflicting changes against the latest committed version', async () => {
  class PreconditionError extends Error {}
  class NotFoundError extends Error {}
  const records = new Map();
  let conflicts = 0;
  const store = createBlobStore({
    BlobNotFoundError: NotFoundError,
    BlobPreconditionFailedError: PreconditionError,
    async head(path) {
      const current = records.get(path);
      if (!current) throw new NotFoundError();
      return { etag: current.etag };
    },
    async get(path, options) {
      assert.deepEqual(options, { access: 'private', useCache: false });
      const current = records.get(path);
      return current
        ? { stream: new Response(current.json).body, blob: { etag: 'W/"delivery-version"' } }
        : null;
    },
    async put(path, json, options) {
      assert.equal(options.access, 'private');
      const current = records.get(path);
      if (current && !options.allowOverwrite) {
        conflicts++;
        throw new Error('Blob already exists.');
      }
      if (current && current.etag !== options.ifMatch) {
        conflicts++;
        throw new PreconditionError();
      }
      records.set(path, { etag: String(Number(current?.etag ?? 0) + 1), json });
    },
  });
  const add = (title) =>
    store.update('first', (db) =>
      writeApi(db, 'POST', 'workQueue', { accountId: 'maritime', type: title }),
    );
  await Promise.all([add('Review A'), add('Review B')]);
  await Promise.all([add('Review C'), add('Review D')]);
  assert.ok(conflicts >= 2);
  assert.equal(readApi(await store.read('first'), 'session', params()).openTasks, 16);
  assert.equal(readApi(await store.read('second'), 'session', params()).openTasks, 12);
});
