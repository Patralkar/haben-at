import { describe, expect, it } from "vitest";
import { type GwgAnlage, gwgSofortabschreibung } from "./index.ts";

const anlage: GwgAnlage = {
  anschaffungsdatum: "2026-06-01",
  nettokosten: 100_000,
  umsatzsteuer: 20_000,
  abziehbareVorsteuer: 20_000,
  entgeltlicheUeberlassung: false,
  sofortabschreibung: true,
  zahlung: { art: "einmalig", datum: "2026-06-01" },
};

function pruefe(aenderung: Partial<GwgAnlage> = {}) {
  return gwgSofortabschreibung({ ...anlage, ...aenderung });
}

describe("Österreichische GWG-Sofortabschreibung", () => {
  it.each([
    [100_000, 20_000, 20_000, 100_000, true],
    [100_000, 20_000, 0, 120_000, false],
    [100_001, 20_000, 20_000, 100_001, false],
    [100_000, 20_000, 10_000, 110_000, false],
    [99_999, 0, 0, 99_999, true],
    [80_000, 20_000, 0, 100_000, true],
    [80_001, 20_000, 0, 100_001, false],
    [95_000, 10_000, 5_000, 100_000, true],
  ] as const)("prüft netto %i, USt %i und Vorsteuer %i", (nettokosten, umsatzsteuer, abziehbareVorsteuer, kosten, zulaessig) => {
    expect(pruefe({ nettokosten, umsatzsteuer, abziehbareVorsteuer })).toEqual({
      kosten,
      zulaessig,
      abzug: zulaessig ? kosten : 0,
      abzugsjahr: zulaessig ? 2026 : null,
      grund: zulaessig ? null : "grenze-ueberschritten",
    });
  });

  it("ordnet bei späterer Zahlung den ganzen Abzug ausschließlich dem Zahlungsjahr zu", () => {
    expect(
      pruefe({
        anschaffungsdatum: "2026-12-01",
        nettokosten: 75_000,
        abziehbareVorsteuer: 0,
        umsatzsteuer: 15_000,
        zahlung: { art: "einmalig", datum: "2027-01-08" },
      }),
    ).toEqual({ kosten: 90_000, zulaessig: true, abzug: 90_000, abzugsjahr: 2027, grund: null });
  });

  it("prüft ein vollständig unbezahltes Wirtschaftsgut ohne Abzug", () => {
    expect(pruefe({ zahlung: { art: "offen", datum: null } })).toEqual({
      kosten: 100_000,
      zulaessig: true,
      abzug: 0,
      abzugsjahr: null,
      grund: "offen",
    });
  });

  it("berücksichtigt das nicht ausgeübte Wahlrecht", () => {
    expect(pruefe({ sofortabschreibung: false })).toEqual({
      kosten: 100_000,
      zulaessig: true,
      abzug: 0,
      abzugsjahr: null,
      grund: "wahlrecht-nicht-ausgeuebt",
    });
  });

  it("prüft zwei eigenständige Wirtschaftsgüter einzeln statt die Rechnungssumme", () => {
    const erstesGeraet = pruefe({ nettokosten: 65_000, umsatzsteuer: 13_000, abziehbareVorsteuer: 13_000 });
    const zweitesGeraet = pruefe({ nettokosten: 65_000, umsatzsteuer: 0, abziehbareVorsteuer: 0 });
    const erwartet = { kosten: 65_000, zulaessig: true, abzug: 65_000, abzugsjahr: 2026, grund: null };
    expect(erstesGeraet).toEqual(erwartet);
    expect(zweitesGeraet).toEqual(erwartet);
    expect((erstesGeraet?.abzug ?? 0) + (zweitesGeraet?.abzug ?? 0)).toBe(130_000);
  });

  it("prüft zusammengefasste Teile als eine wirtschaftliche Einheit", () => {
    expect(pruefe({ nettokosten: 60_000 + 50_000 })).toEqual({
      kosten: 110_000,
      zulaessig: false,
      abzug: 0,
      abzugsjahr: null,
      grund: "grenze-ueberschritten",
    });
  });

  it("schließt eine steuerlich ausschließende entgeltliche Überlassung aus", () => {
    expect(pruefe({ nettokosten: 75_000, entgeltlicheUeberlassung: true })).toEqual({
      kosten: 75_000,
      zulaessig: false,
      abzug: 0,
      abzugsjahr: null,
      grund: "entgeltliche-ueberlassung",
    });
  });

  it("unterscheidet die grundsätzliche Vorsteuerberechtigung von der offenen Zahlung", () => {
    expect(pruefe({ zahlung: { art: "offen", datum: null }, abziehbareVorsteuer: 20_000 })?.kosten).toBe(100_000);
    expect(pruefe({ zahlung: { art: "offen", datum: null }, abziehbareVorsteuer: 0 })?.kosten).toBe(120_000);
  });

  it("weist Anschaffungen vor 2023 auch bei späterer Zahlung als nicht unterstützt aus", () => {
    expect(pruefe({ anschaffungsdatum: "2022-12-31" })).toEqual({
      kosten: 100_000,
      zulaessig: null,
      abzug: null,
      abzugsjahr: null,
      grund: "rechtsstand-nicht-unterstuetzt",
    });
  });

  it("wendet die Grenze ab dem 1. Jänner 2023 an", () => {
    expect(pruefe({ anschaffungsdatum: "2023-01-01", zahlung: { art: "einmalig", datum: "2023-01-01" } })).toEqual({
      kosten: 100_000,
      zulaessig: true,
      abzug: 100_000,
      abzugsjahr: 2023,
      grund: null,
    });
  });

  it.each([
    ["2026-12-08", "2026-12-01", 90_000, 2026],
    ["2027-01-08", "2026-12-18", 90_000, 2026],
    ["2027-01-08", "2026-12-18", 100_000, 2026],
    ["2023-01-08", "2023-01-01", 90_000, 2023],
  ] as const)("ordnet die vollständige Vorauszahlung für %s vom %s über %i Cent dem Zahlungsjahr zu", (anschaffungsdatum, datum, kosten, abzugsjahr) => {
    expect(pruefe({ anschaffungsdatum, nettokosten: kosten, zahlung: { art: "einmalig", datum } })).toEqual({
      kosten,
      zulaessig: true,
      abzug: kosten,
      abzugsjahr,
      grund: null,
    });
  });

  it.each([
    { aenderung: { nettokosten: 100_001 }, kosten: 100_001, zulaessig: false, grund: "grenze-ueberschritten" },
    { aenderung: { nettokosten: 90_000, sofortabschreibung: false }, kosten: 90_000, zulaessig: true, grund: "wahlrecht-nicht-ausgeuebt" },
    { aenderung: { nettokosten: 90_000, entgeltlicheUeberlassung: true }, kosten: 90_000, zulaessig: false, grund: "entgeltliche-ueberlassung" },
  ])("liefert bei vollständiger Vorauszahlung 0 Cent für $grund", ({ aenderung, kosten, zulaessig, grund }) => {
    expect(pruefe({ ...aenderung, anschaffungsdatum: "2027-01-08", zahlung: { art: "einmalig", datum: "2026-12-18" } })).toEqual({
      kosten,
      zulaessig,
      abzug: 0,
      abzugsjahr: null,
      grund,
    });
  });

  it("weist eine vollständige Vorauszahlung vor 2023 bei späterer Anschaffung als nicht unterstützt aus", () => {
    expect(pruefe({ anschaffungsdatum: "2023-01-08", nettokosten: 90_000, zahlung: { art: "einmalig", datum: "2022-12-31" } })).toEqual({
      kosten: 90_000,
      zulaessig: null,
      abzug: null,
      abzugsjahr: null,
      grund: "rechtsstand-nicht-unterstuetzt",
    });
  });

  it.each([{ nettokosten: 100_001 }, { nettokosten: 75_000, entgeltlicheUeberlassung: true }, { nettokosten: 90_000, sofortabschreibung: false }])(
    "prüft den Rechtsstand bei Vorauszahlung vor 2023 zuerst: %j",
    (aenderung) => {
      expect(pruefe({ ...aenderung, anschaffungsdatum: "2023-01-08", zahlung: { art: "einmalig", datum: "2022-12-31" } })).toEqual({
        kosten: aenderung.nettokosten,
        zulaessig: null,
        abzug: null,
        abzugsjahr: null,
        grund: "rechtsstand-nicht-unterstuetzt",
      });
    },
  );

  it("weist Teilzahlungen als nicht unterstützten Zahlungsfall aus", () => {
    expect(pruefe({ zahlung: { art: "teilzahlungen", datum: null } })).toEqual({
      kosten: 100_000,
      zulaessig: true,
      abzug: null,
      abzugsjahr: null,
      grund: "zahlung-nicht-unterstuetzt",
    });
  });

  it.each([
    { aenderung: { nettokosten: 100_001 }, kosten: 100_001, zulaessig: false, grund: "grenze-ueberschritten" },
    { aenderung: { nettokosten: 75_000, entgeltlicheUeberlassung: true }, kosten: 75_000, zulaessig: false, grund: "entgeltliche-ueberlassung" },
    { aenderung: { nettokosten: 90_000, sofortabschreibung: false }, kosten: 90_000, zulaessig: true, grund: "wahlrecht-nicht-ausgeuebt" },
  ])("liefert bei Teilzahlungen 0 Cent für $grund", ({ aenderung, kosten, zulaessig, grund }) => {
    expect(pruefe({ ...aenderung, zahlung: { art: "teilzahlungen", datum: null } })).toEqual({
      kosten,
      zulaessig,
      abzug: 0,
      abzugsjahr: null,
      grund,
    });
  });

  it("liefert bei Nullkosten keinen Abzugsbetrag und kein Abzugsjahr", () => {
    expect(pruefe({ nettokosten: 0, umsatzsteuer: 0, abziehbareVorsteuer: 0 })).toEqual({
      kosten: 0,
      zulaessig: true,
      abzug: 0,
      abzugsjahr: null,
      grund: null,
    });
  });

  it.each(["nettokosten", "umsatzsteuer", "abziehbareVorsteuer"] as const)("lehnt ungültige Centbeträge für %s ab", (feld) => {
    for (const betrag of [-1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
      expect(pruefe({ [feld]: betrag })).toBeNull();
    }
  });

  it("lehnt Vorsteuer oberhalb der Umsatzsteuer ab", () => {
    expect(pruefe({ abziehbareVorsteuer: 20_001 })).toBeNull();
  });

  it("prüft die Sicherheit der Kostenaddition ohne unnötigen Zwischenüberlauf", () => {
    expect(pruefe({ nettokosten: Number.MAX_SAFE_INTEGER, abziehbareVorsteuer: 0 })).toBeNull();
    expect(pruefe({ nettokosten: Number.MAX_SAFE_INTEGER })?.kosten).toBe(Number.MAX_SAFE_INTEGER);
  });

  it.each(["", "0000-01-01", "2026-02-29", "2026-04-31", "2026-13-01", "2026-6-01"])("lehnt das ungültige Datum %j ab", (datum) => {
    expect(pruefe({ anschaffungsdatum: datum })).toBeNull();
    expect(pruefe({ zahlung: { art: "einmalig", datum } })).toBeNull();
  });

  it.each([
    { art: "offen", datum: "2026-06-01" },
    { art: "teilzahlungen", datum: "2026-06-01" },
    { art: "einmalig", datum: null },
    { art: "unbekannt", datum: null },
    null,
  ])("lehnt widersprüchliche Zahlungsinformationen ab: %j", (zahlung) => {
    // Simuliert fehlerhafte Laufzeitdaten trotz des TypeScript-Vertrags.
    expect(pruefe({ zahlung: zahlung as GwgAnlage["zahlung"] })).toBeNull();
  });

  it("akzeptiert einen gültigen Schalttag", () => {
    expect(pruefe({ anschaffungsdatum: "2028-02-29", zahlung: { art: "einmalig", datum: "2028-02-29" } })?.abzugsjahr).toBe(2028);
  });
});
