type Kind = Node | string | number | false | null | undefined;
type Attr = Record<string, string | number | boolean | EventListener | undefined>;

/** Kleiner DOM-Helfer: Text wird immer als Text eingefügt, nie als HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K, attrs: Attr = {}, ...kinder: Kind[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (typeof v === 'function') el.addEventListener(k.replace(/^on/, ''), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const c of kinder) {
    if (c === false || c === null || c === undefined) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const zahl = (s: string): number | undefined => {
  const t = s.trim().replace(',', '.');
  if (t === '') return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
};

export const fmt = (n: number | undefined, nachkomma = 1) =>
  n === undefined ? '–' : n.toLocaleString('de-DE', { maximumFractionDigits: nachkomma });

export const datumZeit = (iso: string) =>
  new Date(iso).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' });
