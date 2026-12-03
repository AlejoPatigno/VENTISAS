const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

if (process.env.NODE_ENV !== 'production') dotenv.config();
require('./report-database-config').validateReportDatabase();

const app = express();

function getLocalIP() {
  const os = require('os');
  const interfaces = os.networkInterfaces();
  for (const devName in interfaces) {
    const iface = interfaces[devName];
    for (let i = 0; i < iface.length; i++) {
      const alias = iface[i];
      if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
        return alias.address;
      }
    }
  }
  return 'localhost';
}

const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Origen no permitido por CORS'));
  }
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

const frontendPath = path.join(__dirname, '../frontend');
app.use(express.static(frontendPath));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Venti SAS Backend is running' });
});

const reportesRouter = require('./routes/reportes');
const authRouter = require('./routes/auth');
app.use('/api/reportes', reportesRouter);
app.use('/api/auth', authRouter);

async function startServer() {
  return new Promise(async (resolve, reject) => {
    const server = app.listen(0, '0.0.0.0', () => {
      const port = server.address().port;
      const ip = getLocalIP();
      console.log(`Server listening on http://${ip}:${port}`);
      resolve({ port, ip });
    });
    server.on('error', reject);
  });
}

if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = { startServer, app, getLocalIP };
