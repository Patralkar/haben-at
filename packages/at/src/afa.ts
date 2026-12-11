import type { Cents } from "@haben/core";
import { istKalenderdatum } from "./kilometergeld.ts";

export interface LineareAfaAnlage {
  afaBasis: Cents;
  nutzungsdauer: number;
  /** Tatsächlicher Nutzungsbeginn (JJJJ-MM-TT) oder null bei ausstehender Inbetriebnahme. */
  inbetriebnahme: string | null;
}

export interface LineareJahresAfa {
  afa: Cents;
  restbuchwert: Cents;
}

function kumulierteAfa(basis: bigint, halbjahre: bigint, nutzungsdauerHalbjahre: bigint): bigint {
  if (halbjahre <= 0n) return 0n;
  if (halbjahre >= nutzungsdauerHalbjahre) return basis;
  // Für nicht negative Beträge: einen halben Nenner addieren, dann ganzzahlig teilen.
  return (basis * halbjahre + nutzungsdauerHalbjahre / 2n) / nutzungsdauerHalbjahre;
}

/**
 * Lineare AfA und Restbuchwert zum Jahresende für ein durchgehend betrieblich genutztes,
 * bewegliches Anlagegut im Kalenderwirtschaftsjahr (§ 7 Abs. 1 und 2 EStG 1988).
 * Bei ungültigen Eingaben liefert die Funktion null.
 */
export function lineareJahresAfa({ afaBasis, nutzungsdauer, inbetriebnahme }: LineareAfaAnlage, jahr: number): LineareJahresAfa | null {
  if (!Number.isSafeInteger(afaBasis) || afaBasis < 0) return null;
  if (!Number.isSafeInteger(nutzungsdauer) || nutzungsdauer < 1) return null;
  if (!Number.isSafeInteger(jahr) || jahr < 1) return null;
  if (inbetriebnahme === null) return { afa: 0, restbuchwert: afaBasis };
  if (!istKalenderdatum(inbetriebnahme) || inbetriebnahme.startsWith("0000-")) return null;

  const startjahr = Number(inbetriebnahme.slice(0, 4));
  if (jahr < startjahr) return { afa: 0, restbuchwert: afaBasis };

  const halbjahreImErstenJahr = inbetriebnahme.slice(5) < "07-01" ? 2n : 1n;
  const halbjahreBisJahresende = 2n * BigInt(jahr - startjahr) + halbjahreImErstenJahr;
  const nutzungsdauerHalbjahre = 2n * BigInt(nutzungsdauer);
  const basis = BigInt(afaBasis);
  const bisJahresende = kumulierteAfa(basis, halbjahreBisJahresende, nutzungsdauerHalbjahre);
  const bisVorjahresende = kumulierteAfa(basis, halbjahreBisJahresende - 2n, nutzungsdauerHalbjahre);

  return { afa: Number(bisJahresende - bisVorjahresende), restbuchwert: Number(basis - bisJahresende) };
}
