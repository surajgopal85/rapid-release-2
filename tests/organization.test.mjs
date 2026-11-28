import test from 'node:test';import assert from 'node:assert/strict';
import {parseQuantity,normalizeHidden} from '../lib/organization.ts';
test('manual stock counts accept zero and reject negative, fractional or malformed values',()=>{assert.equal(parseQuantity('0'),0);assert.equal(parseQuantity(' 12 '),12);for(const x of ['','-1','2.5','2x','Infinity','100001'])assert.equal(parseQuantity(x),null);});
test('dashboard settings only keep known unique sections',()=>{assert.deepEqual(normalizeHidden(['review','review','nonsense','weight']),['weight','review']);assert.deepEqual(normalizeHidden(null),[]);});
