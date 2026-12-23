# Apple Kurzbefehle: System Azizi Sync

Voraussetzung: privater, via HTTPS erreichbarer System-Azizi-Server (siehe README), initiale Browser-Synchronisation, Zugriffsschlüssel `AZIZI_APPLE_TOKEN`. Die Kurzbefehle-App auf deinem iPhone, iPad oder Mac darf auf die betreffenden Apple-Apps zugreifen. Lege in Apple Erinnerungen eine Liste **System Azizi**, im Kalender einen Kalender **System Azizi** und in Notizen einen Ordner **System Azizi** an. Nutze ausschließlich diese Bereiche für den Export. Die Kurzbefehle-Aktionsnamen können je nach OS-Sprache/-Version leicht abweichen.

## 1. Erinnerungen (Export + Erledigungen)

1. Erstelle einen Kurzbefehl **System Azizi Sync**.
2. Füge **URL** mit `https://DEIN-PRIVATER-HOST/api/apple/plan` hinzu und dann **Inhalte von URL abrufen** (GET). In den Headern: `Authorization` = `Bearer DEIN-APPLE-SCHLUESSEL`. Speichere das Ergebnis als Variable **Plan**.
3. **Wichtig vor der Plan-Schleife:** Suche in der Liste System Azizi alle erledigten Erinnerungen, auch solche aus vergangenen Tagen. Extrahiere den Schlüssel aus dem Marker `System Azizi [ID:PERIODE]` (z. B. Regex `System Azizi \[([A-Za-z0-9_-]+:(?:once|[0-9]{4}-[0-9]{2}-[0-9]{2}))\]`), füge jeden Treffer zu CompletedKeys hinzu. Damit werden verspätet erledigte Daily-/Weekly-Quests nicht verloren. Optional übermittle die tatsächlichen Abschlussdaten als `completions: [{key, date}]` mit ISO-Datum. Danach: Verwende **Wert aus Wörterbuch abrufen** für `reminders` aus Plan. Füge **Mit jedem wiederholen** hinzu.
4. Je Element: Hole `id`, `title`, `due`, `notes` aus dem Wörterbuch. Suche Erinnerungen in der Liste System Azizi, deren Notizen den Marker `System Azizi [ID]` enthalten (ID durch den tatsächlichen Wert ersetzen). Schließe auch erledigte Erinnerungen ein.
5. Wenn kein Treffer: Erstelle eine Erinnerung in der Liste System Azizi, Titel = title, Notiz = notes. Wenn due nicht leer ist, wandle das ISO-Datum YYYY-MM-DD mit der Datumsaktion in ein Datum um und setze die Fälligkeit. Leere Fälligkeit bedeutet kein Datum.
6. Wenn ein Treffer bereits erledigt ist: füge dessen Plan-ID der Variable/Liste **CompletedKeys** hinzu. Sonst behalte den Eintrag bei. Veränderte Titel oder Termine kannst du bei Bedarf über die Bearbeitungsaktion aktualisieren.
7. Nach der Schleife erzeuge ein Wörterbuch mit dem Schlüssel `completedKeys` und dem Array CompletedKeys (bei keinem Treffer ein leeres Array).
8. **Inhalte von URL abrufen**, URL `https://DEIN-PRIVATER-HOST/api/apple/feedback`, POST, Header Authorization wie oben, JSON-Body des Wörterbuchs. Die Rückgabe `completed` ist die Zahl neu erkannter Abschlüsse.

Das System vergibt XP idempotent. Daily-/Weekly-Quests erhalten je Periode einen neuen Marker. Ein nachträgliches Wiederöffnen in Apple ist bewusst nicht als automatisches Rückgängigmachen umgesetzt. Wird eine Quest im Dashboard rückgängig gemacht, ignoriert es denselben alten Apple-Schlüssel, bis die Quest im Dashboard wieder abgeschlossen oder eine neue Periode erreicht wird. Löschen und Bereinigen alter Apple-Einträge bleiben manuell.

## 2. Kalender

Im selben Kurzbefehl: Werte aus **Plan** unter `calendar` lesen. Mit jedem Eintrag wiederholen; per Marker `System Azizi [ID]` im dedizierten Kalender nach bereits importierten Ereignissen suchen (z. B. breites Datumsfenster und Notizfilter). Nur falls kein Treffer: **Neues Ereignis hinzufügen**, Titel = title, Start = date, ganztägig, Notiz = notes. Wenn nötig bestehendes Ereignis über die Bearbeitungsaktion aktualisieren. Keine manuelle Dopplung: niemals blind bei jedem Lauf alle Termine neu erstellen. Alternativ funktioniert der integrierte .ics-Export ohne Server.

## 3. Notizen

Aus **Plan** `notes` abrufen und wiederholen. **Notizen suchen** im Ordner System Azizi; Marker `System Azizi [ID]` im Inhalt suchen (alternativ eindeutiger Marker im Titel). Bei keinem Treffer neue Notiz erzeugen, Inhalt = body; Titel ggf. in den ersten Absatz schreiben, Marker erhalten. Für Aktualisierung ggf. mit einem bewusst gewählten Kurzbefehl ergänzen; es gibt keinen automatischen konfliktfreien Volltextabgleich. Notizen werden nicht ohne Zustimmung gelöscht oder überschrieben.

## 4. Optional: Apple-Übersicht ins Dashboard

Erweitere den POST aus Schritt 1 um folgende optionalen Listen. Finde Termine/Erinnerungen/Notizen nur in von dir ausdrücklich gewählten Kalendern, Listen und Ordnern; wandle jedes Element in ein Wörterbuch mit den unten aufgeführten Feldern um.

```json
{
  "revision": 7,
  "completedKeys": ["QUEST-ID:once"],
  "calendar": [{"title":"Beispieltermin","date":"2026-12-17","detail":"Ganztägig"}],
  "reminders": [{"title":"Beispielaufgabe","date":"2026-12-17","completed":false}],
  "notes": [{"title":"Beispielnotiz","body":"Notizinhalt"}]
}
```

Bei optionalen Übersichten muss revision exakt aus dem aktuellen GET-Plan stammen (7 ist nur ein Beispiel). Bei 409 Plan neu abrufen und Daten neu lesen. Abschlussfeedback ohne Übersichten ist additiv und benötigt keine Revision. Importierte Übersichten sind lesbar im Apple-Sync-Tab; sie werden nicht automatisch zu XP-Quests. Nicht mitgesendete Listen bleiben erhalten. Die API akzeptiert nur den eingeschränkten Apple-Schlüssel, nicht den Dashboard-Schlüssel. Persönliche Informationen werden nur bei ausdrücklich konfigurierter Übertragung auf deinen eigenen Server gesendet.

## 5. Regelmäßig ausführen

- Teste den Kurzbefehl zuerst manuell mit einer einzelnen markierten Test-Quest.
- Aktiviere eine persönliche Automation in Kurzbefehle (z. B. Uhrzeit morgens und abends, sofort ausführen, sofern verfügbar). Eine Berechtigungsabfrage oder Sperrbildschirm-Beschränkung kann einzelne Schritte verhindern.
- Alternativ im Dashboard → Apple Sync → Kurzbefehl öffnen. Der hinterlegte Name lautet exakt `System Azizi Sync`.
- Nach der Apple-Ausführung im Dashboard **Sync** drücken. Wenn seit dem letzten Sync lokal Änderungen vorgenommen wurden, kann ein Konflikt auftreten; es wird nichts automatisch überschrieben.

## API testen (ohne Apple-Gerät)

```bash
curl -H "Authorization: Bearer $AZIZI_APPLE_TOKEN" https://DEIN-PRIVATER-HOST/api/apple/plan
curl -X POST -H "Authorization: Bearer $AZIZI_APPLE_TOKEN" -H "Content-Type: application/json" -d '{"completedKeys":[]}' https://DEIN-PRIVATER-HOST/api/apple/feedback
```

Apple-Dokumentation:
- https://support.apple.com/guide/shortcuts/apd58d46713f/ios
- https://support.apple.com/guide/shortcuts/apd624386f42/ios
- https://support.apple.com/guide/shortcuts/apdfbdbd7123/ios

Die Schnittstelle und Auswertungslogik sind automatisiert testbar. Die konkrete Bedienung/Erstellung der Kurzbefehle sowie Apple-Berechtigungen müssen auf einem Apple-Gerät getestet werden; es gibt keine vorinstallierte oder signierte Shortcut-Datei.
