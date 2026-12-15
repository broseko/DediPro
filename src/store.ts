import type { Daten, Setup } from './types';

const SCHLUESSEL = 'dedipro:v1';

export const STANDARD_SETUPS: Setup[] = [
  {
    id: 'A', bezeichnung: 'Setup A', maschine: "De'Longhi Dedica", muehle: 'KitchenAid',
    skalaMin: 1, skalaMax: 30, skalaSchritt: 1, feinerIstKleiner: true,
    tempModus: 'stufen', tempMin: 1, tempMax: 3, standardDosis: 14,
  },
  {
    id: 'B', bezeichnung: 'Setup B', maschine: 'Profitec GO', muehle: 'Modell folgt',
    skalaMin: 1, skalaMax: 30, skalaSchritt: 1, feinerIstKleiner: true,
    tempModus: 'grad', tempMin: 88, tempMax: 96, standardDosis: 18,
  },
];

export const leereDaten = (): Daten => ({
  version: 1,
  setups: structuredClone(STANDARD_SETUPS),
  bohnen: [],
  bezuege: [],
  angelegt: new Date().toISOString(),
});

export function laden(): Daten {
  const roh = localStorage.getItem(SCHLUESSEL);
  if (!roh) return leereDaten();
  try {
    return pruefeImport(JSON.parse(roh));
  } catch {
    return leereDaten();
  }
}

export function speichern(d: Daten): void {
  localStorage.setItem(SCHLUESSEL, JSON.stringify(d));
}

/** Prüft eine importierte Datei grob auf die erwartete Struktur. */
export function pruefeImport(x: unknown): Daten {
  const d = x as Partial<Daten>;
  if (!d || d.version !== 1 || !Array.isArray(d.setups) || !Array.isArray(d.bohnen) || !Array.isArray(d.bezuege)) {
    throw new Error('Die Datei ist keine DediPro-Sicherung.');
  }
  const ids = new Set(d.setups.map((s) => s.id));
  if (!ids.has('A') || !ids.has('B')) throw new Error('In der Sicherung fehlen die Setups A und B.');
  return { ...d, angelegt: d.angelegt ?? new Date().toISOString() } as Daten;
}

export const neueId = () => crypto.randomUUID();
