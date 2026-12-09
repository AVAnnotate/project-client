import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = mkdtempSync(join(tmpdir(), 'avannotate-audio-test-'));

function writeJson(path, data) {
  const destination = join(fixture, 'src/content', path);
  mkdirSync(dirname(destination), { recursive: true });
  writeFileSync(destination, JSON.stringify(data));
}

function audioSections(html) {
  return html.split(/(?=<div class="av-file(?: pt-4)?")/).slice(1).map((section) => ({
    file: section.match(/data-file-id="([^"]+)"/)?.[1],
    hasBar: section.includes('placeholder="Search"'),
    hasPlayer: section.includes('mediaContainer'),
    topPadding: section.startsWith('<div class="av-file pt-4"'),
    annotationPadding: /class="overflow-y-visible w-full sticky top-\[300px\] py-2"/.test(section),
    hasPopulator: section.includes('AnnotationNanostorePopulator.'),
    emptyCitation: section.includes('<p class="py-3 mb-3"></p>'),
  }));
}

test('audio annotation controls follow the current file on event and embedded pages', () => {
  try {
    cpSync(join(root, 'src'), join(fixture, 'src'), {
      recursive: true,
      filter: (path) =>
        !path.startsWith(join(root, 'src/content/')) ||
        path === join(root, 'src/content/config.ts'),
    });
    for (const name of ['astro.config.mjs', 'dynamic-astro-config.js', 'package.json', 'tsconfig.json', 'tailwind.config.mjs', 'public']) {
      cpSync(join(root, name), join(fixture, name), { recursive: true });
    }
    symlinkSync(join(root, 'node_modules'), join(fixture, 'node_modules'), 'dir');

    writeJson('project/project.json', {
      project: {
        github_org: 'example', title: 'Test', language: 'en', slug: 'test',
        creator: 'Test', authors: 'Test', media_player: 'avannotate',
        auto_populate_home_page: false, additional_users: [],
        tags: { tagGroups: [], tags: [] }, created_at: '', updated_at: '',
      },
      publish: { publish_pages_app: false, publish_sha: '', publish_iso_date: '' },
      users: [],
    });
    writeJson('events/audio.json', {
      audiovisual_files: Object.fromEntries(
        ['annotated', 'empty', 'none'].map((id) => [
          id, { label: id, file_type: 'Audio', file_url: '/audio.mp3', duration: 30 },
        ])
      ),
      av_file_order: ['annotated', 'empty', 'none'],
      auto_generate_web_page: true, created_at: '', created_by: '',
      updated_at: '', updated_by: '', item_type: 'Audio', label: 'Audio',
    });
    writeJson('events/cited.json', {
      audiovisual_files: {
        cited: { label: 'Cited', file_type: 'Audio', file_url: '/audio.mp3', duration: 30 },
      },
      av_file_order: ['cited'],
      auto_generate_web_page: true, created_at: '', created_by: '',
      updated_at: '', updated_by: '', item_type: 'Audio', label: 'Cited',
      citation: 'Source citation',
    });
    writeJson('annotations/annotated.json', {
      event_id: 'audio', source_id: 'annotated', set: 'Annotations',
      annotations: [{ uuid: 'ann', start_time: 0, end_time: 1, annotation: [], tags: [] }],
    });
    writeJson('annotations/empty.json', {
      event_id: 'audio', source_id: 'empty', set: 'Empty', annotations: [],
    });
    const page = (title, slug, autogenerate, content = []) => ({
      content, created_at: '', created_by: '', title, updated_at: '', updated_by: '',
      slug, autogenerate,
    });
    writeJson('pages/order.json', ['event', 'embedded', 'comparison', 'excluded', 'comparison-excluded', 'cited']);
    writeJson('pages/event.json', page('Audio event', 'audio', {
      enabled: true, type: 'event', type_id: 'audio',
    }));
    const embeddedPage = (type, extra) => page(type, type, {
      enabled: false, type: 'page', type_id: null,
    }, [{ type, ...extra, children: [{ text: '' }] }]);
    writeJson('pages/embedded.json', embeddedPage('event', {
      uuid: 'audio', includes: ['media', 'annotations', 'label'],
    }));
    writeJson('pages/comparison.json', embeddedPage('event-comparison', {
      event1: { uuid: 'audio' }, event2: { uuid: 'audio' },
      includes: ['media', 'annotations', 'label'],
    }));
    writeJson('pages/excluded.json', page('Excluded', 'excluded', {
      enabled: false, type: 'page', type_id: null,
    }, [{ type: 'event', uuid: 'audio', includes: ['media', 'label'], children: [{ text: '' }] }]));
    writeJson('pages/comparison-excluded.json', page('Comparison excluded', 'comparison-excluded', {
      enabled: false, type: 'page', type_id: null,
    }, [{
      type: 'event-comparison', event1: { uuid: 'audio' }, event2: { uuid: 'audio' },
      includes: ['media', 'label'], children: [{ text: '' }],
    }]));
    writeJson('pages/cited.json', page('Cited', 'cited', {
      enabled: false, type: 'page', type_id: null,
    }, [{ type: 'event', uuid: 'cited', includes: ['media', 'label'], children: [{ text: '' }] }]));

    execFileSync(process.execPath, [join(root, 'node_modules/astro/astro.js'), 'build'], {
      cwd: fixture, stdio: 'pipe', timeout: 120000,
    });
    const sections = (path) => audioSections(readFileSync(join(fixture, 'dist', path, 'index.html'), 'utf8'));
    const expected = [
      { file: 'annotated', hasBar: true, hasPlayer: true, topPadding: false, annotationPadding: true, hasPopulator: true, emptyCitation: true },
      { file: 'empty', hasBar: false, hasPlayer: true, topPadding: false, annotationPadding: true, hasPopulator: true, emptyCitation: true },
      { file: 'none', hasBar: false, hasPlayer: true, topPadding: false, annotationPadding: true, hasPopulator: true, emptyCitation: true },
    ];
    assert.deepEqual(sections('events/audio'), expected);
    const embedded = expected.map((item) => ({
      ...item, topPadding: true, annotationPadding: item.file === 'annotated', emptyCitation: false,
    }));
    assert.deepEqual(sections('pages/event'), embedded);
    assert.deepEqual(sections('pages/event-comparison'), [...embedded, ...embedded]);
    const excluded = embedded.map((item) => ({
      ...item, hasBar: false, annotationPadding: false, hasPopulator: false,
    }));
    assert.deepEqual(sections('pages/excluded'), excluded);
    assert.deepEqual(sections('pages/comparison-excluded'), [...excluded, ...excluded]);
    assert.match(readFileSync(join(fixture, 'dist/pages/cited/index.html'), 'utf8'), /<p class="py-3 mb-3">Source citation<\/p>/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});
