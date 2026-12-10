import { formatEuro, type KilometergeldAnbieter } from "@haben/core";
import { kilometersatz } from "./kilometergeld.ts";
import { FAHRZEUG_AT_LABEL, FAHRZEUGE_AT, KILOMETERGELD_STAENDE } from "./kilometergeld-saetze.ts";

/** 2025-07-01 → 1.7.2025 */
function datumKurz(iso: string): string {
  const [jahr, monat, tag] = iso.split("-");
  return `${Number(tag)}.${Number(monat)}.${jahr}`;
}

/** Sätze des jüngsten Rechtsstands für den Hinweis; gerechnet wird je Fahrt mit dem Stand ihres Datums */
function hinweis(): string {
  const stand = KILOMETERGELD_STAENDE.at(-1);
  if (!stand) return "Betriebliche Fahrten mit deinem privaten Fahrzeug: das amtliche Kilometergeld nach § 10 RGV.";
  const saetze = FAHRZEUGE_AT.map((f) => `${FAHRZEUG_AT_LABEL[f]} ${formatEuro(stand.saetze[f])}`).join(", ");
  return (
    `Betriebliche Fahrten mit deinem privaten Fahrzeug: das amtliche Kilometergeld nach § 10 RGV, seit ${datumKurz(stand.gueltigAb)} je Kilometer ${saetze}. ` +
    "Der Satz richtet sich nach dem Datum der Fahrt."
  );
}

/**
 * Österreichischer Anbieter für die Nahtstelle Kilometergeld in Haben (Speicherstadt/haben#2359, haben-at#46): Satz und
 * Rechtsstand aus `kilometersatz`, ohne Satz (anderes Datum, unbekannte Fahrzeugart) bucht Haben nichts.
 */
export const kilometergeldAT: KilometergeldAnbieter = {
  fahrzeuge: FAHRZEUGE_AT.map((id) => ({ id, label: FAHRZEUG_AT_LABEL[id] })),
  satz: (datum, fahrzeug) => kilometersatz(datum, fahrzeug),
  hinweis: hinweis(),
};
