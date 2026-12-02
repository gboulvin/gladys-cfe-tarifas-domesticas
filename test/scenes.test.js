import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { CFE_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { SCENE_TRIGGER_KEYS } from '../src/devices/index.js';
import { history } from '../src/history.js';
import { normalizeConfig } from '../src/config.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ tariff: '1' });

beforeEach(() => history.configure({ file: null }));

test('get_current_tariff returns the declared outputs', async () => {
  const gladys = createFakeGladys();
  gladys.onSceneAction('get_current_tariff', (fields) =>
    SCENE_ACTIONS.get_current_tariff(gladys, { fields, config }),
  );
  const ack = await gladys.fake.sceneAction('get_current_tariff', {});
  assert.equal(ack.success, true);
  const declared = manifest.scene_actions
    .find((a) => a.key === 'get_current_tariff')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(ack.data.outputs).sort(), [...declared].sort());
  assert.equal(ack.data.outputs.tier, 'basic');
});

test('recalculate_costs nudges the core', async () => {
  const gladys = createFakeGladys();
  gladys.onSceneAction('recalculate_costs', () => SCENE_ACTIONS.recalculate_costs(gladys, {}));
  const ack = await gladys.fake.sceneAction('recalculate_costs', {});
  assert.equal(ack.data.outputs.requested, true);
  assert.equal(gladys.fake.energyRecalculations, 1);
});

test('trigger variables match what the device sends', () => {
  assert.deepEqual(SCENE_TRIGGER_KEYS.sort(), ['dac_status_changed', 'tariff_tier_changed']);
});

test('the widget content is rendered exactly as sent, in every language', async () => {
  const gladys = createFakeGladys();
  for (const language of ['en', 'fr', 'de', 'es']) {
    const content = await WIDGETS[CFE_STATUS_WIDGET].get(gladys, { config, language });
    assert.deepEqual(validateWidgetContent(content), []);
  }
});

test('the widget recalculate button and refreshWidgets work', async () => {
  const gladys = createFakeGladys();
  const message = await WIDGETS[CFE_STATUS_WIDGET].action(gladys, { actionKey: 'recalculate' });
  assert.ok(message.en && message.fr && message.de && message.es);
  await assert.rejects(WIDGETS[CFE_STATUS_WIDGET].action(gladys, { actionKey: 'nope' }));
  refreshWidgets(gladys);
});
