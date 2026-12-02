import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TIER,
  isDac,
  limitsOf,
  previousMonthKeys,
  priceEnergy,
  marginal,
  rollingAverage,
  seasonOf,
} from '../src/tariffs.js';

const prices = { basic: 1, intermediate: 2, excess: 4, dac: 6 };
const base = { tariff: '1C', month: 7, dac: false, prices };

test('seasons follow the tariff', () => {
  assert.equal(seasonOf('1', 7), 'all-year');
  assert.equal(seasonOf('1C', 7), 'summer');
  assert.equal(seasonOf('1C', 12), 'off-season');
  assert.deepEqual(limitsOf('1C', 7), [150, 150]);
  assert.deepEqual(limitsOf('1C', 12), [125, 125]);
});

test('energy inside one tier is priced at that tier', () => {
  const r = priceEnergy({ ...base, kwh: 10, cumulative: 0 });
  assert.equal(r.cost, 10);
  assert.equal(r.tier, TIER.BASIC);
});

test('energy straddling a boundary is split across the tiers', () => {
  // 1C summer: basic 150, intermediate up to 300. 20 kWh from 140 -> 10 + 10.
  const r = priceEnergy({ ...base, kwh: 20, cumulative: 140 });
  assert.equal(r.cost, 10 * 1 + 10 * 2);
  assert.equal(r.tier, TIER.INTERMEDIATE);
  const far = priceEnergy({ ...base, kwh: 20, cumulative: 290 });
  assert.equal(far.cost, 10 * 2 + 10 * 4);
  assert.equal(far.tier, TIER.EXCESS);
});

test('DAC bills everything at the flat DAC price', () => {
  const r = priceEnergy({ ...base, dac: true, kwh: 10, cumulative: 0 });
  assert.equal(r.cost, 60);
  assert.equal(r.tier, TIER.DAC);
});

test('marginal gives the tier of the next kWh', () => {
  assert.equal(marginal({ ...base, cumulative: 0 }).tier, TIER.BASIC);
  assert.equal(marginal({ ...base, cumulative: 150 }).tier, TIER.INTERMEDIATE);
  assert.equal(marginal({ ...base, cumulative: 300 }).price, 4);
  assert.equal(marginal({ ...base, dac: true, cumulative: 0 }).price, 6);
});

test('previousMonthKeys crosses the year boundary', () => {
  const keys = previousMonthKeys('2026-02');
  assert.equal(keys.length, 12);
  assert.equal(keys[0], '2025-02');
  assert.equal(keys[11], '2026-01');
});

test('rollingAverage needs 12 months, or a seed, or at least 3 months', () => {
  const totals = {};
  assert.equal(rollingAverage(totals, '2026-06'), null);
  assert.equal(rollingAverage(totals, '2026-06', 400), 400);
  for (const key of previousMonthKeys('2026-06').slice(-3)) totals[key] = 300;
  assert.equal(rollingAverage(totals, '2026-06'), 300);
  assert.equal(rollingAverage(totals, '2026-06', 500), 500, 'the seed wins before 12 months');
  for (const key of previousMonthKeys('2026-06')) totals[key] = 200;
  assert.equal(rollingAverage(totals, '2026-06', 500), 200, '12 months win over the seed');
  // The month being priced never counts.
  totals['2026-06'] = 9999;
  assert.equal(rollingAverage(totals, '2026-06'), 200);
});

test('isDac compares with the tariff threshold', () => {
  assert.equal(isDac('1C', 851), true);
  assert.equal(isDac('1C', 850), false);
  assert.equal(isDac('1C', null), false);
});
