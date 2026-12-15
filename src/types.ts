export type Getraenk = 'Espresso' | 'Americano';
export type Geschmack = 'sauer' | 'bitter' | 'ausgewogen';
export type Daumen = 'hoch' | 'runter';
export type Intensitaet = 'zu dünn' | 'zu kräftig';
export type Feld = 'mahlgrad' | 'dosis' | 'ausbeute' | 'temperatur' | 'wasser';

export interface Setup {
  id: 'A' | 'B';
  bezeichnung: string;
  maschine: string;
  muehle: string;
  skalaMin: number;
  skalaMax: number;
  skalaSchritt: number;
  /** true: kleinere Zahl = feiner gemahlen */
  feinerIstKleiner: boolean;
  tempModus: 'stufen' | 'grad';
  tempMin: number;
  tempMax: number;
  standardDosis: number;
  wasserhaerte?: number;
}

export interface Bohne {
  id: string;
  name: string;
  roesterei?: string;
  roestgrad?: 'hell' | 'mittel' | 'dunkel';
  /** ISO 8601, JJJJ-MM-TT */
  roestdatum?: string;
  aufgebraucht: boolean;
  geaendert: string;
}

export interface Aenderung {
  feld: Feld;
  von: number;
  nach: number;
  text: string;
}

export interface Bezug {
  id: string;
  getraenk: Getraenk;
  setupId: Setup['id'];
  bohneId: string;
  mahlgrad: number;
  dosis: number;
  ausbeute: number;
  zeit: number;
  wasser?: number;
  temperatur?: number;
  wassertemperatur?: number;
  geschmack: Geschmack;
  daumen: Daumen;
  intensitaet?: Intensitaet;
  aenderung?: Aenderung;
  notiz?: string;
  /** ISO 8601 */
  zeitpunkt: string;
}

export interface Daten {
  version: 1;
  setups: Setup[];
  bohnen: Bohne[];
  bezuege: Bezug[];
  angelegt: string;
  letzterExport?: string;
}

/** Werte, mit denen ein Bezug startet */
export interface Werte {
  mahlgrad: number;
  dosis: number;
  ausbeute: number;
  temperatur: number;
  wasser?: number;
}
