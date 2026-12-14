import { describe, expect, it } from "vitest";
import {
  type BelegZahlungAT,
  type UnternehmenAngabenAT,
  type ZahlungAT,
  vorsteuerJeMonatAT,
  vorsteuerNachZahlungAT,
  zahlungsvoraussetzungAT,
} from "./vorsteuer-zahlung.ts";

// Erwartungen aus § 12 Abs. 1 Z 1 lit. a und b UStG 1994 idF BGBl. I Nr. 113/2024 und den Testfällen in #37
const ist: UnternehmenAngabenAT = { besteuerung: "ist", vorjahresumsatz: 50_000_000, versorgungsunternehmen: false };
const art = (u: UnternehmenAngabenAT, ueberrechnung = false) => zahlungsvoraussetzungAT(u, { ueberrechnung }).art;

describe("Zahlung als zusätzliche Voraussetzung des Vorsteuerabzugs (#37)", () => {
  it("Istbesteuerung mit 500.000 € maßgeblichem Vorjahresumsatz: Ja", () => {
    expect(zahlungsvoraussetzungAT(ist, { ueberrechnung: false })).toMatchObject({ art: "zahlung" });
  });

  it("Umsatzgrenze: genau 2.000.000 € Ja, 2.000.000,01 € Nein", () => {
    expect(art({ ...ist, vorjahresumsatz: 200_000_000 })).toBe("zahlung");
    expect(zahlungsvoraussetzungAT({ ...ist, vorjahresumsatz: 200_000_001 }, { ueberrechnung: false })).toMatchObject({
      art: "keine",
      grund: "umsatzgrenze",
    });
  });

  it("Vorjahresumsatz unbekannt, keine andere bestätigte Ausnahme: Klärung", () => {
    expect(zahlungsvoraussetzungAT({ ...ist, vorjahresumsatz: null }, { ueberrechnung: false })).toMatchObject({
      art: "klaeren",
      grund: "vorjahresumsatz",
    });
  });

  it("Versorgungsunternehmen nach § 17 Abs. 1 zweiter Satz: Nein, auch ohne bekannten Umsatz", () => {
    expect(zahlungsvoraussetzungAT({ ...ist, versorgungsunternehmen: true, vorjahresumsatz: null }, { ueberrechnung: false })).toMatchObject({
      art: "keine",
      grund: "versorgungsunternehmen",
    });
  });

  it("nachgewiesene vollständige Überrechnung: Nein, auch ohne bekannten Umsatz", () => {
    expect(zahlungsvoraussetzungAT({ ...ist, vorjahresumsatz: null }, { ueberrechnung: true })).toMatchObject({ art: "keine", grund: "ueberrechnung" });
  });

  it("Sollbesteuerung: Nein, die übrigen Angaben zählen nicht", () => {
    expect(zahlungsvoraussetzungAT({ besteuerung: "soll", vorjahresumsatz: null, versorgungsunternehmen: null }, { ueberrechnung: false })).toMatchObject({
      art: "keine",
      grund: "sollbesteuerung",
    });
  });

  it("unbekannte Besteuerungsart oder unbekannte Ausnahme wird geklärt, nicht als erfüllt angenommen", () => {
    expect(zahlungsvoraussetzungAT({ ...ist, besteuerung: null }, { ueberrechnung: false })).toMatchObject({ art: "klaeren", grund: "besteuerung" });
    expect(zahlungsvoraussetzungAT({ ...ist, versorgungsunternehmen: null }, { ueberrechnung: false })).toMatchObject({
      art: "klaeren",
      grund: "versorgungsunternehmen",
    });
    // Über der Grenze ist die Frage nach dem Versorgungsunternehmen gleichgültig
    expect(art({ ...ist, versorgungsunternehmen: null, vorjahresumsatz: 300_000_000 })).toBe("keine");
  });

  it("eine bestätigte Ausnahme braucht die Besteuerungsart nicht", () => {
    const offen = { ...ist, besteuerung: null };
    expect(zahlungsvoraussetzungAT(offen, { ueberrechnung: true })).toMatchObject({ art: "keine", grund: "ueberrechnung" });
    expect(zahlungsvoraussetzungAT({ ...offen, versorgungsunternehmen: true }, { ueberrechnung: false })).toMatchObject({
      art: "keine",
      grund: "versorgungsunternehmen",
    });
    expect(art({ ...offen, vorjahresumsatz: 200_000_001 })).toBe("keine");
  });

  it("ungültiger Umsatz wird geklärt statt verglichen", () => {
    for (const vorjahresumsatz of [-1, 0.5, Number.NaN]) expect(art({ ...ist, vorjahresumsatz })).toBe("klaeren");
  });

  it("jedes Ergebnis nennt seine Quelle im RIS", () => {
    for (const u of [ist, { ...ist, vorjahresumsatz: null }, { ...ist, besteuerung: "soll" as const }]) {
      expect(zahlungsvoraussetzungAT(u, { ueberrechnung: false }).quelle).toMatch(/UStG 1994.*https:\/\/www\.ris\.bka\.gv\.at\//);
    }
  });
});

const beleg = (b: Partial<BelegZahlungAT> = {}): BelegZahlungAT => ({
  brutto: 120_000,
  satz: 2000,
  leistungsdatum: "2026-10-15",
  rechnungsdatum: "2026-10-20",
  privatanteil: 0,
  abzugsfaehig: true,
  ...b,
});

describe("Vorsteuer nach Zahlung (#37, Testfälle der späteren Einbindung)", () => {
  it("1.200,00 € brutto mit 200,00 € Umsatzsteuer: ohne Zahlung 0,00 €, voll bezahlt 200,00 €", () => {
    expect(vorsteuerNachZahlungAT(beleg(), 0)).toBe(0);
    expect(vorsteuerNachZahlungAT(beleg(), 120_000)).toBe(20_000);
  });

  it("zwei Teilzahlungen zu 600,00 € in verschiedenen Monaten: je 100,00 €, im Rechnungsmonat nichts", () => {
    const zahlungen = [
      { datum: "2026-11-10", betrag: 60_000 },
      { datum: "2026-12-10", betrag: 60_000 },
    ];
    expect(vorsteuerJeMonatAT(beleg(), zahlungen)).toEqual([
      { monat: "2026-11", vorsteuer: 10_000 },
      { monat: "2026-12", vorsteuer: 10_000 },
    ]);
  });

  it("drei Teilzahlungen zu 400,00 €: zusammen genau 200,00 € ohne Rundungsrest", () => {
    const zahlungen = ["2026-11-01", "2026-12-01", "2027-01-01"].map((datum): ZahlungAT => ({ datum, betrag: 40_000 }));
    const monate = vorsteuerJeMonatAT(beleg(), zahlungen) ?? [];
    expect(monate.map((m) => m.vorsteuer)).toEqual([6667, 6666, 6667]);
    expect(monate.reduce((s, m) => s + m.vorsteuer, 0)).toBe(20_000);
  });

  it("60,00 € zu 20 % mit 30 % Privatanteil: 30,00 € bezahlt ergeben 3,50 €, voll bezahlt 7,00 €", () => {
    const handy = beleg({ brutto: 6000, privatanteil: 30 });
    expect(vorsteuerNachZahlungAT(handy, 3000)).toBe(350);
    expect(vorsteuerNachZahlungAT(handy, 6000)).toBe(700);
  });

  it("ohne Vorsteuerabzugsberechtigung bleibt es auch voll bezahlt bei 0,00 €, etwa bei einem Ausschluss nach § 20", () => {
    expect(vorsteuerNachZahlungAT(beleg({ abzugsfaehig: false }), 120_000)).toBe(0);
    expect(vorsteuerJeMonatAT(beleg({ abzugsfaehig: false }), [{ datum: "2026-11-10", betrag: 120_000 }])).toEqual([]);
  });

  it("Rechnung im Dezember, Zahlung im Jänner: Vorsteuer erst im Jänner", () => {
    const dezember = beleg({ leistungsdatum: "2026-12-05", rechnungsdatum: "2026-12-10" });
    expect(vorsteuerJeMonatAT(dezember, [{ datum: "2027-01-08", betrag: 120_000 }])).toEqual([{ monat: "2027-01", vorsteuer: 20_000 }]);
  });

  it("Anzahlung mit Rechnung vor der Leistung: abziehbar mit der Zahlung, die spätere Leistung bringt nichts dazu", () => {
    const anzahlung = beleg({ leistungsdatum: "2027-02-15", rechnungsdatum: "2026-11-02" });
    expect(vorsteuerJeMonatAT(anzahlung, [{ datum: "2026-11-05", betrag: 120_000 }])).toEqual([{ monat: "2026-11", vorsteuer: 20_000 }]);
  });

  it("Zahlung vor der Rechnung: abziehbar erst im Monat der Rechnung, Zahlungen eines Monats zusammen", () => {
    const spaet = beleg({ rechnungsdatum: "2026-12-03" });
    const zahlungen = [
      { datum: "2026-11-20", betrag: 60_000 },
      { datum: "2026-12-01", betrag: 30_000 },
    ];
    expect(vorsteuerJeMonatAT(spaet, zahlungen)).toEqual([{ monat: "2026-12", vorsteuer: 15_000 }]);
  });

  it("ohne Rechnung ist trotz Zahlung nichts abziehbar", () => {
    expect(vorsteuerJeMonatAT(beleg({ rechnungsdatum: null }), [{ datum: "2026-11-10", betrag: 120_000 }])).toEqual([]);
    expect(vorsteuerNachZahlungAT(beleg({ rechnungsdatum: null }), 120_000)).toBe(0);
  });

  it("unbezahlt bleibt auch nach der Leistung jeder Monat leer", () => {
    expect(vorsteuerJeMonatAT(beleg(), [])).toEqual([]);
  });

  it("Zahlung am Tag der Rechnung zählt in deren Monat", () => {
    expect(vorsteuerJeMonatAT(beleg(), [{ datum: "2026-10-20", betrag: 120_000 }])).toEqual([{ monat: "2026-10", vorsteuer: 20_000 }]);
  });

  it("mehrere Zahlungen eines Monats nach der Rechnung zählen zusammen", () => {
    const zahlungen = ["2026-11-02", "2026-11-15", "2026-11-30"].map((datum): ZahlungAT => ({ datum, betrag: 40_000 }));
    expect(vorsteuerJeMonatAT(beleg(), zahlungen)).toEqual([{ monat: "2026-11", vorsteuer: 20_000 }]);
  });

  it("Privatanteil über mehrere Monate: Rundung kumuliert, zusammen genau 7,00 €", () => {
    const handy = beleg({ brutto: 6000, privatanteil: 30 });
    const monate = (betraege: number[]) =>
      vorsteuerJeMonatAT(
        handy,
        betraege.map((betrag, i): ZahlungAT => ({ datum: `2026-1${i}-25`, betrag })),
      )?.map((m) => m.vorsteuer);
    expect(monate([3000, 3000])).toEqual([350, 350]);
    // 333 Cent Steuer, davon 100 privat; 667 und 200; 1000 und 300
    expect(monate([2000, 2000, 2000])).toEqual([233, 234, 233]);
  });
  it("Zahlungen in beliebiger Reihenfolge ergeben dieselben Monate", () => {
    const zahlungen = [
      { datum: "2026-12-10", betrag: 60_000 },
      { datum: "2026-11-10", betrag: 60_000 },
    ];
    expect(vorsteuerJeMonatAT(beleg(), zahlungen)?.map((m) => m.monat)).toEqual(["2026-11", "2026-12"]);
  });

  it("ermäßigter Satz: 1.100,00 € brutto zu 10 % ergeben 100,00 € Vorsteuer", () => {
    expect(vorsteuerNachZahlungAT(beleg({ brutto: 110_000, satz: 1000 }), 110_000)).toBe(10_000);
  });
});

describe("kein Ergebnis statt eines falschen Werts", () => {
  it("Leistung vor 2025 oder ungültiges Datum", () => {
    expect(vorsteuerNachZahlungAT(beleg({ leistungsdatum: "2024-12-31" }), 120_000)).toBeNull();
    expect(vorsteuerNachZahlungAT(beleg({ leistungsdatum: "2026-02-30" }), 120_000)).toBeNull();
    expect(vorsteuerJeMonatAT(beleg({ rechnungsdatum: "1.11.2026" }), [])).toBeNull();
    expect(vorsteuerJeMonatAT(beleg(), [{ datum: "2026-13-01", betrag: 120_000 }])).toBeNull();
    expect(vorsteuerJeMonatAT(beleg({ leistungsdatum: "2025-01-10" }), [{ datum: "2024-12-20", betrag: 120_000 }])).toBeNull();
  });

  it("kein regulärer österreichischer Satz am Leistungstag, etwa 19 % oder 4,9 % vor dem 1.7.2026", () => {
    expect(vorsteuerNachZahlungAT(beleg({ satz: 1900 }), 120_000)).toBeNull();
    expect(vorsteuerNachZahlungAT(beleg({ satz: 490, leistungsdatum: "2026-06-30" }), 120_000)).toBeNull();
  });

  it("mehr bezahlt als der Beleg, negative Beträge oder Gutschriften", () => {
    expect(vorsteuerNachZahlungAT(beleg(), 120_001)).toBeNull();
    expect(vorsteuerNachZahlungAT(beleg(), -1)).toBeNull();
    expect(vorsteuerNachZahlungAT(beleg({ brutto: -120_000 }), 0)).toBeNull();
    expect(vorsteuerJeMonatAT(beleg(), [{ datum: "2026-11-10", betrag: -100 }])).toBeNull();
    expect(
      vorsteuerJeMonatAT(beleg(), [
        { datum: "2026-11-10", betrag: 100_000 },
        { datum: "2026-12-10", betrag: 30_000 },
      ]),
    ).toBeNull();
  });

  it("ungültiger Privatanteil", () => {
    expect(vorsteuerNachZahlungAT(beleg({ privatanteil: 101 }), 120_000)).toBeNull();
    expect(vorsteuerNachZahlungAT(beleg({ privatanteil: -5 }), 120_000)).toBeNull();
    expect(vorsteuerNachZahlungAT(beleg({ privatanteil: Number.NaN }), 120_000)).toBeNull();
  });

  it("Beleg über 0 € oder Bruchteile von Cent", () => {
    expect(vorsteuerNachZahlungAT(beleg({ brutto: 0 }), 0)).toBeNull();
    expect(vorsteuerJeMonatAT(beleg({ brutto: 0 }), [])).toBeNull();
    expect(vorsteuerNachZahlungAT(beleg(), Number.NaN)).toBeNull();
    for (const betrag of [0.5, Number.NaN]) expect(vorsteuerJeMonatAT(beleg(), [{ datum: "2026-11-10", betrag }])).toBeNull();
  });

  it("0 % ergibt keine Vorsteuer", () => {
    expect(vorsteuerNachZahlungAT(beleg({ satz: 0 }), 120_000)).toBe(0);
  });
});
