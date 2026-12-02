// -----------------------------------------------------------------------------
// Consumption history, kept in /data (the only writable volume).
//
// Gladys sends the consumption to price, never the history: the 12-month
// rolling average that triggers the DAC tariff is built from the intervals this
// integration has priced. They are stored by `starts_at` (upsert), so a retried
// request never counts twice.
// -----------------------------------------------------------------------------

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createLogger } from '@gladysassistant/integration-sdk';
import { TIMEZONE } from './tariffs.js';

const logger = createLogger({ name: 'history' });
const KEEP_MONTHS = 14;

const formatters = new Map();

/** "YYYY-MM" of an instant in a time zone. */
export function monthKeyOf(instant, timeZone = TIMEZONE) {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit' }),
    );
  }
  const parts = formatters.get(timeZone).formatToParts(new Date(instant));
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get('year')}-${get('month')}`;
}

export const defaultHistoryFile = () =>
  `${process.env.GLADYS_DATA_DIR ?? '/data'}/consumption-history.json`;

export function createHistory() {
  let file = defaultHistoryFile();
  let intervals = {};
  let loaded = false;

  return {
    /** Point the store to a file (null = memory only) and forget what was loaded. */
    configure({ file: newFile = defaultHistoryFile() } = {}) {
      file = newFile;
      intervals = {};
      loaded = false;
    },

    async load() {
      if (loaded) return;
      loaded = true;
      if (!file) return;
      try {
        intervals = JSON.parse(await readFile(file, 'utf8'));
      } catch (err) {
        if (err.code !== 'ENOENT')
          logger.warn(`History unreadable, starting empty: ${err.message}`);
        intervals = {};
      }
    },

    /** Upsert intervals ({ starts_at, kwh }), prune old ones, persist when changed. */
    async record(list, timeZone = TIMEZONE) {
      await this.load();
      let changed = false;
      for (const { starts_at: startsAt, kwh } of list) {
        const key = new Date(startsAt).toISOString();
        if (intervals[key] !== kwh) {
          intervals[key] = kwh;
          changed = true;
        }
      }
      if (!changed) return;
      const months = [...new Set(Object.keys(intervals).map((k) => monthKeyOf(k, timeZone)))]
        .sort()
        .slice(-KEEP_MONTHS);
      for (const key of Object.keys(intervals)) {
        if (!months.includes(monthKeyOf(key, timeZone))) delete intervals[key];
      }
      if (file) {
        await mkdir(dirname(file), { recursive: true });
        // Write then rename: a crash never leaves a half-written file.
        await writeFile(`${file}.tmp`, JSON.stringify(intervals));
        await rename(`${file}.tmp`, file);
      }
    },

    /** kWh per month: { "2026-03": 212.4, ... } */
    async monthTotals(timeZone = TIMEZONE) {
      await this.load();
      const totals = {};
      for (const [startsAt, kwh] of Object.entries(intervals)) {
        const key = monthKeyOf(startsAt, timeZone);
        totals[key] = (totals[key] ?? 0) + kwh;
      }
      return totals;
    },
  };
}

export const history = createHistory();
