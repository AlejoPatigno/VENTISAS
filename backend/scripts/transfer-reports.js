'use strict';
const MAX_ROWS = 1000;
const MAX_BYTES = 25 * 1024 * 1024;

function requireSchema(value, expected) {
  let url;
  try { url = new URL(value); } catch (_) { throw new Error('Invalid connection'); }
  const schemas = url.searchParams.getAll('schema');
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || schemas.length !== 1 || schemas[0] !== expected) throw new Error('Invalid schema');
}

async function transferReports({ source, destination, apply = false }) {
  const data = await source.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    const [reportCount, evidenceCount] = await Promise.all([tx.reporte.count(), tx.evidencia.count()]);
    if (reportCount > MAX_ROWS || evidenceCount > MAX_ROWS) throw new Error('Source exceeds limit');
    const [reports, evidence] = await Promise.all([
      tx.reporte.findMany({ orderBy: { id: 'asc' }, take: MAX_ROWS + 1 }),
      tx.evidencia.findMany({ orderBy: { id: 'asc' }, take: MAX_ROWS + 1 })
    ]);
    if (reports.length !== reportCount || evidence.length !== evidenceCount || Buffer.byteLength(JSON.stringify([reports, evidence]), 'utf8') > MAX_BYTES) throw new Error('Source validation failed');
    const ids = new Set(reports.map(report => report.id));
    if (ids.size !== reports.length || evidence.some(item => !ids.has(item.reporteId))) throw new Error('Source integrity failed');
    return { reports, evidence };
  }, { isolationLevel: 'RepeatableRead', timeout: 60000 });

  return destination.$transaction(async tx => {
    if (await tx.reporte.count() !== 0 || await tx.evidencia.count() !== 0) throw new Error('Destination not empty');
    if (apply) {
      const reports = data.reports.length ? await tx.reporte.createMany({ data: data.reports }) : { count: 0 };
      const evidence = data.evidence.length ? await tx.evidencia.createMany({ data: data.evidence }) : { count: 0 };
      if (reports.count !== data.reports.length || evidence.count !== data.evidence.length) throw new Error('Insert count mismatch');
    }
    return { reports: data.reports.length, evidence: data.evidence.length };
  }, { isolationLevel: 'Serializable', timeout: 60000 });
}

async function main() {
  const sourceUrl = process.env.LEGACY_REPORT_DATABASE_URL;
  const destinationUrl = process.env.VENTI_REPORT_TRANSFER_URL;
  if (!sourceUrl || !destinationUrl || sourceUrl === destinationUrl || process.argv.slice(2).some(arg => arg !== '--apply') || process.argv.slice(2).length > 1) throw new Error('Invalid configuration');
  requireSchema(sourceUrl, 'public');
  requireSchema(destinationUrl, 'venti_reports');
  const { PrismaClient } = require('../prisma-client');
  const source = new PrismaClient({ datasources: { db: { url: sourceUrl } } });
  const destination = new PrismaClient({ datasources: { db: { url: destinationUrl } } });
  try {
    const count = await transferReports({ source, destination, apply: process.argv.includes('--apply') });
    console.log(`Reports: ${count.reports}; evidence: ${count.evidence}`);
  } finally { await Promise.allSettled([source.$disconnect(), destination.$disconnect()]); }
}
if (require.main === module) main().catch(() => { console.error('Report transfer failed; no details are displayed.'); process.exitCode = 1; });
module.exports = { transferReports, requireSchema };
