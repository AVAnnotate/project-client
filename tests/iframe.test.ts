import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getIframeSize, getIframeUrl } from '../src/utils/iframe';

test('accepts HTTPS URLs from any provider and preserves parameters and fragments', () => {
  for (const url of [
    'https://www.openstreetmap.org/export/embed.html?bbox=1,2,3,4&layer=mapnik#map=8/50/0',
    'https://example.com:8443/player?track=1&autoplay=0#section',
    'https://www.google.com/maps/place/Paris',
  ]) {
    assert.equal(getIframeUrl(url), url);
  }
});

test('rejects invalid URLs, non-HTTPS protocols, and credentials', () => {
  for (const input of [
    null, {}, '', 'not a URL', 'javascript:alert(1)', 'http://example.com',
    'https://user:password@example.com/', '<iframe src="https://example.com"></iframe>',
  ]) {
    assert.equal(getIframeUrl(input), null, String(input));
  }
});

test('validates iframe dimensions and defaults to 500px', () => {
  assert.deepEqual(getIframeSize(320, '16 / 9'), { height: 320, aspectRatio: '16 / 9' });
  assert.deepEqual(getIframeSize(undefined, '1.5 / 2'), { height: undefined, aspectRatio: '1.5 / 2' });
  assert.deepEqual(getIframeSize(2001, '0 / 1'), { height: 500, aspectRatio: undefined });
  assert.deepEqual(getIframeSize('300', '1 / 10001'), { height: 500, aspectRatio: undefined });
  assert.deepEqual(getIframeSize(0, '16 / 9; color: red'), { height: 500, aspectRatio: undefined });
  assert.deepEqual(getIframeSize(1.5, null), { height: 500, aspectRatio: undefined });
});
