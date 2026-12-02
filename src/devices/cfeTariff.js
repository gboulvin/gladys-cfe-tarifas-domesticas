// -----------------------------------------------------------------------------
// Device type: CFE TARIFF
// A virtual sensor: the price per kWh in force right now and the tier it falls
// in (basic, intermediate, excess or DAC), computed locally from the tariff of
// the config and the consumption history the delegated pricing has seen.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { pricesOf } from '../config.js';
import { history, monthKeyOf } from '../history.js';
import { dacFor } from '../pricing.js';
import { marginal, seasonOf } from '../tariffs.js';

const DEVICE_TYPE = 'cfe-tariff';
const logger = createLogger({ name: DEVICE_TYPE });

// One virtual device per Gladys: the platform id is a fixed, stable name.
const PLATFORM_DEVICE_ID = 'domestic-tariff';

const FEATURE = { PRICE: 'current-price', TIER: 'current-tier' };

export const TIER_CHANGED_TRIGGER = 'tariff_tier_changed';
export const DAC_CHANGED_TRIGGER = 'dac_status_changed';

/** What the tariff is right now, for the device, the widget and the scenes. */
export async function currentStatus(config, now = new Date()) {
  const totals = await history.monthTotals();
  const monthKey = monthKeyOf(now);
  const month = Number(monthKey.slice(5));
  const { average, dac } = dacFor({
    config,
    tariff: config.tariff,
    seed: null,
    totals,
    monthKey,
  });
  const monthKwh = totals[monthKey] ?? 0;
  const { tier, price } = marginal({
    cumulative: monthKwh,
    tariff: config.tariff,
    month,
    dac,
    prices: pricesOf(config),
  });
  return {
    tariff: config.tariff,
    season: seasonOf(config.tariff, month),
    tier,
    price,
    dac,
    monthKwh,
    averageKwh: average,
  };
}

// What the previous refresh saw, to fire one scene event per TRANSITION.
let previous = null;
export const resetTransitions = () => {
  previous = null;
};

export const cfeTariff = {
  key: DEVICE_TYPE,
  sceneTriggers: [TIER_CHANGED_TRIGGER, DAC_CHANGED_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'CFE tariff',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Price per kWh',
          external_id: ids.feature(FEATURE.PRICE),
          category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
          type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
          unit: DEVICE_FEATURE_UNITS.DOLLAR,
          min: 0,
          max: 100,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Tier',
          external_id: ids.feature(FEATURE.TIER),
          category: DEVICE_FEATURE_CATEGORIES.TEXT,
          type: DEVICE_FEATURE_TYPES.TEXT.TEXT,
          min: 0,
          max: 0,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  /**
   * Refresh the two states and fire the scene events when the tier or the DAC
   * status changed since the last refresh (never on the very first one: it
   * is a start-up, not a transition).
   */
  async onPoll(gladys, config) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    const status = await currentStatus(config);
    logger.debug(`Tariff ${status.tariff}: ${status.tier} at ${status.price}`);
    await gladys.publishStates([
      { device_feature_external_id: ids.feature(FEATURE.PRICE), state: status.price },
      { device_feature_external_id: ids.feature(FEATURE.TIER), text: status.tier },
    ]);
    const before = previous;
    previous = status;
    if (!before) return;
    if (before.tier !== status.tier) {
      await gladys.publishSceneEvent(TIER_CHANGED_TRIGGER, {
        device: ids.device,
        tier: status.tier,
        previous_tier: before.tier,
        price: status.price,
        tariff: status.tariff,
        season: status.season,
      });
    }
    if (before.dac !== status.dac) {
      await gladys.publishSceneEvent(DAC_CHANGED_TRIGGER, {
        device: ids.device,
        active: status.dac,
        average_kwh: status.averageKwh === null ? null : Math.round(status.averageKwh),
      });
    }
  },
};
