# CFE (tarifas domésticas)

CFE-Haushaltstarife mit Stufen je Region und Saison, mit automatischem Wechsel in den DAC-Tarif nach dem gleitenden 12-Monats-Durchschnitt. Alles lokal berechnet (nur Mexiko).

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **CFE (tarifas domésticas)** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** und wählen Sie Ihren **Tarif** (1, 1A bis 1F: der Buchstabe auf Ihrer CFE-Rechnung). Prüfen Sie die vier **Preise** in MXN pro kWh (Basis, Mittel, Überschuss, DAC): die CFE aktualisiert sie monatlich, passen Sie sie bei Bedarf an. Sie enthalten keine Fixkosten und Steuern. Lassen Sie **Automatisch auf DAC wechseln** aktiviert, um der DAC-Regel zu folgen.

## Nutzung

**Delegierter Energievertrag.** Erstellen Sie in den Energieeinstellungen von Gladys einen Vertrag aus der Vorlage **CFE-Haushaltstarif (Stufen und DAC)**. Gladys sendet den Verbrauch und diese Integration berechnet den Preis: Basis-, Mittel- und Überschussstufe des Monats, danach DAC, wenn der Durchschnitt der letzten 12 Monate die Grenze des Tarifs überschreitet. Optional geben Sie den monatlichen Durchschnitt in kWh Ihrer letzten Rechnung an (Eingabe `avg_12m_kwh`), um DAC von Anfang an anzuwenden, bis 12 Monate Verlauf vorliegen.

**Tarifgerät.** Ein schreibgeschütztes Gerät **CFE-Tarif** liefert den aktuellen Preis pro kWh und die aktuelle Stufe.

## Szenen und Dashboards

- Auslöser: **Tarifstufe gewechselt** (Variablen: Stufe, vorherige Stufe, Preis, Tarif, Saison) und **DAC-Status gewechselt** (Variablen: aktiv, 12-Monats-Schnitt).
- Aktionen: **Aktuellen Tarif lesen** (Ausgaben: Tarif, Stufe, Preis, DAC, kWh des Monats) und **Kosten neu berechnen**.
- Widget **CFE-Tarif**: Preis, Stufe, Monatsverbrauch, 12-Monats-Schnitt und eine Schaltfläche Neu berechnen.

## Grenzen

Die Stufengrenzen sind Richtwerte und die Preise pflegen Sie selbst; prüfen Sie sie auf der [CFE-Website](https://app.cfe.mx/Aplicaciones/CCFE/Tarifas/TarifasCRECasa/Casa.aspx). Die Stufen werden je Kalendermonat berechnet (die CFE rechnet zweimonatlich ab). Der Verbrauchsverlauf liegt im Volume `/data` der Integration: der 12-Monats-Schnitt braucht ein Jahr Daten oder die optionale Eingabe oben.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-cfe-tarifas-domesticas/issues).
