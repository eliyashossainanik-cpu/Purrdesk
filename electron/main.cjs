const { app, BrowserWindow, Notification, ipcMain } = require('electron');
const { execFile } = require('child_process');
const path = require('path');

let mainWin = null;
let guardTimer = null;
let guardState = {
  active: false,
  strict: false,
  apps: [],
};

const SAFE_PROC_RE = /^[a-z0-9._-]+$/i;
const PROTECTED_PROCESSES = new Set([
  'explorer',
  'svchost',
  'winlogon',
  'csrss',
  'lsass',
  'system',
  'services',
  'dwm',
  'smss',
  'wininit',
  'purrdesk',
  'electron',
  'taskmgr',
  'cmd',
  'powershell',
]);
const lastSwatAt = new Map();

function sanitizeAppName(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase().replace(/\.exe$/i, '');
  if (!trimmed || trimmed.length < 3 || trimmed.length > 48 || !SAFE_PROC_RE.test(trimmed)) return null;
  if (PROTECTED_PROCESSES.has(trimmed)) return null;
  return trimmed;
}

function checkBlockedWindowsApps() {
  if (process.platform !== 'win32' || !guardState.active || guardState.apps.length === 0) {
    return;
  }

  execFile('tasklist', ['/FO', 'CSV', '/NH'], { windowsHide: true }, (err, stdout) => {
    if (err || !stdout) return;
    const runningNames = new Set();
    for (const line of stdout.split(/\r?\n/)) {
      const match = line.match(/^"([^"]+)"/);
      if (match) {
        runningNames.add(match[1].toLowerCase().replace(/\.exe$/i, ''));
      }
    }

    const now = Date.now();
    for (const target of guardState.apps) {
      if (!runningNames.has(target)) continue;

      const prev = lastSwatAt.get(target) || 0;
      if (now - prev < 10000) continue;
      lastSwatAt.set(target, now);

      const imageName = `${target}.exe`;
      const args = guardState.strict
        ? ['/IM', imageName, '/F', '/T']
        : ['/IM', imageName];

      execFile('taskkill', args, { windowsHide: true }, (killErr) => {
        if (!killErr) {
          if (Notification.isSupported()) {
            new Notification({
              title: 'PurrDesk Focus Shield',
              body: `Bap! Closed ${target} so you can stay focused.`,
            }).show();
          }
          if (mainWin && !mainWin.isDestroyed()) {
            mainWin.webContents.send('purrdesk:appSwatted', target);
          }
        }
      });
    }
  });
}

function syncGuardLoop() {
  if (guardTimer) {
    clearInterval(guardTimer);
    guardTimer = null;
  }
  if (process.platform === 'win32' && guardState.active && guardState.apps.length > 0) {
    checkBlockedWindowsApps();
    guardTimer = setInterval(checkBlockedWindowsApps, 3500);
  }
}

ipcMain.handle('purrdesk:setGuardState', (_event, payload) => {
  const safeApps = Array.isArray(payload?.apps)
    ? payload.apps.map(sanitizeAppName).filter(Boolean).slice(0, 24)
    : [];
  guardState = {
    active: Boolean(payload?.active),
    strict: Boolean(payload?.strict),
    apps: safeApps,
  };
  syncGuardLoop();
  return { ok: true, supported: process.platform === 'win32', count: safeApps.length };
});

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 380,
    minHeight: 580,
    title: 'PurrDesk',
    icon: path.join(__dirname, '..', 'resources', 'icon.ico'),
    backgroundColor: '#FBF6EE',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  // Loads the offline static build directly from disk (no server needed)
  mainWin.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (guardTimer) clearInterval(guardTimer);
  if (process.platform !== 'darwin') app.quit();
});
