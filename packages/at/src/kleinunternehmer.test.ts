import { describe, expect, it } from "vitest";
import { type KleinunternehmerEingabeAT, type KleinunternehmerUmsatzAT, pruefeKleinunternehmerAT } from "./index.ts";

const umsatz = (id: string, grenzbetrag: number, leistungsdatum = "2026-03-01", reihenfolgeAmTag?: number): KleinunternehmerUmsatzAT => ({
  id,
  art: "grenzrelevant",
  grenzbetrag,
  leistungsdatum,
  reihenfolgeAmTag,
});

const pruefe = (umsaetze: readonly KleinunternehmerUmsatzAT[], eingabe: Partial<KleinunternehmerEingabeAT> = {}) =>
  pruefeKleinunternehmerAT({
    jahr: 2026,
    vorjahr: { art: "bestaetigt", umsatz: 4_800_000 },
    voraussetzungen: "bestaetigt",
    umsaetzeVollstaendig: true,
    umsaetze,
    ...eingabe,
  });

const zweiUmsaetze = (vorher: number, danach: number) => [umsatz("vorher", vorher, "2026-01-15"), umsatz("danach", danach)];
const befreit = "befreit";
const toleranz = "befreit-mit-toleranz";
const keineBefreiung = "keine-ku-befreiung";

describe("Umsatzgrenzen in Cent (§ 6 Abs. 1 Z 27 UStG, RIS NOR40265466, NOR40269912, NOR40273856)", () => {
  it.each([
    ["A01", 4_800_000, 5_499_999, befreit],
    ["A02", 4_800_000, 5_500_000, befreit],
    ["A03", 4_800_000, 5_500_001, toleranz],
    ["A04", 4_800_000, 6_049_999, toleranz],
    ["A05", 4_800_000, 6_050_000, toleranz],
    ["A07", 5_499_999, 1_000_000, befreit],
    ["A08", 5_500_000, 1_000_000, befreit],
    ["A09", 5_500_001, 1_000_000, keineBefreiung],
    ["A10", 5_700_000, 100_000, keineBefreiung],
    ["A11", 6_050_000, 100_000, keineBefreiung],
  ])("%s: Vorjahr %i und laufendes Jahr %i", (_id, vorjahr, laufend, status) => {
    expect(pruefe([umsatz("u", laufend)], { vorjahr: { art: "bestaetigt", umsatz: vorjahr } })).toMatchObject({
      status: "ausgewertet",
      jahresumsatz: laufend,
      folgejahrVorjahresgrenzeUeberschritten: laufend > 5_500_000,
      umsaetze: [{ id: "u", status }],
    });
  });

  it("A06: Ein Cent über der Toleranzgrenze liefert keine bestätigte Befreiung", () => {
    expect(pruefe(zweiUmsaetze(6_050_000, 1))).toMatchObject({
      status: "ausgewertet",
      jahresumsatz: 6_050_001,
      restBisToleranzgrenze: 0,
      umsaetze: [
        { id: "vorher", status: toleranz },
        { id: "danach", status: "klaerungsbedarf", grund: "toleranzgrenze-ueberschritten" },
      ],
    });
  });
});

describe("Zeitliche Abfolge (USP zur Kleinunternehmerregelung, UStR Rz 995–996)", () => {
  it("B01: 54.000 € plus 3.000 € bleiben in der Toleranz", () => {
    expect(pruefe(zweiUmsaetze(5_400_000, 300_000))).toMatchObject({
      status: "ausgewertet",
      jahresumsatz: 5_700_000,
      restBisGrenze: 0,
      restBisToleranzgrenze: 350_000,
      folgejahrVorjahresgrenzeUeberschritten: true,
      umsaetze: [
        { id: "vorher", status: befreit },
        { id: "danach", status: toleranz },
      ],
    });
  });

  it("B02: 60.000 € plus 2.000 €, Behandlung der gesamten auslösenden Leistung offen", () => {
    expect(pruefe(zweiUmsaetze(6_000_000, 200_000))).toMatchObject({
      jahresumsatz: 6_200_000,
      umsaetze: [{ status: toleranz }, { id: "danach", status: "klaerungsbedarf", grund: "toleranzgrenze-ueberschritten" }],
    });
  });

  it("B03: spätere Umsätze nach der Überschreitung verlieren die KU-Befreiung", () => {
    expect(pruefe([...zweiUmsaetze(6_000_000, 200_000), umsatz("spaeter", 1, "2026-04-01")])).toMatchObject({
      umsaetze: [{ status: toleranz }, { status: "klaerungsbedarf" }, { id: "spaeter", status: keineBefreiung }],
    });
  });

  it("B04: spätere Überschreitung ändert frühere Befreiung nicht", () => {
    expect(pruefe(zweiUmsaetze(5_400_000, 700_000))).toMatchObject({
      umsaetze: [{ id: "vorher", status: befreit }, { status: "klaerungsbedarf" }],
    });
  });

  it("B05: Dezemberleistung gehört trotz Rechnung und Zahlung 2026 zu 2025", () => {
    expect(pruefe([umsatz("leistung", 400_000, "2025-12-20")], { jahr: 2025 })).toMatchObject({ jahresumsatz: 400_000 });
    expect(pruefe([])).toMatchObject({ jahresumsatz: 0 });
  });

  it("B06: Anzahlung 2025 und Gesamtleistung 2026 zählen einmal im Leistungsjahr", () => {
    // Ohne ausgeführte Teilleistung 2025 erhält die Auswertung nur die Leistung über 5.000 €.
    expect(pruefe([], { jahr: 2025 })).toMatchObject({ jahresumsatz: 0 });
    expect(pruefe([umsatz("gesamtleistung", 500_000, "2026-02-01")])).toMatchObject({ jahresumsatz: 500_000 });
  });

  it("B07: drei Teilzahlungen werden als eine ausgeführte Leistung über 6.000 € übergeben", () => {
    expect(pruefe([umsatz("gesamtleistung", 600_000)])).toMatchObject({ jahresumsatz: 600_000, umsaetze: [{ id: "gesamtleistung" }] });
  });

  it("B08: Leistungsdatum fehlt", () => {
    expect(pruefe([{ ...umsatz("u", 1), leistungsdatum: null }])).toEqual({
      status: "klaerungsbedarf",
      grund: "leistungsdatum",
      umsatzId: "u",
    });
  });

  it("B09: unbekannte Reihenfolge ändert die möglichen Einzelstatus", () => {
    expect(pruefe([umsatz("vorher", 5_499_999, "2026-01-01"), umsatz("a", 1), umsatz("b", 1)])).toMatchObject({
      status: "klaerungsbedarf",
      grund: "reihenfolge",
    });
  });
});

describe("Umsatzermittlung (§ 1 Abs. 1 Z 1 und 2, § 6 Abs. 1 Z 27 UStG)", () => {
  it("C01: keine fiktive USt aus 56.000 € herausrechnen", () => {
    expect(pruefe([umsatz("u", 5_600_000)])).toMatchObject({ jahresumsatz: 5_600_000, umsaetze: [{ status: toleranz }] });
  });

  it("C02: Vorjahresbasis aus 55.000 € Entgelt und 11.000 € USt bedarf Bestätigung", () => {
    expect(pruefe([], { vorjahr: { art: "klaerungsbedarf", grund: "tatsaechliche-umsatzsteuer" } })).toEqual({
      status: "klaerungsbedarf",
      grund: "vorjahres-umsatzsteuer",
    });
  });

  it.each([
    ["C03", "Anlagenverkauf als bestätigtes Hilfsgeschäft"],
    ["C04", "eingangsseitiges Reverse Charge"],
    ["C05", "innergemeinschaftlicher Erwerb"],
    ["C08", "gesetzlich ausgenommene Heilbehandlung"],
    ["C09", "bestätigte im Ausland steuerbare Leistung"],
  ])("%s: %s wird fachlich ausgeklammert", (id) => {
    expect(pruefe([{ id, art: "nicht-grenzrelevant", leistungsdatum: null }])).toMatchObject({
      jahresumsatz: 0,
      umsaetze: [{ id, status: "nicht-grenzrelevant" }],
    });
  });

  it.each([
    ["C06", "B2B"],
    ["C07", "B2C"],
  ])("%s: gewöhnlicher inländischer %s-Umsatz zählt vollständig", (id) => {
    expect(pruefe([umsatz(id, 500_000)])).toMatchObject({ jahresumsatz: 500_000, umsaetze: [{ id, status: befreit }] });
  });

  it("C10: mehrere Tätigkeiten desselben Unternehmers werden zusammen betrachtet", () => {
    expect(pruefe(zweiUmsaetze(3_000_000, 2_700_000))).toMatchObject({ jahresumsatz: 5_700_000, umsaetze: [{ status: befreit }, { status: toleranz }] });
  });

  it("C11: steuerliche Einordnung fehlt", () => {
    expect(pruefe([{ id: "u", art: "klaerungsbedarf", grund: "einordnung", leistungsdatum: "2026-01-01" }])).toEqual({
      status: "klaerungsbedarf",
      grund: "einordnung",
      umsatzId: "u",
    });
  });

  it("C12: ungeklärter Fixpreis von 550 € bei bisher 60.000 €", () => {
    expect(pruefe([umsatz("vorher", 6_000_000), { id: "preis", art: "klaerungsbedarf", grund: "fixpreis", leistungsdatum: "2026-04-01" }])).toEqual({
      status: "klaerungsbedarf",
      grund: "fixpreis",
      umsatzId: "preis",
    });
  });
});

describe("Kalenderjahre und Gründung (§ 6 Abs. 1 Z 27, § 28 Abs. 64 und 65 UStG)", () => {
  it.each([
    ["D01", "2026-10-01", 5_000_000, befreit],
    ["D02", "2026-12-01", 5_800_000, toleranz],
  ])("%s: bestätigte Gründung am %s ohne Kürzung", (_id, tag, betrag, status) => {
    expect(pruefe([umsatz("u", betrag, tag)], { vorjahr: { art: "neugruendung" } })).toMatchObject({
      vorjahresgrenzeUeberschritten: false,
      umsaetze: [{ status }],
    });
  });

  it("D03: 60.000 € relevanter Umsatz 2024 schließen 2025 aus (USP-Beispiel)", () => {
    expect(pruefe([umsatz("u", 4_900_000, "2025-06-01")], { jahr: 2025, vorjahr: { art: "bestaetigt", umsatz: 6_000_000 } })).toMatchObject({
      rechtsstand: 2025,
      vorjahresgrenzeUeberschritten: true,
      umsaetze: [{ status: keineBefreiung }],
    });
  });

  it("D04: 57.000 € Umsatz 2025 schließen 2026 aus", () => {
    expect(pruefe([umsatz("u", 1)], { vorjahr: { art: "bestaetigt", umsatz: 5_700_000 } })).toMatchObject({
      rechtsstand: 2026,
      umsaetze: [{ status: keineBefreiung }],
    });
  });

  it("D05: 57.000 € in 2025, 40.000 € in 2026, 2027 noch ohne freigegebenen Rechtsstand", () => {
    const ergebnis2026 = pruefe([umsatz("u", 4_000_000)], { vorjahr: { art: "bestaetigt", umsatz: 5_700_000 } });
    expect(ergebnis2026).toMatchObject({ jahresumsatz: 4_000_000, folgejahrVorjahresgrenzeUeberschritten: false });
    expect(pruefe([], { jahr: 2027, vorjahr: { art: "bestaetigt", umsatz: 4_000_000 } })).toEqual({ status: "rechtsstand-nicht-unterstuetzt" });
  });

  it("D06: Softwarewechsel ohne Vorjahresdaten", () => {
    expect(pruefe([umsatz("u", 1)], { vorjahr: { art: "unbekannt" } })).toEqual({ status: "klaerungsbedarf", grund: "vorjahr" });
  });

  it.each([
    ["D07", 2024],
    ["D08", 2028],
  ])("%s: Prüfjahr %i ohne Rechtsstand", (_id, jahr) => {
    expect(pruefe([], { jahr })).toEqual({ status: "rechtsstand-nicht-unterstuetzt" });
  });
});

describe("Validierung und Umfang", () => {
  it("E01: bestätigter Vorjahresumsatz von 0 € ist gültig", () => {
    expect(pruefe([umsatz("u", 1)], { vorjahr: { art: "bestaetigt", umsatz: 0 } })).toMatchObject({ umsaetze: [{ status: befreit }] });
  });

  it("E02: unbekanntes Vorjahr wird nicht als Null gewertet", () => {
    expect(pruefe([], { vorjahr: { art: "unbekannt" } })).toEqual({ status: "klaerungsbedarf", grund: "vorjahr" });
  });

  it("E03: ungültiges Kalenderdatum", () => {
    const ergebnis = { status: "ungueltige-eingabe", feld: "leistungsdatum", umsatzId: "u" };
    expect(pruefe([umsatz("u", 1, "2026-02-29")])).toEqual(ergebnis);
    expect(pruefe([umsatz("u", 1, "0000-01-01")])).toEqual(ergebnis);
  });

  it("E04: Bruchteile von Cent sind ungültig", () => {
    expect(pruefe([umsatz("u", 1.5)])).toMatchObject({ status: "ungueltige-eingabe", feld: "grenzbetrag", umsatzId: "u" });
  });

  it("E05: unsicherer ganzzahliger Betrag ist ungültig", () => {
    expect(pruefe([umsatz("u", Number.MAX_SAFE_INTEGER + 1)])).toMatchObject({ status: "ungueltige-eingabe", feld: "grenzbetrag", umsatzId: "u" });
  });

  it("E06: nachträgliche Entgeltminderung mit ungeklärter Behandlung", () => {
    expect(pruefe([{ id: "g", art: "klaerungsbedarf", grund: "korrektur", leistungsdatum: "2026-04-01" }])).toEqual({
      status: "klaerungsbedarf",
      grund: "korrektur",
      umsatzId: "g",
    });
  });

  it.each([
    ["E07", "regelbesteuerungsoption"],
    ["E08", "eu-verfahren"],
  ] as const)("%s: %s liegt außerhalb des Umfangs", (_id, voraussetzungen) => {
    expect(pruefe([], { voraussetzungen })).toEqual({ status: "ausserhalb-umfang", grund: voraussetzungen });
  });

  it.each([
    ["E09", 4_399_999],
    ["E10", 4_400_000],
  ])("%s: bei %i Cent ist die Vorwarnung noch keine beschlossene Produktfunktion", (_id, betrag) => {
    expect(pruefe([umsatz("u", betrag)])).toEqual({
      status: "ausgewertet",
      rechtsstand: 2026,
      jahresumsatz: betrag,
      restBisGrenze: 5_500_000 - betrag,
      restBisToleranzgrenze: 6_050_000 - betrag,
      vorjahresgrenzeUeberschritten: false,
      folgejahrVorjahresgrenzeUeberschritten: false,
      umsaetze: [{ id: "u", status: befreit }],
    });
  });

  it("erkennt den Überlauf einer Summe einzeln sicherer Centbeträge", () => {
    expect(pruefe(zweiUmsaetze(Number.MAX_SAFE_INTEGER, 1))).toEqual({ status: "ungueltige-eingabe", feld: "jahresumsatz" });
  });

  it("weist doppelte Umsatz-IDs zurück", () => {
    expect(pruefe([umsatz("u", 1), umsatz("u", 1)])).toEqual({ status: "ungueltige-eingabe", feld: "id", umsatzId: "u" });
  });

  it("ordnet vertauschte Eingaben zeitlich, ohne das übergebene Array zu ändern", () => {
    const umsaetze = Object.freeze(zweiUmsaetze(5_400_000, 300_000).reverse());
    expect(pruefe(umsaetze)).toMatchObject({
      umsaetze: [
        { id: "vorher", status: befreit },
        { id: "danach", status: toleranz },
      ],
    });
    expect(umsaetze[0]?.id).toBe("danach");
  });

  it("entscheidet gleichdatierte Leistungen ohne Reihenfolge bei stabilen Einzelstatus", () => {
    expect(pruefe([umsatz("a", 100), umsatz("b", 200)])).toMatchObject({
      jahresumsatz: 300,
      umsaetze: [
        { id: "a", status: befreit },
        { id: "b", status: befreit },
      ],
    });
  });

  it("verwendet am selben Tag die bestätigte Reihenfolge", () => {
    expect(pruefe([umsatz("vorher", 6_049_999, "2026-01-01"), umsatz("b", 1, undefined, 2), umsatz("a", 1, undefined, 1)])).toMatchObject({
      umsaetze: [
        { id: "vorher", status: toleranz },
        { id: "a", status: toleranz },
        { id: "b", status: "klaerungsbedarf" },
      ],
    });
  });

  it("meldet Klärungsbedarf, wenn bei zwei großen Umsätzen offen ist, welcher die Grenze auslöst", () => {
    expect(pruefe([umsatz("a", 6_050_001), umsatz("b", 6_050_001)])).toMatchObject({ status: "klaerungsbedarf", grund: "reihenfolge" });
  });

  it("weist widersprüchliche Reihenfolgeangaben zurück", () => {
    expect(pruefe([umsatz("a", 1, undefined, 1), umsatz("b", 1, undefined, 1)])).toMatchObject({
      status: "ungueltige-eingabe",
      feld: "reihenfolgeAmTag",
    });
  });

  it("weist Vorgänge aus einem anderen Leistungsjahr zurück", () => {
    expect(pruefe([umsatz("u", 1, "2025-12-31")])).toEqual({ status: "ungueltige-eingabe", feld: "leistungsdatum", umsatzId: "u" });
  });

  it("meldet fehlende laufende Daten und unbekannte Voraussetzungen", () => {
    expect(pruefe([], { umsaetzeVollstaendig: false })).toEqual({ status: "klaerungsbedarf", grund: "umsatzdaten" });
    expect(pruefe([], { voraussetzungen: "unbekannt" })).toEqual({ status: "klaerungsbedarf", grund: "voraussetzungen" });
  });

  it("weist einen abweichenden USt-Veranlagungszeitraum aus (§ 20 Abs. 1 UStG)", () => {
    expect(pruefe([], { voraussetzungen: "abweichender-ust-veranlagungszeitraum" })).toEqual({
      status: "ausserhalb-umfang",
      grund: "abweichender-ust-veranlagungszeitraum",
    });
  });
});
