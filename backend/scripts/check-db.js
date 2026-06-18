const dotenv = require('dotenv');
const { PrismaClient } = require('../prisma-client');

dotenv.config();

function describeDatabaseUrl(rawUrl) {
  if (!rawUrl) return 'missing';

  try {
    const url = new URL(rawUrl);
    return `${url.protocol}//***@${url.hostname}${url.port ? `:${url.port}` : ''}${url.pathname}`;
  } catch (_) {
    return `${rawUrl.slice(0, 16)}...`;
  }
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  console.log(`DATABASE_URL: ${describeDatabaseUrl(databaseUrl)}`);

  if (!databaseUrl || !databaseUrl.startsWith('postgresql://')) {
    throw new Error('DATABASE_URL debe ser una URL PostgreSQL de Supabase para la version web.');
  }

  const prisma = new PrismaClient();
  try {
    const result = await prisma.$queryRaw`SELECT current_database() AS database, current_user AS user, version() AS version`;
    const row = result[0] || {};
    console.log(`Conexion OK: database=${row.database}, user=${row.user}`);
    console.log(String(row.version || '').split(',')[0]);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(error => {
  console.error(`Conexion fallida: ${error.message}`);
  process.exit(1);
});
