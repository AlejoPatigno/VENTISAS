'use strict';

function validateReportDatabase(env = process.env) {
  if (env.NODE_ENV !== 'production') return;
  let url;
  try { url = new URL(env.DATABASE_URL); } catch (_) { throw new Error('Production DATABASE_URL must explicitly target the venti_reports schema'); }
  const schemas = url.searchParams.getAll('schema');
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || schemas.length !== 1 || schemas[0] !== 'venti_reports') {
    throw new Error('Production DATABASE_URL must explicitly target the venti_reports schema');
  }
}
module.exports = { validateReportDatabase };
