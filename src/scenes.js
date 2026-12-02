// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the manifest key and
// registered by index.js with `gladys.onSceneAction`. Scene TRIGGERS are fired
// by the device (src/devices/cfeTariff.js).
// -----------------------------------------------------------------------------

import { currentStatus } from './devices/cfeTariff.js';

export const SCENE_ACTIONS = {
  // Read the tariff in force: lets a scene decide (e.g. do not run the dryer
  // in the excess tier). A scene action is never a condition: outputs only.
  async get_current_tariff(gladys, { config }) {
    const status = await currentStatus(config);
    return {
      tariff: status.tariff,
      tier: status.tier,
      price: status.price,
      dac: status.dac,
      month_kwh: Math.round(status.monthKwh * 10) / 10,
    };
  },

  // Ask Gladys to recompute the recent costs (after the user changed the
  // prices in the configuration). No scene event is fired from here: that
  // would let a scene loop through the integration.
  async recalculate_costs(gladys) {
    gladys.requestEnergyRecalculation();
    return { requested: true };
  },
};
