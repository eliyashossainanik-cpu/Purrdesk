import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBrowserExtensionFiles } from './extensionBundle';

test('buildBrowserExtensionFiles generates v2.0 Focus-only MV3 extension synced via localhost bridge', () => {
  const files = buildBrowserExtensionFiles(
    ['https://www.YouTube.com/watch?v=1', 'tiktok.com', 'youtube.com'],
    true,
  );

  assert.ok(files['manifest.json']);
  assert.ok(files['background.js']);
  assert.ok(files['blocked.html']);
  assert.ok(files['blocked.js']);
  assert.ok(files['popup.html']);
  assert.ok(files['popup.js']);
  assert.ok(files['README.txt']);
  assert.equal(files['rules.json'], undefined);

  const manifest = JSON.parse(files['manifest.json']) as {
    manifest_version: number;
    version: string;
    permissions: string[];
    host_permissions: string[];
    background: { service_worker: string };
    web_accessible_resources: { resources: string[]; matches: string[] }[];
    icons?: Record<string, string>;
  };

  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, '2.2.0');
  assert.ok(manifest.permissions.includes('declarativeNetRequest'));
  assert.ok(manifest.permissions.includes('tabs'));
  assert.ok(manifest.permissions.includes('alarms'));
  assert.ok(manifest.host_permissions.includes('<all_urls>'));
  assert.ok(manifest.host_permissions.includes('http://127.0.0.1/*'));
  assert.equal(manifest.background.service_worker, 'background.js');
  assert.ok(manifest.web_accessible_resources[0].resources.includes('blocked.html'));
  assert.ok(manifest.web_accessible_resources[0].resources.includes('blocked.js'));
  assert.equal(manifest.icons?.['128'], 'icon128.png');

  // Verify Focus-only dynamic rule, open-tab sweep, valid alarm & synced paw-swat bridge wiring
  const bg = files['background.js'];
  assert.ok(bg.includes('http://127.0.0.1:47321'));
  assert.ok(bg.includes('updateDynamicRules'));
  assert.ok(bg.includes('sweepOpenTabs'));
  assert.ok(bg.includes('chrome.tabs.query'));
  assert.ok(bg.includes('periodInMinutes: 0.5'));
  assert.ok(bg.includes('pendingUrl'));
  assert.ok(bg.includes("BRIDGE + '/swat'"));
  assert.ok(bg.includes('AbortController'));
  assert.ok(bg.includes('return true;'));
  assert.ok(bg.includes('youtube.com'));
  assert.ok(bg.includes('tiktok.com'));

  // Verify blocked.js waits for swat-hit response (with fallback) before closing tab
  const blockedJs = files['blocked.js'];
  assert.ok(blockedJs.includes('swat-hit'));
  assert.ok(blockedJs.includes('fallbackTimer'));
  assert.ok(blockedJs.includes('finishClose'));
});
