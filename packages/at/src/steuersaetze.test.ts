import { type Cents, splitPrivateShare, taxIncluded, taxOf } from "@haben/core";
import { describe, expect, it } from "vitest";
import { istRegulaererSteuersatzAT, STEUERSAETZE_AT, steuersaetzeAmAT } from "./steuersaetze.ts";

const positiveSaetze = (datum: string) =>
  steuersaetzeAmAT(datum)
    ?.filter((s) => s.rate > 0)
    .map((s) => s.rate);

// Erwartungen aus § 10 Abs. 1 bis 3 UStG 1994 idF BGBl. I Nr. 3/2021 und Abs. 1a idF BGBl. I Nr. 37/2026 (§ 28 Abs. 69)
describe("Steuersätze inländischer Eingangsbelege Österreich (#36)", () => {
  it("Rechtsstände nach Leistungsdatum: ab 2025 20, 10 und 13 %, ab 1.7.2026 zusätzlich 4,9 %", () => {
    expect(steuersaetzeAmAT("2024-12-31")).toBeNull();
    expect(positiveSaetze("2025-01-01")).toEqual([2000, 1000, 1300]);
    expect(positiveSaetze("2026-06-30")).toEqual([2000, 1000, 1300]);
    expect(positiveSaetze("2026-07-01")).toEqual([2000, 1000, 1300, 490]);
    expect(positiveSaetze("2026-12-31")).toEqual([2000, 1000, 1300, 490]);
  });

  it("0 % für Belege ohne ausgewiesene Umsatzsteuer bleibt wählbar", () => {
    expect(steuersaetzeAmAT("2025-01-01")?.at(-1)).toMatchObject({ kind: "zero", rate: 0 });
    expect(steuersaetzeAmAT("2026-07-01")?.at(-1)).toMatchObject({ kind: "zero", rate: 0 });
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

  it("maßgeblich ist das Leistungsdatum: Lieferung 30.6.2026, Rechnung 5.7.2026 bleibt bei 10 %, 4,9 % gibt es dort nicht", () => {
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

  it("Beträge mit der Rechnung aus Haben: je 100 € netto ergeben 47,90 € Steuer und 447,90 € brutto", () => {
    const netto: Cents = 10_000;
    const saetze = positiveSaetze("2026-07-01") ?? [];
    const steuern = saetze.map((satz) => taxOf(netto, satz));
    expect(steuern).toEqual([2000, 1000, 1300, 490]);
    const steuer = steuern.reduce((a, b) => a + b, 0);
    expect(steuer).toBe(4790);
    expect(saetze.length * 10_000 + steuer).toBe(44_790);
  });

  it("Rundung zu 4,9 %: 5,00 € netto ergeben 0,25 € Steuer, 104,90 € brutto enthalten 4,90 €", () => {
    // 500 × 4,9 % = 24,5 Cent, kaufmännisch 25
    expect(taxOf(500, 490)).toBe(25);
    expect(taxIncluded(10_490, 490)).toBe(490);
  });

  it("Handyrechnung 60 € brutto zu 20 %, 30 % privat: Aufteilung mit dem Privatanteil aus Haben", () => {
    const netto = 5000;
    const steuer = taxIncluded(6000, 2000);
    expect(steuer).toBe(1000);
    // mit Vorsteuerabzug: Aufwand und Vorsteuer betrieblich, Privatentnahme brutto
    expect(splitPrivateShare(netto, 30)).toEqual({ business: 3500, private: 1500 });
    expect(splitPrivateShare(steuer, 30)).toEqual({ business: 700, private: 300 });
    // ohne Vorsteuerabzug: die Steuer bleibt im Aufwand, der Satz am Beleg bleibt 20 %
    expect(splitPrivateShare(6000, 30)).toEqual({ business: 4200, private: 1800 });
  });
});
