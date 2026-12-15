import './style.css';
import { datumZeit, fmt, h, zahl } from './dom';
import {
  ZIELZEIT, bohnenHinweis, pruefeBezug, rezepte, sicherungFaellig, sortiereBohnen,
  sortiereVerlauf, startwerte, verhaeltnis, vorschlag,
} from './logic';
import { beispieldaten } from './beispiel';
import { laden, neueId, pruefeImport, speichern } from './store';
import type {
  Aenderung, Bezug, Bohne, Daten, Daumen, Geschmack, Getraenk, Intensitaet, Setup,
} from './types';

let daten: Daten = laden();
const app = document.getElementById('app')!;

const ANSICHTEN = [
  ['bezug', 'Neuer Bezug'], ['verlauf', 'Verlauf'], ['rezepte', 'Rezepte'],
  ['bohnen', 'Bohnen'], ['setups', 'Setups'], ['sichern', 'Sichern'],
] as const;
type Ansicht = (typeof ANSICHTEN)[number][0];

const ansicht = (): Ansicht => {
  const a = location.hash.slice(1) as Ansicht;
  return ANSICHTEN.some(([k]) => k === a) ? a : 'bezug';
};

function sichern(): void {
  speichern(daten);
}

const setupVon = (id: string) => daten.setups.find((s) => s.id === id);
const bohneVon = (id: string) => daten.bohnen.find((b) => b.id === id);
const tempEinheit = (s: Setup) => (s.tempModus === 'grad' ? '°C' : 'Stufe');

/* ---------- Gerüst ---------- */

function render(): void {
  const aktiv = ansicht();
  app.replaceChildren(
    h('header', { class: 'kopf' }, h('h1', {}, 'DediPro'), h('p', {}, 'Espresso & Americano, Schritt für Schritt besser')),
    h('nav', { 'aria-label': 'Ansichten' },
      h('ul', {}, ...ANSICHTEN.map(([k, t]) =>
        h('li', {}, h('a', { href: `#${k}`, 'aria-current': k === aktiv ? 'page' : undefined }, t))))),
    h('main', { id: 'inhalt', tabindex: -1 },
      sicherungFaellig(daten)
        ? h('p', { class: 'hinweis', role: 'status' }, 'Seit über 30 Tagen keine Sicherung. ', h('a', { href: '#sichern' }, 'Jetzt exportieren'))
        : null,
      ({ bezug: ansichtBezug, verlauf: ansichtVerlauf, rezepte: ansichtRezepte,
        bohnen: ansichtBohnen, setups: ansichtSetups, sichern: ansichtSichern })[aktiv]()),
  );
}

window.addEventListener('hashchange', () => {
  render();
  document.getElementById('inhalt')?.focus();
});

/* ---------- Formular-Bausteine ---------- */

function feld(
  id: string, label: string, eingabe: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  fehler?: string, hilfe?: string,
): HTMLElement {
  eingabe.id = id;
  const hilfeId = `${id}-hilfe`;
  const fehlerId = `${id}-fehler`;
  const beschr = [hilfe ? hilfeId : '', fehler ? fehlerId : ''].filter(Boolean).join(' ');
  if (beschr) eingabe.setAttribute('aria-describedby', beschr);
  if (fehler) eingabe.setAttribute('aria-invalid', 'true');
  return h('div', { class: `feld${fehler ? ' fehlerhaft' : ''}` },
    h('label', { for: id }, label),
    eingabe,
    hilfe ? h('small', { id: hilfeId }, hilfe) : null,
    fehler ? h('span', { class: 'fehler', id: fehlerId }, fehler) : null);
}

const zahlFeld = (wert: number | undefined, step = '0.1', min?: number, max?: number) =>
  h('input', { type: 'text', inputmode: 'decimal', value: wert === undefined ? '' : fmt(wert, 1), 'data-step': step, 'data-min': min, 'data-max': max, autocomplete: 'off' });

function auswahl<T extends string>(werte: readonly (readonly [T, string])[], aktiv: T | undefined, leer?: string) {
  return h('select', {},
    leer !== undefined ? h('option', { value: '' }, leer) : null,
    ...werte.map(([v, t]) => h('option', { value: v, selected: v === aktiv }, t)));
}

function knopfGruppe<T extends string>(
  name: string, legende: string, werte: readonly (readonly [T, string])[], aktiv: T | undefined,
  beiWahl: (v: T) => void, fehler?: string,
): HTMLElement {
  return h('fieldset', { class: `knoepfe${fehler ? ' fehlerhaft' : ''}` },
    h('legend', {}, legende),
    h('div', { class: 'reihe' }, ...werte.map(([v, t]) => {
      const id = `${name}-${v.replace(/\W/g, '')}`;
      return h('span', {},
        h('input', { type: 'radio', name, id, value: v, checked: v === aktiv, onchange: () => beiWahl(v) }),
        h('label', { for: id }, t));
    })),
    fehler ? h('span', { class: 'fehler' }, fehler) : null);
}

/* ---------- Neuer Bezug ---------- */

interface Entwurf {
  getraenk: Getraenk;
  setupId: Setup['id'];
  bohneId: string;
  geschmack?: Geschmack;
  daumen?: Daumen;
  intensitaet?: Intensitaet;
}

const entwurf: Entwurf = { getraenk: 'Espresso', setupId: 'A', bohneId: '' };
let fehler: Record<string, string> = {};
let gespeichert: string | undefined;

function ansichtBezug(): HTMLElement {
  const wrap = h('section', { 'aria-labelledby': 'tb' }, h('h2', { id: 'tb' }, 'Neuer Bezug'));

  if (gespeichert) {
    const b = daten.bezuege.find((x) => x.id === gespeichert);
    if (b) return ergebnis(wrap, b);
  }

  const aktiveBohnen = sortiereBohnen(daten.bohnen).filter((b) => !b.aufgebraucht);
  if (aktiveBohnen.length === 0) {
    wrap.append(h('p', { class: 'leer' }, 'Noch keine Bohne erfasst. ', h('a', { href: '#bohnen' }, 'Bohne anlegen'), ' oder unter ', h('a', { href: '#sichern' }, 'Sichern'), ' Beispieldaten laden.'));
    return wrap;
  }
  if (!aktiveBohnen.some((b) => b.id === entwurf.bohneId)) entwurf.bohneId = aktiveBohnen[0].id;

  const s = setupVon(entwurf.setupId)!;
  const start = startwerte(entwurf.getraenk, s, entwurf.bohneId, daten.bezuege);
  const w = start.werte;
  const hinweis = bohnenHinweis(bohneVon(entwurf.bohneId));

  const neu = () => { fehler = {}; render(); };
  const selGetraenk = auswahl([['Espresso', 'Espresso'], ['Americano', 'Americano']] as const, entwurf.getraenk);
  selGetraenk.addEventListener('change', () => { entwurf.getraenk = selGetraenk.value as Getraenk; neu(); });
  const selSetup = auswahl(daten.setups.map((x) => [x.id, `${x.bezeichnung}: ${x.maschine}`] as const), entwurf.setupId);
  selSetup.addEventListener('change', () => { entwurf.setupId = selSetup.value as Setup['id']; neu(); });
  const selBohne = auswahl(aktiveBohnen.map((b) => [b.id, b.name] as const), entwurf.bohneId);
  selBohne.addEventListener('change', () => { entwurf.bohneId = selBohne.value; neu(); });

  const inMahl = zahlFeld(w.mahlgrad);
  const inDosis = zahlFeld(w.dosis);
  const inAusbeute = zahlFeld(w.ausbeute);
  const inZeit = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', value: '' });
  const inTemp = zahlFeld(w.temperatur);
  const inWasser = zahlFeld(w.wasser);
  const inWTemp = zahlFeld(undefined);
  const inNotiz = h('textarea', { maxlength: 200, rows: 2 });

  const istAmericano = entwurf.getraenk === 'Americano';
  const zeigeIntensitaet = entwurf.geschmack === 'ausgewogen' && entwurf.daumen === 'runter';

  const ratio = h('output', { 'aria-live': 'polite' });
  const aktualisiereRatio = () => {
    const v = verhaeltnis(zahl(inDosis.value) ?? 0, zahl(inAusbeute.value) ?? 0);
    ratio.textContent = v ? `Verhältnis 1 : ${fmt(v)}` : 'Verhältnis –';
  };
  inDosis.addEventListener('input', aktualisiereRatio);
  inAusbeute.addEventListener('input', aktualisiereRatio);
  aktualisiereRatio();

  const form = h('form', { novalidate: true },
    h('div', { class: 'raster' },
      feld('getraenk', 'Getränk', selGetraenk),
      feld('setup', 'Setup', selSetup),
      feld('bohne', 'Bohne', selBohne, fehler.bohneId)),
    hinweis ? h('p', { class: 'hinweis' }, hinweis) : null,
    h('p', { class: 'herkunft' }, 'Startwerte aus: ', h('strong', {}, start.herkunft)),
    h('div', { class: 'raster' },
      feld('mahlgrad', 'Mahlgrad', inMahl, fehler.mahlgrad, `Skala ${s.skalaMin}–${s.skalaMax}, ${s.feinerIstKleiner ? 'kleiner' : 'größer'} = feiner`),
      feld('dosis', 'Dosis (g)', inDosis, fehler.dosis),
      feld('ausbeute', 'Ausbeute (g)', inAusbeute, fehler.ausbeute),
      feld('zeit', 'Zeit (s)', inZeit, fehler.zeit, `Ziel ${ZIELZEIT.min}–${ZIELZEIT.max} s`),
      feld('temperatur', `Temperatur (${tempEinheit(s)})`, inTemp, fehler.temperatur, `${s.tempMin}–${s.tempMax}`),
      istAmericano ? feld('wasser', 'Wassermenge (g)', inWasser, fehler.wasser) : null,
      istAmericano ? feld('wtemp', 'Wassertemperatur (°C)', inWTemp, undefined, 'Empfehlung 80–90 °C') : null),
    h('p', {}, ratio),
    knopfGruppe('geschmack', 'Geschmack', [['sauer', 'Sauer'], ['bitter', 'Bitter'], ['ausgewogen', 'Ausgewogen']] as const,
      entwurf.geschmack, (v) => { entwurf.geschmack = v; delete fehler.geschmack; teilRender(); }, fehler.geschmack),
    knopfGruppe('daumen', 'Bewertung', [['hoch', '👍 Daumen hoch'], ['runter', '👎 Daumen runter']] as const,
      entwurf.daumen, (v) => { entwurf.daumen = v; delete fehler.daumen; teilRender(); }, fehler.daumen),
    zeigeIntensitaet
      ? knopfGruppe('intensitaet', 'Was stimmt nicht? (freiwillig)', [['zu dünn', 'Zu dünn'], ['zu kräftig', 'Zu kräftig']] as const,
        entwurf.intensitaet, (v) => { entwurf.intensitaet = v; })
      : null,
    feld('notiz', 'Notiz (freiwillig, max. 200 Zeichen)', inNotiz, fehler.notiz),
    h('button', { type: 'submit', class: 'primaer' }, 'Bezug speichern'),
  );

  // Bewertung ändern, ohne eingetippte Werte zu verlieren
  function teilRender() {
    const werte = [inMahl, inDosis, inAusbeute, inZeit, inTemp, inWasser, inWTemp, inNotiz].map((e) => e.value);
    const fokusId = document.activeElement?.id;
    render();
    const neuForm = app.querySelector('form')!;
    const ids = ['mahlgrad', 'dosis', 'ausbeute', 'zeit', 'temperatur', 'wasser', 'wtemp', 'notiz'];
    ids.forEach((id, i) => {
      const el = neuForm.querySelector<HTMLInputElement>(`#${id}`);
      if (el) el.value = werte[i];
    });
    neuForm.querySelector<HTMLInputElement>('#dosis')?.dispatchEvent(new Event('input'));
    if (fokusId) document.getElementById(fokusId)?.focus();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (entwurf.daumen !== 'runter' || entwurf.geschmack !== 'ausgewogen') entwurf.intensitaet = undefined;
    const b: Partial<Bezug> = {
      id: neueId(),
      getraenk: entwurf.getraenk,
      setupId: entwurf.setupId,
      bohneId: entwurf.bohneId,
      mahlgrad: zahl(inMahl.value),
      dosis: zahl(inDosis.value),
      ausbeute: zahl(inAusbeute.value),
      zeit: zahl(inZeit.value),
      temperatur: zahl(inTemp.value),
      wasser: istAmericano ? zahl(inWasser.value) : undefined,
      wassertemperatur: istAmericano ? zahl(inWTemp.value) : undefined,
      geschmack: entwurf.geschmack,
      daumen: entwurf.daumen,
      intensitaet: entwurf.intensitaet,
      notiz: inNotiz.value.trim() || undefined,
      zeitpunkt: new Date().toISOString(),
    };
    fehler = pruefeBezug(b, s);
    if (Object.keys(fehler).length > 0) {
      teilRender();
      const erstes = app.querySelector<HTMLElement>('[aria-invalid="true"], .knoepfe.fehlerhaft input');
      erstes?.focus();
      return;
    }
    daten.bezuege.push(b as Bezug);
    sichern();
    gespeichert = b.id;
    entwurf.geschmack = entwurf.daumen = entwurf.intensitaet = undefined;
    render();
    document.getElementById('ergebnis')?.focus();
  });

  wrap.append(form);
  return wrap;
}

function ergebnis(wrap: HTMLElement, b: Bezug): HTMLElement {
  const s = setupVon(b.setupId)!;
  const v = vorschlag(b, s);
  const box = h('div', { class: 'ergebnis', id: 'ergebnis', tabindex: -1, role: 'status' });
  const weiter = h('button', { type: 'button', class: 'primaer', onclick: () => { gespeichert = undefined; render(); } }, 'Nächster Bezug');

  if (b.daumen === 'hoch') {
    box.append(h('h3', {}, 'Gespeichert als Rezept 👍'), h('p', {}, 'Beim nächsten Bezug mit dieser Kombination erscheinen genau diese Werte.'), weiter);
    wrap.append(box);
    return wrap;
  }

  box.append(h('h3', {}, 'Bezug gespeichert'));
  if (v.hinweis) box.append(h('p', {}, v.hinweis));
  if (b.aenderung) {
    box.append(h('p', {}, 'Übernommen: ', h('strong', {}, b.aenderung.text), '. Das ist der Startwert für den nächsten Bezug.'), weiter);
  } else if (v.frageIntensitaet) {
    box.append(h('p', {}, 'Geschmack ausgewogen, aber nicht zufrieden: Ohne Angabe „zu dünn“ oder „zu kräftig“ gibt es keinen Vorschlag. Die Werte bleiben gleich.'), weiter);
  } else if (!v.haupt) {
    box.append(h('p', {}, 'Kein Vorschlag möglich (Grenze der Skala erreicht). Werte prüfen.'), weiter);
  } else {
    const uebernehmen = (a: Aenderung) => () => {
      b.aenderung = a;
      sichern();
      render();
      document.getElementById('ergebnis')?.focus();
    };
    box.append(
      h('p', {}, 'Eine Änderung für den nächsten Bezug übernehmen:'),
      h('div', { class: 'reihe' },
        h('button', { type: 'button', class: 'primaer', onclick: uebernehmen(v.haupt) }, `Vorschlag: ${v.haupt.text}`),
        v.alternative ? h('button', { type: 'button', onclick: uebernehmen(v.alternative) }, `Alternative: ${v.alternative.text}`) : null),
      h('p', {}, h('button', { type: 'button', class: 'still', onclick: () => { gespeichert = undefined; render(); } }, 'Ohne Änderung weiter')));
  }
  wrap.append(box);
  return wrap;
}

/* ---------- Verlauf ---------- */

const filter = { setup: '', bohne: '', getraenk: '' };

function bezugZeile(b: Bezug): HTMLElement {
  const s = setupVon(b.setupId);
  const bohne = bohneVon(b.bohneId);
  return h('li', { class: 'karte' },
    h('div', { class: 'karte-kopf' },
      h('strong', {}, `${b.getraenk} · ${bohne?.name ?? 'unbekannte Bohne'}`),
      h('span', {}, b.daumen === 'hoch' ? '👍' : '👎', h('span', { class: 'sr' }, b.daumen === 'hoch' ? ' Daumen hoch' : ' Daumen runter'))),
    h('p', { class: 'klein' }, `${datumZeit(b.zeitpunkt)} · ${s?.bezeichnung ?? b.setupId} · ${b.geschmack}${b.intensitaet ? `, ${b.intensitaet}` : ''}`),
    h('p', {}, `Mahlgrad ${fmt(b.mahlgrad)} · ${fmt(b.dosis)} g → ${fmt(b.ausbeute)} g (1 : ${fmt(verhaeltnis(b.dosis, b.ausbeute))}) · ${b.zeit} s`
      + (b.temperatur !== undefined && s ? ` · ${fmt(b.temperatur)} ${tempEinheit(s)}` : '')
      + (b.wasser ? ` · Wasser ${fmt(b.wasser, 0)} g` : '')),
    b.aenderung ? h('p', { class: 'klein' }, `Übernommen: ${b.aenderung.text}`) : null,
    b.notiz ? h('p', { class: 'klein' }, `Notiz: ${b.notiz}`) : null);
}

function ansichtVerlauf(): HTMLElement {
  const sel = (key: keyof typeof filter, label: string, werte: (readonly [string, string])[]) => {
    const s = auswahl(werte, filter[key], 'alle');
    s.addEventListener('change', () => { filter[key] = s.value; render(); document.getElementById(`f-${key}`)?.focus(); });
    return feld(`f-${key}`, label, s);
  };
  const liste = sortiereVerlauf(daten.bezuege).filter((b) =>
    (!filter.setup || b.setupId === filter.setup)
    && (!filter.bohne || b.bohneId === filter.bohne)
    && (!filter.getraenk || b.getraenk === filter.getraenk));
  return h('section', {},
    h('h2', {}, 'Verlauf'),
    h('div', { class: 'raster' },
      sel('setup', 'Setup', daten.setups.map((s) => [s.id, s.bezeichnung] as const)),
      sel('bohne', 'Bohne', sortiereBohnen(daten.bohnen).map((b) => [b.id, b.name] as const)),
      sel('getraenk', 'Getränk', [['Espresso', 'Espresso'], ['Americano', 'Americano']])),
    liste.length
      ? h('ul', { class: 'liste' }, ...liste.map(bezugZeile))
      : h('p', { class: 'leer' }, 'Keine Bezüge für diese Auswahl.'));
}

/* ---------- Rezepte ---------- */

function ansichtRezepte(): HTMLElement {
  const liste = rezepte(daten.bezuege);
  return h('section', {},
    h('h2', {}, 'Rezepte'),
    h('p', { class: 'klein' }, 'Je Kombination aus Getränk, Setup und Bohne der letzte Bezug mit Daumen hoch.'),
    liste.length
      ? h('ul', { class: 'liste' }, ...liste.map(bezugZeile))
      : h('p', { class: 'leer' }, 'Noch kein Rezept. Bewerte einen Bezug mit Daumen hoch.'));
}

/* ---------- Bohnen ---------- */

let bohneInBearbeitung: string | undefined;

function ansichtBohnen(): HTMLElement {
  const b = bohneInBearbeitung ? bohneVon(bohneInBearbeitung) : undefined;
  const fehlerB: Record<string, string> = {};
  const inName = h('input', { type: 'text', maxlength: 60, value: b?.name ?? '', required: true });
  const inRoesterei = h('input', { type: 'text', maxlength: 60, value: b?.roesterei ?? '' });
  const inGrad = auswahl([['hell', 'hell'], ['mittel', 'mittel'], ['dunkel', 'dunkel']] as const, b?.roestgrad, '–');
  const inDatum = h('input', { type: 'date', value: b?.roestdatum ?? '' });
  const meldung = h('p', { class: 'fehler', role: 'alert' });

  const form = h('form', { novalidate: true, class: 'kasten' },
    h('h3', {}, b ? `Bohne ändern: ${b.name}` : 'Neue Bohne'),
    h('div', { class: 'raster' },
      feld('b-name', 'Name', inName, fehlerB.name),
      feld('b-roesterei', 'Rösterei (freiwillig)', inRoesterei),
      feld('b-grad', 'Röstgrad (freiwillig)', inGrad),
      feld('b-datum', 'Röstdatum (freiwillig)', inDatum)),
    meldung,
    h('div', { class: 'reihe' },
      h('button', { type: 'submit', class: 'primaer' }, b ? 'Änderung speichern' : 'Bohne anlegen'),
      b ? h('button', { type: 'button', onclick: () => { bohneInBearbeitung = undefined; render(); } }, 'Abbrechen') : null));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = inName.value.trim();
    if (!name) {
      meldung.textContent = 'Bitte einen Namen eintragen.';
      inName.setAttribute('aria-invalid', 'true');
      inName.focus();
      return;
    }
    const werte: Bohne = {
      id: b?.id ?? neueId(),
      name,
      roesterei: inRoesterei.value.trim() || undefined,
      roestgrad: (inGrad.value || undefined) as Bohne['roestgrad'],
      roestdatum: inDatum.value || undefined,
      aufgebraucht: b?.aufgebraucht ?? false,
      geaendert: new Date().toISOString(),
    };
    daten.bohnen = b ? daten.bohnen.map((x) => (x.id === b.id ? werte : x)) : [...daten.bohnen, werte];
    sichern();
    bohneInBearbeitung = undefined;
    render();
  });

  const liste = sortiereBohnen(daten.bohnen);
  return h('section', {},
    h('h2', {}, 'Bohnen'),
    form,
    liste.length
      ? h('ul', { class: 'liste' }, ...liste.map((x) => h('li', { class: `karte${x.aufgebraucht ? ' blass' : ''}` },
        h('div', { class: 'karte-kopf' }, h('strong', {}, x.name), x.aufgebraucht ? h('span', { class: 'marke' }, 'aufgebraucht') : null),
        h('p', { class: 'klein' }, [x.roesterei, x.roestgrad, x.roestdatum ? `geröstet ${new Date(`${x.roestdatum}T00:00:00`).toLocaleDateString('de-DE')}` : 'ohne Röstdatum'].filter(Boolean).join(' · ')),
        h('div', { class: 'reihe' },
          h('button', { type: 'button', onclick: () => { bohneInBearbeitung = x.id; render(); document.getElementById('b-name')?.focus(); } }, 'Ändern'),
          h('button', { type: 'button', onclick: () => { x.aufgebraucht = !x.aufgebraucht; x.geaendert = new Date().toISOString(); sichern(); render(); } },
            x.aufgebraucht ? 'Wieder aktiv' : 'Aufgebraucht')))))
      : h('p', { class: 'leer' }, 'Noch keine Bohnen.'));
}

/* ---------- Setups ---------- */

function ansichtSetups(): HTMLElement {
  return h('section', {}, h('h2', {}, 'Setups'), ...daten.setups.map(setupFormular));
}

function setupFormular(s: Setup): HTMLElement {
  const p = `s${s.id}`;
  const t = (v: string) => h('input', { type: 'text', maxlength: 60, value: v });
  const inMaschine = t(s.maschine);
  const inMuehle = t(s.muehle);
  const inMin = zahlFeld(s.skalaMin);
  const inMax = zahlFeld(s.skalaMax);
  const inSchritt = zahlFeld(s.skalaSchritt);
  const inRichtung = auswahl([['klein', 'kleinere Zahl = feiner'], ['gross', 'größere Zahl = feiner']] as const, s.feinerIstKleiner ? 'klein' : 'gross');
  const inModus = auswahl([['stufen', 'Stufen'], ['grad', 'Grad (°C)']] as const, s.tempModus);
  const inTMin = zahlFeld(s.tempMin);
  const inTMax = zahlFeld(s.tempMax);
  const inDosis = zahlFeld(s.standardDosis);
  const inHaerte = zahlFeld(s.wasserhaerte);
  const meldung = h('p', { role: 'status' });

  const form = h('form', { novalidate: true, class: 'kasten' },
    h('h3', {}, s.bezeichnung),
    h('div', { class: 'raster' },
      feld(`${p}-maschine`, 'Maschine', inMaschine),
      feld(`${p}-muehle`, 'Mühle', inMuehle),
      feld(`${p}-min`, 'Mahlgrad von', inMin),
      feld(`${p}-max`, 'Mahlgrad bis', inMax),
      feld(`${p}-schritt`, 'Schrittweite', inSchritt),
      feld(`${p}-richtung`, 'Richtung', inRichtung),
      feld(`${p}-modus`, 'Temperaturregelung', inModus),
      feld(`${p}-tmin`, 'Temperatur von', inTMin),
      feld(`${p}-tmax`, 'Temperatur bis', inTMax),
      feld(`${p}-dosis`, 'Standard-Dosis (g)', inDosis),
      feld(`${p}-haerte`, 'Wasserhärte (°dH, freiwillig)', inHaerte)),
    meldung,
    h('button', { type: 'submit', class: 'primaer' }, `${s.bezeichnung} speichern`));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = {
      min: zahl(inMin.value), max: zahl(inMax.value), schritt: zahl(inSchritt.value),
      tmin: zahl(inTMin.value), tmax: zahl(inTMax.value), dosis: zahl(inDosis.value),
    };
    const fehlt = !inMaschine.value.trim() || !inMuehle.value.trim() || Object.values(n).some((x) => x === undefined);
    if (fehlt || n.min! >= n.max! || n.schritt! <= 0 || n.tmin! >= n.tmax! || n.dosis! <= 0) {
      meldung.className = 'fehler';
      meldung.textContent = 'Bitte alle Pflichtfelder ausfüllen; „von“ muss kleiner als „bis“ sein.';
      return;
    }
    Object.assign(s, {
      maschine: inMaschine.value.trim(), muehle: inMuehle.value.trim(),
      skalaMin: n.min, skalaMax: n.max, skalaSchritt: n.schritt, feinerIstKleiner: inRichtung.value === 'klein',
      tempModus: inModus.value, tempMin: n.tmin, tempMax: n.tmax, standardDosis: n.dosis,
      wasserhaerte: zahl(inHaerte.value),
    });
    sichern();
    meldung.className = 'ok';
    meldung.textContent = 'Gespeichert.';
  });
  return form;
}

/* ---------- Sichern ---------- */

function ansichtSichern(): HTMLElement {
  const meldung = h('p', { role: 'status' });
  const datei = h('input', { type: 'file', accept: 'application/json,.json' });

  const exportieren = () => {
    daten.letzterExport = new Date().toISOString();
    sichern();
    const blob = new Blob([JSON.stringify(daten, null, 2)], { type: 'application/json' });
    const a = h('a', { href: URL.createObjectURL(blob), download: `dedipro-${daten.letzterExport.slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(a.href);
    render();
  };

  const importieren = async () => {
    const f = datei.files?.[0];
    if (!f) { meldung.className = 'fehler'; meldung.textContent = 'Bitte zuerst eine Datei wählen.'; return; }
    try {
      const neu = pruefeImport(JSON.parse(await f.text()));
      if (!confirm(`Import ersetzt alle aktuellen Daten (${daten.bezuege.length} Bezüge). Fortfahren?`)) return;
      daten = neu;
      sichern();
      render();
    } catch (err) {
      meldung.className = 'fehler';
      meldung.textContent = err instanceof SyntaxError ? 'Die Datei ist kein gültiges JSON.' : (err as Error).message;
    }
  };

  const beispiel = () => {
    if (daten.bezuege.length && !confirm('Beispieldaten ersetzen alle aktuellen Daten. Fortfahren?')) return;
    daten = beispieldaten();
    sichern();
    location.hash = '#verlauf';
  };

  return h('section', {},
    h('h2', {}, 'Sichern'),
    h('p', {}, 'Die Daten liegen nur in diesem Browser. Wer den Browser-Speicher löscht, verliert sie. Exportiere regelmäßig.'),
    h('div', { class: 'kasten' },
      h('h3', {}, 'Export'),
      h('p', { class: 'klein' }, daten.letzterExport ? `Letzter Export: ${datumZeit(daten.letzterExport)}` : 'Noch nie exportiert.'),
      h('button', { type: 'button', class: 'primaer', onclick: exportieren }, 'Als Datei exportieren')),
    h('div', { class: 'kasten' },
      h('h3', {}, 'Import'),
      feld('import', 'Sicherungsdatei (.json)', datei),
      h('button', { type: 'button', onclick: importieren }, 'Importieren'),
      meldung),
    h('div', { class: 'kasten' },
      h('h3', {}, 'Beispieldaten'),
      h('p', { class: 'klein' }, 'Erfundene Bezüge zum Ausprobieren.'),
      h('button', { type: 'button', onclick: beispiel }, 'Beispieldaten laden')));
}

/* ---------- Start ---------- */

render();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js').catch(() => undefined);
}
