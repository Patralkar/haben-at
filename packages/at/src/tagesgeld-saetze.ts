import type { Cents, Millis } from "@haben/core";

/** Ein Rechtsstand des Inlandstagesgelds für betriebliche Reisen, gültig von bis einschließlich */
export interface TagesgeldStand {
  /** Kennung des Rechtsstands, bleibt fest, damit eine Buchung sagen kann, nach welchem Stand sie gerechnet ist */
  id: string;
  gueltigAb: string;
  gueltigBis: string;
  /** Volles Tagesgeld für 24 Stunden; ein Zwölftel davon je angefangene Stunde */
  tagessatz: Cents;
  /** Kürzung je geltend gemachtem Geschäftsessen (Mittag- oder Abendessen) auf einer Inlandsreise */
  kuerzungJeGeschaeftsessen: Cents;
  /** Mindestentfernung vom Mittelpunkt der Tätigkeit in Tausendsteln Kilometer, einfache Strecke */
  mindestentfernung: Millis;
  quelle: string;
}

/**
 * Die Rechtsstände ab 2025, als Daten. § 4 Abs. 5 EStG 1988 lässt Verpflegungsmehraufwand bei ausschließlich
 * betrieblich veranlassten Reisen bis zu den Beträgen aus § 26 Z 4 EStG 1988 zu. Seit 2025 sind das 30 € für
 * 24 Stunden (§ 26 Z 4 lit. b idF BGBl. I Nr. 144/2024, erstmals bei der Veranlagung 2025 für Sachverhalte nach dem
 * 31.12.2024, § 124b Z 468); vorher 26,40 €.
 *
 * Reisebegriff, Mindestentfernung, Zwölftel, eintägige Reisen und Geschäftsessen regelt nicht das Gesetz, sondern die
 * Verwaltungspraxis: EStR 2000 Rz 1378 wendet LStR 2002 Rz 278 bis 318 auf Reisen Selbständiger sinngemäß an.
 * LStR Rz 311 erkennt Tagesgeld auch für eintägige Reisen an und wendet VwGH 30.10.2001, 95/14/0013, nicht an.
 *
 * Ab 17.10.2026 gilt § 26 EStG 1988 idF BGBl. I Nr. 88/2026 mit unverändertem lit. b. Der letzte Stand endet am
 * 31.12.2026: Auch ab 1.1.2027 nennt lit. b 30 €, aber die LStR für 2027 sind noch nicht geprüft, und ohne bestätigten
 * Stand wird nicht gerechnet.
 */
export const TAGESGELD_STAENDE: readonly TagesgeldStand[] = [
  {
    id: "estg-2025-01",
    gueltigAb: "2025-01-01",
    gueltigBis: "2026-12-31",
    tagessatz: 3000,
    kuerzungJeGeschaeftsessen: 1500,
    mindestentfernung: 25_000,
    quelle:
      "§ 4 Abs. 5 und § 26 Z 4 lit. b EStG 1988 idF BGBl. I Nr. 144/2024, § 124b Z 468, " +
      "https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=26&FassungVom=2025-01-01, " +
      "ab 17.10.2026 idF BGBl. I Nr. 88/2026 mit unverändertem lit. b, " +
      "https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=26&FassungVom=2026-12-13; " +
      "EStR 2000 Rz 1378 iVm LStR 2002 Rz 278, 280, 300 bis 310, 311 und 314 (Fassung vom 18.12.2025), " +
      "LStR 2002 Rz 311 https://findok.bmf.gv.at/findok/volltext?dokumentId=f9e83b4c-0110-4705-a741-240b22984632&segmentId=0985320a-7471-48c7-956d-1298c524ae60",
  },
];
