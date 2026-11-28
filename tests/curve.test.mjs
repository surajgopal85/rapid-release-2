// Node 22.18+: node --experimental-strip-types --test tests/curve.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { referenceSeries, supportedModel } from '../lib/curve.ts';

test('only supported weekly branded injection combinations produce a curve', () => {
  for (const [medication, brand, form, expected] of [
    ['Semaglutide','Ozempic','Weekly shot','semaglutide'],
    ['Semaglutide','Wegovy','Weekly shot','semaglutide'],
    ['Tirzepatide','Mounjaro','Weekly shot','tirzepatide'],
    ['Tirzepatide','Zepbound','Weekly shot','tirzepatide'],
    ['Semaglutide','Wegovy','Daily pill',null],
    ['Semaglutide','Compounded','Compounded vial',null],
    ['Other','Ozempic','Weekly shot',null],
    ['Tirzepatide','Ozempic','Weekly shot',null],
    ['Tirzepatide','Telehealth','Weekly shot',null],
  ]) assert.equal(supportedModel({medication, brand, form}), expected);
});

for (const [model, peakHour] of [['semaglutide',51],['tirzepatide',25]]) {
  test(model + ' fixed reference shape', () => {
    const points = referenceSeries(model);
    assert.equal(points.length,169);
    assert.ok(points.every(p => Number.isFinite(p.relative) && p.relative >= 0 && p.relative <= 1));
    const peak = points.reduce((a,b) => a.relative > b.relative ? a : b);
    assert.equal(peak.hour,peakHour);
    assert.ok(Math.abs(points[0].relative - points[168].relative) < .001);
  });
}
