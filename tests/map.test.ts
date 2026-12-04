import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getMapEmbedUrl } from '../src/utils/map';

test('accepts the admin-client map providers and preserves display options', () => {
  const urls = [
    'https://www.openstreetmap.org/export/embed.html?bbox=-1%2C50%2C0%2C51&layer=mapnik',
    'https://umap.openstreetmap.fr/en/map/example_123?scaleControl=false&datalayers=42#6/1/2',
    'https://www.google.com/maps/embed?pb=!1m2!2m1',
    'https://maps.google.com/maps/embed/v1/place?key=example&q=Paris',
    'https://www.google.com/maps/d/embed?mid=abc&ehbc=2E312F',
    'https://example.maps.arcgis.com/apps/Embed/index.html?webmap=abc&extent=1,2,3,4',
    'https://www.arcgis.com/apps/Embed/index.html?appid=abc',
    'https://arcgis.com/apps/View/index.html?appid=abc',
  ];
  for (const url of urls) assert.equal(getMapEmbedUrl(url), url);
});

test('rejects invalid and unsupported saved values', () => {
  const urls = [
    null, {}, 'not a URL', 'javascript:alert(1)',
    '<iframe src="https://www.google.com/maps/embed?pb=abc"></iframe>',
    'http://www.openstreetmap.org/export/embed.html?bbox=1,2,3,4',
    'https://www.google.com.evil.example/maps/embed?pb=abc',
    'https://user@www.google.com/maps/embed?pb=abc',
    'https://www.google.com:444/maps/embed?pb=abc',
    'https://www.google.com/maps/place/Paris',
    'https://www.google.com/maps/d/viewer?mid=abc',
    'https://www.google.com/maps/embed',
    'https://www.openstreetmap.org/export/embed.html?bbox=',
    'https://umap.openstreetmap.fr/en/map/example_123',
    'https://another-umap.example/en/map/example_123?scaleControl=false',
    'https://example.maps.arcgis.com/apps/Embed/index.html',
    'https://arcgis.com/apps/View/index.html?webmap=abc',
    'https://arcg.is/0OmHjP0',
  ];
  for (const url of urls) assert.equal(getMapEmbedUrl(url), null, String(url));
});
