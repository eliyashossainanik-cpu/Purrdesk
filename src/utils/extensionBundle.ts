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

    // Local file header (30 bytes + filename)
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

    // Central directory header (46 bytes + filename)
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

  // Use requestDomains for rock-solid subdomain matching across HTTP & HTTPS in Chrome MV3
  const rules = cleanSites.map((domain, index) => ({
    id: index + 1,
    priority: 1,
    action: {
      type: 'redirect',
      redirect: { extensionPath: `/blocked.html?site=${encodeURIComponent(domain)}` },
    },
    condition: {
      requestDomains: [domain],
      resourceTypes: ['main_frame'],
    },
  }));

  const manifest: Record<string, unknown> = {
    manifest_version: 3,
    name: 'PurrDesk Focus Blocker',
    version: '1.1.0',
    description: 'Blocks distracting websites during focus sessions. Built by Eliyas Hossain Anik.',
    permissions: [
      'declarativeNetRequest',
      'declarativeNetRequestWithHostAccess',
      'tabs',
      'storage',
    ],
    host_permissions: ['<all_urls>'],
    background: {
      service_worker: 'background.js',
    },
    declarative_net_request: {
      rule_resources: [
        {
          id: 'purrdesk_rules',
          enabled: true,
          path: 'rules.json',
        },
      ],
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

  // Service worker also catches SPA navigations and already-open tabs
  const backgroundJs = `const DEFAULT_SITES = ${JSON.stringify(cleanSites)};

async function getState() {
  const res = await chrome.storage.local.get({ enabled: true, sites: DEFAULT_SITES });
  return res;
}

function matchBlockedSite(urlStr, sites) {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const host = u.hostname.toLowerCase().replace(/^www\\./, '');
    return sites.find((s) => host === s || host.endsWith('.' + s)) || null;
  } catch {
    return null;
  }
}

async function guardTab(tabId, url) {
  if (!url) return;
  const { enabled, sites } = await getState();
  if (!enabled) return;
  const hit = matchBlockedSite(url, sites);
  if (hit) {
    const dest = chrome.runtime.getURL('blocked.html?site=' + encodeURIComponent(hit));
    chrome.tabs.update(tabId, { url: dest }).catch(() => {});
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({ enabled: true, sites: DEFAULT_SITES });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const targetUrl = changeInfo.url || (changeInfo.status === 'loading' ? tab.url : '');
  if (targetUrl) {
    guardTab(tabId, targetUrl);
  }
});

chrome.tabs.onActivated.addListener(async ({ tabId }) => {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (tab && tab.url) guardTab(tabId, tab.url);
  } catch {}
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
    .logo { width:68px; height:68px; border-radius:18px; border:1px solid #E6DDD0; margin:0 auto 14px; display:block; object-fit:cover; }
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
    <p>PurrDesk swatted <span class="site" id="site">this site</span> shut so you can protect your focus session.</p>
    <button id="backBtn">Close distracted tab</button>
    <div class="credit">PurrDesk by <a href="https://eliyasha.netlify.app" target="_blank" rel="noreferrer">Eliyas Hossain Anik</a></div>
  </div>
  <script src="blocked.js"></script>
</body>
</html>`;

  const blockedJs = `const params = new URLSearchParams(location.search);
const site = params.get('site');
if (site) document.getElementById('site').textContent = site;
document.getElementById('backBtn').addEventListener('click', () => {
  chrome.tabs.getCurrent((tab) => {
    if (tab && tab.id) {
      chrome.tabs.remove(tab.id).catch(() => window.close());
    } else if (history.length > 1) {
      history.back();
    } else {
      window.close();
    }
  });
});`;

  const popupHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { width:270px; margin:0; padding:16px; font-family:system-ui, sans-serif; background:#FBF6EE; color:#2A2420; }
    .head { display:flex; align-items:center; gap:10px; margin-bottom:8px; }
    .head img { width:28px; height:28px; border-radius:8px; border:1px solid #E6DDD0; }
    h2 { font-size:16px; margin:0; }
    p { font-size:12px; color:#5C524B; margin:0 0 10px; line-height:1.45; }
    ul { margin:0 0 12px; padding-left:18px; max-height:130px; overflow:auto; font-size:12px; color:#2A2420; }
    button { width:100%; padding:10px 12px; border:none; border-radius:10px; background:#DF5D34; color:#fff; font-weight:700; cursor:pointer; }
    button.off { background:#2A2420; }
    .foot { margin-top:10px; font-size:11px; color:#7F746B; text-align:center; }
  </style>
</head>
<body>
  <div class="head">
    ${includeIcon ? '<img src="icon128.png" alt="" />' : ''}
    <h2>PurrDesk Shield</h2>
  </div>
  <p id="status">Active — blocking distracting sites.</p>
  <ul id="list"></ul>
  <button id="toggleBtn">Pause Blocker</button>
  <div class="foot">by Eliyas Hossain Anik</div>
  <script src="popup.js"></script>
</body>
</html>`;

  const popupJs = `const DEFAULT_SITES = ${JSON.stringify(cleanSites)};
const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');
const toggleBtn = document.getElementById('toggleBtn');

async function refresh() {
  const { enabled, sites } = await chrome.storage.local.get({ enabled: true, sites: DEFAULT_SITES });
  listEl.innerHTML = '';
  sites.forEach((s) => {
    const li = document.createElement('li');
    li.textContent = s;
    listEl.appendChild(li);
  });
  statusEl.textContent = enabled
    ? 'ON — blocking ' + sites.length + ' distracting sites.'
    : 'PAUSED — sites are allowed right now.';
  toggleBtn.textContent = enabled ? 'Pause Blocker' : 'Resume Blocker';
  toggleBtn.className = enabled ? '' : 'off';
}

toggleBtn.addEventListener('click', async () => {
  const { enabled } = await chrome.storage.local.get({ enabled: true });
  const next = !enabled;
  await chrome.storage.local.set({ enabled: next });
  try {
    await chrome.declarativeNetRequest.updateEnabledRulesets(
      next ? { enableRulesetIds: ['purrdesk_rules'] } : { disableRulesetIds: ['purrdesk_rules'] },
    );
  } catch {}
  refresh();
});

refresh();`;

  const readme = `PurrDesk Browser Blocker v1.1 (Chrome / Edge / Brave)
=======================================================
1. Extract this ZIP folder to a permanent folder on your PC (do NOT delete it).
2. Open Chrome (or Edge / Brave) and go to: chrome://extensions
3. Turn ON "Developer mode" (top right corner).
4. Click "Load unpacked" and pick the EXTRACTED folder containing manifest.json.
5. Done! Open any of these sites to see PurrDesk block it immediately:
${cleanSites.map((s) => `   - ${s}`).join('\n')}

Note: If you had an older version loaded, click Remove on the old one first.
Built by Eliyas Hossain Anik — https://eliyasha.netlify.app
`;

  return {
    'manifest.json': JSON.stringify(manifest, null, 2),
    'rules.json': JSON.stringify(rules, null, 2),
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
  a.download = 'PurrDesk-Browser-Blocker.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
