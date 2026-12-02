import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  DAC_CHANGED_TRIGGER,
  TIER_CHANGED_TRIGGER,
  cfeTariff,
  currentStatus,
  resetTransitions,
} from '../src/devices/cfeTariff.js';
import { history } from '../src/history.js';
import { normalizeConfig } from '../src/config.js';

const config = normalizeConfig({ tariff: '1' });

beforeEach(() => {
  history.configure({ file: null });
  resetTransitions();
});

test('every feature carries name, min, max, read_only and has_feedback', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  assert.equal(devices.length, DEVICE_BLUEPRINTS.length);
  for (const device of devices) {
    for (const feature of device.features) {
      for (const field of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[field], undefined, `${feature.external_id}: ${field}`);
      }
    }
  }
  // The fake Gladys also validates the publication.
  await gladys.publishDiscoveredDevices(devices);
});

test('findBlueprintByDevice routes by external_id', () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  assert.equal(findBlueprintByDevice(gladys, device), cfeTariff);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('onPoll publishes the price and the tier, and fires nothing the first time', async () => {
  const gladys = createFakeGladys();
  await cfeTariff.onPoll(gladys, config);
  const states = gladys.fake.states.map((s) => s.state ?? s.text);
  assert.deepEqual(states, [config.price_basic, 'basic']);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a tier change fires one tariff_tier_changed event, and a DAC change one dac event', async () => {
  const gladys = createFakeGladys();
  await cfeTariff.onPoll(gladys, config);
  // Tariff 1: 75 + 65 kWh then excess. Consume 200 kWh this month.
  await history.record([{ starts_at: new Date().toISOString(), kwh: 200 }]);
  await cfeTariff.onPoll(gladys, config);
  await cfeTariff.onPoll(gladys, config);
  const keys = gladys.fake.sceneEvents.map((e) => e.key);
  assert.deepEqual(keys, [TIER_CHANGED_TRIGGER]);
  assert.equal(gladys.fake.sceneEvents[0].data.tier, 'excess');
  assert.equal(gladys.fake.sceneEvents[0].data.previous_tier, 'basic');
  assert.ok(!keys.includes(DAC_CHANGED_TRIGGER));
});

test('currentStatus reports DAC from the previous 12 months', async () => {
  const now = new Date('2026-06-15T12:00:00Z');
  const intervals = [];
  for (let m = 0; m < 12; m += 1) {
    const d = new Date(Date.UTC(2025, 5 + m, 10, 12));
    intervals.push({ starts_at: d.toISOString(), kwh: 400 });
  }
  await history.record(intervals);
  const status = await currentStatus(config, now);
  assert.equal(status.dac, true);
  assert.equal(status.tier, 'dac');
  assert.ok(Math.abs(status.averageKwh - 400) < 1e-9);
});

test('the poller skips polls inside the configured interval', async () => {
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  const poll = createPoller();
  assert.equal(await poll(gladys, device, config), true);
  assert.equal(await poll(gladys, device, config), false);
});
