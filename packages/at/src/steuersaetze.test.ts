import { type Cents, splitPrivateShare, type TaxRatePeriod, taxIncluded, taxOf } from "@haben/core";
import { describe, expect, it } from "vitest";
import { istRegulaererSteuersatzAT, STEUERSAETZE_AT, saetzeAm, steuersaetzeAmAT } from "./steuersaetze.ts";

const positiveSaetze = (datum: string) =>
  steuersaetzeAmAT(datum)
    ?.filter((s) => s.rate > 0)
    .map((s) => s.rate);

// Erwartungen aus § 10 Abs. 1 bis 3 UStG 1994 idF BGBl. I Nr. 3/2021 und idF BGBl. I Nr. 37/2026 (§ 28 Abs. 69)
describe("Steuersätze inländischer Eingangsbelege Österreich (#36)", () => {
  it("Rechtsstände nach Leistungsdatum: ab 2025 20, 10 und 13 %, ab 1.7.2026 zusätzlich 4,9 %", () => {
    expect(steuersaetzeAmAT("2024-12-31")).toBeNull();
    expect(positiveSaetze("2025-01-01")).toEqual([2000, 1000, 1300]);
    expect(positiveSaetze("2026-06-30")).toEqual([2000, 1000, 1300]);
    expect(positiveSaetze("2026-07-01")).toEqual([2000, 1000, 1300, 490]);
    expect(positiveSaetze("2026-12-31")).toEqual([2000, 1000, 1300, 490]);
  });

  it("ohne Enddatum im Gesetz gelten die Sätze auch nach 2026 weiter", () => {
    expect(positiveSaetze("2030-01-01")).toEqual([2000, 1000, 1300, 490]);
  });

  it("10 und 13 % nennen ab 1.7.2026 die Fassung BGBl. I Nr. 37/2026", () => {
    const quelle = (datum: string, satz: number) => steuersaetzeAmAT(datum)?.find((s) => s.rate === satz)?.source;
    for (const satz of [1000, 1300]) {
      expect(quelle("2026-06-30", satz)).toContain("BGBl. I Nr. 3/2021");
      expect(quelle("2026-07-01", satz)).toContain("BGBl. I Nr. 37/2026");
    }
  });

  it("0 % für Belege ohne ausgewiesene Umsatzsteuer bleibt wählbar und gilt als regulär", () => {
    expect(steuersaetzeAmAT("2025-01-01")?.at(-1)).toMatchObject({ kind: "zero", rate: 0 });
    expect(steuersaetzeAmAT("2026-07-01")?.at(-1)).toMatchObject({ kind: "zero", rate: 0 });
    expect(istRegulaererSteuersatzAT(0, "2026-07-01")).toBe(true);
  });

  it("20 % ist der Regelsatz, die übrigen positiven Sätze sind ermäßigt", () => {
    const am = steuersaetzeAmAT("2026-07-01") ?? [];
    expect(am.filter((s) => s.kind === "standard").map((s) => s.rate)).toEqual([2000]);
    expect(am.filter((s) => s.kind === "reduced").map((s) => s.rate)).toEqual([1000, 1300, 490]);
  });

  it("kein Rechtsstand bei ungültigem Datum", () => {
    expect(steuersaetzeAmAT("2026-02-30")).toBeNull();
    expect(steuersaetzeAmAT("1.7.2026")).toBeNull();
    expect(steuersaetzeAmAT("")).toBeNull();
  });

  it("maßgeblich ist das Leistungsdatum: Leistung am 30.6.2026 hat 10 % regulär, 4,9 % noch nicht", () => {
    expect(istRegulaererSteuersatzAT(1000, "2026-06-30")).toBe(true);
    expect(istRegulaererSteuersatzAT(490, "2026-06-30")).toBe(false);
    expect(istRegulaererSteuersatzAT(490, "2026-07-01")).toBe(true);
  });

  it("nicht reguläre Sätze und Zeiträume ohne Rechtsstand werden nicht ersetzt, auch nicht durch deutsche Sätze", () => {
    for (const satz of [1900, 700, 500, 1600, 780, 550]) expect(istRegulaererSteuersatzAT(satz, "2026-07-01")).toBe(false);
    expect(istRegulaererSteuersatzAT(2000, "2024-12-31")).toBe(false);
    expect(istRegulaererSteuersatzAT(2000, "2026-02-30")).toBe(false);
  });

  it("jeder Satz hat Gültigkeit und eine Quelle im RIS", () => {
    for (const satz of STEUERSAETZE_AT) {
      expect(satz.from).not.toBeNull();
      expect(satz.to === null || satz.from! <= satz.to).toBe(true);
      expect(satz.source).toMatch(/UStG 1994.*https:\/\/www\.ris\.bka\.gv\.at\//);
    }
  });
});

describe("Auswahl nach Gültigkeit", () => {
  const tabelle: TaxRatePeriod[] = [
    { kind: "reduced", rate: 1000, from: "2027-01-01", to: "2027-06-30", source: "alt" },
    { kind: "reduced", rate: 900, from: "2027-07-01", to: null, source: "neu" },
  ];

  it("der letzte Tag eines Rechtsstands gehört dazu, der Folgetag nicht", () => {
    expect(saetzeAm(tabelle, "2027-06-30")?.map((s) => s.rate)).toEqual([1000]);
    expect(saetzeAm(tabelle, "2027-07-01")?.map((s) => s.rate)).toEqual([900]);
    expect(saetzeAm(tabelle, "2026-12-31")).toBeNull();
  });
});

// Die Beträge rechnet Haben (taxOf, taxIncluded, splitPrivateShare); hier die Werte aus dem Issue
describe("Beträge zu den österreichischen Sätzen (#36)", () => {
  const netto: Cents = 10_000;

  it("je 100 € netto: 120,00, 110,00, 113,00 und 104,90 € brutto, zusammen 447,90 €", () => {
    const brutto = (positiveSaetze("2026-07-01") ?? []).map((satz) => netto + taxOf(netto, satz));
    expect(brutto).toEqual([12_000, 11_000, 11_300, 10_490]);
    expect(brutto.reduce((a, b) => a + b, 0)).toBe(44_790);
  });

  it("Rundung zu 4,9 %: 5,00 € netto ergeben 0,25 € Steuer, 104,90 € brutto 100,00 € netto und 4,90 € Steuer", () => {
    // 500 × 4,9 % = 24,5 Cent, kaufmännisch 25
    expect(taxOf(500, 490)).toBe(25);
    const steuer = taxIncluded(10_490, 490);
    expect(steuer).toBe(490);
    expect(10_490 - steuer).toBe(10_000);
  });

  it("Handyrechnung 60 € brutto zu 20 %, 70 % betrieblich: Privatentnahme 18 € mit und ohne Vorsteuerabzug", () => {
    const brutto: Cents = 6000;
    const steuer = taxIncluded(brutto, 2000);
    expect(steuer).toBe(1000);
    // mit Vorsteuerabzug: Aufwand 35 €, Vorsteuer 7 €, Privatentnahme 15 € + 3 €
    const aufwand = splitPrivateShare(brutto - steuer, 30);
    const vorsteuer = splitPrivateShare(steuer, 30);
    expect([aufwand.business, vorsteuer.business, aufwand.private + vorsteuer.private]).toEqual([3500, 700, 1800]);
    // ohne Vorsteuerabzug bleibt die Steuer im Aufwand: 42 € und 18 € privat; der Satz am Beleg bleibt 20 %
    expect(splitPrivateShare(brutto, 30)).toEqual({ business: 4200, private: 1800 });
    // beide Varianten verteilen die ganze Verbindlichkeit von 60 €
    expect(aufwand.business + vorsteuer.business + aufwand.private + vorsteuer.private).toBe(brutto);
  });
});
