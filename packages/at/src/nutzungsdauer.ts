import { ASSET_KIND_KEYS, type AssetKind } from "@haben/core";

/*
 * Quellen, Fassung zum Stand 13.12.2026:
 * - § 7 Abs. 1 EStG 1988 idF BGBl. I Nr. 96/2020: https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593
 * - § 8 Abs. 6 Z 1 EStG 1988 idF BGBl. I Nr. 96/2020: https://ris.bka.gv.at/eli/bgbl/1988/400/P8/NOR40225594
 * - EStR 2000 idF 31.03.2023, Rz 3113–3116 (Nutzungsdauer):
 *   https://findok.bmf.gv.at/findok/volltext?segmentId=3dca229b-0221-4d64-9b31-ab937a9f35d4
 * - EStR 2000 idF 31.03.2023, Rz 3208–3221 (Kraftfahrzeuge):
 *   https://findok.bmf.gv.at/findok/volltext?segmentId=a5c354a9-0ddc-48d2-9a7f-7962d16574a7
 */

/** § 8 Abs. 6 Z 1 EStG 1988: acht Jahre, hier in Halbjahren wie die Differenzmethode (EStR Rz 3218) */
const MINDESTNUTZUNGSDAUER_PKW_HALBJAHRE = 16;

/**
 * Einordnung eines Fahrzeugs der Anlageart `kfz` für § 8 Abs. 6 Z 1 EStG 1988. Ob ein Fahrzeug Pkw oder Kombi ist,
 * regelt die Verordnung BGBl. II Nr. 193/2002 (EStR Rz 3210); das entscheidet der Aufrufer.
 * - `pkw-kombi`, `neu`: stand weder beim Steuerpflichtigen noch beim Voreigentümer in Nutzung; Vorführwagen und
 *   Tageszulassungen zählen als neu (Rz 3216).
 * - `pkw-kombi`, `gebraucht`: beim Voreigentümer außerhalb des Umlaufvermögens genutzt (Rz 3218).
 *   `bisherigeNutzungHalbjahre` ist die Vornutzung nach der Halbjahresregel der Differenzmethode, im Zweifel ab
 *   Erstzulassung (Rz 3218 f.); drei volle Jahre sind 6.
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
  /** Vom Steuerpflichtigen geschätzte betriebsgewöhnliche (Rest-)Nutzungsdauer in ganzen Jahren, null wenn offen */
  nutzungsdauer: number | null;
  /** Nur bei `kfz`; fehlt sie dort, kann die Mindestnutzungsdauer nicht geprüft werden */
  fahrzeug?: FahrzeugeinordnungAT | null;
}

export type FehlendeAngabeAT = "nutzungsdauer" | "fahrzeugeinordnung";

export type NutzungsdauerPruefungAT =
  /** Eingabe für `lineareJahresAfa`; `mindestnutzungsdauerHalbjahre` nur, wenn § 8 Abs. 6 Z 1 eine Untergrenze setzt */
  | { ok: true; methode: "linear"; nutzungsdauer: number; mindestnutzungsdauerHalbjahre: number | null }
  | { ok: false; grund: "angaben-fehlen"; fehlend: FehlendeAngabeAT[] }
  | { ok: false; grund: "unter-mindestnutzungsdauer"; mindestnutzungsdauerHalbjahre: number }
  /** § 7 Abs. 1 EStG 1988: AfA nur bei einer Nutzung über mehr als ein Jahr */
  | { ok: false; grund: "nicht-mehrjaehrig" };

const istGanzzahlAb = (wert: unknown, minimum: number): wert is number => Number.isSafeInteger(wert) && (wert as number) >= minimum;

/** Halbjahre, die § 8 Abs. 6 Z 1 mindestens verlangt; 0 ohne Untergrenze, null bei ungültiger Einordnung */
function mindestHalbjahre(fahrzeug: FahrzeugeinordnungAT): number | null {
  switch (fahrzeug.art) {
    case "pkw-kombi":
      if (fahrzeug.zustand === "neu") return MINDESTNUTZUNGSDAUER_PKW_HALBJAHRE;
      if (fahrzeug.zustand !== "gebraucht" || !istGanzzahlAb(fahrzeug.bisherigeNutzungHalbjahre, 1)) return null;
      // Differenzmethode (Rz 3218): acht Jahre minus Vornutzung; danach bleibt keine Untergrenze (Rz 3220)
      return Math.max(0, MINDESTNUTZUNGSDAUER_PKW_HALBJAHRE - fahrzeug.bisherigeNutzungHalbjahre);
    case "pkw-kombi-ausnahme":
      return fahrzeug.ausnahme === "fahrschule" || fahrzeug.ausnahme === "personenbefoerderung" ? 0 : null;
    case "anderes":
      return 0;
    default:
      return null;
  }
}

/**
 * Prüft die Nutzungsdauer eines beweglichen Anlageguts für die reguläre lineare AfA in Österreich (#34). Die Methode ist
 * immer linear (§ 7 Abs. 1 EStG 1988); keine Anlageart führt zur deutschen Methode `digital` oder zu einer
 * vorgegebenen Dauer. Die Nutzungsdauer schätzt der Steuerpflichtige (EStR Rz 3115); die deutsche Einjahresregel
 * für Computerhardware und Software gilt nicht (Rz 3115 Z 3), deutsche AfA-Tabellen sind nur Hilfsmittel.
 * Bei gebrauchten Wirtschaftsgütern ist es die noch zu erwartende Nutzungsdauer (Rz 3116).
 *
 * Für Pkw und Kombi gilt die Mindestnutzungsdauer nach § 8 Abs. 6 Z 1, bei Gebrauchtfahrzeugen nach der
 * Differenzmethode (Rz 3218–3220). Sie ist eine Untergrenze: Eine längere geschätzte Dauer bleibt (Rz 3213).
 * Da `lineareJahresAfa` ganze Jahre rechnet, genügt eine Dauer, deren Halbjahre die Untergrenze erreichen.
 *
 * Fehlende Angaben und Prüfgründe kommen als `ok: false`; null bei ungültiger Eingabe. Ob ein Sofortabzug als
 * geringwertiges Wirtschaftsgut in Frage kommt, prüft diese Funktion nicht (#33).
 */
export function pruefeNutzungsdauerAT({ anlageart, nutzungsdauer, fahrzeug = null }: NutzungsdauerAngabeAT): NutzungsdauerPruefungAT | null {
  if (!(ASSET_KIND_KEYS as readonly string[]).includes(anlageart)) return null;
  if (nutzungsdauer !== null && !istGanzzahlAb(nutzungsdauer, 1)) return null;
  if (fahrzeug !== null && anlageart !== "kfz") return null;

  const untergrenze = fahrzeug === null ? 0 : mindestHalbjahre(fahrzeug);
  if (untergrenze === null) return null;

  const fehlend: FehlendeAngabeAT[] = [];
  if (nutzungsdauer === null) fehlend.push("nutzungsdauer");
  if (anlageart === "kfz" && fahrzeug === null) fehlend.push("fahrzeugeinordnung");
  if (nutzungsdauer === null || fehlend.length > 0) return { ok: false, grund: "angaben-fehlen", fehlend };

  const mindestnutzungsdauerHalbjahre = untergrenze > 0 ? untergrenze : null;
  if (mindestnutzungsdauerHalbjahre !== null && 2 * nutzungsdauer < mindestnutzungsdauerHalbjahre) {
    return { ok: false, grund: "unter-mindestnutzungsdauer", mindestnutzungsdauerHalbjahre };
  }
  if (nutzungsdauer < 2) return { ok: false, grund: "nicht-mehrjaehrig" };
  return { ok: true, methode: "linear", nutzungsdauer, mindestnutzungsdauerHalbjahre };
}
