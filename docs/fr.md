# CFE (tarifas domésticas)

Tarifs domestiques CFE à paliers par région et saison, avec bascule automatique en tarif DAC selon la moyenne glissante sur 12 mois. Tout est calculé en local (Mexique uniquement).

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **CFE (tarifas domésticas)** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et choisissez votre **tarif** (1, 1A à 1F : la lettre de votre facture CFE). Vérifiez les quatre **prix** en MXN par kWh (base, intermédiaire, excédent, DAC) : la CFE les met à jour chaque mois, ajustez-les au besoin. Ils excluent les frais fixes et les taxes. Gardez **Basculer en DAC automatiquement** activé pour suivre la règle DAC.

## Utilisation

**Contrat d'énergie délégué.** Dans les réglages énergie de Gladys, créez un contrat depuis le modèle **Tarif domestique CFE (paliers et DAC)**. Gladys envoie la consommation et cette intégration la tarifie : paliers base, intermédiaire et excédent du mois, puis DAC quand la moyenne des 12 derniers mois dépasse la limite du tarif. Vous pouvez saisir la moyenne mensuelle en kWh de votre dernière facture (entrée `avg_12m_kwh`) pour appliquer le DAC dès le début, jusqu'à ce que 12 mois d'historique existent.

**Appareil tarif.** Un appareil en lecture seule **Tarif CFE** donne le prix par kWh en vigueur et le palier courant.

## Scènes et tableaux de bord

- Déclencheurs : **Palier tarifaire changé** (variables : palier, palier précédent, prix, tarif, saison) et **Statut DAC changé** (variables : actif, moyenne 12 mois).
- Actions : **Lire le tarif en cours** (sorties : tarif, palier, prix, dac, kWh du mois) et **Recalculer les coûts**.
- Widget **Tarif CFE** : prix, palier, consommation du mois, moyenne 12 mois et bouton Recalculer.

## Limites

Les limites de paliers sont indicatives et les prix sont à tenir à jour par vos soins ; vérifiez-les sur le [site de la CFE](https://app.cfe.mx/Aplicaciones/CCFE/Tarifas/TarifasCRECasa/Casa.aspx). Les paliers sont calculés par mois calendaire (la CFE facture tous les deux mois). L'historique de consommation est conservé dans le volume `/data` de l'intégration : la moyenne sur 12 mois demande un an de données ou l'entrée facultative ci-dessus.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-cfe-tarifas-domesticas/issues).
