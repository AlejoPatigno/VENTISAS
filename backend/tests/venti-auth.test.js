const test = require('node:test');
const assert = require('node:assert/strict');
const Module = require('node:module');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

test('Venti login issues scoped token; only active Venti sessions access reports', async (t) => {
  process.env.JWT_SECRET = 'test-secret-at-least-thirty-two-characters';
  process.env.AUTH_DATABASE_URL = 'postgresql://test:test@localhost/test';
  const password = await bcrypt.hash('correct-password', 4);
  let active = true;
  const original = Module._load;
  Module._load = function (request, parent, isMain) {
    if (request === '../prisma-client') return { PrismaClient: class {
      async $queryRaw(strings, value) {
        if (value === 'worker' || value === 1) return active ? [{ id: 1, username: 'worker', password_hash: password, role: 'TECNICO' }] : [];
        return [];
      }
      get reporte() { return { findMany: async () => [] }; }
    } };
    if (request === '../utils/pdfGenerator') return { generatePDF: async () => Buffer.from('pdf') };
    if (request === '../utils/emailSender') return { sendSatisfactionSurvey: async () => {} };
    return original.call(this, request, parent, isMain);
  };
  let auth, reports;
  try { auth = require('../routes/auth'); reports = require('../routes/reportes'); } finally { Module._load = original; }
  const app = express(); app.use(express.json()); app.use('/api/auth', auth); app.use('/api/reportes', reports);
  const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const login = (username, password) => fetch(`${base}/api/auth/login`, {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password})});
  assert.equal((await login('worker', 'wrong')).status, 401);
  const result = await login('worker', 'correct-password');
  assert.equal(result.status, 200);
  const {token} = await result.json();
  assert.equal((await fetch(base + "/api/auth/session", { headers: { authorization: "Bearer " + token } })).status, 200);
  const report = token => fetch(`${base}/api/reportes`, {headers: token ? {authorization:`Bearer ${token}`} : {}});
  assert.equal((await report()).status, 401);
  assert.equal((await report(jwt.sign({userId:1}, process.env.JWT_SECRET))).status, 403);
  assert.equal((await report(token)).status, 200);
  active = false;
  assert.equal((await report(token)).status, 403);
  active = true;
  process.env.JWT_SECRET = 'short';
  assert.equal((await login('worker', 'correct-password')).status, 503);
  delete process.env.AUTH_DATABASE_URL;
  assert.equal((await login('worker', 'correct-password')).status, 503);
  assert.notEqual((await fetch(`${base}/api/auth/register`, {method:'POST',headers:{'content-type':'application/json'},body:'{}'})).status, 200);
});
