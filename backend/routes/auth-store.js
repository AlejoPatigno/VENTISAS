const { PrismaClient } = require('../prisma-client');

let client;
function authDatabase() {
  if (!process.env.AUTH_DATABASE_URL) throw new Error('AUTH_DATABASE_URL is required');
  if (!client) client = new PrismaClient({ datasources: { db: { url: process.env.AUTH_DATABASE_URL } } });
  return client;
}
async function findByUsername(username) {
  const rows = await authDatabase().$queryRaw`SELECT id, username, password_hash, role FROM venti_private.users WHERE username = ${username} AND active = true LIMIT 1`;
  return rows[0];
}
async function findById(id) {
  const rows = await authDatabase().$queryRaw`SELECT id, username, role FROM venti_private.users WHERE id = ${id} AND active = true LIMIT 1`;
  return rows[0];
}
module.exports = { findByUsername, findById };
