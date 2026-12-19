# @haben/at

Österreichische Regeln für Haben AT, ohne Datenbank und ohne Bezug auf die App. Die App nutzt das Paket erst, wenn Haben dafür eine Nahtstelle hat oder die Stelle vorläufig im Fork geändert ist (`.claude/rules/haben-at.md`, „Erst im Fork“).

Regelwerte stehen als Daten je Rechtsstand mit Quelle im RIS oder, für die Verwaltungspraxis, in der Findok. Für einen Zeitraum ohne Rechtsstand rechnet das Paket nicht, statt einen anderen Satz zu nehmen.

| Thema | Datei | Issue |
| --- | --- | --- |
| Inland, PLZ der Firmenanschriften und eigene UID | `src/laendervorgaben.ts` | [haben-at#21](https://github.com/Speicherstadt/haben-at/issues/21) |
| Amtliches Kilometergeld nach Fahrtdatum und Fahrzeugart (Pkw, Motorrad, Fahrrad) ab 2025; Strecke in Tausendsteln Kilometer | `src/kilometergeld.ts`, Sätze in `src/kilometergeld-saetze.ts` | [haben-at#14](https://github.com/Speicherstadt/haben-at/issues/14) |
| Anbieter für die Nahtstelle Kilometergeld in Haben (`KilometergeldAnbieter`, [Speicherstadt/haben#2359](https://github.com/Speicherstadt/haben/issues/2359)), noch nicht in `land.ts` eingebunden | `src/kilometergeld-anbieter.ts` | [haben-at#46](https://github.com/Speicherstadt/haben-at/issues/46) |
| Reguläre Steuersätze inländischer Eingangsbelege nach Leistungsdatum: 20, 10 und 13 % ab 2025, 4,9 % ab 1.7.2026, 0 % für Belege ohne Umsatzsteuer | `src/steuersaetze.ts` | [haben-at#36](https://github.com/Speicherstadt/haben-at/issues/36) |
| Monat, in dem bei Sollbesteuerung die Umsatzsteuer gewöhnlicher inländischer Leistungen entsteht, mit Verschiebung bei später oder fehlender Rechnung (§ 19 Abs. 2 Z 1 lit. a UStG 1994) | `src/steuerentstehung.ts` | [haben-at#38](https://github.com/Speicherstadt/haben-at/issues/38) |
| Zahlungsabhängiger Vorsteuerabzug bei Istbesteuerung ([§ 12 Abs. 1 Z 1 UStG 1994](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004873&Paragraf=12)): ob die Zahlung Voraussetzung ist, mit Umsatzgrenze und Ausnahmen, und die Vorsteuer je Zahlungsmonat; die Einbindung folgt mit [haben-at#44](https://github.com/Speicherstadt/haben-at/issues/44) | `src/vorsteuer-zahlung.ts` | [haben-at#37](https://github.com/Speicherstadt/haben-at/issues/37) |
| Lineare Jahres-AfA und Restbuchwert ab betrieblicher Inbetriebnahme | `src/afa.ts` | [haben-at#32](https://github.com/Speicherstadt/haben-at/issues/32) |
| Nutzungsdauer beweglicher Anlagegüter für die lineare AfA prüfen, Mindestnutzungsdauer bei Pkw und Kombi | `src/nutzungsdauer.ts` | [haben-at#34](https://github.com/Speicherstadt/haben-at/issues/34) |
| GWG-Sofortabschreibung bei Einnahmen-Ausgaben-Rechnung ab 2023 | `src/gwg.ts` | [haben-at#33](https://github.com/Speicherstadt/haben-at/issues/33) |
| Tagesgeld für eintägige betriebliche Inlandsreisen von Selbständigen nach Verwaltungspraxis ab 2025: Zwölftel, Kürzung für Geschäftsessen, Grund bei 0 € oder offener Prüfung | `src/tagesgeld.ts`, Sätze in `src/tagesgeld-saetze.ts` | [haben-at#35](https://github.com/Speicherstadt/haben-at/issues/35) |
| Gesetzliche Rechnungsmerkmale gewöhnlicher Inlandsrechnungen, Kleinbetrags- und Kleinunternehmerrechnung, Empfänger-UID (ab 2025) | `src/rechnungsmerkmale.ts`, `src/empfaenger-uid.ts` | [haben-at#39](https://github.com/Speicherstadt/haben-at/issues/39) |

Ein neues Jahr beim Kilometergeld: die dann geltende Fassung von § 10 RGV lesen, einen Stand in `KILOMETERGELD_STAENDE` ergänzen oder den letzten verlängern, und die Tests um das Jahr erweitern.

Ein neues Jahr beim Tagesgeld: § 26 Z 4 lit. b EStG 1988 in der dann geltenden Fassung, EStR 2000 Rz 1378 und LStR 2002 Rz 278 bis 314 (Mindestentfernung, Zwölftel, Kürzung für Geschäftsessen) lesen, einen Stand in `TAGESGELD_STAENDE` ergänzen oder den letzten verlängern, und die Tests um das Jahr erweitern.

Ein geänderter oder neuer Steuersatz: § 10 UStG 1994 in der neuen Fassung lesen, beim alten Satz `to` auf den letzten Tag vor dem Stichtag setzen, eine Zeile in `STEUERSAETZE_AT` ergänzen und die Tests um den Stichtag erweitern.

Eine Änderung von § 12 Abs. 1 Z 1 oder § 17 Abs. 1 UStG 1994: die neue Fassung lesen, `QUELLE_12` oder `QUELLE_17` in `src/vorsteuer-zahlung.ts` auf sie setzen und die Tests um den Stichtag erweitern. Eine neue Umsatzgrenze wird wie die Steuersätze eine Tabelle nach Rechtsstand mit `from` und `to`, statt `UMSATZGRENZE_VORSTEUER_AT` zu überschreiben.

## Österreichische Ländervorgaben

`LANDESVORGABEN_AT` liefert `inland: "AT"`, `firmenPlz` und `eigeneUstId` gemäß `Land`. Die Aktivierung in der App folgt über die gemeinsame Länderauswahl aus [haben-at#46](https://github.com/Speicherstadt/haben-at/issues/46).

Die Firmenanschrift und die abweichende Postanschrift verwenden dasselbe PLZ-Muster. Es akzeptiert vier Ziffern wie `1010` und `8241` sowie einen leeren Wert. Das Muster prüft nur die Schreibweise. Kontaktanschriften verwenden ihre eigene länderabhängige Validierung. [UPU, Austria, „Postcode type and position“](https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/autEn.pdf)

Bei der eigenen UID prüft `muster` das kanonische Format `ATU` gefolgt von acht Ziffern. `formatieren` und `fehler(eingabe)` verwenden die Normalisierung aus Haben. Sie schreibt Großbuchstaben und entfernt Leerraum, Punkte, Binde- und Schrägstriche. Aus ` atu 1022 3006 ` wird so `ATU10223006`.

`fehler(eingabe)` liefert `null`, wenn der normalisierte Wert leer ist oder Format und Prüfziffer stimmen. Bei einem Format- oder Prüfzifferfehler liefert die Funktion einen Meldungstext. Die Prüfung gibt keine Auskunft über Vergabe oder aktuelle Gültigkeit. [BMF, UID-Konstruktionsregeln, November 2020, Abschnitt AT](https://www.bmf.gv.at/dam/jcr:d6794f8f-d321-43df-9840-1a841f9bf5dc/BMF_UID_Konstruktionsregeln_Stand_November%202020.pdf#page=1)

## Lineare Jahres-AfA

`lineareJahresAfa(anlage, jahr)` berechnet AfA und Restbuchwert zum Jahresende in Cent. Die Berechnung setzt volle Kalenderwirtschaftsjahre und eine feststehende AfA-Basis voraus. Sie gilt für bewegliche Anlagegüter in vollständiger und durchgehender betrieblicher Nutzung, die bereits steuerlich für die reguläre lineare AfA qualifiziert sind. Aufrufer prüfen die Nutzungsdauer vorher mit `pruefeNutzungsdauerAT` (Abschnitt [Nutzungsdauer](#nutzungsdauer)) und übergeben sie in ganzen Jahren. § 7 Abs. 1 EStG 1988 setzt eine erfahrungsgemäße Nutzung durch den Steuerpflichtigen über mehr als ein Jahr voraus. Ein Jahr ist als mathematische Eingabe zulässig und begründet keine steuerliche Anerkennung. [§ 7 Abs. 1 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593)

Die AfA beginnt im hier betrachteten Fall mit der tatsächlichen Inbetriebnahme. Bis einschließlich 30. Juni zählt im ersten Jahr eine volle Jahres-AfA, ab 1. Juli eine halbe. [§ 7 Abs. 2 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593) · [EStR 2000, Abschnitt 7.1.10, Rz 3126–3129](https://findok.bmf.gv.at/findok/volltext?segmentId=17e85118-430e-4f21-9d3a-b76b494392de) · [USP zur Abschreibung](https://www.usp.gv.at/themen/steuern-finanzen/steuerliche-gewinnermittlung/weitere-informationen-zur-steuerlichen-gewinnermittlung/betriebseinnahmen-und-ausgaben/abschreibung.html)

`restbuchwert` bezeichnet den rechnerisch noch nicht abgeschriebenen Teil der übergebenen AfA-Basis. Steht die Inbetriebnahme aus (`inbetriebnahme: null`) oder liegt das abgefragte Jahr vor dem Jahr der Inbetriebnahme, liefert die Funktion 0 Cent AfA und die volle AfA-Basis als Restbuchwert. Aufrufer fragen erst ab dem Anschaffungs- oder Herstellungsjahr ab. Der Funktion fehlen das Anschaffungsdatum und der tatsächliche Buchungsstand. Das Ergebnis belegt weder den Anlagenbestand noch vorgenommene Buchungen.

Nach [#32](https://github.com/Speicherstadt/haben-at/issues/32) ist die Jahres-AfA die Differenz der bis zum jeweiligen Jahres- und Vorjahresende kumulierten, kaufmännisch auf Cent gerundeten Beträge. Die kumulierte AfA ist auf die AfA-Basis begrenzt. Der Restbuchwert erreicht damit spätestens am Ende der Nutzungsdauer 0 Cent.

Bei ungültigen Eingaben liefert die Funktion `null`. Sie verlangt ein gültiges Datum im Format `JJJJ-MM-TT` ab Jahr 1 und sichere Ganzzahlen für Basis, Dauer und Jahr. Eine Nullbasis ergibt 0 Cent AfA und Restbuchwert und ist keine Aussage zur steuerlichen Berechtigung.

Bei der späteren Einbindung sind reguläre AfA und GWG-Sofortabschreibung für dieselben Kosten getrennte Wege. GWG behandelt der Abschnitt [GWG-Sofortabschreibung](#gwg-sofortabschreibung), die Prüfung der Nutzungsdauer der Abschnitt [Nutzungsdauer](#nutzungsdauer).

## Nutzungsdauer

`pruefeNutzungsdauerAT({ anlageart, nutzungsdauer, fahrzeug })` sagt, ob eine geschätzte Nutzungsdauer in ganzen Jahren, bei gebrauchten Gütern die Restnutzungsdauer, als Eingabe für die lineare AfA mit `lineareJahresAfa` taugt. Keine Anlageart gibt eine Dauer vor, auch EDV nicht: Die deutsche Einjahresregel für Computer und Software gilt in Österreich nicht, deutsche AfA-Tabellen sind nur Hilfsmittel für die Schätzung. Die degressive AfA nach § 7 Abs. 1a EStG 1988 prüft die Funktion nicht. [EStR 2000, Rz 3113–3116](https://findok.bmf.gv.at/findok/volltext?segmentId=2b989452-a3e8-4888-bc53-f85ac4bf911e)

Bei der Anlageart `kfz` braucht die Prüfung die Einordnung des Fahrzeugs. Neue Pkw und Kombi haben mindestens acht Jahre, gebrauchte acht Jahre abzüglich der Vornutzung vor der Zuführung zum Anlagevermögen (Differenzmethode, in Halbjahren). Eine Untergrenze mit halbem Jahr erfüllt erst das nächste ganze Jahr. Fahrschulfahrzeuge, Fahrzeuge mit mindestens 80 % gewerblicher Personenbeförderung und andere Fahrzeuge wie Lkw haben keine Untergrenze. [§ 8 Abs. 6 Z 1 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P8/NOR40225594) · [EStR 2000, Rz 3208–3221](https://findok.bmf.gv.at/findok/volltext?segmentId=71e11511-7211-4f92-9563-6b8f8bfc113c)

Das Ergebnis ist `ok: true` mit `methode: "linear"`, der Dauer und `mindestnutzungsdauerHalbjahre` (null ohne Untergrenze), oder `ok: false` mit `grund`, in dieser Reihenfolge: `angaben-fehlen` (`fehlend`: `nutzungsdauer`, `fahrzeugeinordnung`), `unter-mindestnutzungsdauer` oder `nicht-mehrjaehrig` (nur ein Jahr, nach [§ 7 Abs. 1 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593) keine AfA). `null` bei ungültiger Eingabe: Dauer keine Ganzzahl ab 1, unbekannte Anlageart oder Einordnung, Einordnung bei einer anderen Anlageart als `kfz`. Den GWG-Sofortabzug prüft die Funktion nicht ([#33](https://github.com/Speicherstadt/haben-at/issues/33)).

## GWG-Sofortabschreibung

Der Aufrufer stellt vorab fest, dass ein abnutzbares, vollständig betrieblich genutztes Anlagegut bei Einnahmen-Ausgaben-Rechnung im Kalenderwirtschaftsjahr vorliegt. `gwgSofortabschreibung(anlage)` berechnet für dieses Wirtschaftsgut die GWG-Zulässigkeit und den Sofortabzug.

Der Aufrufer ordnet die wirtschaftliche Einheit und eine steuerlich schädliche entgeltliche Überlassung vor dem Aufruf fachlich ein. Pro Wirtschaftsgut oder wirtschaftlicher Einheit werden die fachlich ermittelten Nettokosten ohne Umsatzsteuer (`nettokosten`), die zugehörige Umsatzsteuer (`umsatzsteuer`) und der grundsätzlich abzugsfähige Vorsteuerbetrag (`abziehbareVorsteuer`) in ganzen Cent übergeben. Die Funktion berechnet die maßgeblichen Anschaffungs- oder Herstellungskosten (`kosten`) als Nettokosten zuzüglich Umsatzsteuer abzüglich abzugsfähiger Vorsteuer.

Die Grenze beträgt seit 2023 einschließlich 1.000 Euro. Grundsätzlich abzugsfähige Vorsteuer gehört auch bei noch ausstehender Freigabe nicht zur Kostenbasis ([#37](https://github.com/Speicherstadt/haben-at/issues/37)). [§ 13 EStG](https://ris.bka.gv.at/eli/bgbl/1988/400/P13/NOR40241821) · [§ 124b Z 387 EStG 1988](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=124b) · [§ 6 Z 11 EStG](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=6)

Zur entgeltlichen Überlassung bestimmte Güter sind ausgeschlossen, soweit die Überlassung steuerlich schädlich ist. Bei ausgeübtem Wahlrecht fällt der Abzug bei E/A-Rechnung ins Zahlungsjahr, unabhängig von der Inbetriebnahme. [EStR Rz 3895–3897](https://findok.bmf.gv.at/findok/volltext?segmentId=82635c96-c216-41ce-a45c-ed88b4bcd843) · [USP/BMF](https://www.usp.gv.at/themen/steuern-finanzen/steuerliche-gewinnermittlung/weitere-informationen-zur-steuerlichen-gewinnermittlung/betriebseinnahmen-und-ausgaben/geringwertige-wirtschaftsgueter.html)

`zahlung.art` beschreibt den Zahlungsstatus.

- `offen`: vollständig unbezahlt, `datum: null`.
- `einmalig`: vollständige Zahlung in einem Vorgang, auch vor der Anschaffung oder Herstellung. `datum` gibt den steuerlich maßgeblichen Geldabfluss im Format `JJJJ-MM-TT` an.
- `teilzahlungen`: mehrere Zahlungen oder eine bereits erfolgte Teilzahlung mit offenem Rest, `datum: null`. Diese Fälle werden bei zulässigem, gewähltem Sofortabzug nicht berechnet.

Bereits bei Leistung der Vorauszahlung muss ernsthaft mit dem betrieblichen Zusammenhang gerechnet werden können. Grund und Höhe der Zahlung müssen wirtschaftlich begründet sein. Für die Berechnung muss der Aufrufer das konkrete betriebliche Anlagegut und seine gesamten maßgeblichen Kosten kennen, die Zahlung eindeutig zuordnen und den tatsächlichen steuerlichen Geldabfluss bestimmen. Mit `sofortabschreibung` gibt er an, ob das Wahlrecht ausgeübt wurde. [EStR Rz 1473](https://findok.bmf.gv.at/findok/volltext?segmentId=af531351-0c63-434c-bb8b-9bdca2368bf5) · [EStR Rz 4623](https://findok.bmf.gv.at/findok/volltext?segmentId=75723e4b-afa1-46ae-be0f-c0682cb9cecb) · [VwGH 22.01.1992, 91/13/0114 zum allgemeinen Abfluss von Vorauszahlungen](https://www.ris.bka.gv.at/Dokumente/Vwgh/JWT_1991130114_19920122X00/JWT_1991130114_19920122X00.html)

Unzugeordnete Beträge und Beträge unter fortbestehender wirtschaftlicher Verfügungsmacht, etwa bloße Zahlungsreservierungen, gelten nicht als qualifizierte Einmalzahlungen. Bei Verwendung eines Guthabens beurteilt der Aufrufer den tatsächlichen steuerlichen Abfluss und die Zuordnung zum konkreten Anlagegut. Die Funktion wertet das Zahlungsmittel nicht selbst aus. [§ 19 EStG 1988](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004570&Paragraf=19) · [EStR Rz 4620–4621](https://findok.bmf.gv.at/findok/volltext?segmentId=75723e4b-afa1-46ae-be0f-c0682cb9cecb)

Eine vollständige Zahlung am 18. Dezember 2026 für eine Anschaffung am 8. Jänner 2027 wird dem Jahr 2026 zugeordnet. [EStR Rz 1473](https://findok.bmf.gv.at/findok/volltext?segmentId=af531351-0c63-434c-bb8b-9bdca2368bf5) · [EStR Rz 4623](https://findok.bmf.gv.at/findok/volltext?segmentId=75723e4b-afa1-46ae-be0f-c0682cb9cecb)

Ein Anlagenobjekt gemäß `GwgAnlage` wird vorausgesetzt. Ungültige Feldwerte ergeben `null` als gesamte Rückgabe.

| Fall | Rückgabewerte |
| --- | --- |
| Anschaffung, Herstellung oder bekannte vollständige Zahlung vor 2023 | `zulaessig: null`, `abzug: null` |
| Grenze überschritten oder steuerlich ausschließende entgeltliche Überlassung | `zulaessig: false`, `abzug: 0` |
| Grundsätzlich zulässig, Sofortabzug nicht gewählt oder Zahlung vollständig offen | `zulaessig: true`, `abzug: 0` |
| Zulässig und gewählt, Zahlungsfall außerhalb des Berechnungsumfangs | `zulaessig: true`, `abzug: null`, `grund: "zahlung-nicht-unterstuetzt"` |
| Zulässig und gewählt, unterstützte vollständige Zahlung | `zulaessig: true`, `abzug` in Cent. Bei positivem Abzugsbetrag enthält `abzugsjahr` das Zahlungsjahr. |

Bei `abzug: 0` oder `abzug: null` ist `abzugsjahr: null`.

Nicht enthalten sind gemischte Nutzung, Einlagen, Vorsteuerberichtigungen und Sonderfälle der Kostenbasis. Eine Buchung oder die Wahl des Abschreibungswegs ist nicht Teil dieser Funktion.

## Österreichische Rechnungsmerkmale

`pruefeRechnungsmerkmaleAT(angaben)` prüft die gesetzlichen Pflichtangaben gewöhnlicher österreichischer Ausgangsrechnungen in EUR ([#39](https://github.com/Speicherstadt/haben-at/issues/39)). Der unterstützte Rechtsstand beginnt am 1.1.2025 (Stand der Quellenprüfung: 18.12.2026). Die seit 24.12.2025 geltende Fassung hat kein gesetzliches Außerkrafttretensdatum; bei einer Rechtsänderung sind die Regeln und Stichtagstests anzupassen. [§ 11 UStG 1994, 1.1.–23.12.2025](https://www.ris.bka.gv.at/eli/bgbl/1994/663/P11/NOR40263527) · [§ 11 UStG 1994, ab 24.12.2025](https://www.ris.bka.gv.at/eli/bgbl/1994/663/P11/NOR40273699) · [§ 6 Abs. 1 Z 27 UStG 1994](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004873&Paragraf=6)

Der Aufrufer bestätigt den gewöhnlichen Inlandsumsatz (`fall: "inland"`) und dessen konkrete umsatzsteuerliche Behandlung (`umsatz: "steuerpflichtig" | "kleinunternehmer"`). Insbesondere ist eine Kleinunternehmerbefreiung für den konkreten Umsatz vorab gemäß [#31](https://github.com/Speicherstadt/haben-at/issues/31) festzustellen, einschließlich der Toleranzregel. Die Funktion berechnet weder Jahresumsatz noch Befreiungsanspruch neu. `umsatz: "unbekannt"`, `fall: "unbekannt" | "sonderfall"` oder ein unbekannter Gesamtbetrag (`null`) führen zu Klärungsbedarf.

`bruttobetrag` ist der tatsächliche Gesamtbetrag einschließlich Umsatzsteuer in Cent, auch wenn dieser nicht separat ausgewiesen ist. Der Wert muss eine nichtnegative, sichere JavaScript-Ganzzahl sein (`Number.isSafeInteger`). Bei einem Wert außerhalb dieses Bereichs lautet das Ergebnis `status: "pruefen"`, und `klaerung` enthält `bruttobetrag`.

| Gewählte Form | Gesetzliche Merkmale in diesem Umfang |
| --- | --- |
| Vollständig, steuerpflichtig | Name und Anschrift von Aussteller und Empfänger, Ausstellungsdatum, Leistungszeit, Liefergegenstand bzw. Leistungsart und Menge bzw. Umfang, fortlaufende Rechnungsnummer, Aussteller-UID, Nettoentgelt, Steuersatz und gesonderter Steuerbetrag; gegebenenfalls Empfänger-UID |
| Vereinfacht, steuerpflichtig (bis einschließlich 400 € brutto) | Name und Anschrift des Ausstellers, Ausstellungsdatum, Liefergegenstand bzw. Leistungsart und Menge bzw. Umfang, Leistungszeit, Bruttobetrag und Steuersatz |
| Vereinfacht, bestätigt kleinunternehmerbefreit (seit 2025, ohne Betragsgrenze) | Wie vereinfachte steuerpflichtige Rechnung, jedoch mit Befreiungshinweis statt USt-Ausweis |
| Freiwillig vollständig, kleinunternehmerbefreit | Prüfung der gewählten vollständigen Form mit Befreiungshinweis statt USt-Ausweis; keine Aussteller-UID erforderlich. |

[§ 11 Abs. 1 Z 3, Abs. 5 und 6 UStG 1994](https://www.ris.bka.gv.at/eli/bgbl/1994/663/P11/NOR40273699) · [USP: Kleinbetragsrechnungen](https://www.usp.gv.at/themen/steuern-finanzen/umsatzsteuer-ueberblick/weitere-informationen-zur-umsatzsteuer/vorsteuerabzug-und-rechnung/kleinbetragsrechnungen.html)

- Die Prüfung richtet sich nach der gewählten Form (`form`). `vereinfachung` sagt unabhängig davon, ob die vereinfachte Form zulässig wäre: `kleinbetrag`, `kleinunternehmer` oder `null` (keine Vereinfachung bzw. bei unklarem Sachverhalt nicht beurteilbar).
- `leistungszeit` ist das angegebene Leistungsdatum, ein gültiger Leistungszeitraum oder der ausdrückliche Verweis auf das Rechnungsdatum. Fehlende Angaben sind `null`; bloßes Vorhandensein des Rechnungsdatums ersetzt die Leistungszeit nicht.
- `positionen` ermöglicht die Anwesenheitsprüfung von Bezeichnung und Menge bzw. Umfang für alle übergebenen Positionen. Die inhaltliche Richtigkeit muss der Aufrufer bestätigen. Die erforderliche Aussteller-UID wird mit den österreichischen Ländervorgaben geprüft (#21, Aufbau und Prüfziffer).
- `steuergruppen` enthält eine Gruppe je verwendetem Steuersatz, bei Kleinunternehmern eine Gruppe ohne Steuerausweis. Die Felder enthalten die ausgewiesenen Beträge und Sätze. `null` bedeutet „nicht ausgewiesen“. Der Aufrufer bestätigt die für Leistung und Zeitraum geltenden Sätze.
- Für die Gesamtsummenprüfung hat je Gruppe das gültige ausgewiesene Brutto Vorrang. Fehlt ein gültiges Gruppenbrutto, bildet die Summe der bekannten gültigen (nichtnegativen) Netto- und Steuerteilbeträge die Untergrenze. Bei befreiten Kleinunternehmerumsätzen zählt in diesem Rückgriff ausschließlich das Entgelt.
- Das ausgewiesene Gruppenbrutto darf die bekannten Teilbeträge seiner Gruppe nicht unterschreiten. Liegen Netto und Steuer vollständig vor, muss ein zusätzlich ausgewiesenes Gruppenbrutto exakt ihrer Summe entsprechen. Die Gesamtsumme darf den Rechnungsbetrag nicht überschreiten. Sind alle Gruppensummen vollständig bekannt, muss sie ihm exakt entsprechen.
- `kleinunternehmerHinweis: true` bestätigt einen tatsächlich ausgewiesenen zutreffenden Hinweis auf die Kleinunternehmerbefreiung. Der Funktion ist keine freie Textinterpretation übertragen. Der Vorschlag `KLEINUNTERNEHMER_HINWEIS_AT` lautet „Umsatzsteuerfrei aufgrund der Kleinunternehmerregelung gemäß § 6 Abs. 1 Z 27 UStG 1994.“ Ein Kleinunternehmerhinweis auf einem bestätigt steuerpflichtigen Umsatz wird als widersprüchlich gemeldet. Bei bestätigter Kleinunternehmerbefreiung wird ein ausgewiesener gesonderter Steuerbetrag (auch null Euro als Zahl 0) oder ein positiver Steuersatz als Mangel behandelt; ein nur intern erfasster Nullbetrag ist als nicht ausgewiesen (`null`) zu übergeben.

### Empfänger-UID

`pruefeEmpfaengerUidAT` ist eigenständig verwendbar. Die zusätzliche UID-Pflicht greift bei vollständigen Rechnungen über 10.000 € brutto (ab 1.000.001 Cent), wenn der Aussteller im Inland Wohnsitz, Sitz, gewöhnlichen Aufenthalt oder Betriebsstätte hat und der Empfänger die Leistung für sein Unternehmen bezieht. Entscheidend ist der konkrete Leistungsbezug. [§ 11 Abs. 1 Z 3 lit. b und Abs. 6 UStG 1994](https://www.ris.bka.gv.at/eli/bgbl/1994/663/P11/NOR40273699)

Die eigenständige Prüfung verwendet den exportierten Typ `EmpfaengerUidAngabenAT` für gewöhnliche Inlandsrechnungen in EUR.

- `bruttobetrag` ist der Gesamtbetrag als nichtnegative sichere Ganzzahl in Cent oder `null` für einen unbekannten Betrag.
- `vereinfacht` ist `true` bei gewählter und bereits als zulässig beurteilter vereinfachter Form, `false` bei vollständiger Form oder `null`, wenn die Voraussetzung unbekannt ist. Bei zulässig vereinfachter Form entfällt die zusätzliche UID-Pflicht.
- `ausstellerInland` ist `true`, wenn der Aussteller im Inland Wohnsitz, Sitz, gewöhnlichen Aufenthalt oder Betriebsstätte hat, `false`, wenn nichts davon zutrifft, oder `null` bei unbekanntem Inlandsbezug.
- `unternehmerischerBezug` ist `true` bei tatsächlichem Leistungsbezug für das Unternehmen, `false` bei fehlendem unternehmerischem Bezug oder `null` bei unbekanntem Bezug.

Der exportierte Typ `EmpfaengerUidAT` bestimmt die Varianten von `empfaengerUid.art` und ihre Zusatzfelder.

| `empfaengerUid.art` | Bedeutung und Zusatzfeld |
| --- | --- |
| `angegeben` | `uid` ist die vom Aufrufer zugeordnete UID als Zeichenkette, auch eine ausländische UID. |
| `keine-gueltige-uid` | Der Empfänger besitzt bestätigt keine gültige UID. `hinweisVorhanden` ist `true`, wenn der Ersatzhinweis tatsächlich ausgewiesen ist, sonst `false`. |
| `nicht-bekanntgegeben` | Der Empfänger hat die UID bestätigt nicht bekanntgegeben. `hinweisVorhanden` gibt wie oben an, ob der Ersatzhinweis tatsächlich ausgewiesen ist. |
| `fehlt` | Die Angabe fehlt. Kein Zusatzfeld. |
| `unbekannt` | Der Sachverhalt ist unbekannt. Kein Zusatzfeld. |

Bei feststehender Pflicht ist der Ersatzhinweis `EMPFAENGER_UID_HINWEIS_AT` („Keine UID angegeben“) für `keine-gueltige-uid` und `nicht-bekanntgegeben` vorgesehen.

Die Prüfung dieses Hinweises ist **keine Feststellung der Vorsteuerabzugsberechtigung** des Kunden. Eine behördliche UID-Bestätigung oder Empfänger-UID-Formatprüfung ist nicht Gegenstand der Funktion; eine leere Zeichenkette oder der Ersatzhinweis selbst ist keine UID. [BMF – UStR 2000 Rz 1554](https://findok.bmf.gv.at/findok/?segmentId=7cb11139-3a22-4581-aafe-3e3c42c75f01) · [#18](https://github.com/Speicherstadt/haben-at/issues/18)

| Rückgabe `status` der Empfänger-UID-Prüfung | Bedeutung |
| --- | --- |
| `nicht-erforderlich` | Gesetzliche zusätzliche Pflicht besteht im beurteilten Fall nicht |
| `angegeben` | Empfänger-UID als solche übergeben |
| `fehlt` | Pflichtangabe fehlt |
| `hinweis` / `hinweis-fehlt` | Bestätigter Ausnahmefall nach Rz 1554 mit / ohne tatsächlich ausgewiesenen Hinweis |
| `pruefen` | Unbekannte entscheidende Voraussetzung oder ungültiger Gesamtbetrag |

### Ergebnis und Grenzen

Die Gesamtprüfung liefert `status: "ok"` (vorgelegte Merkmale vollständig im unterstützten Fall), `"mangel"` (fehlende oder widersprüchliche Merkmale) oder `"pruefen"` (Sachverhalt nicht sicher beurteilbar, vorrangig vor Mängeln). Die getrennten Listen `fehlend`, `mangel` und `klaerung` enthalten stabile fachliche Kennungen; dazu kommen zulässige Vereinfachung und die gegebenenfalls anzuwendenden Hinweistexte sowie das Ergebnis der Empfänger-UID-Prüfung. Bei nicht unterstütztem Sachverhalt oder Rechtsstand wird keine Merkmalsprüfung vorgetäuscht.

Nicht enthalten sind Reverse Charge, Auslandsgeschäfte, weitere Steuerbefreiungen, Fremdwährungen, Anzahlungen, Berichtigungen, gemischte steuerliche Behandlungen, abschnittsweise Abrechnung, Geschäftsbriefpflichten, automatische Eingangsbelegprüfung und XML-Anforderungen. Solche Fälle sind vom Aufrufer als Sonderfall einzuordnen.

Bei bestätigten historischen Umsätzen mit gesetzlichem Photovoltaik-Nullsteuersatz übergibt der Aufrufer `fall: "sonderfall"`. Die Prüfung für gewöhnliche steuerpflichtige Inlandsumsätze setzt einen positiven Steuersatz voraus. Die zeitliche und steuerliche Einordnung liegt beim Aufrufer. Die Steuersatzregeln für Eingangsbelege sind unter [#36](https://github.com/Speicherstadt/haben-at/issues/36) beschrieben.

§ 11 Abs. 5 UStG erlaubt einen Sammelsteuerbetrag, wenn die Maschine die Steuer ermittelt und den Betrag in der Rechnung angibt. Zusätzlich muss der Steuersatz für jeden Rechnungsposten ausgewiesen sein. Die derzeitige API prüft diese Darstellungsform nicht automatisch. Bestätigte Fälle sind mit `fall: "sonderfall"` zur manuellen Prüfung zu übergeben. Ob die automatische Prüfung später aufgenommen wird, ist eine offene Umfangsentscheidung für den Maintainer. [§ 11 Abs. 5 UStG 1994](https://www.ris.bka.gv.at/eli/bgbl/1994/663/P11/NOR40273699)

Die Nummerneindeutigkeit, Kundenzuordnung, festgeschriebene Rechnung und Prüfung richtiger Steuerberechnung bleiben bei den bestehenden Systemen. Es erfolgt kein Eingriff in das deutsche Verhalten, kein neuer Editor und keine Datenbankänderung; die Einbindung in Haben erfolgt später über [haben#2811](https://github.com/Speicherstadt/haben/issues/2811).

Die Testdateien `src/rechnungsmerkmale.test.ts` und `src/empfaenger-uid.test.ts` sichern insbesondere die Grenzen 399,99/400,00/400,01 € und 9.999,99/10.000,00/10.000,01 €, B2B/B2C, unbekannte Voraussetzungen, den Ersatzhinweis bei 12.000 €, Aussteller-UID, fehlende Leistungszeit und Kleinunternehmerrechnungen unabhängig vom Betrag ab 2025 ab.
