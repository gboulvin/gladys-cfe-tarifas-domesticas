# CFE (tarifas domésticas)

CFE domestic tariffs, tiered by region and season, with an automatic switch to the DAC tariff based on the 12-month rolling average. Everything is computed locally (Mexico only).

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **CFE (tarifas domésticas)** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and pick your **tariff** (1, 1A to 1F: the letter on your CFE bill). Check the four **prices** in MXN per kWh (basic, intermediate, excess, DAC): CFE updates them every month, so adjust them when needed. The prices exclude fixed charges and taxes. Keep **Switch to DAC automatically** on to follow the DAC rule.

## Usage

**Delegated energy contract.** In the Gladys energy settings, create a contract from the template **CFE domestic tariff (tiers and DAC)**. Gladys sends the consumption and this integration prices it: basic, intermediate and excess tiers of the month, then DAC when the average of the last 12 months exceeds the limit of the tariff. Optionally enter the average monthly kWh of your last bill (input `avg_12m_kwh`) to apply DAC from day one, until 12 months of history exist.

**Tariff device.** A read-only device **CFE tariff** gives the price per kWh in force and the current tier.

## Scenes and dashboards

- Triggers: **Tariff tier changed** (variables: tier, previous tier, price, tariff, season) and **DAC status changed** (variables: active, 12-month average).
- Actions: **Read the current tariff** (outputs: tariff, tier, price, dac, month kWh) and **Recalculate the costs**.
- Widget **CFE tariff**: price, tier, month consumption, 12-month average and a Recalculate button.

## Limits

The tier limits are indicative and the prices are yours to maintain; check them against the [CFE site](https://app.cfe.mx/Aplicaciones/CCFE/Tarifas/TarifasCRECasa/Casa.aspx). Tiers are computed per calendar month (CFE bills every two months). The consumption history is kept in the integration's `/data` volume, so the 12-month average needs a year of data or the optional input above.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-cfe-tarifas-domesticas/issues).
