// -----------------------------------------------------------------------------
// Dashboard widget (manifest `widgets`): the tariff in force at a glance.
// Registered by index.js with onWidgetGet / onWidgetAction.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { currentStatus } from './devices/cfeTariff.js';
import { TIER } from './tariffs.js';

const logger = createLogger({ name: 'widgets' });

export const CFE_STATUS_WIDGET = 'cfe_status';
export const WIDGET_ACTIONS = { RECALCULATE: 'recalculate' };

const TIER_LABELS = {
  [TIER.BASIC]: { en: 'Basic', fr: 'Base', de: 'Basis', es: 'Básico' },
  [TIER.INTERMEDIATE]: { en: 'Intermediate', fr: 'Intermédiaire', de: 'Mittel', es: 'Intermedio' },
  [TIER.EXCESS]: { en: 'Excess', fr: 'Excédent', de: 'Überschuss', es: 'Excedente' },
  [TIER.DAC]: { en: 'DAC', fr: 'DAC', de: 'DAC', es: 'DAC' },
};
const TIER_COLORS = {
  [TIER.BASIC]: WIDGET_COLORS.SUCCESS,
  [TIER.INTERMEDIATE]: WIDGET_COLORS.WARNING,
  [TIER.EXCESS]: WIDGET_COLORS.DANGER,
  [TIER.DAC]: WIDGET_COLORS.DANGER,
};

export const WIDGETS = {
  [CFE_STATUS_WIDGET]: {
    async get(gladys, { config, language = 'en' }) {
      logger.debug(`onWidgetGet <- ${CFE_STATUS_WIDGET}`);
      const status = await currentStatus(config);
      const tierLabel = TIER_LABELS[status.tier];
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: { en: 'Price', fr: 'Prix', de: 'Preis', es: 'Precio' },
            icon: 'dollar-sign',
            value: status.price.toFixed(2),
            unit: '$/kWh',
            color: TIER_COLORS[status.tier],
          },
          {
            type: 'value',
            label: { en: 'This month', fr: 'Ce mois', de: 'Dieser Monat', es: 'Este mes' },
            icon: 'zap',
            value: Math.round(status.monthKwh),
            unit: 'kWh',
          },
          {
            type: 'status',
            items: [
              {
                label: { en: 'Tier', fr: 'Palier', de: 'Stufe', es: 'Nivel' },
                value: tierLabel[language] ?? tierLabel.en,
                color: TIER_COLORS[status.tier],
              },
              {
                label: { en: 'Tariff', fr: 'Tarif', de: 'Tarif', es: 'Tarifa' },
                value: status.dac ? `${status.tariff} → DAC` : status.tariff,
                color: status.dac ? WIDGET_COLORS.DANGER : WIDGET_COLORS.NEUTRAL,
              },
              {
                label: {
                  en: '12-month average',
                  fr: 'Moyenne 12 mois',
                  de: '12-Monats-Schnitt',
                  es: 'Promedio 12 meses',
                },
                value: status.averageKwh === null ? '—' : `${Math.round(status.averageKwh)} kWh`,
                color: WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: { en: 'Recalculate', fr: 'Recalculer', de: 'Neu berechnen', es: 'Recalcular' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: WIDGET_ACTIONS.RECALCULATE },
          },
        ],
      };
    },

    async action(gladys, { actionKey }) {
      logger.info(`onWidgetAction <- ${CFE_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === WIDGET_ACTIONS.RECALCULATE) {
        gladys.requestEnergyRecalculation();
        return {
          en: 'Recalculation requested.',
          fr: 'Recalcul demandé.',
          de: 'Neuberechnung angefordert.',
          es: 'Recálculo solicitado.',
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now (config or history changed). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
