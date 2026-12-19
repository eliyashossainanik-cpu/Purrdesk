const { app, BrowserWindow, Notification, Tray, Menu, ipcMain, screen } = require('electron');
const { execFile, spawn } = require('child_process');
const fs = require('fs');
const http = require('http');
const https = require('https');
const os = require('os');
const path = require('path');

const BRIDGE_PORT = 47321;
// Keep source repo (Purrdesk) PRIVATE! Publish compiled installers only to purrdesk-releases (public).
const RELEASES_REPOS = [
  'eliyashossainanik-cpu/purrdesk-releases',
  'eliyashossainanik-cpu/Purrdesk',
];
const ALLOWED_UPDATE_HOSTS = new Set([
  'api.github.com',
  'github.com',
  'objects.githubusercontent.com',
  'release-assets.githubusercontent.com',
  'codeload.github.com',
]);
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

let mainWin = null;
let petWin = null;
let swatOverlayWin = null;
let swatHideTimer = null;
let tray = null;
let bridgeServer = null;
let guardTimer = null;
let isQuitting = false;
let latestPetState = null;
let petEnabled = true;
let hideOnFullscreen = true;
let clickThroughPet = false;
let launchOnStartup = false;
let hiddenForFullscreen = false;
let fullscreenTimer = null;
let cursorTimer = null;
let inputWatcher = null;
let lastTapSide = 'left';
let lastCursorSent = { x: 0, y: 0 };
let autoUpdateEnabled = true;
let updateTimer = null;
let updateState = {
  phase: 'idle',
  currentVersion: '2.0.0',
  latestVersion: undefined,
  progress: 0,
  releaseUrl: undefined,
  downloadedFile: undefined,
  isPortable: Boolean(process.env.PORTABLE_EXECUTABLE_FILE),
  message: undefined,
};
let pendingDownloadUrl = null;
let pendingAssetName = null;
let isDownloadingUpdate = false;

let guardState = {
  active: false,
  strict: false,
  mode: 'focus',
  secondsLeft: 25 * 60,
  sites: [],
  apps: [],
};

const lastSwatAt = new Map();

function getIconPath() {
  return path.join(__dirname, '..', 'resources', 'icon.ico');
}

function sanitizeAppName(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase().replace(/\.exe$/i, '');
  if (!trimmed || trimmed.length < 3 || trimmed.length > 48 || !SAFE_PROC_RE.test(trimmed)) return null;
  if (PROTECTED_PROCESSES.has(trimmed)) return null;
  return trimmed;
}

function sanitizeDomain(raw) {
  if (typeof raw !== 'string') return 'distracting site';
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/[^a-z0-9.-]/g, '')
    .slice(0, 80);
  return cleaned || 'distracting site';
}

const COAT_COLORS = {
  black: { body: '#1F1D1C', outline: '#12100F', pad: '#3B3432' },
  ginger: { body: '#E38A3B', outline: '#8F4D1A', pad: '#E99B8E' },
  'grey-tabby': { body: '#8E9499', outline: '#4D5358', pad: '#C8A3A3' },
  tuxedo: { body: '#222124', outline: '#141316', pad: '#E2A6A6' },
  white: { body: '#F7F4EE', outline: '#C5BCB0', pad: '#F2B8B8' },
  siamese: { body: '#EFE2CD', outline: '#7A6150', pad: '#664F40' },
  'russian-blue': { body: '#6E7F91', outline: '#3D4956', pad: '#797E8F' },
  calico: { body: '#F8F3EA', outline: '#A59482', pad: '#ECAEAC' },
  tortoiseshell: { body: '#2E241E', outline: '#1A1410', pad: '#5D463A' },
  'fluffy-longhair': { body: '#88929B', outline: '#535C66', pad: '#C79F9F' },
};

function createSwatOverlayWindow() {
  if (swatOverlayWin && !swatOverlayWin.isDestroyed()) return swatOverlayWin;
  const disp = screen.getPrimaryDisplay();
  swatOverlayWin = new BrowserWindow({
    x: disp.bounds.x,
    y: disp.bounds.y,
    width: disp.bounds.width,
    height: disp.bounds.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    focusable: false,
    hasShadow: false,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      devTools: !app.isPackaged,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });
  swatOverlayWin.setIgnoreMouseEvents(true);
  swatOverlayWin.setAlwaysOnTop(true, 'screen-saver');
  swatOverlayWin.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), {
    query: { mode: 'swat' },
  });
  swatOverlayWin.on('closed', () => {
    swatOverlayWin = null;
  });
  return swatOverlayWin;
}

function getCurrentCoatColors() {
  const coatId = latestPetState && latestPetState.style && latestPetState.style.coat;
  return COAT_COLORS[coatId] || COAT_COLORS.ginger;
}

function notifySwat(target, kind = 'site') {
  const payload = { target, kind, at: Date.now() };
  // Keep OS toast only for background Windows desktop app kills — never cover the floating cat on browser tab swats!
  if (kind === 'app' && Notification.isSupported()) {
    new Notification({
      title: 'PurrDesk Focus Shield',
      body: `Bap! Closed ${target} so you can stay focused.`,
    }).show();
  }
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.webContents.send('purrdesk:appSwatted', payload);
  }
  // Ensure the floating desktop cat is visible in the corner when swatting
  if (petWin && !petWin.isDestroyed()) {
    if (!petWin.isVisible()) {
      petWin.showInactive();
    }
    petWin.setAlwaysOnTop(true, 'screen-saver');
    petWin.webContents.send('purrdesk:appSwatted', payload);
  }

  // Trigger the full-screen transparent stretching cat arm straight from shoulder to the browser tab bar
  const overlay = createSwatOverlayWindow();
  if (overlay && !overlay.isDestroyed()) {
    const petBounds =
      petWin && !petWin.isDestroyed()
        ? petWin.getBounds()
        : { ...loadSavedPetPosition(360, 260), width: 360, height: 260 };
    const disp = screen.getDisplayMatching(petBounds) || screen.getPrimaryDisplay();
    const wa = disp.workArea;
    const toScreenX = wa.x + wa.width * 0.36;
    const toScreenY = wa.y + 24;
    const petCenterX = petBounds.x + petBounds.width * 0.5;
    const shoulderRatioX = toScreenX >= petCenterX ? 0.55 : 0.43;
    const fromX = Math.round(petBounds.x + petBounds.width * shoulderRatioX - disp.bounds.x);
    const fromY = Math.round(petBounds.y + petBounds.height * 0.72 - disp.bounds.y);
    const toX = Math.round(toScreenX - disp.bounds.x);
    const toY = Math.round(toScreenY - disp.bounds.y);
    const coat = getCurrentCoatColors();
    const strikePayload = {
      fromX,
      fromY,
      toX,
      toY,
      bodyColor: coat.body,
      outlineColor: coat.outline,
      padColor: coat.pad,
      target,
    };

    const emitStrike = () => {
      if (!overlay || overlay.isDestroyed()) return;
      overlay.setBounds(disp.bounds);
      overlay.setIgnoreMouseEvents(true);
      overlay.showInactive();
      overlay.setAlwaysOnTop(true, 'screen-saver');
      overlay.webContents.send('purrdesk:swatStrike', strikePayload);
    };

    if (overlay.webContents.isLoading()) {
      overlay.webContents.once('did-finish-load', emitStrike);
    } else {
      emitStrike();
    }

    if (swatHideTimer) clearTimeout(swatHideTimer);
    swatHideTimer = setTimeout(() => {
      if (swatOverlayWin && !swatOverlayWin.isDestroyed()) {
        swatOverlayWin.hide();
      }
      swatHideTimer = null;
    }, 760);
  }

  // Hold site swat promise until ~420ms so the paw slaps the distracting tab RIGHT as Chrome closes it
  if (kind === 'site') {
    return new Promise((resolve) => setTimeout(resolve, 420));
  }
  return Promise.resolve();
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
      const args = guardState.strict ? ['/IM', imageName, '/F', '/T'] : ['/IM', imageName];

      execFile('taskkill', args, { windowsHide: true }, (killErr) => {
        if (!killErr) {
          notifySwat(target, 'app');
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
    guardTimer = setInterval(checkBlockedWindowsApps, 3000);
  }
}

// Localhost-only HTTP bridge so the Chrome/Edge/Brave extension ONLY blocks during active Focus sessions
function startLocalBridgeServer() {
  if (bridgeServer) return;
  bridgeServer = http.createServer((req, res) => {
    const origin = req.headers.origin || '';
    const allowedOrigin =
      origin.startsWith('chrome-extension://') ||
      origin.startsWith('moz-extension://') ||
      origin.startsWith('extension://') ||
      origin.startsWith('http://127.0.0.1') ||
      origin === '';

    if (allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', origin || '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Private-Network', 'true');
    res.setHeader('Content-Type', 'application/json');

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const reqPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && reqPath === '/status') {
      res.writeHead(200);
      res.end(
        JSON.stringify({
          appRunning: true,
          active: guardState.active,
          mode: guardState.mode,
          secondsLeft: guardState.secondsLeft,
          sites: guardState.sites,
        }),
      );
      return;
    }

    if (req.method === 'POST' && reqPath === '/swat') {
      let body = '';
      req.on('data', (chunk) => {
        if (body.length < 2048) body += chunk;
      });
      req.on('end', async () => {
        let domain = 'distracting site';
        try {
          const parsed = JSON.parse(body || '{}');
          domain = sanitizeDomain(parsed.site);
        } catch {
          domain = 'distracting site';
        }
        await notifySwat(domain, 'site');
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true, hit: true }));
      });
      return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not found' }));
  });

  bridgeServer.on('error', () => {
    // Gracefully ignore if port already in use
  });
  bridgeServer.listen(BRIDGE_PORT, '127.0.0.1');
}

function getPetBoundsPath() {
  return path.join(app.getPath('userData'), 'pet-bounds.json');
}

function loadSavedPetPosition(petW, petH) {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { x, y, width, height } = primaryDisplay.workArea;
  const fallback = { x: x + width - petW - 14, y: y + height - petH - 6 };
  try {
    const raw = fs.readFileSync(getPetBoundsPath(), 'utf8');
    const saved = JSON.parse(raw);
    if (Number.isFinite(saved?.x) && Number.isFinite(saved?.y)) {
      const visibleOnAny = screen.getAllDisplays().some((d) => {
        const wa = d.workArea;
        return (
          saved.x >= wa.x - 40 &&
          saved.y >= wa.y - 40 &&
          saved.x + petW * 0.4 <= wa.x + wa.width &&
          saved.y + petH * 0.4 <= wa.y + wa.height
        );
      });
      if (visibleOnAny) return { x: Math.round(saved.x), y: Math.round(saved.y) };
    }
  } catch {}
  return fallback;
}

function savePetPosition() {
  if (!petWin || petWin.isDestroyed()) return;
  try {
    const b = petWin.getBounds();
    fs.writeFileSync(getPetBoundsPath(), JSON.stringify({ x: b.x, y: b.y }));
  } catch {}
}

function applyClickThrough(enabled) {
  clickThroughPet = Boolean(enabled);
  if (petWin && !petWin.isDestroyed()) {
    petWin.setIgnoreMouseEvents(clickThroughPet, { forward: true });
  }
  refreshTrayMenu();
}

function createPetWindow() {
  if (petWin && !petWin.isDestroyed()) return;
  const petW = 360;
  const petH = 260;
  const pos = loadSavedPetPosition(petW, petH);

  petWin = new BrowserWindow({
    width: petW,
    height: petH,
    x: pos.x,
    y: pos.y,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    hasShadow: false,
    focusable: true,
    show: false,
    icon: getIconPath(),
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      devTools: !app.isPackaged,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  petWin.setAlwaysOnTop(true, 'screen-saver');
  if (clickThroughPet) {
    petWin.setIgnoreMouseEvents(true, { forward: true });
  }
  petWin.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), {
    query: { mode: 'pet' },
  });

  let moveSaveTimer = null;
  petWin.on('move', () => {
    if (moveSaveTimer) clearTimeout(moveSaveTimer);
    moveSaveTimer = setTimeout(savePetPosition, 450);
  });

  petWin.webContents.on('did-finish-load', () => {
    if (latestPetState && petWin && !petWin.isDestroyed()) {
      petWin.webContents.send('purrdesk:petState', latestPetState);
    }
  });

  petWin.on('closed', () => {
    petWin = null;
  });
}

function showPetIfEnabled() {
  if (!petEnabled) return;
  if (!petWin || petWin.isDestroyed()) {
    createPetWindow();
  }
  if (petWin && !petWin.isDestroyed()) {
    petWin.showInactive();
    petWin.setAlwaysOnTop(true, 'screen-saver');
  }
}

function refreshTrayMenu() {
  if (!tray) return;
  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open PurrDesk',
      click: () => {
        if (mainWin && !mainWin.isDestroyed()) {
          mainWin.show();
          mainWin.restore();
          mainWin.focus();
        }
      },
    },
    {
      label: 'Start / Pause Focus',
      click: () => {
        if (mainWin && !mainWin.isDestroyed()) {
          mainWin.webContents.send('purrdesk:petActionFromOverlay', 'toggle-timer');
        }
      },
    },
    {
      label: guardState.active ? 'Focus Shield: ACTIVE' : 'Focus Shield: Idle',
      enabled: false,
    },
    { type: 'separator' },
    {
      label: 'Show Floating Cat',
      type: 'checkbox',
      checked: petEnabled,
      click: () => {
        if (petEnabled) {
          petEnabled = false;
          if (petWin && !petWin.isDestroyed()) petWin.hide();
        } else {
          petEnabled = true;
          showPetIfEnabled();
        }
        refreshTrayMenu();
      },
    },
    {
      label: 'Click-through Cat (Ghost Mode)',
      type: 'checkbox',
      checked: clickThroughPet,
      click: () => {
        applyClickThrough(!clickThroughPet);
      },
    },
    {
      label: 'Check for Updates',
      click: () => {
        void checkForUpdates(true);
        if (mainWin && !mainWin.isDestroyed()) {
          mainWin.show();
          mainWin.focus();
        }
      },
    },
    { type: 'separator' },
    {
      label: 'Quit PurrDesk',
      click: () => {
        isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(contextMenu);
}

function createTray() {
  try {
    tray = new Tray(getIconPath());
    tray.setToolTip('PurrDesk — Desktop Cat & Focus Timer');
    refreshTrayMenu();
    tray.on('click', () => {
      if (mainWin && !mainWin.isDestroyed()) {
        if (mainWin.isVisible() && !mainWin.isMinimized()) {
          mainWin.focus();
        } else {
          mainWin.show();
          mainWin.focus();
        }
      }
    });
  } catch {
    // tray optional if icon fails to load
  }
}

function createMainWindow() {
  mainWin = new BrowserWindow({
    width: 1240,
    height: 840,
    minWidth: 380,
    minHeight: 580,
    title: 'PurrDesk',
    icon: getIconPath(),
    backgroundColor: '#FBF6EE',
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      devTools: !app.isPackaged,
      preload: path.join(__dirname, 'preload.cjs'),
    },
  });

  mainWin.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  // When user minimizes PurrDesk to work in another app, show the real floating desktop cat!
  mainWin.on('minimize', () => {
    showPetIfEnabled();
  });

  mainWin.on('hide', () => {
    showPetIfEnabled();
  });

  mainWin.on('restore', () => {
    if (petWin && !petWin.isDestroyed()) {
      petWin.showInactive();
      petWin.setAlwaysOnTop(true, 'screen-saver');
    }
  });

  mainWin.on('close', (e) => {
    if (!isQuitting && petEnabled) {
      e.preventDefault();
      mainWin.hide();
      showPetIfEnabled();
    }
  });
}

// IPC handlers
ipcMain.handle('purrdesk:setGuardState', (_event, payload) => {
  const safeApps = Array.isArray(payload?.apps)
    ? payload.apps.map(sanitizeAppName).filter(Boolean).slice(0, 24)
    : [];
  const safeSites = Array.isArray(payload?.sites)
    ? payload.sites.map(sanitizeDomain).filter(Boolean).slice(0, 50)
    : [];
  const prevActive = guardState.active;
  guardState = {
    active: Boolean(payload?.active),
    strict: Boolean(payload?.strict),
    mode: typeof payload?.mode === 'string' ? payload.mode : 'focus',
    secondsLeft: Number.isFinite(payload?.secondsLeft) ? Math.max(0, Math.round(payload.secondsLeft)) : 0,
    sites: safeSites,
    apps: safeApps,
  };
  syncGuardLoop();
  if (prevActive !== guardState.active) {
    refreshTrayMenu();
  }
  return { ok: true, supported: process.platform === 'win32', count: safeApps.length };
});

function checkFullscreenWindow() {
  if (process.platform !== 'win32' || !hideOnFullscreen || !petEnabled) return;
  if (!petWin || petWin.isDestroyed()) return;
  const psScript = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public struct RECT { public int L, T, R, B; }
public class FS {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int n);
  [DllImport("user32.dll")] public static extern IntPtr GetShellWindow();
  [DllImport("user32.dll")] public static extern IntPtr GetDesktopWindow();
}
"@
$h = [FS]::GetForegroundWindow()
if ($h -eq [IntPtr]::Zero -or $h -eq [FS]::GetShellWindow() -or $h -eq [FS]::GetDesktopWindow()) { "0"; exit }
$r = New-Object RECT
[FS]::GetWindowRect($h, [ref]$r) | Out-Null
$w = [FS]::GetSystemMetrics(0)
$ht = [FS]::GetSystemMetrics(1)
if ($r.L -le 0 -and $r.T -le 0 -and ($r.R - $r.L) -ge $w -and ($r.B - $r.T) -ge $ht) { "1" } else { "0" }
`;
  execFile('powershell', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', psScript], { windowsHide: true, timeout: 2500 }, (err, stdout) => {
    if (err || !petWin || petWin.isDestroyed()) return;
    const isFs = String(stdout || '').trim() === '1';
    if (isFs && petWin.isVisible()) {
      hiddenForFullscreen = true;
      petWin.hide();
    } else if (!isFs && hiddenForFullscreen && petEnabled) {
      hiddenForFullscreen = false;
      petWin.showInactive();
      petWin.setAlwaysOnTop(true, 'screen-saver');
    }
  });
}

function syncFullscreenLoop() {
  if (fullscreenTimer) {
    clearInterval(fullscreenTimer);
    fullscreenTimer = null;
  }
  if (process.platform === 'win32' && hideOnFullscreen && petEnabled) {
    fullscreenTimer = setInterval(checkFullscreenWindow, 3500);
  } else if (hiddenForFullscreen && petEnabled && petWin && !petWin.isDestroyed()) {
    hiddenForFullscreen = false;
    petWin.showInactive();
    petWin.setAlwaysOnTop(true, 'screen-saver');
  }
}

ipcMain.handle('purrdesk:syncState', (_event, payload) => {
  latestPetState = payload;
  if (typeof payload?.showDesktopPet === 'boolean') {
    petEnabled = payload.showDesktopPet;
    if (!petEnabled && petWin && !petWin.isDestroyed()) {
      hiddenForFullscreen = false;
      petWin.hide();
    }
  }
  if (typeof payload?.hideOnFullscreen === 'boolean' && payload.hideOnFullscreen !== hideOnFullscreen) {
    hideOnFullscreen = payload.hideOnFullscreen;
    syncFullscreenLoop();
  }
  if (typeof payload?.clickThroughPet === 'boolean' && payload.clickThroughPet !== clickThroughPet) {
    applyClickThrough(payload.clickThroughPet);
  }
  if (typeof payload?.launchOnStartup === 'boolean' && payload.launchOnStartup !== launchOnStartup) {
    launchOnStartup = payload.launchOnStartup;
    if (app.isPackaged && (process.platform === 'win32' || process.platform === 'darwin')) {
      try {
        app.setLoginItemSettings({ openAtLogin: launchOnStartup });
      } catch {}
    }
  }
  if (petWin && !petWin.isDestroyed()) {
    petWin.webContents.send('purrdesk:petState', payload);
  }
  return { ok: true };
});

ipcMain.handle('purrdesk:setPetVisible', (_event, visible) => {
  petEnabled = Boolean(visible);
  if (petEnabled) {
    showPetIfEnabled();
  } else if (petWin && !petWin.isDestroyed()) {
    petWin.hide();
  }
  return { ok: true };
});

ipcMain.handle('purrdesk:showMainWindow', () => {
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.show();
    mainWin.restore();
    mainWin.focus();
  }
  return { ok: true };
});

ipcMain.handle('purrdesk:petAction', (_event, action) => {
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.webContents.send('purrdesk:petActionFromOverlay', action);
  }
  return { ok: true };
});

function parseSemver(raw) {
  const clean = String(raw || '').trim().replace(/^v/i, '').split('-')[0];
  const parts = clean.split('.').map((n) => parseInt(n, 10));
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
}

function isNewerVersion(latest, current) {
  const a = parseSemver(latest);
  const b = parseSemver(current);
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return true;
    if (a[i] < b[i]) return false;
  }
  return false;
}

function isAllowedUpdateUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:') return false;
    return ALLOWED_UPDATE_HOSTS.has(u.hostname) || u.hostname.endsWith('.githubusercontent.com');
  } catch {
    return false;
  }
}

function emitUpdateStatus(patch) {
  updateState = {
    ...updateState,
    currentVersion: app.getVersion(),
    isPortable: Boolean(process.env.PORTABLE_EXECUTABLE_FILE),
    ...patch,
  };
  if (mainWin && !mainWin.isDestroyed()) {
    mainWin.webContents.send('purrdesk:updateStatus', updateState);
  }
  return updateState;
}

function fetchHttpsWithRedirects(urlStr, redirectsLeft = 5) {
  return new Promise((resolve, reject) => {
    if (!isAllowedUpdateUrl(urlStr)) {
      reject(new Error('Blocked unexpected update URL host.'));
      return;
    }
    const req = https.get(
      urlStr,
      {
        headers: {
          'User-Agent': `PurrDesk/${app.getVersion()}`,
          Accept: '*/*',
        },
        timeout: 15000,
      },
      (res) => {
        if (
          res.statusCode &&
          res.statusCode >= 300 &&
          res.statusCode < 400 &&
          res.headers.location
        ) {
          res.resume();
          if (redirectsLeft <= 0) {
            reject(new Error('Too many redirects while checking update.'));
            return;
          }
          const nextUrl = new URL(res.headers.location, urlStr).toString();
          resolve(fetchHttpsWithRedirects(nextUrl, redirectsLeft - 1));
          return;
        }
        resolve(res);
      },
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('Update request timed out.'));
    });
  });
}

async function downloadLatestUpdate() {
  if (isDownloadingUpdate) return { ok: true };
  if (!pendingDownloadUrl || !isAllowedUpdateUrl(pendingDownloadUrl)) {
    return { ok: false, error: 'No verified download URL available.' };
  }
  isDownloadingUpdate = true;
  emitUpdateStatus({ phase: 'downloading', progress: 1, message: 'Downloading update...' });

  const dir = path.join(os.tmpdir(), 'purrdesk-updates');
  const safeName = String(pendingAssetName || 'PurrDesk-Update.exe').replace(/[^a-zA-Z0-9._-]/g, '');
  const destPath = path.join(dir, safeName.endsWith('.exe') ? safeName : `${safeName}.exe`);

  try {
    fs.mkdirSync(dir, { recursive: true });
    // Try primary URL plus GitHub's space-to-dot and hyphen normalized fallbacks to prevent HTTP 404
    const candidateUrls = Array.from(
      new Set([
        pendingDownloadUrl,
        pendingDownloadUrl.replace(/%20/g, '.'),
        pendingDownloadUrl.replace(/%20/g, '-'),
      ]),
    ).filter((u) => isAllowedUpdateUrl(u));

    let res = null;
    let lastStatus = 'unknown';
    for (const url of candidateUrls) {
      const attempt = await fetchHttpsWithRedirects(url, 6);
      if (attempt.statusCode && attempt.statusCode >= 200 && attempt.statusCode < 300) {
        res = attempt;
        break;
      }
      lastStatus = String(attempt.statusCode || 'unknown');
      attempt.resume();
    }
    if (!res) {
      throw new Error(`Download failed (HTTP ${lastStatus}).`);
    }

    const totalBytes = Number(res.headers['content-length'] || 0);
    let receivedBytes = 0;
    let lastPct = 0;
    const out = fs.createWriteStream(destPath);

    await new Promise((resolve, reject) => {
      res.on('data', (chunk) => {
        receivedBytes += chunk.length;
        if (totalBytes > 0) {
          const pct = Math.min(99, Math.round((receivedBytes / totalBytes) * 100));
          if (pct >= lastPct + 3 || pct === 99) {
            lastPct = pct;
            emitUpdateStatus({ phase: 'downloading', progress: pct, message: `Downloading update… ${pct}%` });
          }
        }
      });
      res.on('error', (err) => {
        out.close();
        reject(err);
      });
      out.on('error', reject);
      out.on('finish', () => {
        out.close(resolve);
      });
      res.pipe(out);
    });

    const stats = fs.statSync(destPath);
    if (stats.size < 1000000) {
      try { fs.unlinkSync(destPath); } catch {}
      throw new Error('Downloaded installer appears incomplete.');
    }

    emitUpdateStatus({
      phase: 'downloaded',
      progress: 100,
      downloadedFile: destPath,
      message: `Update v${updateState.latestVersion || ''} is ready to install.`,
    });

    if (Notification.isSupported()) {
      new Notification({
        title: 'PurrDesk Update Ready',
        body: `Version ${updateState.latestVersion || 'new'} downloaded! Open PurrDesk and click Restart & Install.`,
      }).show();
    }
    return { ok: true };
  } catch (err) {
    emitUpdateStatus({
      phase: 'error',
      progress: 0,
      message: err?.message || 'Could not download update.',
    });
    return { ok: false, error: err?.message || 'Download failed.' };
  } finally {
    isDownloadingUpdate = false;
  }
}

function resolveRedirectLocation(urlStr, redirectsLeft = 3) {
  return new Promise((resolve, reject) => {
    if (!isAllowedUpdateUrl(urlStr)) {
      reject(new Error('Blocked unexpected update URL host.'));
      return;
    }
    const req = https.get(
      urlStr,
      { headers: { 'User-Agent': `PurrDesk/${app.getVersion()}` }, timeout: 12000 },
      (res) => {
        res.resume();
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          const next = new URL(res.headers.location, urlStr).toString();
          resolve({ statusCode: res.statusCode, location: next });
          return;
        }
        resolve({ statusCode: res.statusCode || 0, location: null });
      },
    );
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('Update check timed out.')));
  });
}

async function readTextFromUrl(urlStr) {
  const res = await fetchHttpsWithRedirects(urlStr, 5);
  const chunks = [];
  await new Promise((resolve, reject) => {
    res.on('data', (c) => chunks.push(c));
    res.on('end', resolve);
    res.on('error', reject);
  });
  return { statusCode: res.statusCode || 0, body: Buffer.concat(chunks).toString('utf8') };
}

async function checkForUpdates(allowAutoDownload = true) {
  if (updateState.phase === 'downloading') return updateState;
  emitUpdateStatus({ phase: 'checking', message: 'Checking for latest PurrDesk release...' });

  const isPortable = Boolean(process.env.PORTABLE_EXECUTABLE_FILE);

  // Strategy 1: Rate-limit-free latest.json directly from GitHub Release CDN (NO API 403!)
  for (const repo of RELEASES_REPOS) {
    try {
      const jsonUrl = `https://github.com/${repo}/releases/latest/download/latest.json`;
      const res = await readTextFromUrl(jsonUrl);
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const meta = JSON.parse(res.body);
        const latestVersion = String(meta.version || meta.tag || '').replace(/^v/i, '');
        const downloadUrl = isPortable
          ? meta.portableUrl || meta.setupUrl
          : meta.setupUrl || meta.portableUrl;
        const assetName = isPortable
          ? meta.portableFile || meta.setupFile || `PurrDesk-${latestVersion}.exe`
          : meta.setupFile || meta.portableFile || `PurrDesk-Setup-${latestVersion}.exe`;
        const releaseUrl = meta.releaseUrl || `https://github.com/${repo}/releases/latest`;

        if (latestVersion && isNewerVersion(latestVersion, app.getVersion()) && downloadUrl) {
          pendingDownloadUrl = downloadUrl;
          pendingAssetName = assetName;
          emitUpdateStatus({
            phase: 'available',
            latestVersion,
            releaseUrl,
            message: `Version ${latestVersion} available!`,
          });
          if (allowAutoDownload && autoUpdateEnabled && process.platform === 'win32') {
            void downloadLatestUpdate();
          }
          return updateState;
        }
        return emitUpdateStatus({
          phase: 'up-to-date',
          latestVersion: latestVersion || app.getVersion(),
          releaseUrl,
          message: `You are up to date (v${app.getVersion()}).`,
        });
      }
    } catch {
      // Try next strategy seamlessly
    }
  }

  // Strategy 2: Rate-limit-free HTML redirect header on /releases/latest (works even for releases without latest.json)
  for (const repo of RELEASES_REPOS) {
    try {
      const redir = await resolveRedirectLocation(`https://github.com/${repo}/releases/latest`);
      const match = redir.location?.match(/\/releases\/tag\/v?(\d+\.\d+\.\d+)/i);
      if (match) {
        const latestVersion = match[1];
        const releaseUrl = redir.location;
        if (isNewerVersion(latestVersion, app.getVersion())) {
          const setupName = `PurrDesk-Setup-${latestVersion}.exe`;
          const portableName = `PurrDesk-Portable-${latestVersion}.exe`;
          const chosen = isPortable ? portableName : setupName;
          pendingDownloadUrl = `https://github.com/${repo}/releases/download/v${latestVersion}/${chosen}`;
          pendingAssetName = chosen;
          emitUpdateStatus({
            phase: 'available',
            latestVersion,
            releaseUrl,
            message: `Version ${latestVersion} available!`,
          });
          if (allowAutoDownload && autoUpdateEnabled && process.platform === 'win32') {
            void downloadLatestUpdate();
          }
          return updateState;
        }
        return emitUpdateStatus({
          phase: 'up-to-date',
          latestVersion,
          releaseUrl,
          message: `You are up to date (v${app.getVersion()}).`,
        });
      }
    } catch {
      // Continue cleanly
    }
  }

  return emitUpdateStatus({
    phase: 'error',
    message:
      'Could not reach public releases yet (source repo can stay Private — publish installers to purrdesk-releases).',
  });
}

function scheduleUpdateChecks() {
  if (updateTimer) clearInterval(updateTimer);
  if (!autoUpdateEnabled) return;
  // Check shortly after launch & every 4 hours
  setTimeout(() => {
    if (autoUpdateEnabled && !isQuitting) void checkForUpdates(true);
  }, 6000);
  updateTimer = setInterval(() => {
    if (autoUpdateEnabled && !isQuitting) void checkForUpdates(true);
  }, 4 * 60 * 60 * 1000);
}

ipcMain.handle('purrdesk:triggerTestSwat', (_event, target) => {
  notifySwat(sanitizeDomain(target || 'youtube.com'), 'site');
  return { ok: true };
});

ipcMain.handle('purrdesk:getAppVersion', () => app.getVersion());
ipcMain.handle('purrdesk:checkUpdates', () => checkForUpdates(true));
ipcMain.handle('purrdesk:downloadUpdate', () => downloadLatestUpdate());
ipcMain.handle('purrdesk:setAutoUpdate', (_event, enabled) => {
  autoUpdateEnabled = Boolean(enabled);
  if (autoUpdateEnabled) scheduleUpdateChecks();
  else if (updateTimer) {
    clearInterval(updateTimer);
    updateTimer = null;
  }
  return { ok: true };
});
ipcMain.handle('purrdesk:installUpdate', () => {
  const filePath = updateState.downloadedFile;
  const updatesDir = path.resolve(os.tmpdir(), 'purrdesk-updates');
  const resolvedFile = filePath ? path.resolve(filePath) : '';
  if (
    !resolvedFile ||
    !resolvedFile.startsWith(updatesDir + path.sep) ||
    !resolvedFile.toLowerCase().endsWith('.exe') ||
    !fs.existsSync(resolvedFile)
  ) {
    return { ok: false, error: 'Downloaded update file not found.' };
  }
  if (process.platform !== 'win32') {
    return { ok: false, error: 'In-app installer launch is supported on Windows.' };
  }
  try {
    isQuitting = true;
    const portableTarget = process.env.PORTABLE_EXECUTABLE_FILE
      ? path.resolve(process.env.PORTABLE_EXECUTABLE_FILE)
      : '';
    const isPortableRun = Boolean(portableTarget && fs.existsSync(portableTarget));
    const currentExe = path.resolve(app.getPath('exe'));
    const installedExe = path.join(
      process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'),
      'Programs',
      'PurrDesk',
      'PurrDesk.exe',
    );
    const launchAfter = isPortableRun
      ? portableTarget
      : fs.existsSync(installedExe)
        ? installedExe
        : currentExe;

    // Pass paths strictly via environment variables (no string interpolation / zero quoting bugs)
    // Use hidden PowerShell waiting on exact PID — avoids detached cmd.exe hanging on `find /I "PurrDesk.exe"`!
    const oldCmdPath = path.join(updatesDir, 'purrdesk-apply-update.cmd');
    const helperPath = path.join(updatesDir, 'purrdesk-apply-update.ps1');
    const psLines = [
      "$ErrorActionPreference = 'SilentlyContinue'",
      '$pidVal = 0',
      '[int]::TryParse($env:PD_PID, [ref]$pidVal) | Out-Null',
      'if ($pidVal -gt 0) {',
      '  $p = Get-Process -Id $pidVal -ErrorAction SilentlyContinue',
      '  if ($p) {',
      '    if (-not $p.WaitForExit(8000)) {',
      '      Stop-Process -Id $pidVal -Force -ErrorAction SilentlyContinue',
      '    }',
      '  }',
      '}',
      'Start-Sleep -Milliseconds 700',
      'foreach ($targetPath in @($env:PD_DEST, $env:PD_LAUNCH)) {',
      '  if ($targetPath) {',
      '    Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $targetPath } | Stop-Process -Force -ErrorAction SilentlyContinue',
      '  }',
      '}',
      'Start-Sleep -Milliseconds 400',
      "if ($env:PD_PORTABLE -eq '1') {",
      '  for ($i = 0; $i -lt 6; $i++) {',
      '    try {',
      '      Copy-Item -LiteralPath $env:PD_SRC -Destination $env:PD_DEST -Force -ErrorAction Stop',
      '      break',
      '    } catch {',
      '      Start-Sleep -Milliseconds 450',
      '    }',
      '  }',
      '  if (Test-Path -LiteralPath $env:PD_DEST) {',
      '    Start-Process -FilePath $env:PD_DEST',
      '  }',
      '} else {',
      '  if (Test-Path -LiteralPath $env:PD_SRC) {',
      "    Start-Process -FilePath $env:PD_SRC -ArgumentList '/S' -Wait",
      '    Start-Sleep -Milliseconds 600',
      '  }',
      '  if ($env:PD_LAUNCH -and (Test-Path -LiteralPath $env:PD_LAUNCH)) {',
      '    Start-Process -FilePath $env:PD_LAUNCH',
      '  }',
      '}',
      'if ($env:PD_OLD_CMD -and (Test-Path -LiteralPath $env:PD_OLD_CMD)) {',
      '  Remove-Item -LiteralPath $env:PD_OLD_CMD -Force -ErrorAction SilentlyContinue',
      '}',
      'Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue',
      '',
    ];
    fs.writeFileSync(helperPath, psLines.join('\r\n'), 'utf8');

    const child = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-WindowStyle',
        'Hidden',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        helperPath,
      ],
      {
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
        env: {
          ...process.env,
          PD_PID: String(process.pid),
          PD_SRC: resolvedFile,
          PD_DEST: isPortableRun ? portableTarget : resolvedFile,
          PD_LAUNCH: launchAfter,
          PD_PORTABLE: isPortableRun ? '1' : '0',
          PD_OLD_CMD: oldCmdPath,
        },
      },
    );
    child.unref();

    setTimeout(() => {
      cleanupBackgroundHelpers();
      app.exit(0);
    }, 350);
    return { ok: true };
  } catch (err) {
    isQuitting = false;
    return { ok: false, error: err?.message || 'Failed to launch installer.' };
  }
});

function startCursorTrackingLoop() {
  if (cursorTimer) clearInterval(cursorTimer);
  cursorTimer = setInterval(() => {
    if (!petWin || petWin.isDestroyed() || !petWin.isVisible()) return;
    try {
      const pt = screen.getCursorScreenPoint();
      const bounds = petWin.getBounds();
      const cx = bounds.x + bounds.width * 0.5;
      const cy = bounds.y + bounds.height * 0.55;
      const x = Math.max(-1, Math.min(1, (pt.x - cx) / 420));
      const y = Math.max(-1, Math.min(1, (pt.y - cy) / 300));
      if (Math.abs(x - lastCursorSent.x) > 0.03 || Math.abs(y - lastCursorSent.y) > 0.03) {
        lastCursorSent = { x, y };
        petWin.webContents.send('purrdesk:cursorMove', { x, y });
      }
    } catch {}
  }, 110);
}

// Privacy-safe Win32 GetLastInputInfo watcher: ONLY detects WHEN a key/click happens (never reads WHAT key you typed!)
function startGlobalInputWatcher() {
  if (process.platform !== 'win32' || inputWatcher) return;
  const psScript = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
public struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
public struct POINT { public int X; public int Y; }
public class PDInput {
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref LASTINPUTINFO info);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
}
"@
$info = New-Object LASTINPUTINFO
$info.cbSize = [uint32][System.Runtime.InteropServices.Marshal]::SizeOf($info)
$pt = New-Object POINT
[PDInput]::GetLastInputInfo([ref]$info) | Out-Null
[PDInput]::GetCursorPos([ref]$pt) | Out-Null
$prevTime = $info.dwTime
$prevX = $pt.X
$prevY = $pt.Y
while ($true) {
  Start-Sleep -Milliseconds 65
  [PDInput]::GetLastInputInfo([ref]$info) | Out-Null
  [PDInput]::GetCursorPos([ref]$pt) | Out-Null
  if ($info.dwTime -ne $prevTime) {
    $dx = [Math]::Abs($pt.X - $prevX)
    $dy = [Math]::Abs($pt.Y - $prevY)
    $prevTime = $info.dwTime
    $prevX = $pt.X
    $prevY = $pt.Y
    if ($dx -le 2 -and $dy -le 2) {
      [Console]::Out.WriteLine("1")
      [Console]::Out.Flush()
    }
  }
}
`;
  try {
    inputWatcher = spawn(
      'powershell',
      ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', psScript],
      { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
    );
    inputWatcher.stdout.on('data', (chunk) => {
      const lines = String(chunk).trim().split(/\r?\n/).filter(Boolean);
      if (lines.length === 0) return;
      const side = lastTapSide === 'left' ? 'right' : 'left';
      lastTapSide = side;
      if (petWin && !petWin.isDestroyed() && petWin.isVisible()) {
        petWin.webContents.send('purrdesk:globalKeyTap', { side });
      }
      if (mainWin && !mainWin.isDestroyed() && mainWin.isVisible()) {
        mainWin.webContents.send('purrdesk:globalKeyTap', { side });
      }
    });
    inputWatcher.on('exit', () => {
      inputWatcher = null;
    });
    inputWatcher.on('error', () => {
      inputWatcher = null;
    });
  } catch {
    inputWatcher = null;
  }
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWin && !mainWin.isDestroyed()) {
      if (mainWin.isMinimized()) mainWin.restore();
      mainWin.show();
      mainWin.focus();
    }
  });

  app.whenReady().then(() => {
    if (process.platform === 'win32') {
      app.setAppUserModelId('com.purrdesk.app');
    }
    startLocalBridgeServer();
    createMainWindow();
    createPetWindow();
    createSwatOverlayWindow();
    createTray();
    syncFullscreenLoop();
    startCursorTrackingLoop();
    startGlobalInputWatcher();
    scheduleUpdateChecks();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      } else if (mainWin) {
        mainWin.show();
      }
    });
  });
}

function cleanupBackgroundHelpers() {
  if (guardTimer) {
    clearInterval(guardTimer);
    guardTimer = null;
  }
  if (fullscreenTimer) {
    clearInterval(fullscreenTimer);
    fullscreenTimer = null;
  }
  if (cursorTimer) {
    clearInterval(cursorTimer);
    cursorTimer = null;
  }
  if (updateTimer) {
    clearInterval(updateTimer);
    updateTimer = null;
  }
  if (swatHideTimer) {
    clearTimeout(swatHideTimer);
    swatHideTimer = null;
  }
  if (swatOverlayWin && !swatOverlayWin.isDestroyed()) {
    try {
      swatOverlayWin.destroy();
    } catch {}
    swatOverlayWin = null;
  }
  if (inputWatcher) {
    try {
      inputWatcher.kill();
    } catch {}
    inputWatcher = null;
  }
  if (bridgeServer) {
    try {
      bridgeServer.close();
    } catch {}
    bridgeServer = null;
  }
}

app.on('before-quit', () => {
  isQuitting = true;
  cleanupBackgroundHelpers();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});
