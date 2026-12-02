// -----------------------------------------------------------------------------
// CFE domestic tariffs: pure functions, no I/O.
//
// CFE bills domestic electricity in three tiers per month (basic, intermediate,
// excess) whose size depends on the tariff (1, 1A ... 1F: the climate region of
// the home) and on the season (summer months have larger low tiers in the hot
// regions). A home whose average monthly consumption over the last 12 months
// exceeds the tariff's threshold is moved to the DAC tariff (high consumption),
// billed at one higher flat price.
//
// The limits below are INDICATIVE and the prices are user-editable (CFE
// updates them every month): see docs. They live here so that the maths stays
// testable without Gladys.
// -----------------------------------------------------------------------------

export const TIMEZONE = 'America/Mexico_City';
export const CURRENCY = 'MXN';

export const TIER = { BASIC: 'basic', INTERMEDIATE: 'intermediate', EXCESS: 'excess', DAC: 'dac' };
export const SEASON = { SUMMER: 'summer', OFF: 'off-season', ALL: 'all-year' };

// `limits`: [basic, intermediate] kWh per month, in summer / out of summer.
// `summer`: first and last month (1-12) of the summer season, null = none.
// `dac`: average monthly kWh over 12 months above which DAC applies.
export const TARIFFS = {
  1: { summer: null, limits: { summer: [75, 65], off: [75, 65] }, dac: 250 },
  '1A': { summer: [4, 9], limits: { summer: [100, 50], off: [100, 50] }, dac: 300 },
  '1B': { summer: [4, 9], limits: { summer: [125, 100], off: [125, 100] }, dac: 400 },
  '1C': { summer: [5, 10], limits: { summer: [150, 150], off: [125, 125] }, dac: 850 },
  '1D': { summer: [5, 10], limits: { summer: [175, 225], off: [150, 150] }, dac: 1000 },
  '1E': { summer: [4, 9], limits: { summer: [300, 900], off: [175, 100] }, dac: 2000 },
  '1F': { summer: [5, 10], limits: { summer: [300, 1100], off: [175, 100] }, dac: 2500 },
};

export const TARIFF_KEYS = Object.keys(TARIFFS);

export function normalizeTariff(key) {
  const tariff = String(key ?? '').toUpperCase();
  return TARIFFS[tariff] ? tariff : '1C';
}

/** Season of a month (1-12) for a tariff. */
export function seasonOf(tariffKey, month) {
  const { summer } = TARIFFS[normalizeTariff(tariffKey)];
  if (!summer) return SEASON.ALL;
  return month >= summer[0] && month <= summer[1] ? SEASON.SUMMER : SEASON.OFF;
}

/** [basic, intermediate] limits in kWh for a tariff and a month. */
export function limitsOf(tariffKey, month) {
  const { limits } = TARIFFS[normalizeTariff(tariffKey)];
  return seasonOf(tariffKey, month) === SEASON.SUMMER ? limits.summer : limits.off;
}

/** The 12 month keys ("YYYY-MM") preceding `monthKey`, oldest first. */
export function previousMonthKeys(monthKey, count = 12) {
  const [year, month] = monthKey.split('-').map(Number);
  const keys = [];
  for (let i = count; i >= 1; i -= 1) {
    const index = year * 12 + (month - 1) - i;
    keys.push(`${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`);
  }
  return keys;
}

/**
 * Average monthly kWh used to decide the DAC switch for the month `monthKey`.
 * Only COMPLETE earlier months count, so the answer for a given month never
 * changes while it runs (delegated pricing must give the same answer to a
 * retry). `seed` is the average the user read on their bill: it stands in
 * until 12 months of history exist. `null` when nothing is known.
 */
export function rollingAverage(monthTotals, monthKey, seed = null) {
  const known = previousMonthKeys(monthKey)
    .filter((key) => monthTotals[key] !== undefined)
    .map((key) => monthTotals[key]);
  if (known.length === 12 || (known.length >= 3 && !(seed > 0))) {
    return known.reduce((sum, kwh) => sum + kwh, 0) / known.length;
  }
  return seed > 0 ? seed : null;
}

export function isDac(tariffKey, average) {
  return average !== null && average > TARIFFS[normalizeTariff(tariffKey)].dac;
}

/**
 * Price `kwh` consumed while the month already holds `cumulative` kWh.
 * Splits the energy across the tier boundaries.
 * @returns {{ cost: number, tier: string, price: number }} `tier` and `price`
 *   are those of the last kWh of the interval.
 */
export function priceEnergy({ kwh, cumulative, tariff, month, dac, prices }) {
  if (dac) {
    return { cost: kwh * prices.dac, tier: TIER.DAC, price: prices.dac };
  }
  const [basic, intermediate] = limitsOf(tariff, month);
  const bounds = [
    [basic, TIER.BASIC, prices.basic],
    [basic + intermediate, TIER.INTERMEDIATE, prices.intermediate],
    [Infinity, TIER.EXCESS, prices.excess],
  ];
  let position = cumulative;
  let remaining = kwh;
  let cost = 0;
  for (const [upTo, tier, price] of bounds) {
    const room = upTo - position;
    if (room <= 0) continue;
    const used = Math.min(remaining, room);
    cost += used * price;
    position += used;
    remaining -= used;
    if (remaining <= 0) {
      return { cost, tier, price };
    }
  }
  return { cost, tier: TIER.EXCESS, price: prices.excess };
}

/** Marginal tier and price for the next kWh of a month holding `cumulative`. */
export function marginal({ cumulative, tariff, month, dac, prices }) {
  const [basic, intermediate] = limitsOf(tariff, month);
  if (dac) return { tier: TIER.DAC, price: prices.dac };
  if (cumulative < basic) return { tier: TIER.BASIC, price: prices.basic };
  if (cumulative < basic + intermediate) {
    return { tier: TIER.INTERMEDIATE, price: prices.intermediate };
  }
  return { tier: TIER.EXCESS, price: prices.excess };
}
