import { ASSET_KIND_KEYS, type AssetKind } from "@haben/core";

/*
 * Quellen, Fassung zum Stand 13.12.2026:
 * - § 7 Abs. 1 EStG 1988 idF BGBl. I Nr. 96/2020: https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593
 * - § 8 Abs. 6 Z 1 EStG 1988 idF BGBl. I Nr. 96/2020: https://ris.bka.gv.at/eli/bgbl/1988/400/P8/NOR40225594
 * - EStR 2000 idF 21.04.2026 (Abschnitte unverändert seit 31.03.2023), Rz 3113–3116 (Nutzungsdauer):
 *   https://findok.bmf.gv.at/findok/volltext?segmentId=2b989452-a3e8-4888-bc53-f85ac4bf911e
 * - EStR 2000 idF 21.04.2026 (Abschnitte unverändert seit 31.03.2023), Rz 3208–3221 (Kraftfahrzeuge):
 *   https://findok.bmf.gv.at/findok/volltext?segmentId=71e11511-7211-4f92-9563-6b8f8bfc113c
 */

/** § 8 Abs. 6 Z 1 EStG 1988: acht Jahre, hier in Halbjahren wie die Differenzmethode (EStR Rz 3218) */
const MINDESTNUTZUNGSDAUER_PKW_HALBJAHRE = 16;

/**
 * Einordnung eines Fahrzeugs der Anlageart `kfz` für § 8 Abs. 6 Z 1 EStG 1988. Ob ein Fahrzeug Pkw oder Kombi ist,
 * regelt die Verordnung BGBl. II Nr. 193/2002 (EStR Rz 3210); das entscheidet der Aufrufer.
 * - `pkw-kombi`, `neu`: stand vor der Zuführung zum Anlagevermögen weder beim Steuerpflichtigen noch beim
 *   Voreigentümer in Nutzung; Tageszulassungen und Vorführwagen zählen als neu (Rz 3216).
 * - `pkw-kombi`, `gebraucht`: stand vor der Zuführung zum Anlagevermögen in Nutzung, beim Voreigentümer außerhalb des
 *   Umlaufvermögens oder beim Steuerpflichtigen selbst, etwa vor einer Einlage (§ 8 Abs. 6 Z 1, Rz 3218).
 *   `bisherigeNutzungHalbjahre` ist die Vornutzung nach der Halbjahresregel der Differenzmethode, im Zweifel ab
 *   Erstzulassung (Rz 3218 f.); drei volle Jahre sind 6. Ein Vorführwagen, der länger als sechs Monate eingesetzt
 *   war, darf mit 1 Halbjahr Vornutzung angegeben werden (Rz 3216).
 * - `pkw-kombi-ausnahme`: Fahrschulkraftfahrzeug oder zu mindestens 80 % der gewerblichen Personenbeförderung
 *   (§ 8 Abs. 6 Z 1, Rz 3211). Gewerbliche Vermietung, etwa Leasing, ist keine Ausnahme.
 * - `anderes`: kein Pkw oder Kombi, etwa Lkw oder Kleinbus; allgemeine Nutzungsdauer nach § 7 (Rz 3212).
 */
export type FahrzeugeinordnungAT =
  | { art: "pkw-kombi"; zustand: "neu" }
  | { art: "pkw-kombi"; zustand: "gebraucht"; bisherigeNutzungHalbjahre: number }
  | { art: "pkw-kombi-ausnahme"; ausnahme: "fahrschule" | "personenbefoerderung" }
  | { art: "anderes" };

export interface NutzungsdauerAngabeAT {
  anlageart: AssetKind;
  /** Vom Steuerpflichtigen geschätzte betriebsgewöhnliche Nutzungsdauer in ganzen Jahren, bei gebrauchten Gütern die
   *  Restnutzungsdauer (Rz 3116); null, wenn sie noch fehlt */
  nutzungsdauer: number | null;
  /** Nur bei `kfz`; fehlt sie dort, kann die Mindestnutzungsdauer nicht geprüft werden */
  fahrzeug?: FahrzeugeinordnungAT | null;
}

export type FehlendeAngabeAT = "nutzungsdauer" | "fahrzeugeinordnung";

export type NutzungsdauerPruefungAT =
  /**
   * Eingabe für `lineareJahresAfa`. `mindestnutzungsdauerHalbjahre` ist die Untergrenze für diese Anlage nach
   * § 8 Abs. 6 Z 1, beim Gebrauchtfahrzeug also die verbleibende nach der Differenzmethode; null ohne Untergrenze.
   */
  | { ok: true; methode: "linear"; nutzungsdauer: number; mindestnutzungsdauerHalbjahre: number | null }
  | { ok: false; grund: "angaben-fehlen"; fehlend: FehlendeAngabeAT[] }
  | { ok: false; grund: "unter-mindestnutzungsdauer"; mindestnutzungsdauerHalbjahre: number }
  /** § 7 Abs. 1 EStG 1988: AfA nur bei einer Nutzung über mehr als ein Jahr */
  | { ok: false; grund: "nicht-mehrjaehrig" };

const istGanzzahlAb = (wert: unknown, minimum: number): wert is number => Number.isSafeInteger(wert) && (wert as number) >= minimum;

/** Halbjahre, die § 8 Abs. 6 Z 1 mindestens verlangt; 0 oder weniger heißt keine Untergrenze, null ungültig */
function mindestHalbjahre(fahrzeug: FahrzeugeinordnungAT): number | null {
  switch (fahrzeug.art) {
    case "pkw-kombi":
      if (fahrzeug.zustand === "neu") return MINDESTNUTZUNGSDAUER_PKW_HALBJAHRE;
      if (fahrzeug.zustand !== "gebraucht" || !istGanzzahlAb(fahrzeug.bisherigeNutzungHalbjahre, 1)) return null;
      // Differenzmethode (Rz 3218): acht Jahre minus Vornutzung; nach acht Jahren Vornutzung keine Untergrenze (Rz 3220)
      return MINDESTNUTZUNGSDAUER_PKW_HALBJAHRE - fahrzeug.bisherigeNutzungHalbjahre;
    case "pkw-kombi-ausnahme":
      return fahrzeug.ausnahme === "fahrschule" || fahrzeug.ausnahme === "personenbefoerderung" ? 0 : null;
    case "anderes":
      return 0;
    default:
      return null;
  }
}

/**
 * Prüft die Nutzungsdauer eines beweglichen Anlageguts für die reguläre lineare AfA in Österreich (#34). Keine
 * Anlageart führt zur deutschen Methode `digital` oder zu einer vorgegebenen Dauer: Die Nutzungsdauer schätzt der
 * Steuerpflichtige (EStR Rz 3115), die deutsche Einjahresregel für Computerhardware und Software gilt nicht
 * (Rz 3115 Z 3), deutsche AfA-Tabellen sind nur Hilfsmittel. Die degressive AfA nach § 7 Abs. 1a EStG 1988 prüft
 * die Funktion nicht.
 *
 * Für Pkw und Kombi gilt die Mindestnutzungsdauer nach § 8 Abs. 6 Z 1, bei Gebrauchtfahrzeugen nach der
 * Differenzmethode (Rz 3218–3220). Sie ist eine Untergrenze: Eine längere geschätzte Dauer bleibt (Rz 3213).
 * Da `lineareJahresAfa` ganze Jahre rechnet, erfüllt eine Untergrenze mit halbem Jahr erst das nächste ganze Jahr.
 *
 * Reihenfolge der Gründe für `ok: false`: fehlende Angaben, dann die Untergrenze, dann `nicht-mehrjaehrig`. Null bei
 * ungültiger Eingabe. Ob ein Sofortabzug als geringwertiges Wirtschaftsgut in Frage kommt, prüft sie nicht (#33).
 */
export function pruefeNutzungsdauerAT({ anlageart, nutzungsdauer, fahrzeug = null }: NutzungsdauerAngabeAT): NutzungsdauerPruefungAT | null {
  if (!(ASSET_KIND_KEYS as readonly string[]).includes(anlageart)) return null;
  if (nutzungsdauer !== null && !istGanzzahlAb(nutzungsdauer, 1)) return null;
  if (fahrzeug !== null && anlageart !== "kfz") return null;

  const untergrenze = fahrzeug === null ? 0 : mindestHalbjahre(fahrzeug);
  if (untergrenze === null) return null;

  const fehlend = (["nutzungsdauer", "fahrzeugeinordnung"] as const).filter((angabe) =>
    angabe === "nutzungsdauer" ? nutzungsdauer === null : anlageart === "kfz" && fahrzeug === null,
  );
  // `nutzungsdauer === null` steckt schon in `fehlend`, steht hier aber für TypeScript
  if (fehlend.length > 0 || nutzungsdauer === null) return { ok: false, grund: "angaben-fehlen", fehlend };

  const mindestnutzungsdauerHalbjahre = untergrenze > 0 ? untergrenze : null;
  if (mindestnutzungsdauerHalbjahre !== null && 2 * nutzungsdauer < mindestnutzungsdauerHalbjahre) {
    return { ok: false, grund: "unter-mindestnutzungsdauer", mindestnutzungsdauerHalbjahre };
  }
  if (nutzungsdauer < 2) return { ok: false, grund: "nicht-mehrjaehrig" };
  return { ok: true, methode: "linear", nutzungsdauer, mindestnutzungsdauerHalbjahre };
}
