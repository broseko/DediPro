# DediPro – Projektbeschreibung

Fassung 5 · 15.12.2026 · Grundlage: Artefakt „DediPro – Projektbeschreibung“, Fassung 2

## Ziel
DediPro macht Espresso- und Americano-Bezüge reproduzierbar: Nach jedem misslungenen Bezug schlägt die App genau eine Änderung vor, gute Bezüge werden als Rezept gespeichert.

## Status
Prototyp, nur für die eigene Nutzung, Daten nur lokal im Browser. Ein klickbarer Prototyp existiert; der Abgleich mit dieser Fassung steht aus.

## Problem
Die Kaffeezubereitung läuft nach grober Schätzung. Ein guter Bezug lässt sich am nächsten Tag nicht sicher wiederholen, und nach einem Bohnenwechsel beginnt das Ausprobieren von vorn.

## Beteiligte
- **Rolle:** eine (Barista) – erfasst, bewertet, entscheidet. Keine Namen, keine Konten.
- **Zielgruppe:** [OFFEN, siehe Offen Nr. 3]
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
5. **Bewerten:** Geschmack wählen (sauer, bitter, ausgewogen), darunter Daumen hoch oder runter. Daumen hoch → Rezept. Daumen runter → Vorschlag (plus höchstens eine Alternative) ansehen, genau eine Änderung übernehmen.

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
| Geschmack | Ja nach dem Bezug | Auswahl: sauer, bitter, ausgewogen |
| Bewertung | Ja nach dem Bezug | Daumen hoch/runter, unter der Geschmacksauswahl |
| Intensität | Nein | zu dünn, zu kräftig; nur bei ausgewogen + Daumen runter |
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
- **R1 Zeit vor Geschmack:** Wenn Daumen runter und die Zeit außerhalb Zielzeit ± 3 s liegt, dann gibt es nur einen Mahlgrad-Vorschlag (zu schnell → 1 Stufe feiner, zu langsam → 1 Stufe gröber).
- **R2 Eine Änderung:** Wenn ein Vorschlag übernommen wird, dann genau eine Größe; eine zweite Übernahme ist gesperrt.
- **R3 Sauer:** Wenn Daumen runter, sauer und Zeit passt, dann Temperatur +1 Stufe bzw. +1 °C; ist die Temperatur am Maximum, dann Ausbeute +2 g.
- **R4 Bitter:** Wenn Daumen runter, bitter und Zeit passt, dann Temperatur −1 Stufe bzw. −1 °C; ist sie am Minimum, dann Ausbeute −2 g.
- **R5 Ausgewogen, aber Daumen runter:** Wenn ausgewogen, Daumen runter und Zeit passt, dann fragt die App „zu dünn“ oder „zu kräftig“. Zu dünn → Dosis +0,5 g (Americano: Wasser −20 g). Zu kräftig → Ausbeute +2 g (Americano: Wasser +20 g). Ohne Angabe kein Vorschlag.
- **R6 Skalengrenze:** Wenn ein Vorschlag die Skala verlassen würde, dann greift die nächste Regel bzw. der Alternativvorschlag.
- **R7 Rezept:** Wenn Daumen hoch, dann ersetzt der Bezug das Rezept dieser Kombination.
- **R8 Pflichtfelder:** Wenn ein Pflichtfeld fehlt oder außerhalb der Skala liegt, dann wird es markiert und der Bezug lässt sich nicht speichern.
- **R9 Bohnenalter:** Wenn Röstdatum < 7 Tage, dann Hinweis „Bohne sehr frisch, Ergebnisse können schwanken“; wenn > 6 Wochen, dann „Bohne älter, eher feiner mahlen“; ohne Röstdatum kein Hinweis.
- **R10 Sicherung:** Wenn seit 30 Tagen nicht exportiert wurde, dann erinnert die App daran.

Beim Americano gelten dieselben Regeln für die Espresso-Basis; eine Wasser-Änderung gibt es nur nach R5.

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
- T1 Daumen hoch → beim nächsten Bezug erscheinen die Werte mit Herkunft „Rezept“ (R7).
- T2 zu schnell, sauer, Daumen runter → Vorschlag „feiner mahlen“, nicht Temperatur (R1).
- T3 sauer, Zeit passt, Daumen runter → Temperatur rauf (R3).
- T4 Americano bitter, Zeit passt, Daumen runter → Temperatur runter, kein Wasser-Vorschlag (R4).
- T4a Americano ausgewogen, Daumen runter, „zu dünn“ → Wasser −20 g (R5).
- T4b Espresso ausgewogen, Daumen runter, keine Intensität → kein Vorschlag (R5).
- T5 Bezug ohne Ausbeute → nicht speicherbar (R8).
- T6 Americano ohne Wassermenge → nicht speicherbar (R8).
- T7 Bohne ohne Röstdatum → kein Alters-Hinweis (R9).
- T8 Bezug ohne Geschmacksauswahl oder ohne Daumen → Bewertung nicht abschließbar (R8).

## Fertig, wenn
- Ein Bezug mit allen Pflichtfeldern ist in unter einer Minute erfasst.
- Alle Testfälle T1–T8 laufen wie beschrieben.
- Es lässt sich immer nur eine Änderung übernehmen.
- Export, Löschen der Browserdaten und Import stellen Setups, Bohnen und Bezüge vollständig wieder her.
- Auf dem Smartphone vollständig bedienbar, per Tastatur nutzbar, Kontraste nach WCAG 2.1 AA.

## Nicht-Ziele
Keine Anmeldung, keine Cloud-Synchronisation, keine Online-Datenbank oder Schnittstelle, keine Anbindung von Maschinen oder Waagen, keine KI-Geschmacksanalyse, keine Milchschaum-Rezepte, keine Statistiken im ersten Wurf.

## Später
Weitere Geschmacksangaben (wässrig, zu intensiv, trocken) mit eigenen Regeln, Ristretto, Lungo; Milchgetränke (nur Espresso-Basis); weitere Setups frei anlegen.

## Offen
1. **Teilen mit Dritten:** Vorschlag: Export/Import nur als Sicherung, Teilen später.
2. **Pflege:** zuständige Person und Vertretung.
3. **Zielgruppe:** „Familienväter zwischen 30 und 55“ schließt andere aus. Vorschlag: nach Bedarf beschreiben („wenig Zeit am Morgen, will verlässlich guten Kaffee“).
4. Mahlgrad-Skala der KitchenAid, Temperaturstufen der Dedica und Mühlenmodell Setup B am Gerät prüfen.
5. Sobald eine zweite Person die App nutzt: Ablage und Plattform klären (Azure DevOps bzw. Freigabe für GitHub), volle Projektstruktur und Sicherheitsprüfung nachziehen.
