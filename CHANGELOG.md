# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-02

### Added

- First version of the CFE (tarifas domésticas) integration, created from the Gladys JavaScript template.
- Delegated energy contract template "CFE domestic tariff (tiers and DAC)": tiers per tariff (1, 1A-1F) and season, automatic DAC switch on the 12-month rolling average (history kept in `/data`).
- "CFE tariff" device (price per kWh, current tier), scene triggers (`tariff_tier_changed`, `dac_status_changed`), scene actions (`get_current_tariff`, `recalculate_costs`) and the `cfe_status` dashboard widget.
- Documentation and manifest texts in English, French, German and Spanish; Mexico-only (`countries`); local transport (no network access).

### Removed

- The template's demo devices, Open-Meteo weather driver, demo scene entries and widget.

### Changed

- `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-cfe-tarifas-domesticas/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-cfe-tarifas-domesticas/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-cfe-tarifas-domesticas/releases/tag/v1.1.0
