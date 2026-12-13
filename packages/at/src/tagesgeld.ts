import type { Cents, Millis } from "@haben/core";
import { istKalenderdatum } from "./kilometergeld.ts";
import { TAGESGELD_STAENDE, type TagesgeldStand } from "./tagesgeld-saetze.ts";

/**
 * Fachlich beurteilter Status des Einsatzorts (LStR 2002 Rz 300 bis 310): Ein weiterer Mittelpunkt der Tätigkeit
 * entsteht nach einer Anfangsphase von fünf bzw. fünfzehn Tagen, auch in einem regelmäßig bereisten Einsatzgebiet.
 * Die Beurteilung aus früheren Einsätzen gehört nicht zu dieser Berechnung.
 */
export type EinsatzortStatus = "kein-weiterer-mittelpunkt" | "weiterer-mittelpunkt" | "ungeklaert";

const EINSATZORT_STATUS: readonly string[] = ["kein-weiterer-mittelpunkt", "weiterer-mittelpunkt", "ungeklaert"];

/** Eine ausschließlich betrieblich veranlasste Inlandsreise eines Selbständigen mit Abfahrt und Rückkehr am selben Tag */
export interface EintaegigeInlandsreise {
  /** Abfahrt in Wiener Ortszeit, JJJJ-MM-TTTHH:MM */
  abfahrt: string;
  /** Rückkehr in Wiener Ortszeit, JJJJ-MM-TTTHH:MM */
  rueckkehr: string;
  /**
   * Maßgebliche Entfernung vom Mittelpunkt der Tätigkeit zum Ziel in Tausendsteln Kilometer: kürzeste zumutbare
   * Wegstrecke, einfache Strecke, Hin- und Rückweg nicht addiert (LStR 2002 Rz 280)
   */
  entfernung: Millis;
  einsatzort: EinsatzortStatus;
  /** Geltend gemachte Aufwendungen für ein Geschäftsessen; eine bloß gestellte Mahlzeit zählt nicht */
  geschaeftsessen: { mittagessen: boolean; abendessen: boolean };
}

export type KeinTagesgeldGrund = "hoechstens-drei-stunden" | "unter-mindestentfernung" | "weiterer-mittelpunkt";
export type TagesgeldUngueltigGrund = "ungueltige-eingabe" | "uhrzeit-nicht-eindeutig" | "ungueltige-zeitfolge" | "mehrtaegig" | "zeitraum-nicht-unterstuetzt";

/**
 * Ergebnis nach österreichischer Verwaltungspraxis. `betrag` ist das Tagesgeld vor einer allfälligen
 * Vorsteueraufteilung; nur `art: "betrag"` und `art: "kein-tagesgeld"` sind fertige Ergebnisse.
 */
export type TagesgeldErgebnis =
  | {
      art: "betrag";
      /** Kennung des Rechtsstands aus TAGESGELD_STAENDE */
      stand: string;
      dauerMinuten: number;
      zwoelftel: number;
      ausgangsbetrag: Cents;
      kuerzung: Cents;
      betrag: Cents;
    }
  | { art: "kein-tagesgeld"; grund: KeinTagesgeldGrund; betrag: 0 }
  | { art: "pruefung-erforderlich"; grund: "einsatzort-ungeklaert" }
  | { art: "ungueltig"; grund: TagesgeldUngueltigGrund };

export const TAGESGELD_GRUND_LABEL: Record<KeinTagesgeldGrund | TagesgeldUngueltigGrund | "einsatzort-ungeklaert", string> = {
  "hoechstens-drei-stunden": "Reise dauert höchstens drei Stunden",
  "unter-mindestentfernung": "Mindestentfernung von 25 km unterschritten",
  "weiterer-mittelpunkt": "weiterer Mittelpunkt der Tätigkeit",
  "einsatzort-ungeklaert": "Prüfung erforderlich: Status des Einsatzorts ungeklärt",
  "ungueltige-eingabe": "ungültige Eingabe",
  "uhrzeit-nicht-eindeutig": "Uhrzeit wegen der Zeitumstellung nicht eindeutig",
  "ungueltige-zeitfolge": "ungültige Zeitfolge",
  mehrtaegig: "mehrtägige Reise außerhalb des ersten Umfangs",
  "zeitraum-nicht-unterstuetzt": "Zeitraum nicht unterstützt",
};

const DREI_STUNDEN = 180;

interface Zeitpunkt {
  datum: string;
  /** Minuten seit Mitternacht laut Uhr */
  minute: number;
}

function zeitpunkt(wert: string): Zeitpunkt | null {
  const [, datum, stunde, minute] = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/.exec(wert) ?? [];
  if (!datum || !istKalenderdatum(datum)) return null;
  return { datum, minute: Number(stunde) * 60 + Number(minute) };
}

/** Tag des Monats (1 bis 31) des letzten Sonntags; Monat 1 bis 12 */
function letzterSonntag(jahr: number, monat: number): number {
  const letzterTag = new Date(Date.UTC(jahr, monat, 0));
  return letzterTag.getUTCDate() - letzterTag.getUTCDay();
}

/**
 * Abstand der Wiener Uhrzeit zu UTC in Minuten, oder null für eine Uhrzeit, die es am Umstellungstag nicht oder doppelt
 * gibt. Sommerzeit gilt vom letzten Sonntag im März bis zum letzten Sonntag im Oktober, umgestellt um 1:00 UTC
 * (Art. 2 und 3 der Richtlinie 2000/84/EG).
 */
function wienerUtcAbstand({ datum, minute }: Zeitpunkt): number | null {
  const jahr = Number(datum.slice(0, 4));
  const maerz = `${jahr}-03-${String(letzterSonntag(jahr, 3)).padStart(2, "0")}`;
  const oktober = `${jahr}-10-${String(letzterSonntag(jahr, 10)).padStart(2, "0")}`;
  const zweiUhr = 120;
  const dreiUhr = 180;
  if (datum === maerz) return minute < zweiUhr ? 60 : minute < dreiUhr ? null : 120;
  if (datum === oktober) return minute < zweiUhr ? 120 : minute < dreiUhr ? null : 60;
  // ISO-Daten lassen sich als Text vergleichen
  return maerz < datum && datum < oktober ? 120 : 60;
}

function standAm(datum: string): TagesgeldStand | undefined {
  return TAGESGELD_STAENDE.find((s) => s.gueltigAb <= datum && datum <= s.gueltigBis);
}

function eingabeGueltig(reise: EintaegigeInlandsreise): boolean {
  const { entfernung, einsatzort, geschaeftsessen } = reise;
  return (
    Number.isSafeInteger(entfernung) &&
    entfernung >= 0 &&
    EINSATZORT_STATUS.includes(einsatzort) &&
    typeof geschaeftsessen?.mittagessen === "boolean" &&
    typeof geschaeftsessen.abendessen === "boolean"
  );
}

/** Tatsächliche Dauer in Minuten oder der Grund, warum es keine eintägige Reise mit gültiger Zeitfolge ist */
function dauerAmSelbenTag(abfahrt: Zeitpunkt, rueckkehr: Zeitpunkt): number | TagesgeldUngueltigGrund {
  if (rueckkehr.datum > abfahrt.datum) return "mehrtaegig";
  if (rueckkehr.datum < abfahrt.datum) return "ungueltige-zeitfolge";
  const abstandAbfahrt = wienerUtcAbstand(abfahrt);
  const abstandRueckkehr = wienerUtcAbstand(rueckkehr);
  if (abstandAbfahrt === null || abstandRueckkehr === null) return "uhrzeit-nicht-eindeutig";
  const dauer = rueckkehr.minute - abstandRueckkehr - (abfahrt.minute - abstandAbfahrt);
  return dauer > 0 ? dauer : "ungueltige-zeitfolge";
}

/**
 * Tagesgeld einer ausschließlich betrieblich veranlassten Inlandsreise eines Selbständigen mit Abfahrt und Rückkehr am
 * selben Kalendertag, nach österreichischer Verwaltungspraxis (EStR 2000 Rz 1378 iVm LStR 2002 Rz 278 bis 314). Der
 * VwGH verneint bei eintägigen Reisen einen Verpflegungsmehraufwand (VwGH 28.01.1997, 95/14/0156; VwGH 30.10.2001,
 * 95/14/0013); LStR 2002 Rz 311 wendet das Erkenntnis von 2001 ausdrücklich nicht an.
 *
 * Länger als drei Stunden: für jede angefangene Stunde ein Zwölftel des Tagessatzes, höchstens zwölf (§ 26 Z 4 lit. b
 * EStG 1988). Je geltend gemachtem Geschäfts-Mittag- oder -Abendessen wird gekürzt, höchstens bis 0 (LStR 2002 Rz 314).
 * Für ein Datum ohne bestätigten Rechtsstand wird nicht gerechnet.
 */
export function tagesgeldEintaegigeInlandsreise(reise: EintaegigeInlandsreise): TagesgeldErgebnis {
  const abfahrt = zeitpunkt(reise.abfahrt);
  const rueckkehr = zeitpunkt(reise.rueckkehr);
  if (!abfahrt || !rueckkehr || !eingabeGueltig(reise)) return { art: "ungueltig", grund: "ungueltige-eingabe" };

  const dauer = dauerAmSelbenTag(abfahrt, rueckkehr);
  if (typeof dauer === "string") return { art: "ungueltig", grund: dauer };

  const stand = standAm(abfahrt.datum);
  if (!stand) return { art: "ungueltig", grund: "zeitraum-nicht-unterstuetzt" };

  if (dauer <= DREI_STUNDEN) return { art: "kein-tagesgeld", grund: "hoechstens-drei-stunden", betrag: 0 };
  if (reise.entfernung < stand.mindestentfernung) return { art: "kein-tagesgeld", grund: "unter-mindestentfernung", betrag: 0 };
  if (reise.einsatzort === "weiterer-mittelpunkt") return { art: "kein-tagesgeld", grund: "weiterer-mittelpunkt", betrag: 0 };
  if (reise.einsatzort === "ungeklaert") return { art: "pruefung-erforderlich", grund: "einsatzort-ungeklaert" };

  // Ganzzahlig aufgerundet: jede angefangene Stunde zählt
  const zwoelftel = Math.min(12, Math.floor((dauer + 59) / 60));
  // Der Tagessatz ist durch 12 teilbar (Test), das Zwölftel also ein ganzer Centbetrag
  const ausgangsbetrag = (stand.tagessatz / 12) * zwoelftel;
  const essen = Number(reise.geschaeftsessen.mittagessen) + Number(reise.geschaeftsessen.abendessen);
  const kuerzung = Math.min(ausgangsbetrag, essen * stand.kuerzungJeGeschaeftsessen);
  return { art: "betrag", stand: stand.id, dauerMinuten: dauer, zwoelftel, ausgangsbetrag, kuerzung, betrag: ausgangsbetrag - kuerzung };
}
