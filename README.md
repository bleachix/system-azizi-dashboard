# System Azizi 2.0 — Life OS

Eine private, offline-fähige persönliche Webanwendung ohne externe JavaScript-Abhängigkeiten. Die Oberfläche funktioniert als statische Website. Die optionale private Node-API verbindet mehrere Geräte sowie Apple Kurzbefehle.

## Start

Node.js 24 oder neuer. Kein npm install erforderlich.

```bash
npm test
node server.mjs --offline
```

Öffne http://127.0.0.1:8787. Auf GitHub Pages funktioniert der Offline-Modus ebenfalls. Nach dem ersten erfolgreichen Laden kann der Service Worker die Oberfläche offline bereitstellen. Auf Apple-Geräten kannst du die Seite über „Zum Home-Bildschirm“ hinzufügen (sofern vom jeweiligen Browser unterstützt). Die Datei nicht per Doppelklick öffnen: ES-Module benötigen einen HTTP-Server.

## Deine alten Daten

- Vor dem Update im alten Dashboard **Exportieren (JSON)** wählen.
- Auf derselben Browser-Origin übernimmt Version 2 die bisherigen Daten aus dem Schlüssel `lifeGameDashboard` automatisch. Dieser Schlüssel bleibt unverändert.
- Auf einem neuen Gerät oder einer neuen Domain: Einstellungen → JSON importieren. Das alte JSON bleibt als externe Sicherung erhalten.
- Standarddaten enthalten keine persönlichen Namen, Schulden oder Ziele mehr. Leere Listen sind beabsichtigt.
- Altbestände für Finanzen, Studium, Thesis, Business, Fitness, Ziele, Notizen, Achievements und Life Map werden in das neue Modell überführt. Alte Fitness-Einträge werden als erledigte einmalige Quests übernommen; laufende Quests werden ohne feste Frist übernommen, nicht automatisch als tägliche Gewohnheiten. XP werden neu nach Abschluss berechnet. Historische Zahlungen verändern migrierte Restschulden nicht nochmals.
- Die alte Git-Historie enthält weiterhin die früheren personenbezogenen Beispieldaten. Falls real, Repository privat stellen und die Historie gegebenenfalls separat bereinigen; dies wurde absichtlich nicht automatisch gemacht.

## Privatserver

Erzeuge zwei verschiedene zufällige Schlüssel, z. B. jeweils mit `openssl rand -hex 32`. Erstelle **lokal**, niemals in GitHub, eine Datei `.env`:

```dotenv
AZIZI_TOKEN=ERSTER_ZUFALLSSCHLUESSEL
AZIZI_APPLE_TOKEN=ZWEITER_ZUFALLSSCHLUESSEL
AZIZI_HOST=127.0.0.1
PORT=8787
```

```bash
node --env-file=.env server.mjs
```

Öffne http://127.0.0.1:8787 und hinterlege den ersten Schlüssel in Einstellungen. Synchronisiere zunächst den Browser, der deine Daten enthält. Falls du die Daten schon in einem anderen Browser/Origin hast, exportiere/importiere sie zuerst. Auf weiteren Geräten den gleichen privaten Server aufrufen, Schlüssel hinterlegen und **Serverversion laden**. Die Kommunikation erfolgt über dieselbe Origin; keine offene CORS-Freigabe. Mit „Gerät verbinden“ wird auf localhost oder der konfigurierten HTTPS-Origin eine auf 30 Tage begrenzte HttpOnly-Sitzung eingerichtet. Wenn dies nicht möglich ist, bleibt der Schlüssel nur in sessionStorage. Der zweite Schlüssel darf nur Apple-Plan und Feedback abrufen bzw. senden.

Für den Zugriff vom iPhone/iPad braucht der Server eine private, per HTTPS erreichbare Adresse (z. B. einen privaten VPN-Zugang mit HTTPS-Reverse-Proxy auf deinen bestehenden Host). Der Standard bindet nur an localhost. Nur bei entsprechend abgesichertem Setup die Bind-Adresse ändern. Niemals einen unverschlüsselten Internet-Port veröffentlichen. Das Backend ist ein Single-User-Dienst; kein Mehrbenutzersystem, kein vollständiger Identitätsanbieter, keine verschlüsselte Datenbank. Daten liegen lokal in `.azizi-data/azizi.sqlite` mit restriktiven Dateirechten (SQLite WAL). Version 2.2 übernimmt vorhandene `state.json` und optional `state.previous.json` einmalig, ohne diese Dateien zu verändern. Sichere diesen Ordner regelmäßig; Zugriff auf den Host ist Zugriff auf die Daten. Eine Instanz pro Datenverzeichnis betreiben. Der Webserver liefert nur die explizit freigegebenen Frontend-Dateien aus.

Eine Synchronisation erfolgt auf Knopfdruck oder optional automatisch nach Änderungen, beim Wiederverbinden und in regelmäßigen Abständen bei sichtbarer Browserseite. Auto-Sync ist zunächst aus; aktivieren unter Einstellungen. Bei echtem Konflikt stoppt der automatische Abgleich. Eingaben bleiben während Hintergrund-Sync möglich. Änderungen an unterschiedlichen Datensätzen sowie kompatible Quest-Abschlüsse werden per Drei-Wege-Abgleich zusammengeführt. Bei echten Konflikten bleiben beide Versionen unverändert; die Einstellungsseite bietet Export beider Versionen sowie eine bewusste Auswahl. Schulden und Zahlungen werden als zusammengehörige Einheit behandelt. Ein n8n-Workflow kann dieselbe private API verwenden; er ist nicht notwendig, und es werden keine externen Dienste automatisch eingerichtet.

## Apple

Siehe [APPLE_SETUP.md](APPLE_SETUP.md) für die konkrete Kurzbefehle-Anleitung, API-Beispiele und Grenzen. Es wird kein Apple-ID-Passwort und keine iCloud-Anmeldung durch diese Anwendung benötigt. Die tatsächliche Apple-Automation wird auf einem Apple-Gerät eingerichtet und muss dort mit den gewünschten Berechtigungen getestet werden.

## Datenmodell und Berechnungen

- XP werden bei Abschluss eingefroren; spätere Änderung des XP-Werts verändert frühere Abschlüsse nicht. Archivieren erhält die Historie. XP werden ausschließlich für abgeschlossene Quest-Perioden sowie importierte/erfasste Monats-XP vergeben; die Startlevel-Einstellung bestimmt die erste XP-Schwelle. Erledigung rückgängig machen entfernt deren XP. Tägliche und wöchentliche Quests werden nach lokaler Datum-/Wochenperiode neu verfügbar.
- Offene Aufgaben ohne Termin sind in der Fokusliste sichtbar. Überfällige Aufgaben bleiben sichtbar.
- Geld wird in Cent gespeichert. Monatliche Fixkosten rechnen jährliche und wöchentliche Beträge um. Transaktionen sind tatsächliche Einnahmen/Ausgaben; Fixkosten sind separate Planung, kein automatisches Buchen.
- Zahlungen reduzieren Restschulden um den Tilgungsanteil; importierte Historie bleibt rein historisch. Zinswerte sind Schätzungen, keine Bankabrechnungen.
- Portfolio-Preise und Mengen werden manuell erfasst, keine Marktdaten-API.
- Der Kalenderexport erzeugt nur explizit markierte, einmalige offene Quest-Ganztagsereignisse mit stabilen IDs. Er ist ein Export und kein automatisches Kalenderabonnement.

## Sicherheit und Tests

`npm test` startet Unit- und API-Tests. Der Server erwartet zwei getrennte Schlüssel, validiert die Struktur, begrenzt die Eingabegrößen, nutzt atomare Dateiersetzung und sperrt nicht explizit öffentliche Dateien. Die Browser-App escaped Benutzereingaben vor HTML-Rendering. Lokal gespeicherte Daten sind nicht verschlüsselt. Verwende ein geschütztes Benutzerkonto und regelmäßige Backups.

Version 2 ist ein funktionsfähiger Kandidat für die persönliche Nutzung. Vor Produktivbetrieb Apple-Workflows auf dem jeweiligen iOS/macOS-Gerät ausprobieren und Backups testen.

### Wartung, Sicherheit und Recovery (2.1)

- Verwende den eingebauten Whitelist-Server auch offline. **Niemals** einen beliebigen statischen Server im Projektordner starten, da er sonst private .env- und Datendateien ausliefern könnte.
- Der Browser speichert State und Sync-Basis gemeinsam in einer atomaren LocalStorage-Hülle. Bei Schreibfehlern wird keine Änderung übernommen. Ein geänderter anderer Tab muss neu geladen werden. Gleichzeitige Storage-Schreibvorgänge im selben kurzen Zeitfenster können browserbedingt dennoch konkurrieren; nur einen schreibenden Tab verwenden.
- Serverdaten werden transaktional in SQLite mit WAL und bis zu 50 Versionen gespeichert. Die History unter Einstellungen kann ältere Revisionen exportieren; ein Import und Sync erzeugt eine neue Revision statt die Historie zu überschreiben. Bei beschädigten Daten stoppt die API statt still zurückzusetzen. Sichere regelmäßig den gesamten Datenordner bei gestopptem Server. Eine Instanz pro Datenverzeichnis ist empfohlen; SQLite-Revisionsprüfungen schützen zusätzlich vor konkurrierenden Server-Schreibvorgängen. Nach einem Crash ist keine manuelle Lock-Datei-Entfernung in 2.2 nötig.
- Standard-Serverzeitzone ist Europe/Berlin; mit AZIZI_TIMEZONE konfigurierbar. Bei Reisen sollte die Zeitzone mit der Apple-Automation übereinstimmen.
- Ein voriger Abschluss kann bewusst rückgängig gemacht werden; Apple importiert denselben alten Schlüssel dann nicht erneut. Für die laufende Gewohnheit gilt die nächste Periode wie üblich.
- Der XP-Wert alter, bereits abgeschlossener Quests wird beim ersten Upgrade aus ihrem letzten gespeicherten Wert rekonstruiert. Historische Ursprungswerte können nicht rückwirkend wiederhergestellt werden.

### Browser-Abnahme

Auf einem Entwicklungsrechner: `npm install --no-save playwright`, `npx playwright install chromium`, anschließend `npm run test:browser`. Der optionale Smoke-Test prüft die tatsächliche Weboberfläche inklusive Erfassung, XP, Schuldzahlungen, Persistenz, Sync und Breiten 320/390/1440 px. Er ist nicht Teil von `npm test`, das ohne externe Abhängigkeiten läuft. Vor Freigabe auf iPhone zusätzlich Safari, Home-Bildschirm/Offline, Berechtigungsdialoge und Apple-Kurzbefehle testen. Kein automatischer Vollabgleich von Notizen und Kalender; Änderungen/Löschungen auf Apple bleiben bewusst manuell, sofern keine entsprechende Nutzerautomation eingerichtet wurde.

## Version 2.2: Everywhere

- Tages-Cockpit: 15/30/60/120 Minuten wählen, passende Aufgaben kommen aus dem priorisierten Fokus (bis zu drei; unbekannte Dauer = 15 Minuten, sichtbar ausgewiesen).
- Einrichtung bei leerem Dashboard, Geräteverbindung und Verbindungsdiagnostik, letzter Apple-API-Kontakt.
- Optionaler automatischer Abgleich: synchronisiert im geöffneten/aktiven Browser, **nicht** als garantierter Hintergrunddienst bei geschlossenem iPhone. Ein Offline-Edit bleibt lokal und wird nach Wiederverbindung abgeglichen. Die lokale Mehr-Tab-Grenze bleibt bestehen.
- Geräteanmeldung: private 30-Tage-HttpOnly-Sitzung, SameSite=Strict, auf konfigurierter HTTPS-Origin zusätzlich Secure. Sitzung beenden unter Einstellungen; Token-Rotation beendet ältere Sitzungen serverseitig. Auf ungeschütztem LAN-HTTP ist keine persistente Anmeldung vorgesehen.
- Revisionshistorie: bis zu 50 vollständige Snapshots, Quellen und Zeitpunkte; keine verschlüsselte Cloud-Datenbank. Ein externer Backup-Plan ist weiterhin nötig.
- **Deployment:** siehe [DEPLOYMENT.md](DEPLOYMENT.md). Die Containerdateien sind bereit, aber nicht auf einem Nutzerhost installiert oder live geprüft.

## Version 2.3 – Finanzcockpit

- Unter **Finanzen** den gewünschten Budgetmonat auswählen. Netto-Gehalt und weitere Einnahmen sowie variable Kosten je Monat erfassen.
- Wiederkehrende Fixkosten haben zwei Beträge: **bis 31.12.2026** und **ab 01.01.2027**. Ein leerer zweiter Betrag übernimmt den ersten; 0 bedeutet, dass die Ausgabe in der jeweiligen Periode entfällt. Alte Fixkosten bleiben erhalten und gelten unverändert in beiden Perioden. Es handelt sich um zwei wiederverwendbare Szenarien, nicht um historische Monatssnapshots.
- Kategorien sind frei benennbar und die vorhandenen Namen werden im Eingabefeld vorgeschlagen. Die Kategorieübersicht summiert Fix- und variable Kosten. Für jährliche/wöchentliche Ausgaben wird ein Monatsdurchschnitt berechnet; Einmalkosten gehören zu den variablen Monatskosten.
- Der geplante Restbetrag ist Einkommen minus Fixkosten minus variable Kosten. Tatsächliche Transaktionen, Schuldzahlungen und alte Monatsübersichten bleiben separat erhalten. Kreditraten/Sparbeträge bei Bedarf bewusst im Budget eintragen. Das Gehalt wird pro Monat eingegeben, nicht automatisch auf Folgemonate übertragen.
- Upgrade: Vor dem Upgrade eine JSON-Sicherung exportieren, alle alten Browser-Tabs schließen, Server stoppen, im bestehenden Projektordner `git pull --ff-only origin system-azizi-v2` ausführen und mit `node --env-file=.env server.mjs` neu starten. Browser auf allen Geräten neu laden. Alte Clients werden für Schreibzugriffe abgewiesen, damit die neuen Budgetdaten nicht versehentlich verloren gehen. `.env` und SQLite bleiben unverändert.

### Version 2.3.1 – Erscheinungsbild

Unter **Einstellungen → Erscheinungsbild** zwischen Dunkel/Mint, Zartrosa, Dunkel/Rosé, Lavendel und Sand/Hell wählen. Das gewählte Design färbt das gesamte Dashboard einschließlich Navigation, Finanzansicht, Dialogen und Statusfarben. Es wird lokal im Browser gespeichert, unabhängig von den synchronisierten Finanz- und Aufgabendaten. Auf anderen Geräten kann ein eigenes Design ausgewählt werden.

## Version 2.4 – getrennte Konten

Optionaler Kontomodus mit Einladungsregistrierung, E-Mail/Passwort, getrennten SQLite-Datenbanken und Kontositzungen. Der bisherige lokale Modus bleibt Standard. Für ein öffentlich erreichbares, einladungsbeschränktes Zwei-Konten-Dashboard siehe [ACCOUNTS_SETUP.md](ACCOUNTS_SETUP.md). Hosting, HTTPS und reale iPhone-Abnahme sind noch einzurichten; Apple-Sync und Offline-Geschäftsdaten bleiben im Kontomodus deaktiviert.
