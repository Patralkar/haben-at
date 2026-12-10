import type { BasisPoints, TaxRatePeriod } from "@haben/core";
import { istKalenderdatum } from "./kilometergeld.ts";

const RIS_USTG = "https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004873";
const RIS_10 = `${RIS_USTG}&Paragraf=10`;
const BIS_JUNI_2026 = `idF BGBl. I Nr. 3/2021, ${RIS_10}&FassungVom=2025-01-01`;
const AB_JULI_2026 = `idF BGBl. I Nr. 37/2026, ${RIS_10}&FassungVom=2026-07-01`;

/**
 * Die regulären Steuersätze für gewöhnliche inländische Eingangsbelege in Euro (#36), in der Form der Tabelle von Haben
 * (`TaxRatePeriod`), damit der Länderanbieter aus haben#2804 sie ohne Umweg liefern kann. Maßgeblich ist der Tag der
 * Leistung, nicht das Rechnungsdatum: BGBl. I Nr. 37/2026 gilt für Umsätze nach dem 30.06.2026 (§ 28 Abs. 69 UStG 1994).
 * Es bringt 4,9 % (Abs. 1a, Anlage 3) und fasst Abs. 2 und 3 neu; 10 und 13 % bleiben, ihre Quelle wechselt.
 *
 * Der Anfang 2025 ist eine technische Grenze: Davor rechnet Haben AT nicht. Ein Ende haben die Sätze nicht, das Gesetz
 * nennt keins (auch nicht für 4,9 %). Pflege bei einer Änderung: README des Pakets.
 *
 * Nicht enthalten: 19 % für Jungholz und Mittelberg (Abs. 4), Durchschnittssätze, Reverse Charge und Erwerb.
 */
export const STEUERSAETZE_AT: readonly TaxRatePeriod[] = [
  { kind: "standard", rate: 2000, from: "2025-01-01", to: null, source: `§ 10 Abs. 1 UStG 1994 ${BIS_JUNI_2026}` },
  { kind: "reduced", rate: 1000, from: "2025-01-01", to: "2026-06-30", source: `§ 10 Abs. 2 UStG 1994 ${BIS_JUNI_2026}` },
  { kind: "reduced", rate: 1000, from: "2026-07-01", to: null, source: `§ 10 Abs. 2 UStG 1994 ${AB_JULI_2026}` },
  { kind: "reduced", rate: 1300, from: "2025-01-01", to: "2026-06-30", source: `§ 10 Abs. 3 UStG 1994 ${BIS_JUNI_2026}` },
  { kind: "reduced", rate: 1300, from: "2026-07-01", to: null, source: `§ 10 Abs. 3 UStG 1994 ${AB_JULI_2026}` },
  { kind: "reduced", rate: 490, from: "2026-07-01", to: null, source: `§ 10 Abs. 1a und Anlage 3 UStG 1994 ${AB_JULI_2026}` },
  {
    kind: "zero",
    rate: 0,
    from: "2025-01-01",
    to: null,
    source: `Belege ohne ausgewiesene Umsatzsteuer, etwa steuerfreie Umsätze nach § 6 UStG 1994, ${RIS_USTG}&Paragraf=6`,
  },
];

const giltAm = (satz: TaxRatePeriod, datum: string) => (satz.from === null || satz.from <= datum) && (satz.to === null || datum <= satz.to);

/** Die Zeilen einer Tabelle, die am Tag galten, `from` und `to` jeweils einschließlich; null ohne Zeile oder bei ungültigem Datum */
export function saetzeAm(tabelle: readonly TaxRatePeriod[], datum: string): TaxRatePeriod[] | null {
  if (!istKalenderdatum(datum)) return null;
  const am = tabelle.filter((satz) => giltAm(satz, datum));
  return am.length > 0 ? am : null;
}

/**
 * Die Sätze, die am Tag der Leistung galten, in der Reihenfolge der Auswahl: 20, 10, 13, 4,9 und 0 %. Null bei
 * ungültigem Datum oder vor 2025: Ein deutscher oder anderer Satz als Ersatz wäre falsch.
 */
export function steuersaetzeAmAT(leistungsdatum: string): TaxRatePeriod[] | null {
  return saetzeAm(STEUERSAETZE_AT, leistungsdatum);
}

/**
 * Ist der Satz am Tag der Leistung ein regulärer österreichischer Satz, 0 % eingeschlossen (wie in Haben eine Vorgabe,
 * nie ein eigener Satz)? Dann braucht er keine Bestätigung wie der eigene Satz nach dem deutschen § 24 UStG. Jeder
 * andere Satz bleibt, was er ist, und wird nicht umgerechnet.
 */
export function istRegulaererSteuersatzAT(satz: BasisPoints, leistungsdatum: string): boolean {
  return steuersaetzeAmAT(leistungsdatum)?.some((s) => s.rate === satz) ?? false;
}
