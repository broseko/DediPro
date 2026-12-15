import { describe, expect, it } from 'vitest';
import {
  bohnenHinweis, faustregel, pruefeBezug, rezepte, sicherungFaellig, sortiereBohnen, startwerte, vorschlag,
} from './logic';
import { STANDARD_SETUPS, leereDaten, pruefeImport } from './store';
import type { Bezug } from './types';

const [A, B] = STANDARD_SETUPS;
const basis = (x: Partial<Bezug> = {}): Bezug => ({
  id: 'x', getraenk: 'Espresso', setupId: 'B', bohneId: 'b1', mahlgrad: 14, dosis: 18, ausbeute: 36,
  zeit: 27, temperatur: 93, geschmack: 'ausgewogen', daumen: 'runter', zeitpunkt: '2026-12-10T08:00:00Z', ...x,
});

describe('Startwerte', () => {
  it('Faustregel ohne Bezüge', () => {
    const r = startwerte('Americano', A, 'b1', []);
    expect(r.herkunft).toBe('Faustregel');
    expect(r.werte).toEqual({ mahlgrad: 16, dosis: 14, ausbeute: 28, temperatur: 2, wasser: 84 });
  });
  it('T1: nach Daumen hoch kommen die Werte als Rezept', () => {
    const r = startwerte('Espresso', B, 'b1', [basis({ daumen: 'hoch', mahlgrad: 11 })]);
    expect(r.herkunft).toBe('Rezept');
    expect(r.werte.mahlgrad).toBe(11);
  });
  it('übernommener Vorschlag hat Vorrang vor dem Rezept', () => {
    const r = startwerte('Espresso', B, 'b1', [
      basis({ id: '1', daumen: 'hoch', zeitpunkt: '2026-12-01T08:00:00Z' }),
      basis({ id: '2', aenderung: { feld: 'temperatur', von: 93, nach: 94, text: '' } }),
    ]);
    expect(r.herkunft).toBe('Übernommener Vorschlag');
    expect(r.werte.temperatur).toBe(94);
  });
  it('Bohnenwechsel nimmt den letzten Bezug im Setup', () => {
    const r = startwerte('Espresso', B, 'neu', [basis()]);
    expect(r.herkunft).toBe('Letzter Bezug im Setup (andere Bohne)');
  });
  it('Americano aus Espresso-Bezug berechnet Wasser', () => {
    const r = startwerte('Americano', B, 'b1', [basis()]);
    expect(r.herkunft).toBe('Letzter Bezug dieser Bohne');
    expect(r.werte.wasser).toBe(108);
  });
  it('Faustregel Setup B nimmt 93 °C', () => {
    expect(faustregel('Espresso', B).temperatur).toBe(93);
  });
});

describe('Vorschläge', () => {
  it('Daumen hoch ergibt keinen Vorschlag', () => {
    expect(vorschlag(basis({ daumen: 'hoch' }), B)).toEqual({});
  });
  it('T2: zu schnell und sauer → zuerst feiner mahlen (R1)', () => {
    const v = vorschlag(basis({ zeit: 18, geschmack: 'sauer' }), B);
    expect(v.haupt?.feld).toBe('mahlgrad');
    expect(v.haupt?.nach).toBe(13);
    expect(v.alternative).toBeUndefined();
  });
  it('zu langsam → gröber mahlen', () => {
    expect(vorschlag(basis({ zeit: 40 }), B).haupt?.nach).toBe(15);
  });
  it('zu schnell an feinster Stufe → Dosis erhöhen (R6)', () => {
    const v = vorschlag(basis({ zeit: 18, mahlgrad: 1 }), B);
    expect(v.haupt?.feld).toBe('dosis');
    expect(v.haupt?.nach).toBe(18.5);
  });
  it('T3: sauer, Zeit passt → Temperatur rauf, Alternative Ausbeute +2 g (R3)', () => {
    const v = vorschlag(basis({ geschmack: 'sauer' }), B);
    expect(v.haupt).toMatchObject({ feld: 'temperatur', nach: 94 });
    expect(v.alternative).toMatchObject({ feld: 'ausbeute', nach: 38 });
  });
  it('sauer bei Höchsttemperatur → Ausbeute +2 g', () => {
    const v = vorschlag(basis({ geschmack: 'sauer', temperatur: 96 }), B);
    expect(v.haupt).toMatchObject({ feld: 'ausbeute', nach: 38 });
    expect(v.alternative).toBeUndefined();
  });
  it('T4: Americano bitter → Temperatur runter, kein Wasser (R4)', () => {
    const v = vorschlag(basis({ getraenk: 'Americano', wasser: 100, geschmack: 'bitter' }), B);
    expect(v.haupt).toMatchObject({ feld: 'temperatur', nach: 92 });
    expect(v.alternative?.feld).not.toBe('wasser');
  });
  it('T4a: Americano ausgewogen, zu dünn → Wasser −20 g (R5)', () => {
    const v = vorschlag(basis({ getraenk: 'Americano', wasser: 100, intensitaet: 'zu dünn' }), B);
    expect(v.haupt).toMatchObject({ feld: 'wasser', nach: 80 });
  });
  it('Espresso ausgewogen, zu kräftig → Ausbeute +2 g', () => {
    expect(vorschlag(basis({ intensitaet: 'zu kräftig' }), B).haupt).toMatchObject({ feld: 'ausbeute', nach: 38 });
  });
  it('T4b: ausgewogen ohne Intensität → kein Vorschlag, aber Nachfrage', () => {
    const v = vorschlag(basis(), B);
    expect(v.haupt).toBeUndefined();
    expect(v.frageIntensitaet).toBe(true);
  });
});

describe('Pflichtfelder (R8)', () => {
  it('vollständiger Bezug ist gültig', () => {
    expect(pruefeBezug(basis(), B)).toEqual({});
  });
  it('T5: ohne Ausbeute nicht speicherbar', () => {
    expect(pruefeBezug(basis({ ausbeute: undefined as unknown as number }), B)).toHaveProperty('ausbeute');
  });
  it('T6: Americano ohne Wassermenge nicht speicherbar', () => {
    expect(pruefeBezug(basis({ getraenk: 'Americano' }), B)).toHaveProperty('wasser');
  });
  it('T8: ohne Geschmack oder Daumen nicht abschließbar', () => {
    const f = pruefeBezug({ ...basis(), geschmack: undefined, daumen: undefined }, B);
    expect(f).toHaveProperty('geschmack');
    expect(f).toHaveProperty('daumen');
  });
  it('Mahlgrad außerhalb der Skala', () => {
    expect(pruefeBezug(basis({ mahlgrad: 31 }), B)).toHaveProperty('mahlgrad');
  });
});

describe('Hinweise und Listen', () => {
  const heute = new Date('2026-12-15T12:00:00');
  it('T7: ohne Röstdatum kein Hinweis (R9)', () => {
    expect(bohnenHinweis({ id: 'b', name: 'x', aufgebraucht: false, geaendert: '' }, heute)).toBeUndefined();
  });
  it('frische und alte Bohne', () => {
    const b = (roestdatum: string) => ({ id: 'b', name: 'x', aufgebraucht: false, geaendert: '', roestdatum });
    expect(bohnenHinweis(b('2026-12-12'), heute)).toMatch(/frisch/);
    expect(bohnenHinweis(b('2026-10-01'), heute)).toMatch(/älter/);
    expect(bohnenHinweis(b('2026-11-20'), heute)).toBeUndefined();
  });
  it('Sicherung nach 30 Tagen fällig (R10)', () => {
    const d = { ...leereDaten(), angelegt: '2026-11-01T00:00:00Z', bezuege: [basis()] };
    expect(sicherungFaellig(d, heute)).toBe(true);
    expect(sicherungFaellig({ ...d, letzterExport: '2026-12-01T00:00:00Z' }, heute)).toBe(false);
  });
  it('ein Rezept pro Kombination, neuestes zuerst', () => {
    const r = rezepte([
      basis({ id: '1', daumen: 'hoch', zeitpunkt: '2026-12-01T00:00:00Z' }),
      basis({ id: '2', daumen: 'hoch', zeitpunkt: '2026-12-05T00:00:00Z' }),
      basis({ id: '3', daumen: 'hoch', bohneId: 'b2', zeitpunkt: '2026-12-03T00:00:00Z' }),
    ]);
    expect(r.map((b) => b.id)).toEqual(['2', '3']);
  });
  it('Bohnen: aktive vor aufgebrauchten, dann A–Z', () => {
    const b = (name: string, aufgebraucht: boolean) => ({ id: name, name, aufgebraucht, geaendert: '' });
    expect(sortiereBohnen([b('Zeta', false), b('Alpha', true), b('Beta', false)]).map((x) => x.name))
      .toEqual(['Beta', 'Zeta', 'Alpha']);
  });
  it('Import lehnt fremde Dateien ab', () => {
    expect(() => pruefeImport({ foo: 1 })).toThrow();
    expect(pruefeImport(leereDaten()).setups).toHaveLength(2);
  });
});
