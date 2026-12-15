# DediPro

Kleine Web-App für Hobby-Baristas: Espresso- und Americano-Bezüge festhalten, bewerten und mit genau einer gezielten Änderung pro Bezug zum guten Rezept kommen.

> **Prototyp** – nur zur eigenen Nutzung, nicht für den Betrieb. Alle Daten liegen nur im Browser; kein Server, keine Anmeldung, keine Übertragung an Dritte.

- Fachliche Beschreibung: [BESCHREIBUNG.md](BESCHREIBUNG.md)

## Starten

Voraussetzung: Node.js 22 LTS oder neuer.

```bash
npm ci          # Pakete exakt nach package-lock.json installieren
npm run dev     # Entwicklungsserver, http://localhost:5173
npm test        # Regeln R1–R10 und Testfälle T1–T8
npm run build   # Typprüfung und fertige App in dist/
npm audit       # Pakete auf bekannte Lücken prüfen
```

Zum Ausprobieren unter **Sichern → Beispieldaten laden** erfundene Bezüge einspielen.

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/logic.ts` | Fachlogik: Startwerte, Vorschläge, Pflichtfelder, Hinweise (ohne Oberfläche, voll getestet) |
| `src/logic.test.ts` | Tests zu den Regeln und Testfällen aus BESCHREIBUNG.md |
| `src/main.ts` | Oberfläche (sechs Ansichten) |
| `src/store.ts` | Speichern im Browser, Import-Prüfung, vorbelegte Setups |
| `public/` | Manifest, Service Worker (nur App-Hülle), Icons |

## Veröffentlichung

Jeder Push auf `main` baut die App, führt Tests und `npm audit` aus und veröffentlicht sie über GitHub Pages (`.github/workflows/pages.yml`):
https://broseko.github.io/dedipro/

Die Seite ist öffentlich erreichbar. Die Daten bleiben trotzdem nur im Browser des jeweiligen Geräts.
Auf dem Handy im Browser öffnen und „Zum Startbildschirm hinzufügen“ bzw. „App installieren“ wählen; danach läuft sie auch offline.
