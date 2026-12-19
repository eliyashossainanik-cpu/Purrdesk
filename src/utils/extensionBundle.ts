import { normalizeDomain } from './logic';

// Precomputed CRC-32 table for standard PKZIP archive integrity
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

function buildZip(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name);
    const data = entry.data;
    const crc = crc32(data);

    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0x5421, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);
    localParts.push(lh, data);

    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, 0, true);
    cv.setUint16(14, 0x5421, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    ch.set(nameBytes, 46);
    centralParts.push(ch);

    offset += lh.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const chunks: BlobPart[] = [...localParts, ...centralParts, end].map((u) => {
    const copy = new Uint8Array(u.byteLength);
    copy.set(u);
    return copy.buffer;
  });
  return new Blob(chunks, { type: 'application/zip' });
}

export function buildBrowserExtensionFiles(
  blockedSites: string[],
  includeIcon: boolean = false,
): Record<string, string> {
  const cleanSites = Array.from(
    new Set(blockedSites.map((s) => normalizeDomain(s)).filter(Boolean)),
  );

  // Dynamic rules are synced STRICTLY during active Focus sessions via 127.0.0.1:47321
  const manifest: Record<string, unknown> = {
    manifest_version: 3,
    name: 'PurrDesk Focus Blocker',
    version: '2.2.0',
    description:
      'Focus-only website blocker synced live with the PurrDesk desktop app (127.0.0.1). Built by Eliyas Hossain Anik.',
    permissions: [
      'declarativeNetRequest',
      'declarativeNetRequestWithHostAccess',
      'tabs',
      'storage',
      'alarms',
    ],
    host_permissions: ['<all_urls>', 'http://127.0.0.1/*'],
    background: {
      service_worker: 'background.js',
    },
    web_accessible_resources: [
      {
        resources: ['blocked.html', 'blocked.js', ...(includeIcon ? ['icon128.png'] : [])],
        matches: ['<all_urls>'],
      },
    ],
    action: {
      default_title: 'PurrDesk Focus Blocker',
      default_popup: 'popup.html',
      ...(includeIcon ? { default_icon: { '128': 'icon128.png' } } : {}),
    },
    ...(includeIcon ? { icons: { '128': 'icon128.png' } } : {}),
  };

  // Service worker polls local PurrDesk.exe (127.0.0.1:47321/status) — ONLY blocks when Focus is ACTIVE!
  const backgroundJs = `const BRIDGE = 'http://127.0.0.1:47321';
const FALLBACK_SITES = ${JSON.stringify(cleanSites)};
const lastNotify = new Map();
let lastRulesKey = '';
let failedSyncCount = 0;

function normalize(domain) {
  return String(domain || '').trim().toLowerCase().replace(/^https?:\\/\\//, '').replace(/^www\\./, '').split('/')[0];
}

function matchBlocked(urlStr, sites) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const host = u.hostname.toLowerCase().replace(/^www\\./, '');
    return sites.find((s) => host === s || host.endsWith('.' + s)) || null;
  } catch {
    return null;
  }
}

async function applyRules(active, sites) {
  const key = active ? '1:' + sites.join(',') : '0';
  if (key === lastRulesKey) return;
  lastRulesKey = key;

  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.map((r) => r.id);
  const addRules = active
    ? sites.map((domain, idx) => ({
        id: idx + 1,
        priority: 1,
        action: {
          type: 'redirect',
          redirect: { extensionPath: '/blocked.html?site=' + encodeURIComponent(domain) },
        },
        condition: {
          requestDomains: [domain],
          resourceTypes: ['main_frame'],
        },
      }))
    : [];

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}

async function reportSwat(domain) {
  const now = Date.now();
  const prev = lastNotify.get(domain) || 0;
  if (now - prev < 1800) return;
  lastNotify.set(domain, now);
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1000);
    await fetch(BRIDGE + '/swat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ site: domain }),
      signal: controller.signal,
    });
    clearTimeout(timer);
  } catch {}
}

async function swatTab(tabId, hit) {
  await reportSwat(hit);
  const { autoCloseTab } = await chrome.storage.local.get({ autoCloseTab: true });
  if (autoCloseTab) {
    chrome.tabs.remove(tabId).catch(() => {
      const dest = chrome.runtime.getURL('blocked.html?site=' + encodeURIComponent(hit));
      chrome.tabs.update(tabId, { url: dest }).catch(() => {});
    });
  } else {
    const dest = chrome.runtime.getURL('blocked.html?site=' + encodeURIComponent(hit));
    chrome.tabs.update(tabId, { url: dest }).catch(() => {});
  }
}

// Immediately close or block already-open distracting tabs the instant Focus starts
async function sweepOpenTabs(sites) {
  if (!Array.isArray(sites) || sites.length === 0) return;
  try {
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      if (!tab || typeof tab.id !== 'number') continue;
      const targetUrl = tab.pendingUrl || tab.url || '';
      if (!targetUrl || targetUrl.startsWith(chrome.runtime.getURL(''))) continue;
      const hit = matchBlocked(targetUrl, sites);
      if (hit) {
        await swatTab(tab.id, hit);
      }
    }
  } catch {}
}

async function syncWithDesktop() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(BRIDGE + '/status', { signal: controller.signal, cache: 'no-store' });
    clearTimeout(timer);
    if (!res.ok) throw new Error('bad status');
    const data = await res.json();
    failedSyncCount = 0;

    const sites = Array.isArray(data.sites) && data.sites.length > 0
      ? Array.from(new Set(data.sites.map(normalize).filter(Boolean)))
      : FALLBACK_SITES;
    const active = Boolean(data.active);

    await chrome.storage.local.set({
      connected: true,
      active,
      mode: data.mode || 'focus',
      secondsLeft: Number(data.secondsLeft || 0),
      sites,
    });
    await applyRules(active, sites);
    if (active) {
      await sweepOpenTabs(sites);
    }
    return { connected: true, active, sites };
  } catch {
    failedSyncCount += 1;
    // Wait for 2 consecutive failed checks so a momentary hiccup never drops active Focus rules
    if (failedSyncCount < 2) {
      const cached = await chrome.storage.local.get({ connected: false, active: false, sites: FALLBACK_SITES });
      return cached;
    }
    // When PurrDesk desktop app is NOT running or not in Focus, DO NOT block anything!
    await chrome.storage.local.set({
      connected: false,
      active: false,
      mode: 'idle',
      secondsLeft: 0,
      sites: FALLBACK_SITES,
    });
    await applyRules(false, []);
    return { connected: false, active: false, sites: FALLBACK_SITES };
  }
}

async function guardTab(tabId, url) {
  if (!url || url.startsWith(chrome.runtime.getURL(''))) return;
  const state = await syncWithDesktop();
  if (!state.active) return;
  const hit = matchBlocked(url, state.sites);
  if (hit) {
    await swatTab(tabId, hit);
  }
}

function ensureAlarm() {
  // Chrome MV3 requires periodInMinutes >= 0.5 (30 seconds)
  chrome.alarms.create('purrdesk-sync', { periodInMinutes: 0.5 });
}

chrome.runtime.onInstalled.addListener(() => {
  ensureAlarm();
  syncWithDesktop();
});

chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  syncWithDesktop();
});

ensureAlarm();

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'purrdesk-sync') syncWithDesktop();
});

// Fast 1.2s sync pulse while service worker is awake
setInterval(() => {
  syncWithDesktop();
}, 1200);

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const targetUrl = changeInfo.url || tab.pendingUrl || (changeInfo.status === 'loading' || changeInfo.status === 'complete' ? tab.url : '');
  if (targetUrl) guardTab(tabId, targetUrl);
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    const targetUrl = tab && (tab.pendingUrl || tab.url);
    if (targetUrl) guardTab(tabId, targetUrl);
  } catch {}
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg && msg.type === 'sync-now') {
    syncWithDesktop().then((s) => sendResponse(s));
    return true;
  }
  if (msg && msg.type === 'swat-hit' && msg.site) {
    reportSwat(normalize(msg.site)).finally(() => sendResponse({ ok: true }));
    return true;
  }
});`;

  const blockedHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Blocked by PurrDesk</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; font-family: system-ui, -apple-system, sans-serif; background:#FBF6EE; color:#2A2420; padding:24px; }
    .card { max-width:460px; width:100%; background:#fff; border:1px solid #E6DDD0; border-radius:24px; padding:32px; text-align:center; box-shadow:0 12px 32px rgba(42,36,32,0.08); }
    .logo { width:72px; height:72px; border-radius:18px; border:1px solid #E6DDD0; margin:0 auto 14px; display:block; object-fit:cover; }
    .badge { display:inline-block; background:#FCEBE4; color:#DF5D34; font-weight:700; font-size:12px; padding:6px 12px; border-radius:999px; margin-bottom:14px; }
    h1 { font-size:28px; margin:0 0 10px; }
    p { color:#5C524B; font-size:15px; line-height:1.6; margin:0 0 22px; }
    .site { font-weight:700; color:#DF5D34; }
    button { background:#DF5D34; color:#fff; border:none; padding:12px 22px; border-radius:12px; font-weight:700; font-size:14px; cursor:pointer; }
    button:hover { background:#C94D26; }
    .credit { margin-top:20px; font-size:12px; color:#7F746B; }
    .credit a { color:#2A2420; font-weight:600; }
  </style>
</head>
<body>
  <div class="card">
    ${includeIcon ? '<img src="icon128.png" alt="PurrDesk" class="logo" />' : ''}
    <div class="badge">PurrDesk Focus Shield</div>
    <h1>Bap! Back to work.</h1>
    <p>PurrDesk swatted <span class="site" id="site">this site</span> shut while your Focus timer is running.</p>
    <button id="backBtn">Close distracted tab</button>
    <div class="credit">PurrDesk by <a href="https://eliyasha.netlify.app" target="_blank" rel="noreferrer">Eliyas Hossain Anik</a></div>
  </div>
  <script src="blocked.js"></script>
</body>
</html>`;

  const blockedJs = `const params = new URLSearchParams(location.search);
const site = params.get('site');
if (site) document.getElementById('site').textContent = site;
function closeSelf() {
  chrome.tabs.getCurrent((tab) => {
    if (tab && tab.id) {
      chrome.tabs.remove(tab.id).catch(() => window.close());
    } else if (history.length > 1) {
      history.back();
    } else {
      window.close();
    }
  });
}
let closed = false;
function finishClose() {
  if (closed) return;
  closed = true;
  chrome.storage.local.get({ autoCloseTab: true }, ({ autoCloseTab }) => {
    if (autoCloseTab) {
      setTimeout(closeSelf, 30);
    }
  });
}
const fallbackTimer = setTimeout(finishClose, 750);
chrome.runtime.sendMessage({ type: 'swat-hit', site: site || 'distracting site' }, () => {
  clearTimeout(fallbackTimer);
  finishClose();
});
document.getElementById('backBtn').addEventListener('click', closeSelf);`;

  const popupHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { width:275px; margin:0; padding:16px; font-family:system-ui, sans-serif; background:#FBF6EE; color:#2A2420; }
    .head { display:flex; align-items:center; gap:10px; margin-bottom:10px; }
    .head img { width:30px; height:30px; border-radius:8px; border:1px solid #E6DDD0; }
    h2 { font-size:16px; margin:0; }
    .pill { display:inline-block; padding:5px 10px; border-radius:999px; font-size:11px; font-weight:700; margin-bottom:8px; }
    .pill.on { background:#DF5D34; color:#fff; }
    .pill.idle { background:#E6DDD0; color:#2A2420; }
    p { font-size:12px; color:#5C524B; margin:0 0 10px; line-height:1.45; }
    ul { margin:0 0 10px; padding-left:18px; max-height:120px; overflow:auto; font-size:12px; color:#2A2420; }
    button { width:100%; padding:9px 12px; border:none; border-radius:10px; background:#2A2420; color:#fff; font-weight:700; cursor:pointer; }
    .foot { margin-top:10px; font-size:11px; color:#7F746B; text-align:center; }
  </style>
</head>
<body>
  <div class="head">
    ${includeIcon ? '<img src="icon128.png" alt="" />' : ''}
    <h2>PurrDesk Shield v2.2</h2>
  </div>
  <div id="pill" class="pill idle">Checking desktop app...</div>
  <p id="status">Only blocks websites while your PurrDesk Focus timer is running.</p>
  <ul id="list"></ul>
  <label style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;margin:0 0 10px;cursor:pointer;">
    <input type="checkbox" id="autoCloseToggle" />
    Auto-close distracted tab immediately
  </label>
  <button id="syncBtn">Refresh connection</button>
  <div class="foot">by Eliyas Hossain Anik</div>
  <script src="popup.js"></script>
</body>
</html>`;

  const popupJs = `const pillEl = document.getElementById('pill');
const statusEl = document.getElementById('status');
const listEl = document.getElementById('list');
const syncBtn = document.getElementById('syncBtn');
const autoCloseToggle = document.getElementById('autoCloseToggle');

function fmt(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

async function render() {
  const { connected, active, secondsLeft, sites, autoCloseTab } = await chrome.storage.local.get({
    connected: false,
    active: false,
    secondsLeft: 0,
    sites: [],
    autoCloseTab: true,
  });
  if (autoCloseToggle) autoCloseToggle.checked = Boolean(autoCloseTab);
  listEl.innerHTML = '';
  sites.forEach((s) => {
    const li = document.createElement('li');
    li.textContent = s;
    listEl.appendChild(li);
  });

  if (connected && active) {
    pillEl.className = 'pill on';
    pillEl.textContent = 'Focus ACTIVE · ' + fmt(secondsLeft || 0);
    statusEl.textContent = 'Blocking ' + sites.length + ' distracting sites right now.';
  } else if (connected) {
    pillEl.className = 'pill idle';
    pillEl.textContent = 'Connected · Idle';
    statusEl.textContent = 'Focus timer is not running, so all websites are allowed.';
  } else {
    pillEl.className = 'pill idle';
    pillEl.textContent = 'Desktop app not running';
    statusEl.textContent = 'Open PurrDesk.exe and start Focus to activate blocking.';
  }
}

if (autoCloseToggle) {
  autoCloseToggle.addEventListener('change', () => {
    chrome.storage.local.set({ autoCloseTab: autoCloseToggle.checked });
  });
}

syncBtn.addEventListener('click', () => {
  chrome.runtime.sendMessage({ type: 'sync-now' }, () => render());
});

chrome.runtime.sendMessage({ type: 'sync-now' }, () => render());`;

  const readme = `PurrDesk Focus-Only Browser Blocker v2.2 (Chrome / Edge / Brave)
=================================================================
HOW IT WORKS:
- Connects ONLY to your local PurrDesk.exe (http://127.0.0.1:47321 — zero internet!).
- ONLY blocks websites while your PurrDesk Focus timer is RUNNING.
- When Focus is paused, stopped, on a break, or PurrDesk is closed, ALL sites work normally.
- When you open a blocked site during Focus, PurrDesk's floating desktop cat reaches out a paw,
  plays "Bap!", closes/blocks the tab, and logs the swat!

INSTALL:
1. Extract this ZIP to a permanent folder on your PC.
2. Open Chrome (or Edge / Brave) and go to: chrome://extensions
3. Remove any older PurrDesk Blocker first.
4. Turn ON "Developer mode" (top right).
5. Click "Load unpacked" and pick the extracted folder containing manifest.json.

Built by Eliyas Hossain Anik — https://eliyasha.netlify.app
`;

  return {
    'manifest.json': JSON.stringify(manifest, null, 2),
    'background.js': backgroundJs,
    'blocked.html': blockedHtml,
    'blocked.js': blockedJs,
    'popup.html': popupHtml,
    'popup.js': popupJs,
    'README.txt': readme,
  };
}

export async function downloadBrowserExtensionZip(blockedSites: string[]): Promise<void> {
  let iconBytes: Uint8Array | null = null;
  try {
    const res = await fetch('./pwa-192x192.png');
    if (res.ok) {
      iconBytes = new Uint8Array(await res.arrayBuffer());
    }
  } catch {
    iconBytes = null;
  }

  const files = buildBrowserExtensionFiles(blockedSites, Boolean(iconBytes));
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = Object.entries(files).map(([name, text]) => ({
    name,
    data: encoder.encode(text),
  }));

  if (iconBytes) {
    entries.push({ name: 'icon128.png', data: iconBytes });
  }

  const zipBlob = buildZip(entries);
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'PurrDesk-Browser-Blocker-v2.2.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
