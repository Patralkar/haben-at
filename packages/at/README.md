# @haben/at

Österreichische Regeln für Haben AT, ohne Datenbank und ohne Bezug auf die App. Die App nutzt das Paket erst, wenn Haben dafür eine Nahtstelle hat oder die Stelle vorläufig im Fork geändert ist (`.claude/rules/haben-at.md`, „Erst im Fork“).

Regelwerte stehen als Daten je Rechtsstand mit Quelle im RIS. Für einen Zeitraum ohne Rechtsstand rechnet das Paket nicht, statt einen anderen Satz zu nehmen.

| Thema | Datei | Issue |
| --- | --- | --- |
| Amtliches Kilometergeld nach Fahrtdatum und Fahrzeugart (Pkw, Motorrad, Fahrrad) ab 2025; Strecke in Tausendsteln Kilometer | `src/kilometergeld.ts`, Sätze in `src/kilometergeld-saetze.ts` | [haben-at#14](https://github.com/Speicherstadt/haben-at/issues/14) |
| Reguläre Steuersätze inländischer Eingangsbelege nach Leistungsdatum: 20, 10 und 13 % ab 2025, 4,9 % ab 1.7.2026, 0 % für Belege ohne Umsatzsteuer | `src/steuersaetze.ts` | [haben-at#36](https://github.com/Speicherstadt/haben-at/issues/36) |
| Lineare Jahres-AfA und Restbuchwert ab betrieblicher Inbetriebnahme | `src/afa.ts` | [haben-at#32](https://github.com/Speicherstadt/haben-at/issues/32) |
| Nutzungsdauer beweglicher Anlagegüter für die lineare AfA prüfen, Mindestnutzungsdauer bei Pkw und Kombi | `src/nutzungsdauer.ts` | [haben-at#34](https://github.com/Speicherstadt/haben-at/issues/34) |

Ein neues Jahr beim Kilometergeld: die dann geltende Fassung von § 10 RGV lesen, einen Stand in `KILOMETERGELD_STAENDE` ergänzen oder den letzten verlängern, und die Tests um das Jahr erweitern.

Ein geänderter oder neuer Steuersatz: § 10 UStG 1994 in der neuen Fassung lesen, beim alten Satz `to` auf den letzten Tag vor dem Stichtag setzen, eine Zeile in `STEUERSAETZE_AT` ergänzen und die Tests um den Stichtag erweitern.

## Lineare Jahres-AfA

`lineareJahresAfa(anlage, jahr)` berechnet AfA und Restbuchwert zum Jahresende in Cent. Die Berechnung setzt volle Kalenderwirtschaftsjahre und eine feststehende AfA-Basis voraus. Sie gilt für bewegliche Anlagegüter in vollständiger und durchgehender betrieblicher Nutzung, die bereits steuerlich für die reguläre lineare AfA qualifiziert sind. Aufrufer ermitteln und prüfen die Nutzungsdauer fachlich vor dem Aufruf und übergeben sie in ganzen Jahren. § 7 Abs. 1 EStG 1988 setzt eine erfahrungsgemäße Nutzung durch den Steuerpflichtigen über mehr als ein Jahr voraus. Ein Jahr ist als mathematische Eingabe zulässig und begründet keine steuerliche Anerkennung. [§ 7 Abs. 1 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593)

Die AfA beginnt im hier betrachteten Fall mit der tatsächlichen Inbetriebnahme. Bis einschließlich 30. Juni zählt im ersten Jahr eine volle Jahres-AfA, ab 1. Juli eine halbe. [§ 7 Abs. 2 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593) · [EStR 2000, Abschnitt 7.1.10, Rz 3126–3129](https://findok.bmf.gv.at/findok/volltext?segmentId=17e85118-430e-4f21-9d3a-b76b494392de) · [USP zur Abschreibung](https://www.usp.gv.at/themen/steuern-finanzen/steuerliche-gewinnermittlung/weitere-informationen-zur-steuerlichen-gewinnermittlung/betriebseinnahmen-und-ausgaben/abschreibung.html)

`restbuchwert` bezeichnet den rechnerisch noch nicht abgeschriebenen Teil der übergebenen AfA-Basis. Steht die Inbetriebnahme aus (`inbetriebnahme: null`) oder liegt das abgefragte Jahr vor dem Jahr der Inbetriebnahme, liefert die Funktion 0 Cent AfA und die volle AfA-Basis als Restbuchwert. Aufrufer fragen erst ab dem Anschaffungs- oder Herstellungsjahr ab. Der Funktion fehlen das Anschaffungsdatum und der tatsächliche Buchungsstand. Das Ergebnis belegt weder den Anlagenbestand noch vorgenommene Buchungen.

Nach [#32](https://github.com/Speicherstadt/haben-at/issues/32) ist die Jahres-AfA die Differenz der bis zum jeweiligen Jahres- und Vorjahresende kumulierten, kaufmännisch auf Cent gerundeten Beträge. Die kumulierte AfA ist auf die AfA-Basis begrenzt. Der Restbuchwert erreicht damit spätestens am Ende der Nutzungsdauer 0 Cent.

Bei ungültigen Eingaben liefert die Funktion `null`. Sie verlangt ein gültiges Datum im Format `JJJJ-MM-TT` ab Jahr 1 und sichere Ganzzahlen für Basis, Dauer und Jahr. Eine Nullbasis ergibt 0 Cent AfA und Restbuchwert und ist keine Aussage zur steuerlichen Berechtigung.

Bei der späteren Einbindung sind reguläre AfA und GWG-Sofortabschreibung für dieselben Kosten getrennte Wege. GWG behandelt [#33](https://github.com/Speicherstadt/haben-at/issues/33), die Wahl und Prüfung der Nutzungsdauer [#34](https://github.com/Speicherstadt/haben-at/issues/34).

## Nutzungsdauer

`pruefeNutzungsdauerAT({ anlageart, nutzungsdauer, fahrzeug })` sagt, ob eine geschätzte Nutzungsdauer in ganzen Jahren als Eingabe für `lineareJahresAfa` taugt. Die Methode ist immer linear. Keine Anlageart gibt eine Dauer vor, auch EDV nicht: Die deutsche Einjahresregel für Computer und Software gilt in Österreich nicht, deutsche AfA-Tabellen sind nur Hilfsmittel für die Schätzung. [EStR 2000, Rz 3113–3116](https://findok.bmf.gv.at/findok/volltext?segmentId=3dca229b-0221-4d64-9b31-ab937a9f35d4)

Bei der Anlageart `kfz` braucht die Prüfung die Einordnung des Fahrzeugs. Neue Pkw und Kombi haben mindestens acht Jahre, gebrauchte acht Jahre abzüglich der Vornutzung beim Voreigentümer (Differenzmethode, in Halbjahren). Fahrschulfahrzeuge, Fahrzeuge mit mindestens 80 % gewerblicher Personenbeförderung und andere Fahrzeuge wie Lkw haben keine Untergrenze. [§ 8 Abs. 6 Z 1 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P8/NOR40225594) · [EStR 2000, Rz 3208–3221](https://findok.bmf.gv.at/findok/volltext?segmentId=a5c354a9-0ddc-48d2-9a7f-7962d16574a7)

Das Ergebnis ist entweder `ok: true` mit Methode und Dauer oder `ok: false` mit Grund: fehlende Angaben (`nutzungsdauer`, `fahrzeugeinordnung`), eine Dauer unter der Mindestnutzungsdauer oder nur ein Jahr, das nach [§ 7 Abs. 1 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593) keine AfA trägt. Ungültige Eingaben ergeben `null`. Den GWG-Sofortabzug prüft die Funktion nicht ([#33](https://github.com/Speicherstadt/haben-at/issues/33)).
