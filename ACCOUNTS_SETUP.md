# System Azizi 2.4 – zwei getrennte Konten

Der bestehende private Single-User-Modus bleibt Standard. Der neue Kontomodus ist bewusst online-only und wird separat gestartet. Er verwendet E-Mail und Passwort, Einladungen und getrennte SQLite-Arbeitsbereiche. Das alte private Dashboard wird niemals automatisch einem neuen Benutzerkonto zugeordnet. Apple-Kurzbefehle sind im Kontomodus noch nicht aktiviert.

## Lokal ausprobieren (ohne den bestehenden Server zu stoppen)

Im aktualisierten Projektordner:

```bash
AZIZI_MODE=accounts AZIZI_HOST=127.0.0.1 AZIZI_PUBLIC_ORIGIN= PORT=8788 AZIZI_DATA_DIR=.azizi-data/accounts-demo node --env-file=.env server.mjs
```

In einem zweiten Terminal zweimal ausführen, um zwei verschiedene, einmalige Einladungen zu erstellen:

```bash
cd ~/Projects/system-azizi-dashboard
AZIZI_DATA_DIR=.azizi-data/accounts-demo node --env-file=.env accounts.mjs invite
```

Auf http://127.0.0.1:8788 **Konto erstellen** wählen. Je Konto eine eigene E-Mail, ein eigenes Passwort (mindestens 12 Zeichen) und einen eigenen Einladungscode nutzen. E-Mail dient als Anmeldename; es findet keine E-Mail-Verifizierung statt. Die Einladung verfällt nach sieben Tagen oder nach Benutzung. Danach in **Einstellungen** abmelden und das zweite Konto anlegen. Ein Testeintrag im ersten Konto darf im zweiten nicht erscheinen. Lokale Daten sind nicht automatisch übernommen, und die lokale Adresse ist von außerhalb des Mac nicht erreichbar.

## Online einrichten (VPS + eigene Domain)

Voraussetzungen: ein eigener Linux-Host mit Docker Compose, ein eigener Hostname (DNS A/AAAA auf den Host), Zugriff auf den GitHub-Branch und offene Ports 80/443 für den HTTPS-Proxy. Kein Tailscale nötig. Der App-Container wird nicht direkt ins Internet freigegeben. Die Compose-Datei verwendet Caddy zur automatischen Zertifikatsverwaltung; die DNS- und Firewall-Konfiguration muss vor dem Start stimmen. Nutze eine neue HTTPS-Origin, auf der noch nie die alte lokale Version betrieben wurde.

```bash
git clone -b system-azizi-v2 https://github.com/bleachix/system-azizi-dashboard.git
cd system-azizi-dashboard
bash setup.sh
```

In der privaten `.env` auf dem VPS den echten Hostnamen ergänzen, z. B. `AZIZI_DOMAIN=dashboard.example.com` (Platzhalter, nicht als URL benutzen). Keine Zugangsschlüssel in GitHub speichern.

```bash
docker compose -f compose.accounts.yaml up -d --build
docker compose -f compose.accounts.yaml logs --tail=50
docker compose -f compose.accounts.yaml exec azizi node accounts.mjs invite
docker compose -f compose.accounts.yaml exec azizi node accounts.mjs invite
```

Danach die tatsächliche HTTPS-Adresse in Safari öffnen, für jedes Konto eine eigene Einladung verwenden und die App über **Teilen → Zum Home-Bildschirm** hinzufügen. Die Einladung privat weitergeben, nicht als öffentlichen Link. Das Konto bleibt bis zum Sitzungsablauf angemeldet; eine erneute Anmeldung ist möglich.

## Bestehende Daten übernehmen

Im bisherigen lokalen Dashboard zuerst synchronisieren, dann in Einstellungen JSON exportieren. Nur im eigenen neuen Online-Konto importieren, auf die erfolgreiche Synchronisation warten und eine erneute Anmeldung prüfen. Das zweite Konto bleibt leer. Für Testdaten und echte Daten getrennte Origin/Instanz verwenden.

## Betrieb und Grenzen

- Daten liegen im Docker-Volume `account-data`: Kontodatenbank plus je Benutzer ein privater Unterordner mit eigener SQLite-Datenbank und History. Das Volume und die `.env` geschützt sichern; zum konsistenten Backup App stoppen. Niemals `docker compose down -v` verwenden, sofern die Daten erhalten bleiben sollen.
- Passwort-Hashes mit individuellem Salt und scrypt; Sessions als Hashes, Cookie HttpOnly/SameSite und bei HTTPS Secure. Kontowechsel in einem anderen Tab wird bei API-Zugriff blockiert. Einladungen werden serverseitig einmalig verbraucht. Keine öffentliche Registrierung ohne Einladung. Rate-Limits sind pro laufendem Prozess (nicht verteilt oder dauerhaft).
- Im Kontomodus werden Geschäftsdaten bewusst nicht in LocalStorage gespeichert. Eine aktive Verbindung ist erforderlich; bei ungesicherten Änderungen nicht schließen oder wechseln, sondern auf **Synchronisiert** warten. Bei Netzwerkfehlern bleiben Änderungen nur im laufenden Tab, bis sie synchronisiert oder exportiert sind. Kein nativer iOS-Client und kein garantierter Offline-Abgleich.
- Passwort vergessen: Der Hostadministrator kann mit `docker compose -f compose.accounts.yaml exec azizi node accounts.mjs reset EMAIL` ein zufälliges neues Passwort erzeugen und bestehende Sitzungen widerrufen. Passwort sicher weitergeben. Kein E-Mail-Versand, keine öffentliche Selbstbedienungs-Wiederherstellung oder MFA.
- Der Betreiber des Servers kann technisch auf die unverschlüsselten Datenbanken zugreifen; die Trennung gilt zwischen normalen Benutzerkonten, nicht gegenüber einem Hostadministrator.
- Vor öffentlicher Freigabe: HTTPS-Endpunkt, cookie-only Login, Einladung, Logout, beide Konten, tatsächlichen iPhone-Home-Bildschirm, Wiederanmeldung und Backup-Restore testen. Keine Live-Installation oder externe Sicherheitszertifizierung erfolgt.

Caddy-Dokumentation: https://caddyserver.com/docs/automatic-https und https://caddyserver.com/docs/caddyfile/directives/reverse_proxy.
