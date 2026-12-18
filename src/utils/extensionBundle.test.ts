import assert from 'node:assert/strict';
import test from 'node:test';
import { buildBrowserExtensionFiles } from './extensionBundle';

test('buildBrowserExtensionFiles generates valid MV3 manifest, redirect rules, and popup', () => {
  const files = buildBrowserExtensionFiles([
    'https://www.YouTube.com/watch?v=1',
    'tiktok.com',
    'youtube.com',
  ]);

  assert.ok(files['manifest.json']);
  assert.ok(files['rules.json']);
  assert.ok(files['blocked.html']);
  assert.ok(files['popup.js']);

  const manifest = JSON.parse(files['manifest.json']) as { manifest_version: number; permissions: string[] };
  assert.equal(manifest.manifest_version, 3);
  assert.ok(manifest.permissions.includes('declarativeNetRequest'));

  const rules = JSON.parse(files['rules.json']) as { id: number; condition: { urlFilter: string } }[];
  assert.equal(rules.length, 2);
  assert.equal(rules[0].condition.urlFilter, '||youtube.com^');
  assert.equal(rules[1].condition.urlFilter, '||tiktok.com^');
});
