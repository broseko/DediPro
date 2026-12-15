import type {
  Aenderung, Bezug, Bohne, Daten, Getraenk, Setup, Werte,
} from './types';

export const ZIELZEIT = { min: 25, max: 30 } as const;
export const TOLERANZ = 3;
export const AMERICANO_FAKTOR = 3;

const runde1 = (n: number) => Math.round(n * 10) / 10;

export const verhaeltnis = (dosis: number, ausbeute: number) =>
  dosis > 0 ? runde1(ausbeute / dosis) : undefined;

export function mittlereTemperatur(s: Setup): number {
  if (s.tempModus === 'grad') return Math.min(s.tempMax, Math.max(s.tempMin, 93));
  return Math.round((s.tempMin + s.tempMax) / 2);
}

export function faustregel(getraenk: Getraenk, s: Setup): Werte {
  const schritte = Math.round((s.skalaMax - s.skalaMin) / s.skalaSchritt / 2);
  const dosis = s.standardDosis;
  const ausbeute = runde1(dosis * 2);
  return {
    mahlgrad: runde1(s.skalaMin + schritte * s.skalaSchritt),
    dosis,
    ausbeute,
    temperatur: mittlereTemperatur(s),
    wasser: getraenk === 'Americano' ? Math.round(ausbeute * AMERICANO_FAKTOR) : undefined,
  };
}

export type Herkunft =
  | 'Übernommener Vorschlag'
  | 'Rezept'
  | 'Letzter Bezug dieser Bohne'
  | 'Letzter Bezug im Setup (andere Bohne)'
  | 'Faustregel';

const neuesteZuerst = (a: Bezug, b: Bezug) => b.zeitpunkt.localeCompare(a.zeitpunkt);

function werteAus(b: Bezug, getraenk: Getraenk, s: Setup): Werte {
  const w: Werte = {
    mahlgrad: b.mahlgrad,
    dosis: b.dosis,
    ausbeute: b.ausbeute,
    temperatur: b.temperatur ?? mittlereTemperatur(s),
  };
  if (getraenk === 'Americano') {
    w.wasser = b.getraenk === 'Americano' && b.wasser
      ? b.wasser
      : Math.round(b.ausbeute * AMERICANO_FAKTOR);
  }
  return w;
}

/** Startwerte nach der Reihenfolge in BESCHREIBUNG.md, Abschnitt „Startwerte“. */
export function startwerte(
  getraenk: Getraenk, s: Setup, bohneId: string, bezuege: Bezug[],
): { werte: Werte; herkunft: Herkunft } {
  const imSetup = bezuege.filter((b) => b.setupId === s.id).sort(neuesteZuerst);
  const kombi = imSetup.filter((b) => b.bohneId === bohneId && b.getraenk === getraenk);

  const letzter = kombi[0];
  if (letzter?.aenderung) {
    const werte = werteAus(letzter, getraenk, s);
    werte[letzter.aenderung.feld] = letzter.aenderung.nach;
    return { werte, herkunft: 'Übernommener Vorschlag' };
  }
  const rezept = kombi.find((b) => b.daumen === 'hoch');
  if (rezept) return { werte: werteAus(rezept, getraenk, s), herkunft: 'Rezept' };

  const gleicheBohne = imSetup.find((b) => b.bohneId === bohneId);
  if (gleicheBohne) {
    return { werte: werteAus(gleicheBohne, getraenk, s), herkunft: 'Letzter Bezug dieser Bohne' };
  }
  const andereBohne = imSetup[0];
  if (andereBohne) {
    return {
      werte: werteAus(andereBohne, getraenk, s),
      herkunft: 'Letzter Bezug im Setup (andere Bohne)',
    };
  }
  return { werte: faustregel(getraenk, s), herkunft: 'Faustregel' };
}

export interface Vorschlag {
  haupt?: Aenderung;
  alternative?: Aenderung;
  hinweis?: string;
  /** R5: App muss nach „zu dünn“ / „zu kräftig“ fragen */
  frageIntensitaet?: boolean;
}

const einheit = (s: Setup) => (s.tempModus === 'grad' ? ' °C' : ' Stufe');

function mahlgradAenderung(b: Bezug, s: Setup, richtung: 'feiner' | 'gröber'): Aenderung | undefined {
  const minus = (richtung === 'feiner') === s.feinerIstKleiner;
  const nach = runde1(b.mahlgrad + (minus ? -s.skalaSchritt : s.skalaSchritt));
  if (nach < s.skalaMin || nach > s.skalaMax) return undefined;
  return { feld: 'mahlgrad', von: b.mahlgrad, nach, text: `${richtung} mahlen (${b.mahlgrad} → ${nach})` };
}

function aendern(feld: 'dosis' | 'ausbeute' | 'wasser', b: Bezug, delta: number, text: string): Aenderung | undefined {
  const von = feld === 'wasser' ? (b.wasser ?? 0) : b[feld];
  const nach = runde1(von + delta);
  if (nach <= 0) return undefined;
  const vz = delta > 0 ? '+' : '−';
  return { feld, von, nach, text: `${text} (${vz}${Math.abs(delta)} g: ${von} → ${nach} g)` };
}

function temperaturAenderung(b: Bezug, s: Setup, delta: 1 | -1): Aenderung | undefined {
  if (b.temperatur === undefined) return undefined;
  const nach = b.temperatur + delta;
  if (nach < s.tempMin || nach > s.tempMax) return undefined;
  const wort = delta > 0 ? 'Temperatur rauf' : 'Temperatur runter';
  return { feld: 'temperatur', von: b.temperatur, nach, text: `${wort} (${b.temperatur} → ${nach}${einheit(s)})` };
}

const nurDefinierte = (...a: (Aenderung | undefined)[]) => a.filter((x): x is Aenderung => !!x);

/** Vorschlagslogik nach BESCHREIBUNG.md, Regeln R1, R3–R6. */
export function vorschlag(b: Bezug, s: Setup): Vorschlag {
  if (b.daumen !== 'runter') return {};

  // R1: Zeit vor Geschmack
  if (b.zeit < ZIELZEIT.min - TOLERANZ || b.zeit > ZIELZEIT.max + TOLERANZ) {
    const zuSchnell = b.zeit < ZIELZEIT.min - TOLERANZ;
    const mahl = mahlgradAenderung(b, s, zuSchnell ? 'feiner' : 'gröber');
    const ersatz = aendern('dosis', b, zuSchnell ? 0.5 : -0.5, zuSchnell ? 'Dosis erhöhen' : 'Dosis verringern');
    const [haupt, alternative] = nurDefinierte(mahl, mahl ? undefined : ersatz);
    return {
      haupt,
      alternative,
      hinweis: zuSchnell
        ? `Durchlauf zu schnell (${b.zeit} s, Ziel ${ZIELZEIT.min}–${ZIELZEIT.max} s).`
        : `Durchlauf zu langsam (${b.zeit} s, Ziel ${ZIELZEIT.min}–${ZIELZEIT.max} s).`,
    };
  }

  if (b.geschmack === 'sauer' || b.geschmack === 'bitter') {
    const sauer = b.geschmack === 'sauer';
    const temp = temperaturAenderung(b, s, sauer ? 1 : -1);
    const aus = aendern('ausbeute', b, sauer ? 2 : -2, sauer ? 'Ausbeute erhöhen' : 'Ausbeute verringern');
    const [haupt, alternative] = nurDefinierte(temp, aus);
    return { haupt, alternative };
  }

  // R5: ausgewogen, aber Daumen runter
  if (!b.intensitaet) return { frageIntensitaet: true };
  const duenn = b.intensitaet === 'zu dünn';
  const haupt = b.getraenk === 'Americano'
    ? aendern('wasser', b, duenn ? -20 : 20, duenn ? 'Weniger Wasser' : 'Mehr Wasser')
    : duenn
      ? aendern('dosis', b, 0.5, 'Dosis erhöhen')
      : aendern('ausbeute', b, 2, 'Ausbeute erhöhen');
  return { haupt };
}

/** R8: Pflichtfelder. Gibt Feldname → Fehlermeldung zurück. */
export function pruefeBezug(b: Partial<Bezug>, s: Setup | undefined): Record<string, string> {
  const f: Record<string, string> = {};
  const zahl = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  if (!b.getraenk) f.getraenk = 'Getränk wählen.';
  if (!s) f.setupId = 'Setup wählen.';
  if (!b.bohneId) f.bohneId = 'Bohne wählen.';
  if (!zahl(b.mahlgrad)) f.mahlgrad = 'Mahlgrad eintragen.';
  else if (s && (b.mahlgrad! < s.skalaMin || b.mahlgrad! > s.skalaMax)) {
    f.mahlgrad = `Mahlgrad muss zwischen ${s.skalaMin} und ${s.skalaMax} liegen.`;
  }
  if (!zahl(b.dosis) || b.dosis! <= 0) f.dosis = 'Dosis in Gramm eintragen.';
  if (!zahl(b.ausbeute) || b.ausbeute! <= 0) f.ausbeute = 'Ausbeute in Gramm eintragen.';
  if (!zahl(b.zeit) || b.zeit! <= 0 || !Number.isInteger(b.zeit)) f.zeit = 'Zeit in ganzen Sekunden eintragen.';
  if (b.getraenk === 'Americano' && (!zahl(b.wasser) || b.wasser! <= 0)) {
    f.wasser = 'Beim Americano ist die Wassermenge Pflicht.';
  }
  if (b.temperatur !== undefined && s && (b.temperatur < s.tempMin || b.temperatur > s.tempMax)) {
    f.temperatur = `Temperatur muss zwischen ${s.tempMin} und ${s.tempMax} liegen.`;
  }
  if (!b.geschmack) f.geschmack = 'Geschmack wählen.';
  if (!b.daumen) f.daumen = 'Daumen hoch oder runter wählen.';
  if (b.notiz && b.notiz.length > 200) f.notiz = 'Höchstens 200 Zeichen.';
  return f;
}

/** R9: Hinweis zum Bohnenalter */
export function bohnenHinweis(bohne: Bohne | undefined, heute = new Date()): string | undefined {
  if (!bohne?.roestdatum) return undefined;
  const tage = Math.floor((heute.getTime() - new Date(`${bohne.roestdatum}T00:00:00`).getTime()) / 86_400_000);
  if (tage < 7) return 'Bohne sehr frisch, Ergebnisse können schwanken.';
  if (tage > 42) return 'Bohne älter, eher feiner mahlen.';
  return undefined;
}

/** R10: Erinnerung an die Sicherung */
export function sicherungFaellig(d: Daten, heute = new Date()): boolean {
  if (d.bezuege.length === 0) return false;
  const seit = new Date(d.letzterExport ?? d.angelegt);
  return heute.getTime() - seit.getTime() > 30 * 86_400_000;
}

/** Rezepte: letzter Daumen hoch je Kombination, zuletzt geändert zuerst. */
export function rezepte(bezuege: Bezug[]): Bezug[] {
  const gesehen = new Set<string>();
  const out: Bezug[] = [];
  for (const b of [...bezuege].sort(neuesteZuerst)) {
    if (b.daumen !== 'hoch') continue;
    const k = `${b.getraenk}|${b.setupId}|${b.bohneId}`;
    if (gesehen.has(k)) continue;
    gesehen.add(k);
    out.push(b);
  }
  return out;
}

export const sortiereBohnen = (bohnen: Bohne[]) =>
  [...bohnen].sort((a, b) =>
    Number(a.aufgebraucht) - Number(b.aufgebraucht) || a.name.localeCompare(b.name, 'de'));

export const sortiereVerlauf = (bezuege: Bezug[]) => [...bezuege].sort(neuesteZuerst);
