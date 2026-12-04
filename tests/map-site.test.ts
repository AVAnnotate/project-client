import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

test('builds maps and legacy blocks on custom pages', () => {
  const site = mkdtempSync(join(tmpdir(), 'avannotate-map-test-'));
  try {
    for (const path of ['src', 'src-aviary', 'public', 'astro.config.mjs', 'dynamic-astro-config.js', 'tsconfig.json', 'tailwind.config.mjs', 'package.json']) {
      cpSync(join(root, path), join(site, path), {
        recursive: true,
        filter: (source) =>
          !source.startsWith(join(root, 'src/content') + '/') ||
          source === join(root, 'src/content/config.ts'),
      });
    }
    cpSync(join(root, 'tests/fixtures/map-site'), join(site, 'src/content'), { recursive: true });
    symlinkSync(join(root, 'node_modules'), join(site, 'node_modules'), 'dir');
    execFileSync('npm', ['run', 'build'], { cwd: site, stdio: 'pipe' });

    const maps = readFileSync(join(site, 'dist/pages/maps/index.html'), 'utf8');
    const frames = [...maps.matchAll(/<iframe\b[^>]*><\/iframe>/g)].map((match) => match[0]);
    assert.equal(frames.length, 5);
    assert.match(frames[0], /title="Project area"/);
    assert.match(frames[0], /loading="lazy"/);
    assert.match(frames[0], /src="https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?bbox=-1%2C50%2C0%2C51&#38;layer=mapnik#map=8\/50\/0"/);
    assert.match(frames[1], /title="Column map"/);
    assert.match(maps, /className="slate-column"[^>]*>[\s\S]*?<iframe[^>]*title="Column map"/);
    assert.match(frames[1], /datalayers=42#6\/1\/2&#38;copy;/);
    assert.match(frames[2], /title="https:\/\/example\.com\/\?a=1&#38;b=&#34;quoted&#34;"/);
    assert.match(frames[3], /title="Map"/);
    assert.match(frames[4], /title="Map"/);
    assert.equal((maps.match(/class="map-embed bg-gray-100 p-4"/g) || []).length, 5);
    assert.equal((maps.match(/class="bg-white p-4 mb-6"/g) || []).length, 3);
    assert.equal((maps.match(/class="mb-6"/g) || []).length, 2);
    assert.match(maps, /class="bg-white p-4 mb-6"[^>]*>\s*<h2[^>]*>Project area<\/h2>\s*<\/div>\s*<div class="mb-6"[^>]*>[\s\S]*?<strong[^>]*>places &lt;safely&gt;<\/strong>[\s\S]*?<iframe[^>]*title="Project area"/);
    assert.match(maps, /class="map-embed bg-gray-100 p-4"[^>]*>[\s\S]*?<h2[^>]*>Project area<\/h2>[\s\S]*?<strong[^>]*>places &lt;safely&gt;<\/strong>[\s\S]*?<iframe[^>]*title="Project area"[\s\S]*?Open map in a new tab/);
    assert.match(maps, /<h2[^>]*>Project area<\/h2>[\s\S]*?Explore [\s\S]*?<strong[^>]*>places &lt;safely&gt;<\/strong>[\s\S]*?<iframe[^>]*title="Project area"/);
    assert.match(maps, /<h2[^>]*>Column map<\/h2>[\s\S]*?<iframe[^>]*title="Column map"/);
    assert.match(maps, /<em[^>]*>Description only<\/em>[\s\S]*?<iframe[^>]*title="Map"/);
    assert.equal((maps.match(/class="rte-container"/g) || []).length, 2);
    const links = [...maps.matchAll(/<a\b[^>]*>[\s]*Open map in a new tab[\s]*<\/a>/g)].map((match) => match[0]);
    assert.equal(links.length, 5);
    assert.match(links[0], /href="https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?bbox=-1%2C50%2C0%2C51&#38;layer=mapnik#map=8\/50\/0"/);
    assert.match(links[1], /href="https:\/\/umap\.openstreetmap\.fr\/en\/map\/example_123\?scaleControl=false&#38;datalayers=42#6\/1\/2&#38;copy;"/);
    for (const link of links) {
      assert.match(link, /target="_blank"/);
      assert.match(link, /rel="noopener noreferrer"/);
    }
    assert.equal((maps.match(/Map unavailable/g) || []).length, 4);
    assert.match(maps, /Content after maps/);
    assert.match(maps, /Other column/);

    const legacy = readFileSync(join(site, 'dist/pages/legacy/index.html'), 'utf8');
    assert.match(legacy, /Legacy paragraph/);
    assert.match(legacy, /<img[^>]*src="https:\/\/example\.com\/image\.jpg"[^>]*alt="Caption: Legacy image"/);
    assert.match(legacy, /<figcaption[^>]*>Legacy image<\/figcaption>/);
    assert.doesNotMatch(legacy, /Map unavailable|<iframe/);

    const css = readdirSync(join(site, 'dist/_astro'))
      .filter((name) => name.endsWith('.css'))
      .map((name) => readFileSync(join(site, 'dist/_astro', name), 'utf8'))
      .join('\n') + maps;
    assert.match(css, /aspect-ratio:\s*4\s*\/\s*3/);
    assert.match(css, /max-width:\s*100%/);
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});
