import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import { history } from '../src/history.js';
import { currentPrice, priceIntervals } from '../src/pricing.js';

const config = normalizeConfig({ tariff: '1', dac_enabled: true });
const contract = { id: 'c1', inputs: {}, currency: 'MXN', timezone: 'America/Mexico_City' };
const period = { starts_at: '2026-07-01T06:00:00Z', ends_at: '2026-08-01T06:00:00Z' };

// Tariff 1: basic 75 kWh, intermediate 65 (up to 140).
const interval = (starts_at, kwh) => ({ starts_at, kwh, max_power_kw: 1 });

beforeEach(() => history.configure({ file: null }));

test('priceIntervals prices across the tiers of the month', async () => {
  const costs = await priceIntervals(
    {
      contract,
      billing_period: period,
      cumulative_before: { day: 0, month: 70, billing_period: 70 },
      intervals: [interval('2026-07-10T12:00:00Z', 10)],
    },
    config,
  );
  // 5 kWh basic + 5 kWh intermediate
  assert.ok(
    Math.abs(costs[0].cost - (5 * config.price_basic + 5 * config.price_intermediate)) < 1e-6,
  );
  assert.match(costs[0].label, /intermediate/);
});

test('a retry gives the same costs (the history is upserted)', async () => {
  const request = {
    contract,
    billing_period: period,
    cumulative_before: { day: 0, month: 0, billing_period: 0 },
    intervals: [interval('2026-07-10T12:00:00Z', 10), interval('2026-07-10T12:30:00Z', 10)],
  };
  const first = await priceIntervals(request, config);
  const second = await priceIntervals(request, config);
  assert.deepEqual(second, first);
  assert.equal((await history.monthTotals())['2026-07'], 20);
});

test('the month counter restarts when the request crosses a month', async () => {
  const costs = await priceIntervals(
    {
      contract,
      billing_period: period,
      cumulative_before: { day: 0, month: 500, billing_period: 500 },
      intervals: [interval('2026-07-31T12:00:00Z', 1), interval('2026-08-02T12:00:00Z', 1)],
    },
    config,
  );
  assert.equal(costs[0].cost, config.price_excess);
  assert.equal(costs[1].cost, config.price_basic);
});

test('DAC applies when the last 12 months average above the threshold', async () => {
  // Tariff 1 threshold: 250 kWh/month. Seed the history with 12 months of 300.
  const intervals = [];
  for (let m = 1; m <= 12; m += 1) {
    const month = String(m).padStart(2, '0');
    intervals.push(interval(`2025-${month}-15T12:00:00Z`, 300));
  }
  await history.record(intervals);
  const costs = await priceIntervals(
    {
      contract,
      billing_period: period,
      cumulative_before: { day: 0, month: 0, billing_period: 0 },
      intervals: [interval('2026-01-10T12:00:00Z', 10)],
    },
    config,
  );
  assert.equal(costs[0].cost, 10 * config.price_dac);
  assert.match(costs[0].label, /DAC/);

  const off = await priceIntervals(
    {
      contract,
      billing_period: period,
      cumulative_before: { day: 0, month: 0, billing_period: 0 },
      intervals: [interval('2026-01-10T12:00:00Z', 10)],
    },
    { ...config, dac_enabled: false },
  );
  assert.equal(off[0].cost, 10 * config.price_basic);
});

test('the contract inputs override the config tariff and seed the average', async () => {
  const costs = await priceIntervals(
    {
      contract: { ...contract, inputs: { tariff: '1', avg_12m_kwh: 400 } },
      billing_period: period,
      cumulative_before: { day: 0, month: 0, billing_period: 0 },
      intervals: [interval('2026-07-10T12:00:00Z', 1)],
    },
    normalizeConfig({ tariff: '1F' }),
  );
  assert.equal(costs[0].cost, config.price_dac);
});

test('onEnergyPrice and onEnergyCurrent answer through the SDK handlers', async () => {
  const gladys = createFakeGladys();
  gladys.onEnergyPrice((request) => priceIntervals(request, config));
  gladys.onEnergyCurrent((request) => currentPrice(request, config));
  const priced = await gladys.fake.energyPrice({
    contract,
    billing_period: period,
    cumulative_before: { day: 0, month: 0, billing_period: 0 },
    intervals: [interval('2026-07-10T12:00:00Z', 1)],
  });
  assert.equal(priced.success, true);
  assert.equal(priced.data.costs[0].cost, config.price_basic);
  const current = await gladys.fake.energyCurrent({
    contract,
    billing_period: period,
    cumulative: { day: 0, month: 100, billing_period: 100 },
    max_power_kw: 1,
  });
  assert.equal(current.data.price, config.price_intermediate);
});
