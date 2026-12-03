const test = require('node:test');
const assert = require('node:assert/strict');
const { transferReports } = require('../scripts/transfer-reports');

test('dry run counts reports and evidence without inserting rows', async () => {
  const reports = [{id: 2}], evidence = [{id: 4, reporteId: 2}];
  let writes = 0;
  const src = { $transaction: async f => f({ $executeRaw: async () => {}, reporte: { count: async () => 1, findMany: async () => reports }, evidencia: { count: async () => 1, findMany: async () => evidence } }) };
  const dest = { $transaction: async f => f({ reporte: { count: async () => 0, createMany: async () => { writes++; } }, evidencia: { count: async () => 0, createMany: async () => { writes++; } } }) };
  assert.deepEqual(await transferReports({source: src, destination: dest}), {reports: 1, evidence: 1});
  assert.equal(writes, 0);
});

test('apply copies reports before evidence, in one serializable transaction', async () => {
  let readOnly = false, sourceIsolation, destinationIsolation;
  const report = { id: 1, cliente: 'example' }, item = { id: 2, reporteId: 1, url: 'data:image/png;base64,YQ==' };
  const source = { $transaction: async (f, opts) => { sourceIsolation = opts.isolationLevel; return f({ $executeRaw: async () => { readOnly = true; }, reporte: {count: async () => 1, findMany: async () => [report]}, evidencia: {count: async () => 1, findMany: async () => [item]} }); } };
  const calls = [];
  const destination = { $transaction: async (f, opts) => { destinationIsolation = opts.isolationLevel; return f({ reporte: {count: async () => 0, createMany: async data => { calls.push(data.data); return {count: 1}; }}, evidencia: {count: async () => 0, createMany: async data => { calls.push(data.data); return {count: 1}; }} }); } };
  assert.deepEqual(await transferReports({ source, destination, apply: true }), {reports: 1, evidence: 1});
  assert.equal(readOnly, true); assert.equal(sourceIsolation, 'RepeatableRead'); assert.equal(destinationIsolation, 'Serializable');
  assert.deepEqual(calls, [[report], [item]]);
});

test('destination conflict and mismatched snapshot counts stop without writes', async () => {
  let calls = 0;
  const source = { $transaction: async f => f({ $executeRaw: async () => {}, reporte: {count: async () => 1, findMany: async () => [{id: 1}]}, evidencia: {count: async () => 0, findMany: async () => []} }) };
  const destination = { $transaction: async f => f({ reporte: {count: async () => 1, createMany: async () => { calls++; }}, evidencia: {count: async () => 0, createMany: async () => { calls++; }} }) };
  await assert.rejects(transferReports({source, destination, apply:true}));
  assert.equal(calls, 0);
  source.$transaction = async f => f({ $executeRaw: async () => {}, reporte: {count: async () => 2, findMany: async () => [{id: 1}]}, evidencia: {count: async () => 0, findMany: async () => []} });
  await assert.rejects(transferReports({source, destination, apply:true}));
  assert.equal(calls, 0);
});

test('source/destination schema selection rejects implicit, wrong and duplicate schemas', () => {
  const {requireSchema} = require('../scripts/transfer-reports');
  for (const value of ['postgresql://u:p@host/db', 'postgresql://u:p@host/db?schema=public', 'postgresql://u:p@host/db?schema=venti_reports&schema=public']) {
    assert.throws(() => requireSchema(value, 'venti_reports'));
  }
  assert.doesNotThrow(() => requireSchema('postgresql://u:p@host/db?schema=venti_reports', 'venti_reports'));
});

test('an insert error aborts the destination transaction', async () => {
  const source = { $transaction: async f => f({ $executeRaw: async () => {}, reporte: {count: async () => 1, findMany: async () => [{id:1}]}, evidencia: {count: async () => 1, findMany: async () => [{id:2,reporteId:1}]} }) };
  const committed = [];
  const destination = { $transaction: async f => { const staged = []; const value = await f({ reporte: {count:async()=>0, createMany:async()=>{staged.push(1);return {count:1};}}, evidencia: {count:async()=>0,createMany:async()=>{throw Error('database constraint');}} }); committed.push(...staged); return value; } };
  await assert.rejects(transferReports({source,destination,apply:true}));
  assert.deepEqual(committed, []);
});
