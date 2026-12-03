const test = require('node:test');
const assert = require('node:assert/strict');
const { validateReportDatabase } = require('../report-database-config');

test('production only accepts an explicit PostgreSQL URL for venti_reports', () => {
  for (const value of [undefined, '', 'postgresql://u:p@host/db', 'postgresql://u:p@host/db?schema=public', 'postgresql://u:p@host/db?schema=venti_reports&schema=public', 'not a URL']) {
    assert.throws(() => validateReportDatabase({ NODE_ENV: 'production', DATABASE_URL: value }));
  }
  assert.doesNotThrow(() => validateReportDatabase({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://u:p@host/db?schema=venti_reports' }));
  assert.doesNotThrow(() => validateReportDatabase({ NODE_ENV: 'test' }));
});

test('production startup does not load a missing database URL from .env', () => {
  const { spawnSync } = require('node:child_process');
  const path = require('node:path');
  const env = { ...process.env, NODE_ENV: 'production' };
  delete env.DATABASE_URL;
  const result = spawnSync(process.execPath, ['index.js'], { cwd: path.join(__dirname, '..'), env, encoding: 'utf8', timeout: 3000 });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Production DATABASE_URL must explicitly target/);
});
