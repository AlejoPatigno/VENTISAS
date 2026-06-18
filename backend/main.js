const { app, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

// ── File logger (writes to userData so we can inspect on any machine) ──────────
const userDataPath = app.getPath('userData');
const logFile = path.join(userDataPath, 'venti-debug.log');
if (!fs.existsSync(userDataPath)) fs.mkdirSync(userDataPath, { recursive: true });

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  console.log(msg);
  try { fs.appendFileSync(logFile, line); } catch (_) {}
}

// ── DB initialisation ──────────────────────────────────────────────────────────
const dbPath = path.join(userDataPath, 'dev.db');
const isPackaged = __dirname.includes('app.asar');
const sourceDbPath = isPackaged
  ? path.join(process.resourcesPath, 'prisma', 'dev.db')
  : path.join(__dirname, 'prisma', 'dev.db');

log(`isPackaged: ${isPackaged}`);
log(`userDataPath: ${userDataPath}`);
log(`dbPath: ${dbPath}`);
log(`sourceDbPath: ${sourceDbPath} | exists: ${fs.existsSync(sourceDbPath)}`);

if (!fs.existsSync(dbPath)) {
  if (fs.existsSync(sourceDbPath)) {
    fs.copyFileSync(sourceDbPath, dbPath);
    log('DB copied to userData');
  } else {
    log('WARNING: source DB not found!');
  }
} else {
  log('DB already exists in userData');
}

// Set Prisma DATABASE_URL to the userData path
const safeDbPath = dbPath.replace(/\\/g, '/');
process.env.DATABASE_URL = `file:${safeDbPath}`;
log(`DATABASE_URL: ${process.env.DATABASE_URL}`);

// ── Fix Prisma module resolution in packaged builds ────────────────────────────
// When running from app.asar, require('.prisma/client/default') cannot find
// the generated client in app.asar.unpacked. We fix this by adding the
// unpacked node_modules path to Node's global module search paths.
if (isPackaged) {
  const Module = require('module');
  const unpackedModules = path.join(process.resourcesPath, 'app.asar.unpacked', 'node_modules');
  log(`Adding to globalPaths: ${unpackedModules} | exists: ${fs.existsSync(unpackedModules)}`);
  if (!Module.globalPaths.includes(unpackedModules)) {
    Module.globalPaths.unshift(unpackedModules); // prepend so it takes priority
  }
  // Also set PRISMA engine path explicitly
  const prismaEngineDir = path.join(process.resourcesPath, 'app.asar.unpacked', 'prisma-client');
  log(`Prisma engine dir: ${prismaEngineDir} | exists: ${fs.existsSync(prismaEngineDir)}`);
  if (fs.existsSync(prismaEngineDir)) {
    const files = fs.readdirSync(prismaEngineDir);
    const engineFile = files.find(f => f.endsWith('.node'));
    if (engineFile) {
      process.env.PRISMA_QUERY_ENGINE_LIBRARY = path.join(prismaEngineDir, engineFile);
      log(`PRISMA_QUERY_ENGINE_LIBRARY: ${process.env.PRISMA_QUERY_ENGINE_LIBRARY}`);
    }
  }
}


let mainWindow;

function showError(msg) {
  const safe = msg.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/#/g, '%23');
  mainWindow.loadURL(
    `data:text/html,<html><body style="background:%231a1a2e;padding:2rem;font-family:Arial"><h2 style="color:%23f55">Error de arranque</h2><pre style="color:%23fff;white-space:pre-wrap;font-size:0.75rem">${safe}</pre><p style="color:%23aaa;font-size:0.8rem">Log: ${logFile}</p></body></html>`
  );
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Venti SAS Reportes',
    webPreferences: { nodeIntegration: false },
    autoHideMenuBar: true
  });

  // CRITICAL: Set USER_DATA_PATH BEFORE requiring index.js
  process.env.USER_DATA_PATH = userDataPath;
  log(`USER_DATA_PATH: ${userDataPath}`);

  // Loading screen
  mainWindow.loadURL('data:text/html,<html><body style="background:%231a1a2e;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;font-family:Arial"><p style="color:%23fff;font-size:1.5rem">Iniciando Venti SAS...</p></body></html>');

  try {
    log('Requiring index.js...');
    const { startServer } = require('./index.js');
    log('index.js loaded OK. Starting server...');

    startServer()
      .then(({ port, ip }) => {
        log(`Server running on http://${ip}:${port}`);
        mainWindow.loadURL(`http://localhost:${port}/`);
        mainWindow.setTitle(`Venti SAS Reportes - Acceso Móvil: http://${ip}:${port}`);
      })
      .catch((err) => {
        const msg = err && err.stack ? err.stack : String(err);
        log(`startServer() failed: ${msg}`);
        showError(msg);
      });
  } catch (err) {
    const msg = err && err.stack ? err.stack : String(err);
    log(`require('./index.js') threw: ${msg}`);
    showError(msg);
  }

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
