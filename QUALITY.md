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

# Qualitätsabnahme 2.2 – Backend und Alltag

Ein zusätzlicher unabhängiger Produktreview priorisierte zuverlässige Geräteverfügbarkeit vor neuen Modulen. Implementiert wurden SQLite-Persistenz mit transaktionalen Revisionen und 50 historischen Ständen, Geräteanmeldung, optionaler automatischer Abgleich mit Konfliktpause, Tageskapazität und Verbindungsdiagnose. Die oben beschriebenen Grenzen aus 2.1 gelten insoweit fort, als sie nicht durch diese Änderungen ersetzt wurden.

- 27/27 automatisierte Tests unter Node 24 bestanden, einschließlich Migration/Neustart, Sitzungsschutz, Tagesbudget und paralleler Änderungen während eines laufenden Abgleichs.
- Die erneute Produktprüfung ergab keine neuen eindeutigen Release-Blocker im geprüften Code. Anschließend wurden Statusanzeige, Verifizierung der Cookie-Sitzung und Dokumentation nachgebessert.
- Browser-Smoke-Test erneut gestartet, aber fehlendes Chromium-Binary verhindert die Ausführung. Docker ist in der Arbeitsumgebung nicht installiert.
- Vor der Freigabe bleiben ein HTTPS-Deployment mit persistentem Speicher, Geräte-/Safari-Abnahme, Apple-Kurzbefehle auf echten Geräten sowie Backup- und Wiederherstellungstest am Zielsystem erforderlich.
- SQLite ist eine Single-User-Lösung, keine Mehrmandantenplattform. Datenbank und Snapshots sind nicht automatisch verschlüsselt; externe Backups sind weiterhin notwendig. Automatischer Browserabgleich benötigt eine aktive/ sichtbare App und funktioniert nicht als dauerhaft laufender iOS-Hintergrunddienst.

## Finanzcockpit 2.3

30/30 automatisierte Tests bestanden. Neue Prüfungen: Stichtag, Monatsgrenzen, Änderungen/Entfall von Fixkosten, Kategorien, Altformatmigration, negative Restbeträge, Synchronisation und delegierte UI-Eingaben. Reale Browser-/Apple-Geräte-Abnahme bleibt separat erforderlich.

### Erscheinungsbild 2.3.1

31/31 automatisierte Tests bestanden. Die UI-Simulation prüft gespeichertes Design, Wechsel und unveränderte Geschäftsdaten; der Farbtest prüft zentrale Text-/Hintergrundpaare aller fünf Paletten auf mindestens 4,5:1 Kontrast. Reale Browser-/Safari-Abnahme weiterhin ausstehend.

### Kontomodus 2.4

33/33 automatisierte Tests bestanden. HTTP-Integration mit zwei Konten inklusive separater Daten/Revisionen, Einladungswiederverwendung, CSRF, Konto-ID-Header, Abmeldung, Passwort-Reset, Neustart und Abgrenzung zum privaten Altbestand; UI-Simulation prüft das Laden allein des angemeldeten Zustands und die Vermeidung gemeinsamer lokaler Daten. Keine echte Browser-, Docker- oder HTTPS-Hostabnahme. Online-only-Modus; Apple-Sync nicht freigegeben.
