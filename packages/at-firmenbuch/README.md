# @haben/at-firmenbuch

Suche im österreichischen Firmenbuch über die Schnittstelle des BMJ für die High Value Datasets (HVD), ohne Datenbank und ohne Bezug auf die App ([haben-at#78](https://github.com/Speicherstadt/haben-at/issues/78)). Gedacht für Partner, die nicht in GISA stehen, etwa Ziviltechniker-GmbHs oder Holdings (`packages/at-gisa`).

- `firmenbuchClient({ apikey })`: Anfragen per SOAP 1.2 an `FIRMENBUCH_URL`, der Token im Header `X-API-KEY`.
  - `sucheFirma({ name, exakt })`: Treffer mit Firmenbuchnummer, Status (leer, „gelöscht“ oder „historisch“), Name, Sitz, Rechtsform und Gericht. Ein Stern am Anfang oder Ende des Namens sucht nach einem Teil; ohne `exakt: false` sucht das Firmenbuch nicht phonetisch.
  - `kurzinformation(firmenbuchnummer)`: Name, Rechtsform, Sitz, Geschäftsanschrift, gelöscht oder nicht und EUID zum heutigen Tag in Wien. Nur die aufrechten Angaben; Organe und Personen liest das Paket nicht aus. Die Rohantwort kommt als Nachweis mit.
  - Ergebnis ist `ok`, `meldung` (Ablehnung durch das Firmenbuch, etwa eine unbekannte Nummer) oder `fehler` (nicht erreichbar, HTTP-Fehler, Lastbegrenzung mit HTTP 429, unlesbare Antwort).
- `normalisiereFirmenbuchnummer`: „FN 123456 a“ wird zu „123456a“; höchstens sechs Ziffern und ein Prüfbuchstabe, sonst `null`. Den Prüfbuchstaben prüft das Firmenbuch, nicht das Paket.

## Zugang und Bedingungen

Den Token beantragt eine Person mit ID Austria auf JustizOnline („Antrag zur Informationsweiterverwendung“); das BMJ entscheidet, meist binnen fünf Werktagen. Danach steht er im Profil unter „Informationsweiterverwendung“. Der Abruf ist kostenlos (§ 8 Abs. 2 IWG). Aus den [Nutzungsbedingungen](https://justizonline.gv.at/jop/web/iwg/terms), wichtig für die Einbindung in die App:

- Das Recht zur Nutzung ist nicht übertragbar: Jede Instanz braucht ihren eigenen Token.
- Als Quelle ist „Republik Österreich vertreten durch das BMJ“ anzugeben; jede Veränderung oder Anreicherung der Daten ist für den Nutzer deutlich erkennbar zu vermerken. Ergänzend gilt CC BY 4.0.
- Das BMJ kann die Nutzung aus wichtigem Grund mit 30 Tagen Frist kündigen und die Lieferung bei Störungen aussetzen.

## Quellen

- [Informationsweiterverwendung auf JustizOnline](https://justizonline.gv.at/jop/web/iwg): Antrag, Token, verfügbare Schnittstellen.
- „FBW-WebServices (HVD) Schnittstellenbeschreibung“, Version 1.3 vom 22.05.2025, mit den XSD-Dateien `sucheFirmaRequest.xsd`, `sucheFirmaResponse.xsd`, `auszugRequest_v2.xsd` und `auszugResponse_v2.xsd` ([Download](https://justizonline.gv.at/jop/service/dis/v1/iwg/register/download/FBW)).

Nicht enthalten: Urkunden, Urkundensuche und Veränderungsabfragen der Schnittstelle, der Abgleich mit einem Kontakt und die Einbindung in die App ([haben-at#47](https://github.com/Speicherstadt/haben-at/issues/47)).
