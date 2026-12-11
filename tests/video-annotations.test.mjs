import assert from 'node:assert/strict';
import test from 'node:test';
import { hasAnnotationsForFile } from '../src/utils/events.ts';

const annotation = {
  uuid: 'annotation',
  start_time: 0,
  end_time: 1,
  annotation: [],
  tags: [],
};
const sets = [
  {
    id: 'annotated',
    collection: 'annotations',
    data: {
      event_id: 'event',
      source_id: 'video-with-annotations',
      set: 'Annotations',
      annotations: [annotation],
    },
  },
  {
    id: 'empty',
    collection: 'annotations',
    data: {
      event_id: 'event',
      source_id: 'video-with-empty-set',
      set: 'Empty',
      annotations: [],
    },
  },
];

test('only nonempty annotation sets for the current video count', () => {
  assert.equal(hasAnnotationsForFile([], 'video-with-annotations'), false);
  assert.equal(hasAnnotationsForFile(sets, 'video-with-annotations'), true);
  assert.equal(hasAnnotationsForFile(sets, 'video-with-empty-set'), false);
  assert.equal(hasAnnotationsForFile(sets, 'video-without-sets'), false);
});
