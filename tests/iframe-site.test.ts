import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));

test('builds iframe embeds and legacy blocks on custom pages', () => {
  const site = mkdtempSync(join(tmpdir(), 'avannotate-iframe-test-'));
  try {
    for (const path of ['src', 'src-aviary', 'public', 'astro.config.mjs', 'dynamic-astro-config.js', 'tsconfig.json', 'tailwind.config.mjs', 'package.json']) {
      cpSync(join(root, path), join(site, path), {
        recursive: true,
        filter: (source) =>
          !source.startsWith(join(root, 'src/content') + '/') ||
          source === join(root, 'src/content/config.ts'),
      });
    }
    cpSync(join(root, 'tests/fixtures/iframe-site'), join(site, 'src/content'), { recursive: true });
    symlinkSync(join(root, 'node_modules'), join(site, 'node_modules'), 'dir');
    execFileSync('npm', ['run', 'build'], { cwd: site, stdio: 'pipe' });

    const page = readFileSync(join(site, 'dist/pages/embeds/index.html'), 'utf8');
    const frames = [...page.matchAll(/<iframe\b[^>]*><\/iframe>/g)].map((match) => match[0]);
    assert.equal(frames.length, 5);
    assert.match(frames[0], /title="Map frame"/);
    assert.match(frames[0], /loading="lazy"/);
    assert.match(frames[0], /src="https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?bbox=-1%2C50%2C0%2C51&#38;layer=mapnik#map=8\/50\/0"/);
    assert.match(frames[0], /height:\s*400px/);
    assert.match(frames[0], /\ballowfullscreen\b/);
    assert.match(frames[1], /title="Video frame"/);
    assert.match(page, /className="slate-column"[^>]*>[\s\S]*?<iframe[^>]*title="Video frame"/);
    assert.match(frames[1], /second=2#part&#38;copy;/);
    assert.match(frames[1], /height:\s*auto/);
    assert.match(frames[1], /aspect-ratio:\s*16\s*\/\s*9/);
    assert.doesNotMatch(frames[1], /\ballowfullscreen\b/);
    assert.match(frames[2], /title="https:\/\/example\.com\/\?a=1&#38;b=&#34;quoted&#34;"/);
    assert.match(frames[2], /height:\s*150px/);
    assert.match(frames[2], /aspect-ratio:\s*4\s*\/\s*3/);
    assert.match(frames[3], /title="Embedded content"/);
    assert.match(frames[3], /height:\s*500px/);
    assert.match(frames[4], /height:\s*500px/);
    assert.doesNotMatch(frames[4], /allowfullscreen|color:\s*red/);
    assert.equal((page.match(/class="iframe-embed bg-gray-100 p-4"/g) || []).length, 5);
    assert.equal((page.match(/class="bg-white p-4 mb-6"/g) || []).length, 3);
    assert.equal((page.match(/class="mb-6"/g) || []).length, 2);
    assert.match(page, /<h2[^>]*>Project area<\/h2>[\s\S]*?Explore [\s\S]*?<strong[^>]*>places &lt;safely&gt;<\/strong>[\s\S]*?<iframe[^>]*title="Map frame"/);
    assert.match(page, /<h2[^>]*>Column video<\/h2>[\s\S]*?<iframe[^>]*title="Video frame"/);
    assert.match(page, /<em[^>]*>Description only<\/em>[\s\S]*?<iframe[^>]*title="Embedded content"/);
    assert.match(page, /<a[^>]*href="https:\/\/example\.com\/details"[^>]*> details<\/a>/);
    const links = [...page.matchAll(/<a\b[^>]*>[\s]*Open embedded content in a new tab[\s]*<\/a>/g)].map((match) => match[0]);
    assert.equal(links.length, 5);
    assert.match(links[0], /href="https:\/\/www\.openstreetmap\.org\/export\/embed\.html\?bbox=-1%2C50%2C0%2C51&#38;layer=mapnik#map=8\/50\/0"/);
    assert.match(links[1], /href="https:\/\/example\.com\/video\?first=1&#38;second=2#part&#38;copy;"/);
    for (const link of links) {
      assert.match(link, /target="_blank"/);
      assert.match(link, /rel="noopener noreferrer"/);
    }
    assert.equal((page.match(/Embedded content unavailable/g) || []).length, 3);
    assert.match(page, /Content after embeds/);
    assert.match(page, /Other column/);

    const legacy = readFileSync(join(site, 'dist/pages/legacy/index.html'), 'utf8');
    assert.match(legacy, /Legacy paragraph/);
    assert.match(legacy, /<img[^>]*src="https:\/\/example\.com\/image\.jpg"[^>]*alt="Caption: Legacy image"/);
    assert.match(legacy, /<figcaption[^>]*>Legacy image<\/figcaption>/);
    assert.doesNotMatch(legacy, /Embedded content unavailable|<iframe/);

    const css = readdirSync(join(site, 'dist/_astro'))
      .filter((name) => name.endsWith('.css'))
      .map((name) => readFileSync(join(site, 'dist/_astro', name), 'utf8'))
      .join('\n') + page;
    assert.match(css, /max-width:\s*100%/);
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
});
