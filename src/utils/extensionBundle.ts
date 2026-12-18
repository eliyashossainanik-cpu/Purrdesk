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
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0, true); // flags
    lv.setUint16(8, 0, true); // compression: store (0)
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5421, true); // mod date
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

export function buildBrowserExtensionFiles(blockedSites: string[]): Record<string, string> {
  const cleanSites = Array.from(
    new Set(blockedSites.map((s) => normalizeDomain(s)).filter(Boolean)),
  );

  const rules = cleanSites.map((domain, index) => ({
    id: index + 1,
    priority: 1,
    action: {
      type: 'redirect',
      redirect: { extensionPath: `/blocked.html?site=${encodeURIComponent(domain)}` },
    },
    condition: {
      urlFilter: `||${domain}^`,
      resourceTypes: ['main_frame'],
    },
  }));

  const manifest = {
    manifest_version: 3,
    name: 'PurrDesk Focus Blocker',
    version: '1.0.0',
    description: 'Blocks distracting websites during focus sessions. Built by Eliyas Hossain Anik.',
    permissions: ['declarativeNetRequest', 'storage'],
    declarative_net_request: {
      rule_resources: [
        {
          id: 'purrdesk_rules',
          enabled: true,
          path: 'rules.json',
        },
      ],
    },
    action: {
      default_title: 'PurrDesk Focus Blocker',
      default_popup: 'popup.html',
    },
  };

  const blockedHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Blocked by PurrDesk</title>
  <style>
    body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center; font-family: system-ui, -apple-system, sans-serif; background:#FBF6EE; color:#2A2420; padding:24px; }
    .card { max-width:460px; width:100%; background:#fff; border:1px solid #E6DDD0; border-radius:24px; padding:32px; text-align:center; box-shadow:0 12px 32px rgba(42,36,32,0.08); }
    .badge { display:inline-block; background:#FCEBE4; color:#DF5D34; font-weight:700; font-size:12px; padding:6px 12px; border-radius:999px; margin-bottom:16px; }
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
  if (history.length > 1) history.back();
  else window.close();
});`;

  const popupHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    body { width:260px; margin:0; padding:16px; font-family:system-ui, sans-serif; background:#FBF6EE; color:#2A2420; }
    h2 { font-size:16px; margin:0 0 6px; }
    p { font-size:12px; color:#5C524B; margin:0 0 12px; line-height:1.45; }
    ul { margin:0 0 12px; padding-left:18px; font-size:12px; color:#2A2420; }
    button { width:100%; padding:10px 12px; border:none; border-radius:10px; background:#DF5D34; color:#fff; font-weight:700; cursor:pointer; }
    button.off { background:#2A2420; }
  </style>
</head>
<body>
  <h2>PurrDesk Shield</h2>
  <p id="status">Active — blocking distracting sites.</p>
  <ul id="list"></ul>
  <button id="toggleBtn">Pause Blocker</button>
  <script src="popup.js"></script>
</body>
</html>`;

  const popupJs = `const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');
const toggleBtn = document.getElementById('toggleBtn');
const sites = ${JSON.stringify(cleanSites)};
sites.forEach((s) => {
  const li = document.createElement('li');
  li.textContent = s;
  listEl.appendChild(li);
});
async function refresh() {
  const enabled = await chrome.declarativeNetRequest.getEnabledRulesets();
  const isOn = enabled.includes('purrdesk_rules');
  statusEl.textContent = isOn ? 'Active — blocking ' + sites.length + ' sites.' : 'Paused — sites allowed.';
  toggleBtn.textContent = isOn ? 'Pause Blocker' : 'Resume Blocker';
  toggleBtn.className = isOn ? '' : 'off';
}
toggleBtn.addEventListener('click', async () => {
  const enabled = await chrome.declarativeNetRequest.getEnabledRulesets();
  const isOn = enabled.includes('purrdesk_rules');
  await chrome.declarativeNetRequest.updateEnabledRulesets(
    isOn ? { disableRulesetIds: ['purrdesk_rules'] } : { enableRulesetIds: ['purrdesk_rules'] },
  );
  refresh();
});
refresh();`;

  const readme = `PurrDesk Browser Blocker (Chrome / Edge / Brave)
=================================================
1. Extract this ZIP folder anywhere on your PC.
2. Open Chrome (or Edge/Brave) and go to: chrome://extensions
3. Turn ON "Developer mode" (top right corner).
4. Click "Load unpacked" and select this extracted folder.
5. Done! These sites are now blocked:
${cleanSites.map((s) => `   - ${s}`).join('\n')}

Click the PurrDesk icon in your browser toolbar anytime to Pause or Resume!
Built by Eliyas Hossain Anik — https://eliyasha.netlify.app
`;

  return {
    'manifest.json': JSON.stringify(manifest, null, 2),
    'rules.json': JSON.stringify(rules, null, 2),
    'blocked.html': blockedHtml,
    'blocked.js': blockedJs,
    'popup.html': popupHtml,
    'popup.js': popupJs,
    'README.txt': readme,
  };
}

export async function downloadBrowserExtensionZip(blockedSites: string[]): Promise<void> {
  const files = buildBrowserExtensionFiles(blockedSites);
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = Object.entries(files).map(([name, text]) => ({
    name,
    data: encoder.encode(text),
  }));

  // Try bundling PurrDesk icon if available locally
  try {
    const res = await fetch('./pwa-192x192.png');
    if (res.ok) {
      const buf = new Uint8Array(await res.arrayBuffer());
      entries.push({ name: 'icon128.png', data: buf });
    }
  } catch {
    // optional icon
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
