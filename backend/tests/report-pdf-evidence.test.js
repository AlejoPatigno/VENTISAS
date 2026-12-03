const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const express = require('express');
const jwt = require('jsonwebtoken');

test('downloading a report PDF preserves all of its evidence', async (t) => {
  process.env.JWT_SECRET = 'test-secret-at-least-thirty-two-characters';
  process.env.AUTH_DATABASE_URL = 'postgresql://test:test@localhost/test';
  const report = {
    id: 1,
    numero_reporte: 'VNT-1',
    cliente: 'Client',
    nombre_asesor: 'Adviser',
    evidencias: [
      { id: 1, reporteId: 1, url: 'data:image/png;base64,YQ==' },
      { id: 2, reporteId: 1, url: 'https://example.test/photo.png' }
    ]
  };
  const database = {
    $queryRaw: async () => [{ id: 1, username: 'worker', role: 'TECNICO' }],
    reporte: { findUnique: async () => structuredClone(report) },
    evidencia: { deleteMany: async () => { report.evidencias = []; } }
  };
  const originalLoad = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === '../prisma-client') return { PrismaClient: class { constructor() { return database; } } };
    if (request === '../utils/pdfGenerator') return { generatePDF: async () => Buffer.from('%PDF-test') };
    if (request === '../utils/emailSender') return { sendSatisfactionSurvey: async () => {} };
    return originalLoad.call(this, request, parent, isMain);
  };
  let router;
  try {
    router = require('../routes/reportes');
  } finally {
    Module._load = originalLoad;
  }

  const app = express();
  app.use('/reportes', router);
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });
  t.after(() => new Promise((resolve, reject) => server.close((err) => err ? reject(err) : resolve())));
  const base = `http://127.0.0.1:${server.address().port}/reportes/1`;
  const headers = { authorization: `Bearer ${jwt.sign({ userId: 1 }, process.env.JWT_SECRET, { issuer: 'venti-sas', audience: 'venti-reports' })}` };
  const before = await (await fetch(base, { headers })).json();
  const pdf = await fetch(`${base}/pdf`, { headers });
  assert.equal(pdf.status, 200);
  assert.match(pdf.headers.get('content-type'), /^application\/pdf/);
  assert.equal(Buffer.from(await pdf.arrayBuffer()).toString(), '%PDF-test');
  const after = await (await fetch(base, { headers })).json();
  assert.deepEqual(after.evidencias, before.evidencias);
});
