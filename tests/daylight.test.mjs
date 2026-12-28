import test from 'node:test';
import assert from 'node:assert/strict';
import { daylight } from '../lib/daylight.ts';

test('landscape follows local clock including midnight', () => {
  for (const [hour,name] of [[0,'Night'],[4,'Night'],[5,'Morning'],[10,'Morning'],[11,'Afternoon'],[16,'Afternoon'],[17,'Evening'],[20,'Evening'],[21,'Night'],[23,'Night']]) {
    assert.equal(daylight(hour).name,name);
  }
});
