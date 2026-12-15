# DediPro – Hinweise für KI-Agenten

## Zweck
Web-App, die Espresso- und Americano-Bezüge reproduzierbar macht (Details: BESCHREIBUNG.md).
Status: Prototyp

## Befehle
- Installieren: `npm ci`
- Starten: `npm run dev`
- Tests: `npm test`
- Build + Typprüfung: `npm run build`
- Sicherheits-Audit: `npm audit`

## Architektur
- Stack: TypeScript (strict), Vite, Vitest; kein Framework, kein Server.
- Fachlogik nur in `src/logic.ts` (rein, testbar); Oberfläche in `src/main.ts` über den Helfer `h()` aus `src/dom.ts` (setzt Text immer als Text, nie als HTML).
- Daten: localStorage, Schlüssel `dedipro:v1`; Export/Import als JSON.

## Hinweise
- Maßgeblich ist BESCHREIBUNG.md, insbesondere Abschnitt „Regeln“ (R1–R10) und „Testdaten und Testfälle“ (T1–T8).
- Daten nur lokal im Browser, kein Server, keine externen Dienste, keine CDNs (Schriften lokal).
- Keine personenbezogenen Daten.
- Neue Pakete nur etabliert, exakt gepinnt, mind. 14 Tage alt (`npm install --before=<Datum>`).
- Regeländerungen zuerst in BESCHREIBUNG.md, dann Test, dann Code.
