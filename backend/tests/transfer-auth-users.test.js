const test = require('node:test');
const assert = require('node:assert/strict');
const { transfer } = require('../scripts/transfer-auth-users');

const hash = '$2b$10$' + 'a'.repeat(53);
function databases(rows, conflicts = []) {
  const inserted = [];
  const source = { $transaction: async fn => fn({
    $executeRaw: async () => 0,
    $queryRaw: async (_query, id) => rows.filter(row => row.id === id)
  }) };
  const destination = { $transaction: async fn => {
    const staged = [];
    const result = await fn({
      $queryRaw: async (_query, id, username) => conflicts.filter(row => row.id === id || row.username === username),
      $executeRaw: async (_query, id, username, password, role) => { staged.push({ id, username, password, role }); }
    });
    inserted.push(...staged);
    return result;
  } };
  return { source, destination, inserted };
}

test('dry run validates approved accounts without writing', async () => {
  const db = databases([{ id: 1, username: 'worker', password: hash, role: 'ADMINISTRADOR' }]);
  assert.deepEqual(await transfer({ ...db, ids: [1], apply: false }), { count: 1 });
  assert.deepEqual(db.inserted, []);
});

test('apply preserves credential bytes while replacing untrusted roles', async () => {
  const db = databases([{ id: 1, username: 'worker', password: hash, role: 'ADMINISTRADOR' }]);
  assert.deepEqual(await transfer({ ...db, ids: [1], apply: true }), { count: 1 });
  assert.deepEqual(db.inserted, [{ id: 1, username: 'worker', password: hash, role: 'TECNICO' }]);
});

test('rejects invalid, duplicate, missing and ineligible accounts before writes', async () => {
  for (const [ids, rows] of [
    [[1, 1], [{ id: 1, username: 'a', password: hash }]],
    [[1, 2], [{ id: 1, username: 'a', password: hash }]],
    [[1], [{ id: 1, username: 'a', password: 'not-a-bcrypt-hash' }]],
    [[1, 2], [{ id: 1, username: 'a', password: hash }, { id: 2, username: 'a', password: hash }]],
    [[], []]
  ]) {
    const db = databases(rows);
    await assert.rejects(transfer({ ...db, ids, apply: true }));
    assert.deepEqual(db.inserted, []);
  }
});

test('a destination ID or username conflict aborts before inserts', async () => {
  for (const conflict of [{ id: 1, username: 'other' }, { id: 7, username: 'worker' }]) {
    const db = databases([{ id: 1, username: 'worker', password: hash }], [conflict]);
    await assert.rejects(transfer({ ...db, ids: [1], apply: true }));
    assert.deepEqual(db.inserted, []);
  }
});

test('insert failure rolls back the whole destination transaction', async () => {
  const rows = [{ id: 1, username: 'a', password: hash }, { id: 2, username: 'b', password: hash }];
  const db = databases(rows);
  const committed = [];
  db.destination.$transaction = async fn => {
    const staged = [];
    const result = await fn({
      $queryRaw: async () => [],
      $executeRaw: async (_query, id) => { if (id === 2) throw new Error('constraint'); staged.push(id); }
    });
    committed.push(...staged);
    return result;
  };
  await assert.rejects(transfer({ ...db, ids: [1, 2], apply: true }));
  assert.deepEqual(committed, []);
});

test('CLI fails closed without explicit URLs and does not print environment values', () => {
  const { spawnSync } = require('node:child_process');
  const path = require('node:path');
  const result = spawnSync(process.execPath, [path.join(__dirname, '../scripts/transfer-auth-users.js'), '--ids=1', '--apply'], {
    encoding: 'utf8', env: { ...process.env, LEGACY_AUTH_READONLY_URL: '', VENTI_AUTH_TRANSFER_URL: '', DATABASE_URL: 'sensitive-do-not-print' }
  });
  assert.notEqual(result.status, 0);
  assert.doesNotMatch(result.stdout + result.stderr, /sensitive-do-not-print/);
});
