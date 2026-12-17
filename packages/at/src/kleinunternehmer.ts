import { type Cents, kalenderjahr } from "@haben/core";
import { KLEINUNTERNEHMER_RECHTSSTAENDE_AT, type KleinunternehmerRechtsstandAT } from "./kleinunternehmer-saetze.ts";
import { istKalenderdatum } from "./kilometergeld.ts";

export type KleinunternehmerVorjahrAT =
  | { art: "bestaetigt"; umsatz: Cents }
  | { art: "neugruendung" }
  | { art: "unbekannt" }
  | { art: "klaerungsbedarf"; grund: "tatsaechliche-umsatzsteuer" };

type Sonderfall = "regelbesteuerungsoption" | "eu-verfahren" | "abweichender-ust-veranlagungszeitraum";
type UmsatzKlaerungsgrund = "einordnung" | "fixpreis" | "korrektur";

export type KleinunternehmerUmsatzAT = {
  id: string;
  leistungsdatum: string | null;
  /** Bestätigte Reihenfolge der Leistungen dieses Tages, kleinster Wert zuerst. */
  reihenfolgeAmTag?: number;
} & ({ art: "grenzrelevant"; grenzbetrag: Cents } | { art: "nicht-grenzrelevant" } | { art: "klaerungsbedarf"; grund: UmsatzKlaerungsgrund });

export interface KleinunternehmerEingabeAT {
  jahr: number;
  vorjahr: KleinunternehmerVorjahrAT;
  voraussetzungen: "bestaetigt" | "unbekannt" | Sonderfall;
  umsaetzeVollstaendig: boolean;
  umsaetze: readonly KleinunternehmerUmsatzAT[];
}

export type KleinunternehmerUmsatzentscheidungAT = { id: string } & (
  | { status: "befreit" | "befreit-mit-toleranz" | "keine-ku-befreiung" | "nicht-grenzrelevant" }
  | { status: "klaerungsbedarf"; grund: "toleranzgrenze-ueberschritten" }
);

type Eingabefehler =
  | { status: "ungueltige-eingabe"; feld: string; umsatzId?: string }
  | {
      status: "klaerungsbedarf";
      grund: "voraussetzungen" | "vorjahr" | "vorjahres-umsatzsteuer" | "umsatzdaten" | "leistungsdatum" | "reihenfolge" | UmsatzKlaerungsgrund;
      umsatzId?: string;
    };

export type KleinunternehmerErgebnisAT =
  | {
      status: "ausgewertet";
      rechtsstand: number;
      jahresumsatz: Cents;
      restBisGrenze: Cents;
      restBisToleranzgrenze: Cents;
      vorjahresgrenzeUeberschritten: boolean;
      folgejahrVorjahresgrenzeUeberschritten: boolean;
      umsaetze: readonly KleinunternehmerUmsatzentscheidungAT[];
    }
  | { status: "rechtsstand-nicht-unterstuetzt" }
  | { status: "ausserhalb-umfang"; grund: Sonderfall }
  | Eingabefehler;

type RelevanterUmsatz = Extract<KleinunternehmerUmsatzAT, { art: "grenzrelevant" }> & { leistungsdatum: string };

const istBetrag = (betrag: Cents): boolean => Number.isSafeInteger(betrag) && betrag >= 0;
const istRelevanterUmsatz = (umsatz: KleinunternehmerUmsatzAT): umsatz is RelevanterUmsatz => umsatz.art === "grenzrelevant" && umsatz.leistungsdatum !== null;

function pruefeUmsaetze(umsaetze: readonly KleinunternehmerUmsatzAT[], jahr: number): Eingabefehler | null {
  const ids = new Set<string>();
  for (const { id, leistungsdatum, reihenfolgeAmTag, ...einordnung } of umsaetze) {
    if (typeof id !== "string" || !id.trim() || ids.has(id)) return { status: "ungueltige-eingabe", feld: "id", umsatzId: id };
    ids.add(id);
    if (leistungsdatum !== null && (typeof leistungsdatum !== "string" || !istKalenderdatum(leistungsdatum) || kalenderjahr(leistungsdatum) !== jahr)) {
      return { status: "ungueltige-eingabe", feld: "leistungsdatum", umsatzId: id };
    }
    if (reihenfolgeAmTag !== undefined && (!Number.isSafeInteger(reihenfolgeAmTag) || reihenfolgeAmTag < 1)) {
      return { status: "ungueltige-eingabe", feld: "reihenfolgeAmTag", umsatzId: id };
    }
    if (einordnung.art === "klaerungsbedarf") return { status: "klaerungsbedarf", grund: einordnung.grund, umsatzId: id };
    if (einordnung.art === "grenzrelevant") {
      if (!istBetrag(einordnung.grenzbetrag)) return { status: "ungueltige-eingabe", feld: "grenzbetrag", umsatzId: id };
      if (leistungsdatum === null) return { status: "klaerungsbedarf", grund: "leistungsdatum", umsatzId: id };
    }
  }
  return null;
}

function umsatzstatus(
  vorUmsatz: Cents,
  betrag: Cents,
  stand: KleinunternehmerRechtsstandAT,
  vorjahresgrenzeUeberschritten: boolean,
): KleinunternehmerUmsatzentscheidungAT["status"] {
  if (vorjahresgrenzeUeberschritten || vorUmsatz > stand.toleranzgrenze) return "keine-ku-befreiung";
  const nachUmsatz = vorUmsatz + betrag;
  if (nachUmsatz <= stand.grenze) return "befreit";
  if (nachUmsatz <= stand.toleranzgrenze) return "befreit-mit-toleranz";

  // § 6 Abs. 1 Z 27 UStG: Wegfall „ab diesem Zeitpunkt“. USP/UStR Rz 996 beziehen den ganzen auslösenden
  // Umsatz ein. Die Freigabe dieser Behandlung für #31 steht noch aus.
  // https://github.com/Speicherstadt/haben-at/issues/31#issuecomment-7748039232
  return "klaerungsbedarf";
}

function entscheideAmTag(
  umsaetze: readonly RelevanterUmsatz[],
  vorTag: Cents,
  nachTag: Cents,
  stand: KleinunternehmerRechtsstandAT,
  vorjahresgrenzeUeberschritten: boolean,
): KleinunternehmerUmsatzentscheidungAT[] | Eingabefehler {
  const reihenfolgen = umsaetze.flatMap(({ reihenfolgeAmTag }) => (reihenfolgeAmTag === undefined ? [] : [reihenfolgeAmTag]));
  if (new Set(reihenfolgen).size !== reihenfolgen.length) return { status: "ungueltige-eingabe", feld: "reihenfolgeAmTag" };

  if (reihenfolgen.length !== umsaetze.length) {
    // Bei nichtnegativen Beträgen reichen die beiden äußersten Positionen, um stabile Einzelstatus zu erkennen.
    const reihenfolgeRelevant = umsaetze.some(
      ({ grenzbetrag }) =>
        umsatzstatus(vorTag, grenzbetrag, stand, vorjahresgrenzeUeberschritten) !==
        umsatzstatus(nachTag - grenzbetrag, grenzbetrag, stand, vorjahresgrenzeUeberschritten),
    );
    if (reihenfolgeRelevant) return { status: "klaerungsbedarf", grund: "reihenfolge" };
  }

  const sortiert = reihenfolgen.length === umsaetze.length ? umsaetze.toSorted((a, b) => a.reihenfolgeAmTag! - b.reihenfolgeAmTag!) : umsaetze;
  // let: Der Stand vor dem nächsten Umsatz enthält die Beträge der vorherigen Umsätze desselben Tages.
  let bisher = vorTag;
  return sortiert.map(({ id, grenzbetrag }) => {
    const status = umsatzstatus(bisher, grenzbetrag, stand, vorjahresgrenzeUeberschritten);
    bisher += grenzbetrag;
    return status === "klaerungsbedarf" ? { id, status, grund: "toleranzgrenze-ueberschritten" } : { id, status };
  });
}

function entscheideUmsaetze(
  umsaetze: readonly RelevanterUmsatz[],
  stand: KleinunternehmerRechtsstandAT,
  vorjahresgrenzeUeberschritten: boolean,
): KleinunternehmerUmsatzentscheidungAT[] | Eingabefehler {
  const tage = new Map<string, RelevanterUmsatz[]>();
  for (const umsatz of umsaetze) {
    const tag = tage.get(umsatz.leistungsdatum);
    if (tag) tag.push(umsatz);
    else tage.set(umsatz.leistungsdatum, [umsatz]);
  }

  const ergebnisse: KleinunternehmerUmsatzentscheidungAT[] = [];
  // let: Der laufende Stand wird von Tag zu Tag fortgeschrieben.
  let bisher = 0;
  for (const datum of [...tage.keys()].sort()) {
    const tag = tage.get(datum)!;
    const danach = tag.reduce((summe, umsatz) => summe + umsatz.grenzbetrag, bisher);
    const ergebnis = entscheideAmTag(tag, bisher, danach, stand, vorjahresgrenzeUeberschritten);
    if (!Array.isArray(ergebnis)) return ergebnis;
    for (const entscheidung of ergebnis) ergebnisse.push(entscheidung);
    bisher = danach;
  }
  return ergebnisse;
}

/**
 * Nationale KU-Grenzprüfung für fachlich eingeordnete Umsätze eines Unternehmers im Kalenderjahr.
 * Maßgeblich sind ausgeführte Leistungen und die nach § 6 Abs. 1 Z 27 UStG ermittelten Grenzbeträge.
 * Die Eingabe umfasst alle Tätigkeiten bis zum gewählten Stichtag. Zahlung und Rechnung bestimmen das Leistungsjahr nicht.
 * https://www.usp.gv.at/themen/steuern-finanzen/umsatzsteuer-ueberblick/weitere-informationen-zur-umsatzsteuer/weitere-steuertatbestaende-und-befreiungen/kleinunternehmen.html
 */
export function pruefeKleinunternehmerAT(eingabe: KleinunternehmerEingabeAT): KleinunternehmerErgebnisAT {
  const { jahr, vorjahr, voraussetzungen, umsaetzeVollstaendig, umsaetze } = eingabe;
  if (!Number.isSafeInteger(jahr) || jahr < 1 || jahr > 9999) return { status: "ungueltige-eingabe", feld: "jahr" };
  const stand = KLEINUNTERNEHMER_RECHTSSTAENDE_AT.find((rechtsstand) => rechtsstand.jahr === jahr);
  if (!stand) return { status: "rechtsstand-nicht-unterstuetzt" };
  if (voraussetzungen === "unbekannt") return { status: "klaerungsbedarf", grund: "voraussetzungen" };
  if (voraussetzungen !== "bestaetigt") return { status: "ausserhalb-umfang", grund: voraussetzungen };
  if (!umsaetzeVollstaendig) return { status: "klaerungsbedarf", grund: "umsatzdaten" };
  if (vorjahr.art === "unbekannt") return { status: "klaerungsbedarf", grund: "vorjahr" };
  if (vorjahr.art === "klaerungsbedarf") return { status: "klaerungsbedarf", grund: "vorjahres-umsatzsteuer" };
  if (vorjahr.art === "bestaetigt" && !istBetrag(vorjahr.umsatz)) return { status: "ungueltige-eingabe", feld: "vorjahresumsatz" };
  const fehler = pruefeUmsaetze(umsaetze, jahr);
  if (fehler) return fehler;

  const relevanteUmsaetze = umsaetze.filter(istRelevanterUmsatz);
  const jahresumsatz = relevanteUmsaetze.reduce((summe, umsatz) => summe + umsatz.grenzbetrag, 0);
  if (!istBetrag(jahresumsatz)) return { status: "ungueltige-eingabe", feld: "jahresumsatz" };

  const vorjahresgrenzeUeberschritten = vorjahr.art === "bestaetigt" && vorjahr.umsatz > stand.grenze;
  const ergebnisse = entscheideUmsaetze(relevanteUmsaetze, stand, vorjahresgrenzeUeberschritten);
  if (!Array.isArray(ergebnisse)) return ergebnisse;

  return {
    status: "ausgewertet",
    rechtsstand: stand.jahr,
    jahresumsatz,
    restBisGrenze: Math.max(0, stand.grenze - jahresumsatz),
    restBisToleranzgrenze: Math.max(0, stand.toleranzgrenze - jahresumsatz),
    vorjahresgrenzeUeberschritten,
    folgejahrVorjahresgrenzeUeberschritten: jahresumsatz > stand.grenze,
    umsaetze: [...ergebnisse, ...umsaetze.filter(({ art }) => art === "nicht-grenzrelevant").map(({ id }) => ({ id, status: "nicht-grenzrelevant" as const }))],
  };
}
