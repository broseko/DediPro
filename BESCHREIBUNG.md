# DediPro – Projektbeschreibung

Fassung 3 · 15.12.2026 · Grundlage: Artefakt „DediPro – Projektbeschreibung“, Fassung 2

## Ziel
DediPro macht Espresso- und Americano-Bezüge reproduzierbar: Nach jedem misslungenen Bezug schlägt die App genau eine Änderung vor, gute Bezüge werden als Rezept gespeichert.

## Status
Prototyp, nur für die eigene Nutzung, Daten nur lokal im Browser. Ein klickbarer Prototyp existiert; der Abgleich mit dieser Fassung steht aus.

## Problem
Die Kaffeezubereitung läuft nach grober Schätzung. Ein guter Bezug lässt sich am nächsten Tag nicht sicher wiederholen, und nach einem Bohnenwechsel beginnt das Ausprobieren von vorn.

## Beteiligte
- **Rolle:** eine (Barista) – erfasst, bewertet, entscheidet. Keine Namen, keine Konten.
- **Zielgruppe:** [OFFEN, siehe Offen Nr. 4]
- **Setups** (vorbelegt, Werte änderbar, keine weiteren anlegbar):
  - Setup A: De'Longhi Dedica + KitchenAid-Mühle
  - Setup B: Profitec GO + Mühle (Modell folgt)

## Zuschnitt erste Ausbaustufe
- Nur Espresso und Americano.
- Nur die zwei vorbelegten Setups.
- Ohne Konto, ohne Schnittstelle, ohne Server.

## Ablauf
1. **Einmalig:** Werte des Setups prüfen und ergänzen (Mahlgrad-Skala, Temperaturregelung, Standard-Dosis, Wasserhärte).
2. **Bei Bohnenwechsel:** Bohne erfassen (Name, Rösterei, Röstgrad, Röstdatum).
3. **Vorbereiten:** Getränk, Setup und Bohne wählen. Die App zeigt Startwerte und ihre Herkunft.
4. **Erfassen:** Ist-Werte eintragen, Bezug speichern.
5. **Bewerten:** Daumen hoch → Rezept. Daumen runter → Geschmack wählen, Vorschlag (plus höchstens eine Alternative) ansehen, genau eine Änderung übernehmen.

## Daten

### Setup
| Feld | Pflicht | Format |
|---|---|---|
| Bezeichnung | Ja | Text, vorbelegt (Setup A / B) |
| Maschine, Mühle | Ja | Text, max. 60 Zeichen |
| Mahlgrad-Skala | Ja | von–bis und Schrittweite, z. B. 1–30, Schritt 1 |
| Temperaturregelung | Ja | Stufen (z. B. 3) oder °C |
| Standard-Dosis | Ja | Gramm, eine Nachkommastelle |
| Wasserhärte | Nein | °dH, ganze Zahl |

### Bohne
| Feld | Pflicht | Format |
|---|---|---|
| Name | Ja | Text, max. 60 Zeichen |
| Rösterei | Nein | Text |
| Röstgrad | Nein | hell, mittel, dunkel |
| Röstdatum | Nein | Datum (ISO 8601) |
| Aufgebraucht | – | Ja/Nein, Standard Nein |

### Bezug
| Feld | Pflicht | Format |
|---|---|---|
| Getränk | Ja | Espresso, Americano |
| Setup, Bohne | Ja | Auswahl |
| Mahlgrad | Ja | Wert innerhalb der Skala des Setups |
| Dosis | Ja | Gramm, eine Nachkommastelle |
| Ausbeute | Ja | Gramm, eine Nachkommastelle |
| Zeit | Ja | Sekunden, ganze Zahl |
| Verhältnis | – | berechnet: Ausbeute ÷ Dosis |
| Wassermenge | Ja bei Americano | Gramm |
| Temperatur | Nein | Stufe oder °C, je nach Setup |
| Wassertemperatur | Nein | °C, nur Americano |
| Bewertung, Geschmack | Ja nach dem Bezug | Daumen hoch/runter; bei runter: sauer, bitter, wässrig, zu intensiv, trocken |
| Übernommene Änderung | – | wird gespeichert |
| Notiz | Nein | Text, max. 200 Zeichen |
| Zeitpunkt | – | beim Speichern gesetzt |

## Startwerte
Die App nimmt die erste vorhandene Quelle und zeigt sie an:
1. übernommener Vorschlag aus dem letzten Bezug dieser Kombination
2. Rezept (letzter Daumen hoch, gleiches Getränk, Setup, Bohne)
3. letzter Bezug mit derselben Bohne im selben Setup
4. letzter Bezug mit anderer Bohne im selben Setup
5. Faustregel-Startwerte

| Größe | Espresso | Americano |
|---|---|---|
| Dosis | Standard-Dosis des Setups | wie Espresso |
| Verhältnis | 1 : 2 | Basis 1 : 2 |
| Zielzeit | 25–30 s | 25–30 s |
| Mahlgrad | Mitte der Skala | wie Espresso |
| Temperatur | mittlere Stufe bzw. 93 °C | wie Espresso |
| Wasser | – | Espresso-Menge × 3, 80–90 °C |

**Annahme:** gängige Barista-Faustregeln, nicht belegt. An beiden Setups prüfen.

## Regeln
- **R1 Zeit vor Geschmack:** Wenn die Zeit außerhalb Zielzeit ± 3 s liegt, dann gibt es nur einen Mahlgrad-Vorschlag (zu schnell → 1 Stufe feiner, zu langsam → 1 Stufe gröber).
- **R2 Eine Änderung:** Wenn ein Vorschlag übernommen wird, dann genau eine Größe; eine zweite Übernahme ist gesperrt.
- **R3 Sauer:** Wenn sauer und Zeit passt, dann Temperatur +1 Stufe bzw. +1 °C; ist die Temperatur am Maximum, dann Ausbeute +2 g.
- **R4 Bitter:** Wenn bitter und Zeit passt, dann Temperatur −1 Stufe bzw. −1 °C; ist sie am Minimum, dann Ausbeute −2 g.
- **R5 Wässrig:** Wenn wässrig, dann Dosis +0,5 g; beim Americano mit passender Basis (siehe R8) dann Wasser −20 g.
- **R6 Zu intensiv:** Wenn zu intensiv, dann Ausbeute +2 g; beim Americano mit passender Basis dann Wasser +20 g.
- **R7 Trocken:** Wenn trocken/pelzig, dann Hinweis „Verteilung und Tampen prüfen“ und Vorschlag 1 Stufe gröber.
- **R8 Americano-Basis:** Wenn für Espresso mit gleichem Setup und gleicher Bohne bereits ein Rezept existiert, dann gilt die Basis als passend und Wasser-Vorschläge greifen; sonst wird die Espresso-Basis wie bei Espresso angepasst. [ZU BESTÄTIGEN]
- **R9 Skalengrenze:** Wenn ein Vorschlag die Skala verlassen würde, dann greift die nächste Regel bzw. der Alternativvorschlag.
- **R10 Rezept:** Wenn Daumen hoch, dann ersetzt der Bezug das Rezept dieser Kombination.
- **R11 Pflichtfelder:** Wenn ein Pflichtfeld fehlt oder außerhalb der Skala liegt, dann wird es markiert und der Bezug lässt sich nicht speichern.
- **R12 Bohnenalter:** Wenn Röstdatum < 7 Tage, dann Hinweis „Bohne sehr frisch, Ergebnisse können schwanken“; wenn > 6 Wochen, dann „Bohne älter, eher feiner mahlen“; ohne Röstdatum kein Hinweis.
- **R13 Sicherung:** Wenn seit 30 Tagen nicht exportiert wurde, dann erinnert die App daran.

**Annahme:** Regeln und Schrittweiten sind Faustregeln, an den eigenen Geräten zu prüfen.

## Ansichten
| Ansicht | Inhalt | Sortierung |
|---|---|---|
| Neuer Bezug (Start) | Auswahl, Startwerte mit Herkunft, Erfassen, Bewerten, Vorschlag | – |
| Verlauf | alle Bezüge, filterbar nach Setup, Bohne, Getränk | neueste zuerst |
| Rezepte | ein Rezept pro Kombination | zuletzt geändert zuerst |
| Bohnen | anlegen, ändern, als aufgebraucht markieren | aktive vor aufgebrauchten, dann Name A–Z |
| Setups | Werte der beiden Setups ändern | A, B |
| Sichern | Export und Import als JSON-Datei | – |

## Datenschutz
Speicherung nur lokal im Browser, kein Personenbezug, keine Übertragung an Dritte. Löschen des Browser-Speichers löscht die Daten; der Export dient als Sicherung.

## Testdaten und Testfälle
Fünf bis sechs erfundene Bezüge über beide Setups und mindestens zwei Bohnen:
- T1 Daumen hoch → beim nächsten Bezug erscheinen die Werte mit Herkunft „Rezept“ (R10).
- T2 zu schnell und sauer → Vorschlag „feiner mahlen“, nicht Temperatur (R1).
- T3 sauer, Zeit passt → Temperatur rauf (R3).
- T4 Americano „wässrig“ ohne Espresso-Rezept → Dosis +0,5 g; mit Espresso-Rezept → Wasser −20 g (R5, R8).
- T5 Bezug ohne Ausbeute → nicht speicherbar (R11).
- T6 Americano ohne Wassermenge → nicht speicherbar (R11).
- T7 Bohne ohne Röstdatum → kein Alters-Hinweis (R12).

## Fertig, wenn
- Ein Bezug mit allen Pflichtfeldern ist in unter einer Minute erfasst.
- Alle Testfälle T1–T7 laufen wie beschrieben.
- Es lässt sich immer nur eine Änderung übernehmen.
- Export, Löschen der Browserdaten und Import stellen Setups, Bohnen und Bezüge vollständig wieder her.
- Auf dem Smartphone vollständig bedienbar, per Tastatur nutzbar, Kontraste nach WCAG 2.1 AA.

## Nicht-Ziele
Keine Anmeldung, keine Cloud-Synchronisation, keine Online-Datenbank oder Schnittstelle, keine Anbindung von Maschinen oder Waagen, keine KI-Geschmacksanalyse, keine Milchschaum-Rezepte, keine Statistiken im ersten Wurf.

## Später
Ristretto, Lungo; Milchgetränke (nur Espresso-Basis); weitere Setups frei anlegen.

## Offen
1. **Teilen mit Dritten:** Vorschlag: Export/Import nur als Sicherung, Teilen später.
2. **Bewertungsart:** Daumen hoch/runter mit Geschmack (so beschrieben) oder direkte Auswahl sauer/bitter/ausgewogen? Beeinflusst Oberfläche und Datenmodell.
3. **Pflege:** zuständige Person und Vertretung.
4. **Zielgruppe:** „Familienväter zwischen 30 und 55“ schließt andere aus. Vorschlag: nach Bedarf beschreiben („wenig Zeit am Morgen, will verlässlich guten Kaffee“).
5. **R8 Americano-Basis** bestätigen.
6. Mahlgrad-Skala der KitchenAid, Temperaturstufen der Dedica und Mühlenmodell Setup B am Gerät prüfen.
7. Sobald eine zweite Person die App nutzt: Ablage und Plattform klären (Azure DevOps bzw. Freigabe für GitHub), volle Projektstruktur und Sicherheitsprüfung nachziehen.
