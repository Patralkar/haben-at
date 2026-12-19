# @haben/at

Österreichische Regeln für Haben AT, ohne Datenbank und ohne Bezug auf die App. Die App nutzt das Paket erst, wenn Haben dafür eine Nahtstelle hat oder die Stelle vorläufig im Fork geändert ist (`.claude/rules/haben-at.md`, „Erst im Fork“).

Regelwerte stehen als Daten je Rechtsstand mit Quelle im RIS oder, für die Verwaltungspraxis, in der Findok. Für einen Zeitraum ohne Rechtsstand rechnet das Paket nicht, statt einen anderen Satz zu nehmen.

| Thema | Datei | Issue |
| --- | --- | --- |
| Inland, PLZ der Firmenanschriften und eigene UID | `src/laendervorgaben.ts` | [haben-at#21](https://github.com/Speicherstadt/haben-at/issues/21) |
| Amtliches Kilometergeld nach Fahrtdatum und Fahrzeugart (Pkw, Motorrad, Fahrrad) ab 2025; Strecke in Tausendsteln Kilometer | `src/kilometergeld.ts`, Sätze in `src/kilometergeld-saetze.ts` | [haben-at#14](https://github.com/Speicherstadt/haben-at/issues/14) |
| Anbieter für die Nahtstelle Kilometergeld in Haben (`KilometergeldAnbieter`, [Speicherstadt/haben#2359](https://github.com/Speicherstadt/haben/issues/2359)), noch nicht in `land.ts` eingebunden | `src/kilometergeld-anbieter.ts` | [haben-at#46](https://github.com/Speicherstadt/haben-at/issues/46) |
| Reguläre Steuersätze inländischer Eingangsbelege nach Leistungsdatum: 20, 10 und 13 % ab 2025, 4,9 % ab 1.7.2026, 0 % für Belege ohne Umsatzsteuer | `src/steuersaetze.ts` | [haben-at#36](https://github.com/Speicherstadt/haben-at/issues/36) |
| Kleinunternehmergrenze je Kalenderjahr mit Vorjahresprüfung und Toleranz | `src/kleinunternehmer.ts`, Werte in `src/kleinunternehmer-saetze.ts` | [haben-at#31](https://github.com/Speicherstadt/haben-at/issues/31) |
| Monat, in dem bei Sollbesteuerung die Umsatzsteuer gewöhnlicher inländischer Leistungen entsteht, mit Verschiebung bei später oder fehlender Rechnung (§ 19 Abs. 2 Z 1 lit. a UStG 1994) | `src/steuerentstehung.ts` | [haben-at#38](https://github.com/Speicherstadt/haben-at/issues/38) |
| Zahlungsabhängiger Vorsteuerabzug bei Istbesteuerung ([§ 12 Abs. 1 Z 1 UStG 1994](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004873&Paragraf=12)): ob die Zahlung Voraussetzung ist, mit Umsatzgrenze und Ausnahmen, und die Vorsteuer je Zahlungsmonat; die Einbindung folgt mit [haben-at#44](https://github.com/Speicherstadt/haben-at/issues/44) | `src/vorsteuer-zahlung.ts` | [haben-at#37](https://github.com/Speicherstadt/haben-at/issues/37) |
| Lineare Jahres-AfA und Restbuchwert ab betrieblicher Inbetriebnahme | `src/afa.ts` | [haben-at#32](https://github.com/Speicherstadt/haben-at/issues/32) |
| Nutzungsdauer beweglicher Anlagegüter für die lineare AfA prüfen, Mindestnutzungsdauer bei Pkw und Kombi | `src/nutzungsdauer.ts` | [haben-at#34](https://github.com/Speicherstadt/haben-at/issues/34) |
| GWG-Sofortabschreibung bei Einnahmen-Ausgaben-Rechnung ab 2023 | `src/gwg.ts` | [haben-at#33](https://github.com/Speicherstadt/haben-at/issues/33) |
| Tagesgeld für eintägige betriebliche Inlandsreisen von Selbständigen nach Verwaltungspraxis ab 2025: Zwölftel, Kürzung für Geschäftsessen, Grund bei 0 € oder offener Prüfung | `src/tagesgeld.ts`, Sätze in `src/tagesgeld-saetze.ts` | [haben-at#35](https://github.com/Speicherstadt/haben-at/issues/35) |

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

## Österreichische Kleinunternehmergrenze

`pruefeKleinunternehmerAT` wertet die nationale Grenze nach § 6 Abs. 1 Z 27 UStG für **2025 bis 2027** aus. Je Jahr gelten 55.000 € für das Vorjahr und das laufende Jahr und im laufenden Jahr eine Toleranz bis einschließlich 60.500 €. Ein Vorjahresumsatz über 55.000 € schließt die Befreiung ab Jahresbeginn aus. Eine bestätigte Neugründung ohne Vorjahr verwendet dieselben laufenden Grenzen. Für eine Prüfung von 2025 darf der Aufrufer den bestätigten relevanten Umsatz 2024 übergeben. Die Regelwerte und die zeitlich passenden RIS-Fassungen stehen in `src/kleinunternehmer-saetze.ts`. [§ 6 UStG ab 1.1.2025](https://ris.bka.gv.at/eli/bgbl/1994/663/P6/NOR40265466) · [ab 1.7.2025](https://ris.bka.gv.at/eli/bgbl/1994/663/P6/NOR40269912) · [ab 1.1.2026](https://ris.bka.gv.at/eli/bgbl/1994/663/P6/NOR40273856) · [Stand am 1.1.2027](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004873&Paragraf=6&FassungVom=2027-01-01) · [§ 28 Abs. 64 und 65 UStG](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004873&Paragraf=28&FassungVom=2025-01-01)

### Eingabe und Ergebnis

- Der Aufrufer bestätigt die Anwendungsvoraussetzungen für das nationale Verfahren im Kalenderjahr und liefert die bis zum Auswertungsstichtag vollständigen Umsätze aller Tätigkeiten desselben Unternehmers. Ein bestätigter Vorjahresumsatz von 0 Cent, eine bestätigte Neugründung und fehlende Vorjahresdaten sind eigene Eingaben. Meldet der Aufrufer eine wirksame Regelbesteuerungsoption, das EU-Verfahren oder einen abweichenden USt-Veranlagungszeitraum, gibt die Funktion `ausserhalb-umfang` mit `grund` zurück. Die Funktion ist aus `@haben/at` exportiert. Die Anbindung an die App, die Rechnungserstellung, die Berechnung konkreter Umsatzsteuerbeträge und die UVA liegen außerhalb dieses Paketschritts. [§ 20 UStG](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004873&Paragraf=20)
- **Eingabeformat.** Pro ausgeführter Leistung übergibt der Aufrufer genau einen Vorgang mit stabiler, eindeutiger `id`, `art` und dem Feld `leistungsdatum`. Ein angegebenes Datum hat das Format `JJJJ-MM-TT` und liegt im ausgewerteten Jahr. Ein grenzrelevanter Umsatz benötigt einen fachlich ermittelten `grenzbetrag` in sicheren, nichtnegativen ganzen Cent. Steht sein Leistungsdatum auf `null`, ergibt die Jahresauswertung `klaerungsbedarf` mit `grund: "leistungsdatum"`. Bei `nicht-grenzrelevant` ist `null` zulässig.
- **Umsatzklassifizierung.** Anzahlungen ohne eigene Leistung, Teilzahlungen und die Rechnungsstellung erzeugen keinen weiteren Vorgang. Inländische steuerbare Ausgangsumsätze zählen vorbehaltlich der gesetzlichen Ausnahmen. Bestätigte Hilfsgeschäfte, Geschäftsveräußerungen, die in Z 27 genannten Befreiungen, im Ausland steuerbare Ausgangsleistungen, empfangenes Reverse Charge und innergemeinschaftliche Erwerbe sind als `nicht-grenzrelevant` zu kennzeichnen. [§ 6 Abs. 1 Z 27 UStG](https://ris.bka.gv.at/eli/bgbl/1994/663/P6/NOR40273856)
- **Umsatzsteuerbasis.** Bei regulär steuerpflichtigen Umsätzen übergibt der Aufrufer den bestätigten Nettobetrag ohne tatsächlich geschuldete Umsatzsteuer. Bei kleinunternehmerbefreiten Umsätzen zählt das vereinbarte Entgelt ohne Abzug einer fiktiven Umsatzsteuer. Die Ermittlung des Grenzbetrags liegt beim Aufrufer. Unbestätigte Bruttobeträge und irrtümlich ausgewiesene Umsatzsteuer brauchen fachliche Klärung. [§ 4 Abs. 10 UStG](https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10004873&Paragraf=4) · [Art. 288 MwStSystRL](https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32020L0285) · [UStR 2000 Rz 995](https://findok.bmf.gv.at/findok/resources/pdf/e13778e5-c8ce-460d-87cb-fbf73d461300/19969.22.1.pdf#page=331) · [USP zur Umsatzermittlung](https://www.usp.gv.at/themen/steuern-finanzen/umsatzsteuer-ueberblick/weitere-informationen-zur-umsatzsteuer/weitere-steuertatbestaende-und-befreiungen/kleinunternehmen.html)
- Die Funktion prüft Objekte und Pflichtfelder sowie die zulässigen Arten für Vorjahresdaten, Anwendungsvoraussetzungen und Umsätze zur Laufzeit. Dazu gehören die jeweils benötigten Beträge und Klärungsgründe, die eindeutige ID, das Leistungsdatum und ein optionaler positiver ganzzahliger Tagesrang. `ungueltige-eingabe` meldet einen erkannten Eingabeverstoß mit `feld`. `klaerungsbedarf` meldet fachlich fehlende oder ungeklärte Angaben mit `grund`. Die Funktion beendet den Aufruf beim ersten festgestellten Problem. Ein unbekanntes Vorjahr kann daher einen ungültigen Umsatzbetrag verdecken. Die einzelnen Umsätze werden in Eingabereihenfolge geprüft. Summen- und Rangkonflikte werden erst danach geprüft.
- `umsatzId` ist optional. Haben zwei grenzrelevante Umsätze am selben Tag denselben Rang, lautet die Rückgabe `ungueltige-eingabe` mit `feld: "reihenfolgeAmTag"` und ohne `umsatzId`.
- Am selben Tag bindet `reihenfolgeAmTag` nur die relative Reihenfolge der grenzrelevanten Umsätze mit bekanntem Rang. Ein Umsatz ohne Rang kann an jeder Stelle stehen. Die Funktion vergleicht den Einzelstatus beim frühest- und spätestmöglichen Stand. Ändert sich dadurch mindestens ein Einzelstatus, erhält die Jahresauswertung `klaerungsbedarf` mit dem Grund `reihenfolge`.
- `ausgewertet` enthält Jahresumsatz, rechnerische Abstände zu den Grenzen und die Einzelstatus relevanter Umsätze nach Leistungsdatum. Innerhalb eines Tages kommen zuerst die bekannten Ränge in aufsteigender Folge und danach die Vorgänge ohne Rang in Eingabereihenfolge. Ausgeklammerte Vorgänge stehen am Ende in Eingabereihenfolge. Diese Ausgabeordnung macht keine Aussage zur tatsächlichen Position eines Vorgangs ohne Rang.
- `vorwarnschwelle` gibt 80 % der regulären Grenze des ausgewerteten Rechtsstands in Cent an, bei Bedarf auf den nächsten ganzen Cent aufgerundet. `vorwarnschwelleErreicht` gilt ab einschließlich 44.000 € bei den hinterlegten Rechtsständen. Die implementierte Vorwarnung ist eine Produktfunktion ohne gesetzliche Wirkung. Die Zustimmung der Maintainer steht noch aus.
- `folgejahrVorjahresgrenzeUeberschritten` zeigt, ob die übergebene Summe am Auswertungsstichtag über der regulären Grenze des ausgewerteten Rechtsstands liegt. Bei einer unterjährigen Auswertung kann der Wert im Laufe des Jahres wechseln. Für die tatsächliche Einstufung im Folgejahr braucht es den bestätigten Jahresendstand und den Rechtsstand dieses Folgejahres. Fehlt der Rechtsstand, bleibt der Indikator ein Hinweis auf den ausgewerteten Stand.

Nach UStR 2000 Rz 996, Beispiel 2, erhält der gesamte Umsatz, der bei bestätigtem Grenzbetrag erstmals 60.500 € überschreitet, `keine-ku-befreiung`. Frühere Einzelstatus bleiben erhalten. Spätere relevante Umsätze erhalten ebenfalls `keine-ku-befreiung`. Der Status lässt andere Steuerbefreiungen offen. Die Verwaltungsauffassung ist für diesen Fall belegt. Die steuerfachliche Freigabe des Beitrags durch den Maintainer steht aus. [UStR 2000 Rz 996, Beispiel 2](https://findok.bmf.gv.at/findok/resources/pdf/e13778e5-c8ce-460d-87cb-fbf73d461300/19969.22.1.pdf#page=332) · [USP zur Toleranzüberschreitung](https://www.usp.gv.at/themen/steuern-finanzen/umsatzsteuer-ueberblick/weitere-informationen-zur-umsatzsteuer/weitere-steuertatbestaende-und-befreiungen/kleinunternehmen.html)

### Abgrenzung und offene Entscheidungen aus #31

| Sachverhalt | Verhalten in diesem Stand und Stelle für die spätere Anpassung |
| --- | --- |
| Fixpreis und ungeklärte Umsatzsteuer | Fixpreise, bei denen die Behandlung der USt über die Grenzüberschreitung entscheidet, und irrtümlich ausgewiesene USt bleiben Klärungsfälle. Der Aufrufer kennzeichnet einen ungeklärten Fixpreis mit `fixpreis`, eine ungeklärte Einordnung im laufenden Jahr mit `einordnung` und eine ungeklärte USt im Vorjahr mit `tatsaechliche-umsatzsteuer`. |
| Entgeltminderung, Storno und Uneinbringlichkeit | `korrektur` meldet Klärungsbedarf. Die Verarbeitung einer bestätigten Korrektur und ihr Einfluss auf eine bereits eingetretene Überschreitung brauchen eine eigene fachliche Entscheidung. |
| Gleichzeitige oder gleichdatierte Leistungen | `entscheideAmTag` meldet Klärungsbedarf, wenn die unbekannte Reihenfolge die Einzelstatus ändern kann. Regeln für echte Gleichzeitigkeit sind fachlich abzustimmen. |
| Abweichendes Wirtschaftsjahr | Bei einem wirksam gewählten, vom Kalenderjahr abweichenden USt-Veranlagungszeitraum gilt die Befreiung gemäß § 20 Abs. 1 UStG nicht. Ein abweichendes Wirtschaftsjahr für die Gewinnermittlung allein belegt diese Wahl nicht. Die Funktion markiert den abweichenden USt-Veranlagungszeitraum mit `ausserhalb-umfang`. |
| Weitere Jahre | Für eigenständige Auswertungen von 2024 und bislang nicht geprüften Jahren ab 2028 liefert die Funktion `rechtsstand-nicht-unterstuetzt`. |

[Fachliche Ausarbeitung und Testfälle zu #31](https://github.com/Speicherstadt/haben-at/issues/31#issuecomment-7748039232)
