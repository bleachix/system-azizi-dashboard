# System Azizi 2.0 — Life OS

Eine private, offline-fähige persönliche Webanwendung ohne externe JavaScript-Abhängigkeiten. Die Oberfläche funktioniert als statische Website. Die optionale private Node-API verbindet mehrere Geräte sowie Apple Kurzbefehle.

## Start

Node.js 20 oder neuer. Kein npm install erforderlich.

```bash
npm test
python3 -m http.server 8080
```

Öffne http://localhost:8080. Auf GitHub Pages funktioniert der Offline-Modus ebenfalls. Nach dem ersten erfolgreichen Laden kann der Service Worker die Oberfläche offline bereitstellen. Auf Apple-Geräten kannst du die Seite über „Zum Home-Bildschirm“ hinzufügen (sofern vom jeweiligen Browser unterstützt). Die Datei nicht per Doppelklick öffnen: ES-Module benötigen einen HTTP-Server.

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

Öffne http://127.0.0.1:8787 und hinterlege den ersten Schlüssel in Einstellungen. Synchronisiere zunächst den Browser, der deine Daten enthält. Falls du die Daten schon in einem anderen Browser/Origin hast, exportiere/importiere sie zuerst. Auf weiteren Geräten den gleichen privaten Server aufrufen, Schlüssel hinterlegen und **Serverversion laden**. Die Kommunikation erfolgt über dieselbe Origin; keine offene CORS-Freigabe. Der Zugangsschlüssel wird in sessionStorage gespeichert. Der zweite Schlüssel darf nur Apple-Plan und Feedback abrufen bzw. senden.

Für den Zugriff vom iPhone/iPad braucht der Server eine private, per HTTPS erreichbare Adresse (z. B. einen privaten VPN-Zugang mit HTTPS-Reverse-Proxy auf deinen bestehenden Host). Der Standard bindet nur an localhost. Nur bei entsprechend abgesichertem Setup die Bind-Adresse ändern. Niemals einen unverschlüsselten Internet-Port veröffentlichen. Das Backend ist ein Single-User-Dienst; kein Mehrbenutzersystem, kein vollständiger Identitätsanbieter, keine verschlüsselte Datenbank. Daten liegen lokal im Serverordner `.azizi-data/state.json` mit restriktiven Dateirechten. Sichere diesen Ordner regelmäßig; Zugriff auf den Host ist Zugriff auf die Daten. Eine Instanz pro Datenverzeichnis betreiben. Der Webserver liefert nur die explizit freigegebenen Frontend-Dateien aus.

Eine Synchronisation erfolgt auf Knopfdruck, nicht automatisch im Browserhintergrund. Die API arbeitet mit Revisionsnummern: bei divergierenden Änderungen wird nichts überschrieben. Exportiere die lokale Version, bevor du die Serverversion übernimmst; Konflikte müssen derzeit manuell aufgelöst werden. Ein n8n-Workflow kann dieselbe private API verwenden; er ist nicht notwendig, und es werden keine externen Dienste automatisch eingerichtet.

## Apple

Siehe [APPLE_SETUP.md](APPLE_SETUP.md) für die konkrete Kurzbefehle-Anleitung, API-Beispiele und Grenzen. Es wird kein Apple-ID-Passwort und keine iCloud-Anmeldung durch diese Anwendung benötigt. Die tatsächliche Apple-Automation wird auf einem Apple-Gerät eingerichtet und muss dort mit den gewünschten Berechtigungen getestet werden.

## Datenmodell und Berechnungen

- XP werden ausschließlich für abgeschlossene Quest-Perioden sowie importierte/erfasste Monats-XP vergeben; die Startlevel-Einstellung bestimmt die erste XP-Schwelle. Erledigung rückgängig machen entfernt deren XP. Tägliche und wöchentliche Quests werden nach lokaler Datum-/Wochenperiode neu verfügbar.
- Offene Aufgaben ohne Termin sind in der Fokusliste sichtbar. Überfällige Aufgaben bleiben sichtbar.
- Geld wird in Cent gespeichert. Monatliche Fixkosten rechnen jährliche und wöchentliche Beträge um. Transaktionen sind tatsächliche Einnahmen/Ausgaben; Fixkosten sind separate Planung, kein automatisches Buchen.
- Zahlungen reduzieren Restschulden um den Tilgungsanteil; importierte Historie bleibt rein historisch. Zinswerte sind Schätzungen, keine Bankabrechnungen.
- Portfolio-Preise und Mengen werden manuell erfasst, keine Marktdaten-API.
- Der Kalenderexport erzeugt Ganztagsereignisse mit stabilen IDs. Er ist ein Export und kein automatisches Kalenderabonnement.

## Sicherheit und Tests

`npm test` startet Unit- und API-Tests. Der Server erwartet zwei getrennte Schlüssel, validiert die Struktur, begrenzt die Eingabegrößen, nutzt atomare Dateiersetzung und sperrt nicht explizit öffentliche Dateien. Die Browser-App escaped Benutzereingaben vor HTML-Rendering. Lokal gespeicherte Daten sind nicht verschlüsselt. Verwende ein geschütztes Benutzerkonto und regelmäßige Backups.

Version 2 ist ein funktionsfähiger Kandidat für die persönliche Nutzung. Vor Produktivbetrieb Apple-Workflows auf dem jeweiligen iOS/macOS-Gerät ausprobieren und Backups testen.
