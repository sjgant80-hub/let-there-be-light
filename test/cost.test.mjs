import { test } from 'node:test';
import assert from 'node:assert/strict';
import K, { annual } from '../src/cost.mjs';

const base = { seats: 100, seatFee: 20, cloudUnits: 500, cloudPrice: 4, seatShare: 0.5, cloudShare: 0.5, hardware: 12000, years: 4, hours: 10, hourRate: 50 };
// per month: seats 2000, cloud 2000, spend 4000; moved 1000 + 1000 = 2000; fixed = 500 + 12000/48 = 750

test('annual: what they pay now, what they would pay with the share moved, and the difference', () => {
  const r = annual(base);
  assert.equal(r.nowYear, 48000); assert.equal(r.withYear, 48000 - 24000 + 9000); assert.equal(r.savingYear, 15000);
  assert.equal(r.savingShare, 1250 / 4000); assert.equal(r.shareNeeded, 750 / 4000);
  assert.equal(r.paybackMonths, 12000 / (2000 - 500));
  assert.equal(K.annual, annual);
});

test('annual: each input moves the answer the way it should', () => {
  assert.equal(annual({ ...base, seats: 200 }).nowYear, 72000);
  assert.equal(annual({ ...base, seatFee: 30 }).nowYear, 60000);
  assert.equal(annual({ ...base, cloudUnits: 1000 }).nowYear, 72000);
  assert.equal(annual({ ...base, cloudPrice: 8 }).nowYear, 72000);
  assert.equal(annual({ ...base, seatShare: 1 }).savingYear, (2000 + 1000 - 750) * 12);
  assert.equal(annual({ ...base, cloudShare: 1 }).savingYear, (1000 + 2000 - 750) * 12);
  assert.equal(annual({ ...base, seatShare: 0, cloudShare: 0 }).savingYear, -9000);
  assert.equal(annual({ ...base, hardware: 0 }).savingYear, (2000 - 500) * 12);
  assert.equal(annual({ ...base, hours: 0 }).savingYear, (2000 - 250) * 12);
  assert.equal(annual({ ...base, hourRate: 0 }).savingYear, (2000 - 250) * 12);
  assert.equal(annual({ ...base, years: 8 }).savingYear, (2000 - 500 - 125) * 12);
  assert.equal(annual({ ...base, years: 0 }).savingYear, (2000 - 500 - 1000) * 12, 'at least one year of use');
  assert.equal(annual({ ...base, years: 1 }).savingYear, (2000 - 500 - 1000) * 12);
  assert.equal(annual({ ...base, seatShare: 2, cloudShare: 3 }).savingYear, (4000 - 750) * 12, 'a share is at most all of it');
  assert.equal(annual({ ...base, seatShare: -1, cloudShare: 0 }).savingYear, -9000);
});

test('annual: it can cost more, and then says so; payback and break-even say when they cannot be worked out', () => {
  const dear = annual({ ...base, seatShare: 0.1, cloudShare: 0.1 });
  assert.equal(dear.savingYear, (400 - 750) * 12); assert.ok(dear.savingYear < 0); assert.ok(dear.savingShare < 0);
  assert.equal(dear.withYear, dear.nowYear - dear.savingYear);
  assert.equal(dear.paybackMonths, null, 'no payback when the saved spend does not cover the running cost');
  assert.equal(annual({ ...base, hardware: 0 }).paybackMonths, null, 'nothing to pay back');
  assert.equal(annual({ seats: 0, seatFee: 0, cloudUnits: 10, cloudPrice: 1, cloudShare: 1, hardware: 100, hours: 1, hourRate: 10 }).paybackMonths, null, 'saved spend that only just covers the running cost never repays the machines');
  assert.equal(annual({ seats: 0, seatFee: 0, cloudUnits: 10, cloudPrice: 1, cloudShare: 1, hardware: 100, hours: 1, hourRate: 9 }).paybackMonths, 100);
  assert.equal(annual({ ...base, seats: 0, cloudUnits: 0 }).shareNeeded, null);
  assert.equal(annual({ ...base, seats: 0, cloudUnits: 0 }).savingShare, 0);
  assert.equal(annual({ ...base, seats: 0, cloudUnits: 0 }).nowYear, 0);
});

test('annual: nothing odd throws or turns to NaN', () => {
  for (const bad of [null, undefined, 7, 'x', [], {}, { seats: NaN, seatFee: 'a', hardware: Infinity }]) {
    const r = annual(bad);
    assert.doesNotThrow(() => annual(bad));
    assert.equal(r.nowYear, 0); assert.equal(r.savingShare, 0); assert.equal(r.shareNeeded, null); assert.equal(r.paybackMonths, null);
  }
  assert.equal(annual({ ...base, seats: -5 }).nowYear, 24000);
  assert.equal(annual({ ...base, hardware: Infinity }).savingYear, annual({ ...base, hardware: 0 }).savingYear);
});
