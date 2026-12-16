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

Ein neues Jahr beim Kilometergeld: die dann geltende Fassung von § 10 RGV lesen, einen Stand in `KILOMETERGELD_STAENDE` ergänzen oder den letzten verlängern, und die Tests um das Jahr erweitern.

Ein neues Jahr beim Tagesgeld: § 26 Z 4 lit. b EStG 1988 in der dann geltenden Fassung, EStR 2000 Rz 1378 und LStR 2002 Rz 278 bis 314 (Mindestentfernung, Zwölftel, Kürzung für Geschäftsessen) lesen, einen Stand in `TAGESGELD_STAENDE` ergänzen oder den letzten verlängern, und die Tests um das Jahr erweitern.

Ein geänderter oder neuer Steuersatz: § 10 UStG 1994 in der neuen Fassung lesen, beim alten Satz `to` auf den letzten Tag vor dem Stichtag setzen, eine Zeile in `STEUERSAETZE_AT` ergänzen und die Tests um den Stichtag erweitern.

Eine Änderung von § 12 Abs. 1 Z 1 oder § 17 Abs. 1 UStG 1994: die neue Fassung lesen, `QUELLE_12` oder `QUELLE_17` in `src/vorsteuer-zahlung.ts` auf sie setzen und die Tests um den Stichtag erweitern. Eine neue Umsatzgrenze wird wie die Steuersätze eine Tabelle nach Rechtsstand mit `from` und `to`, statt `UMSATZGRENZE_VORSTEUER_AT` zu überschreiben.

## Österreichische Ländervorgaben

`LANDESVORGABEN_AT` liefert `inland: "AT"`, `firmenPlz` und `eigeneUstId` gemäß `Land`. Die Aktivierung in der App folgt über die gemeinsame Länderauswahl aus [haben-at#46](https://github.com/Speicherstadt/haben-at/issues/46).

Die Firmenanschrift und die abweichende Postanschrift verwenden dasselbe PLZ-Muster. Es akzeptiert vier Ziffern wie `1010` und `8241` sowie einen leeren Wert. Das Muster prüft nur die Schreibweise. Kontaktanschriften verwenden ihre eigene länderabhängige Validierung. [UPU, Austria, „Postcode type and position“](https://www.upu.int/UPU/media/upu/PostalEntitiesFiles/addressingUnit/autEn.pdf)

Die eigene UID besteht aus `ATU` und acht Ziffern. `formatieren` verwendet die Normalisierung aus Haben. Sie schreibt Großbuchstaben und entfernt Leerraum, Punkte, Binde- und Schrägstriche. Die Eingabe ` atu 1022 3006 ` ergibt `ATU10223006`. Das Präfix muss eingegeben werden. `fehler` akzeptiert leere Werte und prüft bei einer UID zusätzlich die letzte Ziffer. [BMF, UID-Konstruktionsregeln, November 2020, Abschnitt AT](https://www.bmf.gv.at/dam/jcr:d6794f8f-d321-43df-9840-1a841f9bf5dc/BMF_UID_Konstruktionsregeln_Stand_November%202020.pdf#page=1)

Die ersten sieben Ziffern werden abwechselnd mit 1 und 2 multipliziert. Die Prüfziffer ergänzt die Summe der Quersummen dieser Produkte plus 4 auf ein Vielfaches von 10. Bei `ATU10223006` ist diese Summe 14 und die Prüfziffer 6. `ATU10223007` scheitert an der Prüfziffer. Das Ergebnis gibt Auskunft über Format und Prüfziffer. Die Vergabe und aktuelle Gültigkeit einer UID werden dabei nicht abgefragt.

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
