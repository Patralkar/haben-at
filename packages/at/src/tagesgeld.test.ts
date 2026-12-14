import { describe, expect, it } from "vitest";
import { type EintaegigeInlandsreise, tagesgeldEintaegigeInlandsreise } from "./tagesgeld.ts";
import { TAGESGELD_STAENDE } from "./tagesgeld-saetze.ts";

/** Grundfall des Issues: 2026, mindestens 25 km, kein weiterer Mittelpunkt, kein Geschäftsessen */
function reise(abfahrt: string, rueckkehr: string, abweichend: Partial<EintaegigeInlandsreise> = {}): EintaegigeInlandsreise {
  return {
    abfahrt: abfahrt.includes("T") ? abfahrt : `2026-03-10T${abfahrt}`,
    rueckkehr: rueckkehr.includes("T") ? rueckkehr : `2026-03-10T${rueckkehr}`,
    entfernung: 150_000,
    einsatzort: "kein-weiterer-mittelpunkt",
    geschaeftsessen: { mittagessen: false, abendessen: false },
    ...abweichend,
  };
}

const MITTAGESSEN = { geschaeftsessen: { mittagessen: true, abendessen: false } };

// Testfälle 1 bis 14 aus https://github.com/Speicherstadt/haben-at/issues/35; Erwartungen aus § 26 Z 4 lit. b EStG 1988
// idF BGBl. I Nr. 144/2024 (§ 124b Z 468) sowie EStR 2000 Rz 1378 iVm LStR 2002 Rz 278, 280, 300 bis 310, 311 und 314
describe("Tagesgeld für eintägige betriebliche Inlandsreisen (#35)", () => {
  it("1: genau drei Stunden ergeben kein Tagesgeld", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "11:00"))).toEqual({ art: "kein-tagesgeld", grund: "hoechstens-drei-stunden", betrag: 0 });
  });

  it("2: drei Stunden und eine Minute ergeben vier Zwölftel, 10,00 €", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "11:01"))).toEqual({
      art: "betrag",
      stand: "estg-2025-01",
      dauerMinuten: 181,
      zwoelftel: 4,
      ausgangsbetrag: 1000,
      kuerzung: 0,
      betrag: 1000,
    });
  });

  it("3: 24,9 km maßgebliche Entfernung reichen nicht, auch wenn Hin- und Rückweg zusammen 49,8 km sind", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { entfernung: 24_900 }))).toEqual({
      art: "kein-tagesgeld",
      grund: "unter-mindestentfernung",
      betrag: 0,
    });
  });

  it("4: genau 25,0 km reichen, zehn Stunden ergeben 10/12, 25,00 €", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { entfernung: 25_000 }))).toMatchObject({ art: "betrag", zwoelftel: 10, betrag: 2500 });
  });

  it("5: genau elf Stunden ergeben 11/12, 27,50 €", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("07:00", "18:00"))).toMatchObject({ art: "betrag", zwoelftel: 11, betrag: 2750 });
  });

  it("6: ab der zwölften angefangenen Stunde das volle Tagesgeld von 30,00 €, auch bei Rückkehr um 21:00", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("07:00", "18:01"))).toMatchObject({ art: "betrag", zwoelftel: 12, betrag: 3000 });
    expect(tagesgeldEintaegigeInlandsreise(reise("07:00", "21:00"))).toMatchObject({ art: "betrag", zwoelftel: 12, betrag: 3000 });
  });

  it("7: Hartberg–Wien von 07:30 bis 17:45 ergibt 11/12, 27,50 €", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("07:30", "17:45"))).toEqual({
      art: "betrag",
      stand: "estg-2025-01",
      dauerMinuten: 615,
      zwoelftel: 11,
      ausgangsbetrag: 2750,
      kuerzung: 0,
      betrag: 2750,
    });
  });

  it("8: ein geltend gemachtes Geschäfts-Mittagessen kürzt um 15,00 € auf 12,50 €", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("07:30", "17:45", MITTAGESSEN))).toMatchObject({
      art: "betrag",
      ausgangsbetrag: 2750,
      kuerzung: 1500,
      betrag: 1250,
    });
  });

  it("9: die Kürzung reicht höchstens bis 0,00 €", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "11:01", MITTAGESSEN))).toMatchObject({
      art: "betrag",
      ausgangsbetrag: 1000,
      kuerzung: 1000,
      betrag: 0,
    });
  });

  it("Mittag- und Abendessen kürzen je 15,00 €", () => {
    const beide = { geschaeftsessen: { mittagessen: true, abendessen: true } };
    expect(tagesgeldEintaegigeInlandsreise(reise("07:00", "21:00", beide))).toMatchObject({ ausgangsbetrag: 3000, kuerzung: 3000, betrag: 0 });
    const abend = { geschaeftsessen: { mittagessen: false, abendessen: true } };
    expect(tagesgeldEintaegigeInlandsreise(reise("07:00", "21:00", abend))).toMatchObject({ kuerzung: 1500, betrag: 1500 });
  });

  it("10: am weiteren Mittelpunkt der Tätigkeit kein Tagesgeld, mit Grund", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("07:30", "17:45", { einsatzort: "weiterer-mittelpunkt" }))).toEqual({
      art: "kein-tagesgeld",
      grund: "weiterer-mittelpunkt",
      betrag: 0,
    });
  });

  it("11: ungeklärter Einsatzort bei sonst erfüllten Voraussetzungen: Prüfung erforderlich, kein Betrag", () => {
    const ergebnis = tagesgeldEintaegigeInlandsreise(reise("07:30", "17:45", { einsatzort: "ungeklaert" }));
    expect(ergebnis).toEqual({ art: "pruefung-erforderlich", grund: "einsatzort-ungeklaert" });
    expect(ergebnis).not.toHaveProperty("betrag");
  });

  it("ungeklärter Einsatzort, aber zu kurz oder zu nah: kein Tagesgeld statt Prüfung", () => {
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "11:00", { einsatzort: "ungeklaert" }))).toMatchObject({ grund: "hoechstens-drei-stunden" });
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { einsatzort: "ungeklaert", entfernung: 24_999 }))).toMatchObject({
      grund: "unter-mindestentfernung",
    });
  });

  it("12: vor 2025 und nach dem letzten bestätigten Stand wird nicht gerechnet", () => {
    const nichtUnterstuetzt = { art: "ungueltig", grund: "zeitraum-nicht-unterstuetzt" };
    expect(tagesgeldEintaegigeInlandsreise(reise("2024-12-31T08:00", "2024-12-31T11:01"))).toEqual(nichtUnterstuetzt);
    expect(tagesgeldEintaegigeInlandsreise(reise("2027-01-04T08:00", "2027-01-04T18:00"))).toEqual(nichtUnterstuetzt);
    expect(tagesgeldEintaegigeInlandsreise(reise("2025-01-01T08:00", "2025-01-01T11:01"))).toMatchObject({ betrag: 1000 });
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-12-31T08:00", "2026-12-31T11:01"))).toMatchObject({ betrag: 1000 });
  });

  it("13: Rückkehr am selben Tag vor oder zugleich mit der Abfahrt ist eine ungültige Zeitfolge", () => {
    const zeitfolge = { art: "ungueltig", grund: "ungueltige-zeitfolge" };
    expect(tagesgeldEintaegigeInlandsreise(reise("14:00", "09:00"))).toEqual(zeitfolge);
    expect(tagesgeldEintaegigeInlandsreise(reise("09:00", "09:00"))).toEqual(zeitfolge);
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-03-10T09:00", "2026-03-09T18:00"))).toEqual(zeitfolge);
  });

  it("14: Rückkehr an einem späteren Tag liegt außerhalb des ersten Umfangs, auch um Mitternacht", () => {
    const mehrtaegig = { art: "ungueltig", grund: "mehrtaegig" };
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-12-09T20:00", "2026-12-10T06:00"))).toEqual(mehrtaegig);
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-12-09T14:00", "2026-12-10T00:00"))).toEqual(mehrtaegig);
  });

  it("Zeitumstellung: gezählt wird die tatsächliche Dauer in Wiener Ortszeit", () => {
    // 29.3.2026: um 2:00 springt die Uhr auf 3:00; 01:00 bis 04:30 sind nur zweieinhalb Stunden
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-03-29T01:00", "2026-03-29T04:30"))).toMatchObject({ grund: "hoechstens-drei-stunden" });
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-03-29T01:00", "2026-03-29T05:01"))).toMatchObject({ dauerMinuten: 181, zwoelftel: 4 });
    // 25.10.2026: um 3:00 springt die Uhr auf 2:00; 01:00 bis 03:30 sind dreieinhalb Stunden
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-10-25T01:00", "2026-10-25T03:30"))).toMatchObject({ dauerMinuten: 210, zwoelftel: 4 });
    // ein Tag nach der Umstellung zählt wieder die Uhrzeit
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-10-26T01:00", "2026-10-26T03:30"))).toMatchObject({ grund: "hoechstens-drei-stunden" });
  });

  it("Zeitumstellung: eine Uhrzeit, die es nicht oder doppelt gibt, ist nicht eindeutig", () => {
    const uneindeutig = { art: "ungueltig", grund: "uhrzeit-nicht-eindeutig" };
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-03-29T02:30", "2026-03-29T12:00"))).toEqual(uneindeutig);
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-10-25T00:30", "2026-10-25T02:15"))).toEqual(uneindeutig);
    expect(tagesgeldEintaegigeInlandsreise(reise("2025-10-26T02:00", "2025-10-26T12:00"))).toEqual(uneindeutig);
  });

  it("ungültige Eingaben ergeben einen Prüfgrund statt eines Betrags", () => {
    const ungueltig = { art: "ungueltig", grund: "ungueltige-eingabe" };
    expect(tagesgeldEintaegigeInlandsreise(reise("2026-02-30T08:00", "2026-02-30T18:00"))).toEqual(ungueltig);
    expect(tagesgeldEintaegigeInlandsreise(reise("24:00", "18:00"))).toEqual(ungueltig);
    expect(tagesgeldEintaegigeInlandsreise(reise("8:00", "18:00"))).toEqual(ungueltig);
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00:00", "18:00"))).toEqual(ungueltig);
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { entfernung: -1 }))).toEqual(ungueltig);
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { entfernung: 25.5 }))).toEqual(ungueltig);
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { einsatzort: "unbekannt" as never }))).toEqual(ungueltig);
  });

  it("ungültige Eingaben, die der Typ ausschließt, werden zur Laufzeit erkannt", () => {
    const ungueltig = { art: "ungueltig", grund: "ungueltige-eingabe" };
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { entfernung: Number.NaN }))).toEqual(ungueltig);
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { entfernung: "25000" as never }))).toEqual(ungueltig);
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { abfahrt: 800 as never }))).toEqual(ungueltig);
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { geschaeftsessen: undefined as never }))).toEqual(ungueltig);
    const mittagessenAlsText = { geschaeftsessen: { mittagessen: "ja", abendessen: false } as never };
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", mittagessenAlsText))).toEqual(ungueltig);
    const ohneAbendessen = { geschaeftsessen: { mittagessen: false } as never };
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", ohneAbendessen))).toEqual(ungueltig);
  });

  it("Reihenfolge der Gründe: erst Dauer, dann Entfernung, dann Einsatzort", () => {
    const amMittelpunkt = { einsatzort: "weiterer-mittelpunkt" as const };
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "11:00", amMittelpunkt))).toMatchObject({ grund: "hoechstens-drei-stunden" });
    expect(tagesgeldEintaegigeInlandsreise(reise("08:00", "18:00", { ...amMittelpunkt, entfernung: 10_000 }))).toMatchObject({
      grund: "unter-mindestentfernung",
    });
    // ohne Rechtsstand zählt der Zeitraum vor allen anderen Gründen
    expect(tagesgeldEintaegigeInlandsreise(reise("2024-12-31T18:00", "2025-01-01T06:00"))).toMatchObject({ grund: "zeitraum-nicht-unterstuetzt" });
  });

  it("die Rechtsstände schließen lückenlos aneinander an, jeder mit glattem Zwölftel und Quelle", () => {
    for (const [i, stand] of TAGESGELD_STAENDE.entries()) {
      expect(stand.gueltigAb <= stand.gueltigBis).toBe(true);
      expect(stand.tagessatz % 12).toBe(0);
      for (const wert of [stand.tagessatz, stand.kuerzungJeGeschaeftsessen, stand.mindestentfernung]) expect(Number.isSafeInteger(wert)).toBe(true);
      expect(stand.quelle).toMatch(/§ 26 Z 4 lit\. b EStG 1988 .*https:\/\/www\.ris\.bka\.gv\.at\//);
      expect(stand.quelle).toMatch(/LStR 2002 Rz 311 .*https:\/\/findok\.bmf\.gv\.at\//);
      const naechster = TAGESGELD_STAENDE[i + 1];
      if (naechster) {
        const tagDanach = new Date(`${stand.gueltigBis}T00:00:00Z`);
        tagDanach.setUTCDate(tagDanach.getUTCDate() + 1);
        expect(naechster.gueltigAb).toBe(tagDanach.toISOString().slice(0, 10));
      }
    }
  });
});
