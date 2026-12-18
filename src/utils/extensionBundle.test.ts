import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBrowserExtensionFiles } from './extensionBundle';

test('buildBrowserExtensionFiles generates valid MV3 manifest with host_permissions, web_accessible_resources, background SW, and requestDomains rules', () => {
  const files = buildBrowserExtensionFiles(
    ['https://www.YouTube.com/watch?v=1', 'tiktok.com', 'youtube.com'],
    true,
  );

  assert.ok(files['manifest.json']);
  assert.ok(files['rules.json']);
  assert.ok(files['background.js']);
  assert.ok(files['blocked.html']);
  assert.ok(files['popup.js']);

  const manifest = JSON.parse(files['manifest.json']) as {
    manifest_version: number;
    permissions: string[];
    host_permissions: string[];
    background: { service_worker: string };
    web_accessible_resources: { resources: string[]; matches: string[] }[];
    icons?: Record<string, string>;
  };
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.permissions.includes('declarativeNetRequest'));
  assert.ok(manifest.permissions.includes('tabs'));
  assert.ok(manifest.host_permissions.includes('<all_urls>'));
  assert.equal(manifest.background.service_worker, 'background.js');
  assert.ok(manifest.web_accessible_resources[0].resources.includes('blocked.html'));
  assert.equal(manifest.icons?.['128'], 'icon128.png');

  const rules = JSON.parse(files['rules.json']) as {
    id: number;
    condition: { requestDomains: string[]; resourceTypes: string[] };
  }[];
  assert.equal(rules.length, 2);
  assert.deepEqual(rules[0].condition.requestDomains, ['youtube.com']);
  assert.deepEqual(rules[1].condition.requestDomains, ['tiktok.com']);
});
