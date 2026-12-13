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

`lineareJahresAfa(anlage, jahr)` berechnet AfA und Restbuchwert zum Jahresende in Cent. Die Berechnung setzt volle Kalenderwirtschaftsjahre und eine feststehende AfA-Basis voraus. Sie gilt für bewegliche Anlagegüter in vollständiger und durchgehender betrieblicher Nutzung, die bereits steuerlich für die reguläre lineare AfA qualifiziert sind. Aufrufer prüfen die Nutzungsdauer vorher mit `pruefeNutzungsdauerAT` (Abschnitt [Nutzungsdauer](#nutzungsdauer)) und übergeben sie in ganzen Jahren. § 7 Abs. 1 EStG 1988 setzt eine erfahrungsgemäße Nutzung durch den Steuerpflichtigen über mehr als ein Jahr voraus. Ein Jahr ist als mathematische Eingabe zulässig und begründet keine steuerliche Anerkennung. [§ 7 Abs. 1 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593)

Die AfA beginnt im hier betrachteten Fall mit der tatsächlichen Inbetriebnahme. Bis einschließlich 30. Juni zählt im ersten Jahr eine volle Jahres-AfA, ab 1. Juli eine halbe. [§ 7 Abs. 2 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593) · [EStR 2000, Abschnitt 7.1.10, Rz 3126–3129](https://findok.bmf.gv.at/findok/volltext?segmentId=17e85118-430e-4f21-9d3a-b76b494392de) · [USP zur Abschreibung](https://www.usp.gv.at/themen/steuern-finanzen/steuerliche-gewinnermittlung/weitere-informationen-zur-steuerlichen-gewinnermittlung/betriebseinnahmen-und-ausgaben/abschreibung.html)

`restbuchwert` bezeichnet den rechnerisch noch nicht abgeschriebenen Teil der übergebenen AfA-Basis. Steht die Inbetriebnahme aus (`inbetriebnahme: null`) oder liegt das abgefragte Jahr vor dem Jahr der Inbetriebnahme, liefert die Funktion 0 Cent AfA und die volle AfA-Basis als Restbuchwert. Aufrufer fragen erst ab dem Anschaffungs- oder Herstellungsjahr ab. Der Funktion fehlen das Anschaffungsdatum und der tatsächliche Buchungsstand. Das Ergebnis belegt weder den Anlagenbestand noch vorgenommene Buchungen.

Nach [#32](https://github.com/Speicherstadt/haben-at/issues/32) ist die Jahres-AfA die Differenz der bis zum jeweiligen Jahres- und Vorjahresende kumulierten, kaufmännisch auf Cent gerundeten Beträge. Die kumulierte AfA ist auf die AfA-Basis begrenzt. Der Restbuchwert erreicht damit spätestens am Ende der Nutzungsdauer 0 Cent.

Bei ungültigen Eingaben liefert die Funktion `null`. Sie verlangt ein gültiges Datum im Format `JJJJ-MM-TT` ab Jahr 1 und sichere Ganzzahlen für Basis, Dauer und Jahr. Eine Nullbasis ergibt 0 Cent AfA und Restbuchwert und ist keine Aussage zur steuerlichen Berechtigung.

Bei der späteren Einbindung sind reguläre AfA und GWG-Sofortabschreibung für dieselben Kosten getrennte Wege. GWG behandelt [#33](https://github.com/Speicherstadt/haben-at/issues/33), die Prüfung der Nutzungsdauer der Abschnitt [Nutzungsdauer](#nutzungsdauer).

## Nutzungsdauer

`pruefeNutzungsdauerAT({ anlageart, nutzungsdauer, fahrzeug })` sagt, ob eine geschätzte Nutzungsdauer in ganzen Jahren, bei gebrauchten Gütern die Restnutzungsdauer, als Eingabe für die lineare AfA mit `lineareJahresAfa` taugt. Keine Anlageart gibt eine Dauer vor, auch EDV nicht: Die deutsche Einjahresregel für Computer und Software gilt in Österreich nicht, deutsche AfA-Tabellen sind nur Hilfsmittel für die Schätzung. Die degressive AfA nach § 7 Abs. 1a EStG 1988 prüft die Funktion nicht. [EStR 2000, Rz 3113–3116](https://findok.bmf.gv.at/findok/volltext?segmentId=2b989452-a3e8-4888-bc53-f85ac4bf911e)

Bei der Anlageart `kfz` braucht die Prüfung die Einordnung des Fahrzeugs. Neue Pkw und Kombi haben mindestens acht Jahre, gebrauchte acht Jahre abzüglich der Vornutzung vor der Zuführung zum Anlagevermögen (Differenzmethode, in Halbjahren). Eine Untergrenze mit halbem Jahr erfüllt erst das nächste ganze Jahr. Fahrschulfahrzeuge, Fahrzeuge mit mindestens 80 % gewerblicher Personenbeförderung und andere Fahrzeuge wie Lkw haben keine Untergrenze. [§ 8 Abs. 6 Z 1 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P8/NOR40225594) · [EStR 2000, Rz 3208–3221](https://findok.bmf.gv.at/findok/volltext?segmentId=71e11511-7211-4f92-9563-6b8f8bfc113c)

Das Ergebnis ist `ok: true` mit `methode: "linear"`, der Dauer und `mindestnutzungsdauerHalbjahre` (null ohne Untergrenze), oder `ok: false` mit `grund`, in dieser Reihenfolge: `angaben-fehlen` (`fehlend`: `nutzungsdauer`, `fahrzeugeinordnung`), `unter-mindestnutzungsdauer` oder `nicht-mehrjaehrig` (nur ein Jahr, nach [§ 7 Abs. 1 EStG 1988](https://ris.bka.gv.at/eli/bgbl/1988/400/P7/NOR40225593) keine AfA). `null` bei ungültiger Eingabe: Dauer keine Ganzzahl ab 1, unbekannte Anlageart oder Einordnung, Einordnung bei einer anderen Anlageart als `kfz`. Den GWG-Sofortabzug prüft die Funktion nicht ([#33](https://github.com/Speicherstadt/haben-at/issues/33)).
