import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG, pricesOf } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces strings from a form and rejects bad values', () => {
  const config = normalizeConfig({
    tariff: '1d',
    price_basic: '1.5',
    price_excess: 'abc',
    poll_frequency: '600',
    dac_enabled: false,
  });
  assert.equal(config.tariff, '1D');
  assert.equal(config.price_basic, 1.5);
  assert.equal(config.price_excess, DEFAULT_CONFIG.price_excess);
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.dac_enabled, false);
});

test('an unknown tariff falls back to the default one', () => {
  assert.equal(normalizeConfig({ tariff: 'ZZ' }).tariff, DEFAULT_CONFIG.tariff);
});

test('pricesOf maps the config prices', () => {
  assert.deepEqual(pricesOf(DEFAULT_CONFIG), {
    basic: 1.08,
    intermediate: 1.31,
    excess: 3.84,
    dac: 5.6,
  });
});
