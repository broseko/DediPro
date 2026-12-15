import type { Daten } from './types';
import { leereDaten } from './store';

/** Erfundene Beispieldaten (BESCHREIBUNG.md, Abschnitt „Testdaten“). */
export function beispieldaten(heute = new Date()): Daten {
  const d = leereDaten();
  const tag = (minus: number) => new Date(heute.getTime() - minus * 86_400_000);
  const iso = (minus: number) => tag(minus).toISOString();
  const datum = (minus: number) => tag(minus).toISOString().slice(0, 10);
  d.bohnen = [
    { id: 'b1', name: 'Hausmischung', roesterei: 'Rösterei Nord', roestgrad: 'mittel', roestdatum: datum(14), aufgebraucht: false, geaendert: iso(14) },
    { id: 'b2', name: 'Äthiopien hell', roesterei: 'Kleine Rösterei', roestgrad: 'hell', roestdatum: datum(3), aufgebraucht: false, geaendert: iso(3) },
    { id: 'b3', name: 'Espresso dunkel', roestgrad: 'dunkel', aufgebraucht: false, geaendert: iso(5) },
  ];
  d.bezuege = [
    { id: 'z1', getraenk: 'Espresso', setupId: 'A', bohneId: 'b1', mahlgrad: 12, dosis: 14, ausbeute: 28, zeit: 27, temperatur: 2, geschmack: 'ausgewogen', daumen: 'hoch', zeitpunkt: iso(4) },
    { id: 'z2', getraenk: 'Espresso', setupId: 'B', bohneId: 'b2', mahlgrad: 15, dosis: 18, ausbeute: 36, zeit: 18, temperatur: 93, geschmack: 'sauer', daumen: 'runter', zeitpunkt: iso(3),
      aenderung: { feld: 'mahlgrad', von: 15, nach: 14, text: 'feiner mahlen (15 → 14)' } },
    { id: 'z3', getraenk: 'Espresso', setupId: 'B', bohneId: 'b2', mahlgrad: 14, dosis: 18, ausbeute: 36, zeit: 27, temperatur: 93, geschmack: 'sauer', daumen: 'runter', zeitpunkt: iso(2) },
    { id: 'z4', getraenk: 'Americano', setupId: 'A', bohneId: 'b1', mahlgrad: 12, dosis: 14, ausbeute: 28, zeit: 26, temperatur: 2, wasser: 100, wassertemperatur: 85, geschmack: 'ausgewogen', daumen: 'runter', intensitaet: 'zu dünn', zeitpunkt: iso(1) },
    { id: 'z5', getraenk: 'Espresso', setupId: 'B', bohneId: 'b3', mahlgrad: 13, dosis: 18, ausbeute: 34, zeit: 29, temperatur: 92, geschmack: 'ausgewogen', daumen: 'hoch', notiz: 'Schokoladig', zeitpunkt: iso(0) },
  ];
  return d;
}
