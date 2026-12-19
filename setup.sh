#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if ! command -v node >/dev/null; then
  echo "Bitte installiere Node.js 24 oder neuer." >&2; exit 1
fi
if ! node -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)"; then echo "Bitte aktualisiere Node.js auf Version 24 oder neuer."; exit 1; fi
if [[ ! -e .env ]]; then
  umask 077
  node --input-type=module -e 'import {randomBytes} from "node:crypto"; console.log("AZIZI_TOKEN="+randomBytes(32).toString("hex")); console.log("AZIZI_APPLE_TOKEN="+randomBytes(32).toString("hex")); console.log("AZIZI_HOST=127.0.0.1\nPORT=8787");' > .env
  echo "Private Schlüssel in .env erzeugt. Diese Datei niemals veröffentlichen."
else
  echo ".env existiert bereits; wird nicht überschrieben."
fi
echo "Start: node --env-file=.env server.mjs"
echo "Öffne anschließend http://127.0.0.1:8787"
echo "Kopiere den AZIZI_TOKEN aus .env lokal in Einstellungen."
