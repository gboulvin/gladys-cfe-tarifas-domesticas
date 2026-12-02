# CFE (tarifas domésticas)

Tarifas domésticas CFE por niveles, región y temporada, con cambio automático a la tarifa DAC según el promedio móvil de 12 meses. Todo se calcula en local (solo México).

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **CFE (tarifas domésticas)** y haga clic en **Instalar**.
3. Espere a que el contenedor arranque: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y elija su **tarifa** (1, 1A a 1F: la letra de su recibo CFE). Revise los cuatro **precios** en MXN por kWh (básico, intermedio, excedente, DAC): la CFE los actualiza cada mes, ajústelos cuando haga falta. No incluyen cargos fijos ni impuestos. Deje activado **Cambiar a DAC automáticamente** para seguir la regla DAC.

## Uso

**Contrato de energía delegado.** En los ajustes de energía de Gladys, cree un contrato con la plantilla **Tarifa doméstica CFE (niveles y DAC)**. Gladys envía el consumo y esta integración lo tarifica: niveles básico, intermedio y excedente del mes, luego DAC cuando el promedio de los últimos 12 meses supera el límite de la tarifa. Opcionalmente indique el promedio mensual en kWh de su último recibo (entrada `avg_12m_kwh`) para aplicar DAC desde el inicio, hasta que existan 12 meses de historial.

**Dispositivo de tarifa.** Un dispositivo de solo lectura **Tarifa CFE** da el precio por kWh vigente y el nivel actual.

## Escenas y paneles

- Disparadores: **Nivel tarifario cambiado** (variables: nivel, nivel anterior, precio, tarifa, temporada) y **Estado DAC cambiado** (variables: activo, promedio 12 meses).
- Acciones: **Leer la tarifa actual** (salidas: tarifa, nivel, precio, dac, kWh del mes) y **Recalcular los costos**.
- Widget **Tarifa CFE**: precio, nivel, consumo del mes, promedio de 12 meses y un botón Recalcular.

## Límites

Los límites de nivel son orientativos y los precios los mantiene usted; verifíquelos en el [sitio de la CFE](https://app.cfe.mx/Aplicaciones/CCFE/Tarifas/TarifasCRECasa/Casa.aspx). Los niveles se calculan por mes natural (la CFE factura cada dos meses). El historial de consumo se guarda en el volumen `/data` de la integración: el promedio de 12 meses requiere un año de datos o la entrada opcional anterior.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-cfe-tarifas-domesticas/issues).
