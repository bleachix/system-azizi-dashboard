# System Azizi 2.2 – privater Dauerbetrieb

## Schnellstart auf dem Mac

Node.js 24 oder neuer. Vor dem Upgrade alten 2.1-Server beenden und seine Daten exportieren/sichern. Dann im Projektordner:

```bash
bash setup.sh
npm test
node --env-file=.env server.mjs
```

http://127.0.0.1:8787 öffnen. Unter Einstellungen das Gerät mit AZIZI_TOKEN verbinden (das Token steht lokal in .env). Synchronisieren und optional Auto-Sync einschalten. Ein leerer neuer Client übernimmt beim Sync einen vorhandenen Serverstand; unterschiedliche lokale Bestände werden nicht blind überschrieben.

## Dauerbetrieb auf einem eigenen Host

Die mitgelieferte Docker-Konfiguration stellt den Server nur auf der Host-Loopback-Adresse bereit:

```bash
bash setup.sh
docker compose up -d --build
docker compose logs -f azizi
```

Docker-Volume `azizi-data` hält die Daten dauerhaft. Container-Updates löschen das Volume nicht; vermeide `docker compose down -v`. Für bestehende lokale Daten: exportiere sie als JSON und importiere sie über dein Dashboard auf dem neuen Host. Auf dem gleichen Dateisystem migriert der Node-Server alternativ alte `.azizi-data/state.json` automatisch.

### iPhone und iPad

Für den Zugang außerhalb von localhost brauchst du eine **private HTTPS-Origin**. Nutze einen vertrauenswürdigen privaten VPN-/HTTPS-Reverse-Proxy auf deinem Host. Der Proxy muss auf http://127.0.0.1:8787 weiterleiten und den originalen Host-Header erhalten. In .env:

```dotenv
AZIZI_PUBLIC_ORIGIN=https://dein-privater-host.example
```

Das ist ein Platzhalter, keine bereits eingerichtete Adresse. Der Server erwartet eine exakte HTTPS-Origin ohne abschließenden Schrägstrich. Container danach neu starten. Öffne diese Origin auf allen Geräten. Niemals Port 8787 direkt öffentlich/unverschlüsselt freigeben. API-Token bleiben privat. Die Docker-Dateien wurden erstellt, aber ein konkreter Host, VPN, DNS und TLS müssen separat eingerichtet und geprüft werden.

## Datenbank, Wiederherstellung und Diagnose

- Das Backend läuft mit SQLite WAL und behält die letzten 50 transaktionalen Versionen (auch Apple-Änderungen). Die SQLite-Datei unter `AZIZI_DATA_DIR` enthält persönliche Daten im Klartext; Hostzugriff beschränken, Backups geschützt verwahren.
- Einstellungen → Historie laden → frühere Revision exportieren. Zum Wiederherstellen JSON importieren, anschließend bewusst synchronisieren. Das erstellt eine neue Revision; die alte Historie bleibt bis zum Aufbewahrungslimit erhalten.
- Sichere den **gesamten Datenordner** nach sauberem Stop des Servers. Bei Containerbetrieb den Inhalt des persistenten Volumes sichern; nie nur die SQLite-Hauptdatei aus einer laufenden WAL-Datenbank kopieren.
- Einstellungen → Verbindung prüfen zeigt Serverrevision, letzten Schreibzeitpunkt, Anzahl Versionen und letzten Apple-API-Kontakt. Ein API-Kontakt ist kein Nachweis eines vollständigen Apple-Abgleichs.
- Ein normaler Client merkt sich die Serverinstanz. Wechsel auf eine andere Datenbank oder ein Rücksprung der Revision löst eine Sicherheitsprüfung aus.
- Auto-Sync läuft nach Änderungen und im sichtbaren Browser, nicht als garantierter geschlossener Hintergrunddienst. Bei Konflikten bleibt die lokale Kopie erhalten und der automatische Abgleich stoppt.

## Apple

Führe die konkrete Kurzbefehle-Einrichtung in [APPLE_SETUP.md](APPLE_SETUP.md) durch. Der Apple-Token hat weiterhin keine Berechtigung zum Dashboard oder zur Revisionshistorie. Die Apple-Apps wurden nicht auf einem echten Gerät verifiziert.
