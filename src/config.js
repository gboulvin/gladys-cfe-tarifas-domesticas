// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest and delivered by the SDK (`getConfig`, `onConfigUpdated`).
// -----------------------------------------------------------------------------

import { normalizeTariff } from './tariffs.js';

// Defaults: they MUST stay consistent with the `default` values of the
// manifest `config_schema`. Prices are MXN per kWh, indicative: CFE updates
// them every month, the user adjusts them.
export const DEFAULT_CONFIG = {
  tariff: '1C',
  price_basic: 1.08,
  price_intermediate: 1.31,
  price_excess: 3.84,
  price_dac: 5.6,
  dac_enabled: true,
  // Seconds between two refreshes of the tariff device (Gladys polls at most
  // once a minute: slower intervals skip polls, see createPoller).
  poll_frequency: 900,
};

const price = (value, fallback) => {
  const number = Number(value ?? fallback);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
};

/**
 * Merge the user config with the defaults and force the types (a form can send
 * numbers as strings).
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    tariff: normalizeTariff(raw.tariff ?? DEFAULT_CONFIG.tariff),
    price_basic: price(raw.price_basic, DEFAULT_CONFIG.price_basic),
    price_intermediate: price(raw.price_intermediate, DEFAULT_CONFIG.price_intermediate),
    price_excess: price(raw.price_excess, DEFAULT_CONFIG.price_excess),
    price_dac: price(raw.price_dac, DEFAULT_CONFIG.price_dac),
    dac_enabled: raw.dac_enabled !== false,
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}

/** The prices of the config, in the shape the tariff maths expects. */
export const pricesOf = (config) => ({
  basic: config.price_basic,
  intermediate: config.price_intermediate,
  excess: config.price_excess,
  dac: config.price_dac,
});
