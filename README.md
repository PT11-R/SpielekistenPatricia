# SpielekistenPatricia

Statische, mobilfreundliche PWA zum Anlegen und nachträglichen Bearbeiten farbiger Spielkisten, Verwalten der darin enthaltenen Spiele und Durchsuchen der Kisten nach einem Spiel. Bei bereits vorhandenen Spielnamen warnt die App vor dem Hinzufügen. Funktioniert auf Android und iPhone/iPad; die Daten bleiben lokal im jeweiligen Browser gespeichert. Direkt auf Netlify veröffentlichbar.

## Am PC ansehen

Öffne `index.html` im Datei-Explorer per Doppelklick. Oberfläche, Kisten und Spiele lassen sich so direkt im Browser verwenden. Die Daten werden lokal im Browser gespeichert. Über „Daten exportieren“ kannst du eine JSON-Sicherung herunterladen; „Daten importieren“ listet alle hinzugefügten, entfernten oder geänderten Kisten und Spiele sowie geänderte Reihenfolgen auf. Die vorhandenen Daten werden erst nach deiner Bestätigung ersetzt. Installation und Offline-Modus benötigen dagegen HTTPS oder `localhost`.

## Optional: Lokal mit vollständigen PWA-Funktionen starten

Service Worker und Installierbarkeit benötigen einen sicheren Kontext. Lokal gilt `http://localhost` als sicher. Falls Python installiert ist:

```powershell
cd C:\Users\ch15035\Documents\_src\SpielekistenPatricia
python -m http.server 8000
```

Dann `http://localhost:8000` im Browser öffnen.

## Auf Netlify veröffentlichen

1. Den Ordner `SpielekistenPatricia` als eigenes Git-Repository zu GitHub pushen oder im Netlify-Dashboard als Projektordner auswählen.
2. In Netlify als Publish directory `.` festlegen. Build command leer lassen.
3. Die HTTPS-Adresse auf Android in Chrome öffnen und „App installieren“ wählen. Auf iPhone/iPad die Adresse in Safari öffnen, auf „Teilen“ und dann „Zum Home-Bildschirm“ tippen.

`netlify.toml` setzt das Publish-Verzeichnis und verhindert, dass der Browser die Service-Worker-Datei veraltet zwischenspeichert.

## Anpassen

- `index.html`: Inhalte und Seitentitel
- `styles.css`: Farben, Typografie und Layout
- `app.js`: Installationshinweis und App-Interaktionen
- `manifest.webmanifest`: App-Name und Startverhalten
- `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`: Würfel-App-Symbole für Browser, Android und iPhone/iPad
- `service-worker.js`: Offline-App-Shell; bei größeren Änderungen die Cache-Version (`pwa-starter-v10`) erhöhen
