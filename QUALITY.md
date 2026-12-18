# Qualitätsabnahme 2.1 – Release Candidate

Drei Review-Runden: Produkt/Alltag und technische Mechanik wurden getrennt geprüft. Der Ausgangswert betrug jeweils ungefähr 5/10; letzte unabhängige Einschätzung nach den Überarbeitungen: Produkt 8,5/10, Technik 8,5–9/10. Diese Bewertungen sind qualitative Reviews, keine zertifizierten Gütesiegel.

## Behoben und regressionsgetestet

- Historische XP bleiben bei Wertänderung stabil, archivierte Quests behalten ihre Erfolge.
- Inbox, schneller Capture, Suche, Bereichsfilter, priorisierter Fokus, verpasste Planung, Zielzuordnung und Wochenreview.
- Leere Geldfelder erzeugen keinen negativen Milliardenbetrag. Zahlungen und tilgungsbezogene Restschulden bleiben verknüpft.
- Explizites Opt-in im Kalender, gefaltete ICS-Zeilen, verspätete Apple-Abschlüsse, Ausschluss von Abschlüssen vor Beginn, idempotentes Feedback.
- Versionskonflikte mit Drei-Wege-Abgleich, getrennte Token, Versionsprüfung für Apple-Snapshots, Schutz vor falscher Serverrevision, private Dateifreigabe, Backup und Instanzsperre.
- Versionierter Offline-Cache und kontrollierte Speicherung; beschädigte Rohdaten können exportiert werden.
- 24 automatisierte Tests: Core, Migration, Konflikte, API und simulierte DOM-Ereignisse. Reeller Browser-Smoke-Test ist beigefügt, konnte in der Arbeitsumgebung mangels Browserbinary nicht gestartet werden.

## Abnahme auf einem echten Gerät

- [ ] Browser-Smoke-Test auf einem Entwicklungsrechner ausführen.
- [ ] iPhone Safari / Home-Bildschirm: Capture, Modal, Fokus und Offline-Nutzung bei 320–390 px prüfen.
- [ ] Mac/iPhone Apple-Kurzbefehle mit Testliste, -kalender und -ordner aufsetzen; Berechtigungen prüfen.
- [ ] Wiederkehrende Aufgabe am nächsten Tag verspätet abhaken; XP genau einmal gutschreiben.
- [ ] Kalender nur für markierte Quests, Notizen nur für bewusst freigegebene Einträge.
- [ ] Zwei Geräte gleichzeitig bearbeiten; konfliktfreie Änderungen zusammenführen, echte Konflikte erhalten.
- [ ] Backup exportieren, importieren und Server-Recovery mit Testdaten ausführen.
- [ ] Fünf bis sieben Tage im echten Alltag nutzen und prüfen, ob Capture → Plan → Do → Review zuverlässig unterstützt wird.

## Bewusste Grenzen

Manuelle Browser-Synchronisation, keine vorinstallierte signierte Apple-Kurzbefehlsdatei, kein universeller bidirektionaler Kalender-/Notizen-Abgleich. Ein serverseitiger Snapshot ist keine verschlüsselte Cloud-Datenbank. Browser-Tab-Konflikte werden erkannt, jedoch ist LocalStorage kein atomarer Compare-and-Swap über mehrere Prozesse; nur einen schreibenden Tab verwenden. Der Nutzer sollte die neue Version erst nach diesen Abnahmen endgültig produktiv einsetzen.
