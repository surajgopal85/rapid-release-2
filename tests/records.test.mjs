import test from 'node:test';
import assert from 'node:assert/strict';
import { localDateTime, parseLocalDateTime, assertIdentity, csvRows } from '../lib/records.ts';
test('local date round-trip and validation', () => {
  const iso = new Date(2025, 0, 15, 12, 30).toISOString();
  assert.equal(parseLocalDateTime(localDateTime(iso)),iso);
  for (const invalid of ['2025-02-30 10:00','2025-01-01 24:00','2025-13-01 10:00','not a date','2099-01-01 00:00']) {
    assert.equal(parseLocalDateTime(invalid),null);
  }
});
test('legacy identity remains unknown or is fully specified', () => {
  assert.doesNotThrow(() => assertIdentity({medication:null,form:null,brand:null}));
  assert.throws(() => assertIdentity({medication:'Semaglutide',form:null,brand:'Ozempic'}));
});
test('CSV quotes fields and neutralizes formula text', () => {
  assert.equal(csvRows([['a,b','a"b',null,12,'=1+1']]),'"a,b","a""b","","12","\'=1+1"\r\n');
});
