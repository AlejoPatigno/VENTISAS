'use strict';

const BCRYPT_HASH = /^\$2[aby]\$(?:0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/;

async function transfer({ source, destination, ids, apply = false }) {
  if (!Array.isArray(ids) || ids.length === 0 || ids.some(id => !Number.isInteger(id) || id < 1 || id > 2147483647) || new Set(ids).size !== ids.length) {
    throw new Error('Invalid approved IDs');
  }

  const users = await source.$transaction(async tx => {
    await tx.$executeRaw`SET TRANSACTION READ ONLY`;
    const result = [];
    for (const id of ids) {
      const rows = await tx.$queryRaw`SELECT id, username, password FROM public."User" WHERE id = ${id}`;
      if (rows.length !== 1) throw new Error('Source account unavailable');
      const user = rows[0];
      if (user.id !== id || typeof user.username !== 'string' || !user.username.trim() || user.username.length > 255 || typeof user.password !== 'string' || !BCRYPT_HASH.test(user.password)) {
        throw new Error('Ineligible source account');
      }
      result.push(user);
    }
    if (new Set(result.map(user => user.username)).size !== result.length) throw new Error('Duplicate source account');
    return result;
  });

  return destination.$transaction(async tx => {
    for (const user of users) {
      const existing = await tx.$queryRaw`SELECT id FROM venti_private.users WHERE id = ${user.id} OR username = ${user.username} LIMIT 1`;
      if (existing.length) throw new Error('Destination conflict');
    }
    if (apply) {
      for (const user of users) {
        await tx.$executeRaw`INSERT INTO venti_private.users (id, username, password_hash, role, active) VALUES (${user.id}, ${user.username}, ${user.password}, ${'TECNICO'}, ${true})`;
      }
    }
    return { count: users.length };
  });
}

async function main() {
  const sourceUrl = process.env.LEGACY_AUTH_READONLY_URL;
  const destinationUrl = process.env.VENTI_AUTH_TRANSFER_URL;
  const args = process.argv.slice(2);
  const idArgs = args.filter(arg => arg.startsWith('--ids='));
  if (!sourceUrl || !destinationUrl || sourceUrl === destinationUrl || idArgs.length !== 1 || args.some(arg => !arg.startsWith('--ids=') && arg !== '--apply') || args.filter(arg => arg === '--apply').length > 1) {
    throw new Error('Invalid configuration');
  }
  const idsText = idArgs[0].slice('--ids='.length);
  if (!/^\d+(,\d+)*$/.test(idsText)) throw new Error('Invalid IDs');
  const { PrismaClient } = require('../prisma-client');
  const source = new PrismaClient({ datasources: { db: { url: sourceUrl } } });
  const destination = new PrismaClient({ datasources: { db: { url: destinationUrl } } });
  try {
    const result = await transfer({ source, destination, ids: idsText.split(',').map(Number), apply: args.includes('--apply') });
    console.log(`Accounts validated: ${result.count}`);
  } finally {
    await Promise.allSettled([source.$disconnect(), destination.$disconnect()]);
  }
}

if (require.main === module) {
  main().catch(() => { console.error('Transfer failed; no account details are displayed.'); process.exitCode = 1; });
}
module.exports = { transfer };
