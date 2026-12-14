import { ASSET_KIND_KEYS } from "@haben/core";
import { describe, expect, it } from "vitest";
import { lineareJahresAfa, pruefeNutzungsdauerAT } from "./index.ts";

const neuerPkw = { art: "pkw-kombi", zustand: "neu" } as const;

describe("Nutzungsdauer beweglicher Anlagegüter in Österreich (#34)", () => {
  it("fordert für eine EDV-Anlage ohne Dauer eine geschätzte Nutzungsdauer an, statt digital oder ein Jahr vorzuschlagen", () => {
    expect(pruefeNutzungsdauerAT({ anlageart: "edv", nutzungsdauer: null })).toEqual({ ok: false, grund: "angaben-fehlen", fehlend: ["nutzungsdauer"] });
  });

  it("übernimmt drei ausdrücklich angegebene Jahre für eine EDV-Anlage als Eingabe der linearen AfA", () => {
    const pruefung = pruefeNutzungsdauerAT({ anlageart: "edv", nutzungsdauer: 3 });
    expect(pruefung).toEqual({ ok: true, methode: "linear", nutzungsdauer: 3, mindestnutzungsdauerHalbjahre: null });
    // Beispiel aus #34: 3.600 € ab 1. Juli, drei Jahre: im ersten Jahr 600 €
    if (!pruefung?.ok) throw new Error("Prüfung erwartet");
    expect(lineareJahresAfa({ afaBasis: 360_000, nutzungsdauer: pruefung.nutzungsdauer, inbetriebnahme: "2026-07-01" }, 2026)).toEqual({
      afa: 60_000,
      restbuchwert: 300_000,
    });
  });

  it.each(ASSET_KIND_KEYS)("gibt für die Anlageart %s keine Dauer vor und übernimmt eine geschätzte für die lineare AfA", (anlageart) => {
    const fahrzeug = anlageart === "kfz" ? ({ art: "anderes" } as const) : null;
    expect(pruefeNutzungsdauerAT({ anlageart, nutzungsdauer: null, fahrzeug })).toEqual({ ok: false, grund: "angaben-fehlen", fehlend: ["nutzungsdauer"] });
    expect(pruefeNutzungsdauerAT({ anlageart, nutzungsdauer: 3, fahrzeug })).toEqual({
      ok: true,
      methode: "linear",
      nutzungsdauer: 3,
      mindestnutzungsdauerHalbjahre: null,
    });
  });

  it.each([
    // Die Untergrenze geht `nicht-mehrjaehrig` vor
    [1, { ok: false, grund: "unter-mindestnutzungsdauer", mindestnutzungsdauerHalbjahre: 16 }],
    [6, { ok: false, grund: "unter-mindestnutzungsdauer", mindestnutzungsdauerHalbjahre: 16 }],
    [7, { ok: false, grund: "unter-mindestnutzungsdauer", mindestnutzungsdauerHalbjahre: 16 }],
    [8, { ok: true, methode: "linear", nutzungsdauer: 8, mindestnutzungsdauerHalbjahre: 16 }],
    [10, { ok: true, methode: "linear", nutzungsdauer: 10, mindestnutzungsdauerHalbjahre: 16 }],
  ])("prüft beim neuen Pkw im Regelfall %i Jahre gegen die Mindestnutzungsdauer von acht Jahren", (nutzungsdauer, erwartet) => {
    expect(pruefeNutzungsdauerAT({ anlageart: "kfz", nutzungsdauer, fahrzeug: neuerPkw })).toEqual(erwartet);
  });

  it.each(["fahrschule", "personenbefoerderung"] as const)("wendet bei einem neuen Fahrzeug mit Ausnahme %s die Achtjahresgrenze nicht an", (ausnahme) => {
    expect(pruefeNutzungsdauerAT({ anlageart: "kfz", nutzungsdauer: 5, fahrzeug: { art: "pkw-kombi-ausnahme", ausnahme } })).toEqual({
      ok: true,
      methode: "linear",
      nutzungsdauer: 5,
      mindestnutzungsdauerHalbjahre: null,
    });
  });

  it("hebt beim gebrauchten Pkw nach genau drei Jahren Vornutzung fünf Jahre Restnutzung nicht auf acht Jahre an", () => {
    expect(
      pruefeNutzungsdauerAT({ anlageart: "kfz", nutzungsdauer: 5, fahrzeug: { art: "pkw-kombi", zustand: "gebraucht", bisherigeNutzungHalbjahre: 6 } }),
    ).toEqual({ ok: true, methode: "linear", nutzungsdauer: 5, mindestnutzungsdauerHalbjahre: 10 });
  });

  it.each([
    // EStR 2000 Rz 3218 Beispiel 1: 8 minus 2½ Jahre Vornutzung ergibt 5½ Jahre; in ganzen Jahren reichen erst sechs
    [5, 5, { ok: false, grund: "unter-mindestnutzungsdauer", mindestnutzungsdauerHalbjahre: 11 }],
    [5, 6, { ok: true, methode: "linear", nutzungsdauer: 6, mindestnutzungsdauerHalbjahre: 11 }],
    // Rz 3220 Beispiel 3: sieben Jahre Vornutzung, drei Jahre wirtschaftliche Restnutzung
    [14, 3, { ok: true, methode: "linear", nutzungsdauer: 3, mindestnutzungsdauerHalbjahre: 2 }],
    [14, 1, { ok: false, grund: "nicht-mehrjaehrig" }],
    // Acht Jahre und mehr Vornutzung: keine Mindestnutzungsdauer mehr
    [16, 2, { ok: true, methode: "linear", nutzungsdauer: 2, mindestnutzungsdauerHalbjahre: null }],
    [20, 2, { ok: true, methode: "linear", nutzungsdauer: 2, mindestnutzungsdauerHalbjahre: null }],
  ])(
    "rechnet beim gebrauchten Pkw mit %i Halbjahren Vornutzung und %i Jahren nach der Differenzmethode",
    (bisherigeNutzungHalbjahre, nutzungsdauer, erwartet) => {
      expect(
        pruefeNutzungsdauerAT({ anlageart: "kfz", nutzungsdauer, fahrzeug: { art: "pkw-kombi", zustand: "gebraucht", bisherigeNutzungHalbjahre } }),
      ).toEqual(erwartet);
    },
  );

  it("verlangt bei der Anlageart Fahrzeug ohne Einordnung die Einordnung, ohne sechs oder acht Jahre vorzugeben", () => {
    expect(pruefeNutzungsdauerAT({ anlageart: "kfz", nutzungsdauer: 6 })).toEqual({ ok: false, grund: "angaben-fehlen", fehlend: ["fahrzeugeinordnung"] });
    expect(pruefeNutzungsdauerAT({ anlageart: "kfz", nutzungsdauer: null, fahrzeug: null })).toEqual({
      ok: false,
      grund: "angaben-fehlen",
      fehlend: ["nutzungsdauer", "fahrzeugeinordnung"],
    });
  });

  it("prüft andere Fahrzeuge wie Lkw nur nach der allgemeinen Nutzungsdauer", () => {
    expect(pruefeNutzungsdauerAT({ anlageart: "kfz", nutzungsdauer: 5, fahrzeug: { art: "anderes" } })).toEqual({
      ok: true,
      methode: "linear",
      nutzungsdauer: 5,
      mindestnutzungsdauerHalbjahre: null,
    });
  });

  it.each([5, 13, 20])("übernimmt bei Büromöbeln die geschätzten %i Jahre, ohne 13 Jahre durchzusetzen", (nutzungsdauer) => {
    expect(pruefeNutzungsdauerAT({ anlageart: "buero", nutzungsdauer })).toEqual({
      ok: true,
      methode: "linear",
      nutzungsdauer,
      mindestnutzungsdauerHalbjahre: null,
    });
  });

  it("weist eine Nutzungsdauer von einem Jahr als nicht mehrjährig aus", () => {
    expect(pruefeNutzungsdauerAT({ anlageart: "edv", nutzungsdauer: 1 })).toEqual({ ok: false, grund: "nicht-mehrjaehrig" });
  });

  it.each([
    ["Dauer 0", { anlageart: "edv", nutzungsdauer: 0 }],
    ["Dauer negativ", { anlageart: "edv", nutzungsdauer: -3 }],
    ["Dauer gebrochen", { anlageart: "edv", nutzungsdauer: 2.5 }],
    ["Dauer unendlich", { anlageart: "edv", nutzungsdauer: Number.POSITIVE_INFINITY }],
    ["unbekannte Anlageart", { anlageart: "grundstueck", nutzungsdauer: 3 }],
    ["Fahrzeugeinordnung bei EDV", { anlageart: "edv", nutzungsdauer: 3, fahrzeug: neuerPkw }],
    ["gebraucht ohne Vornutzung", { anlageart: "kfz", nutzungsdauer: 8, fahrzeug: { art: "pkw-kombi", zustand: "gebraucht", bisherigeNutzungHalbjahre: 0 } }],
    ["Vornutzung gebrochen", { anlageart: "kfz", nutzungsdauer: 8, fahrzeug: { art: "pkw-kombi", zustand: "gebraucht", bisherigeNutzungHalbjahre: 1.5 } }],
    ["unbekannter Zustand", { anlageart: "kfz", nutzungsdauer: 8, fahrzeug: { art: "pkw-kombi", zustand: "vorfuehr", bisherigeNutzungHalbjahre: 6 } }],
    ["unbekannte Fahrzeugart", { anlageart: "kfz", nutzungsdauer: 8, fahrzeug: { art: "boot" } }],
    ["unbekannte Ausnahme", { anlageart: "kfz", nutzungsdauer: 8, fahrzeug: { art: "pkw-kombi-ausnahme", ausnahme: "vermietung" } }],
  ])("liefert null bei ungültiger Eingabe: %s", (_fall, eingabe) => {
    expect(pruefeNutzungsdauerAT(eingabe as Parameters<typeof pruefeNutzungsdauerAT>[0])).toBeNull();
  });
});
