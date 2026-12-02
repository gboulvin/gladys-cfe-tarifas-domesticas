// -----------------------------------------------------------------------------
// Delegated pricing (energy_contracts): Gladys sends the half-hour intervals of
// one billing period and gets one cost per interval.
// -----------------------------------------------------------------------------

import { pricesOf } from './config.js';
import { history, monthKeyOf } from './history.js';
import {
  TIMEZONE,
  isDac,
  marginal,
  normalizeTariff,
  priceEnergy,
  rollingAverage,
  seasonOf,
} from './tariffs.js';

const round = (value) => Math.round(value * 1e6) / 1e6;
const monthNumber = (monthKey) => Number(monthKey.slice(5));

/** Settings a contract uses: its own inputs first, then the integration config. */
export function contractSettings(contract, config) {
  const inputs = contract?.inputs ?? {};
  const seed = Number(inputs.avg_12m_kwh);
  return {
    tariff: normalizeTariff(inputs.tariff ?? config.tariff),
    seed: seed > 0 ? seed : null,
    timeZone: contract?.timezone ?? TIMEZONE,
  };
}

/** DAC decision for a month, from the complete months before it. */
export function dacFor({ config, tariff, seed, totals, monthKey }) {
  const average = rollingAverage(totals, monthKey, seed);
  return { average, dac: config.dac_enabled && isDac(tariff, average) };
}

/**
 * Price the intervals of a billing period. Deterministic: the same request
 * gives the same costs (the history is upserted by interval).
 */
export async function priceIntervals(request, config) {
  const { tariff, seed, timeZone } = contractSettings(request.contract, config);
  await history.record(request.intervals, timeZone);
  const totals = await history.monthTotals(timeZone);
  const prices = pricesOf(config);

  let currentMonth = null;
  let cumulative = request.cumulative_before?.month ?? 0;
  let dacState = null;
  return request.intervals.map(({ starts_at: startsAt, kwh }) => {
    const monthKey = monthKeyOf(startsAt, timeZone);
    if (monthKey !== currentMonth) {
      // A new month: its tiers start from zero (the first month continues from
      // what Gladys already counted).
      cumulative = currentMonth === null ? cumulative : 0;
      currentMonth = monthKey;
      dacState = dacFor({ config, tariff, seed, totals, monthKey });
    }
    const month = monthNumber(monthKey);
    const { cost, tier } = priceEnergy({
      kwh,
      cumulative,
      tariff,
      month,
      dac: dacState.dac,
      prices,
    });
    cumulative += kwh;
    const label = dacState.dac ? `${tariff} DAC` : `${tariff} ${seasonOf(tariff, month)} ${tier}`;
    return { starts_at: startsAt, cost: round(cost), label: label.slice(0, 64) };
  });
}

/** Current price of a delegated contract. */
export async function currentPrice(request, config, now = new Date()) {
  const { tariff, seed, timeZone } = contractSettings(request.contract, config);
  const totals = await history.monthTotals(timeZone);
  const monthKey = monthKeyOf(now, timeZone);
  const { dac } = dacFor({ config, tariff, seed, totals, monthKey });
  const { tier, price } = marginal({
    cumulative: request.cumulative?.month ?? 0,
    tariff,
    month: monthNumber(monthKey),
    dac,
    prices: pricesOf(config),
  });
  return { price, label: dac ? `${tariff} DAC` : `${tariff} ${tier}` };
}
