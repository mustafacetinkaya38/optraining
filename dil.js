/* Dil. Metinler kodda Türkçe yazılır, $t`...` etiketi İngilizcesini en.js sözlüğünden bulur.
   HTML içinde yalnızca yazılar ve aria-label, title, placeholder, alt çevrilir. Sözlükte {0}, {1} sıradaki değerlerdir, yerleri değişebilir.
   {0|set|sets}: değer 1 ise ilki, değilse ikincisi. Eksik çeviri $t.miss'e düşer, test.js bunu yakalar. */
if (typeof require !== 'undefined' && typeof EN === 'undefined') Object.assign(globalThis, require('./en.js'));

const LANGS = { tr: 'Türkçe', en: 'English' };
const LANG = (() => {
  if (typeof window === 'undefined') return (typeof process === 'undefined' ? new URLSearchParams(location.search).get('lang') : process.env.OPT_LANG) || 'tr'; // test ya da arka plan işçisi (hesap.js)
  const asked = new URLSearchParams(location.search).get('lang');
  try {
    if (LANGS[asked]) localStorage.setItem('optraining-lang', asked);
    const kept = localStorage.getItem('optraining-lang'); if (LANGS[kept]) return kept;
    const old = localStorage.getItem('optraining'); if (old) { const { lang } = JSON.parse(old) || {}; return LANGS[lang] ? lang : 'tr'; } // daha önce hangi dilde açıldıysa o; dil seçeneğinden önceki kayıtta dil yazmaz, Türkçeydi
  } catch {}
  return LANGS[asked] ? asked : /^tr\b/i.test(navigator.language || '') ? 'tr' : 'en';
})();
const LOC = LANG === 'tr' ? 'tr' : 'en';

const $t = (() => {
  const made = new WeakMap(), miss = new Set(), MARK = /\u0001(\d+)(?:\|([^\u0002]*))?\u0002/g;
  const phrase = text => { // baştaki ve sondaki boşluk korunur
    const [, a, core, b] = /^(\s*)([\s\S]*?)(\s*)$/.exec(text), order = [];
    if (!/\p{L}{2}/u.test(core.replace(MARK, ''))) return text;
    const key = core.replace(MARK, (_, i) => `{${order.push(i) - 1}}`).replace(/\s+/g, ' '); phrase.seen?.add(key);
    if (LANG === 'tr') return text;
    if (!(key in EN)) { miss.add(key); return text; }
    return a + EN[key].replace(/\{(\d+)((?:\|[^|}]*)*)\}/g, (_, n, alt) => `\u0001${order[n]}${alt}\u0002`) + b;
  };
  const attrs = tag => tag.replace(/(\b(?:aria-label|title|placeholder|alt|label)=")([^"]*)"/g, (_, a, v) => `${a}${phrase(v)}"`);
  const html = raw => !/<[a-z/]|="/i.test(raw) ? phrase(raw) : !raw.includes('<') ? attrs(raw) : raw.replace(/(<[^>]*>?)|([^<]+)/g, (_, tag, text) => tag ? attrs(tag) : phrase(text));
  const tag = (q, ...v) => {
    if (LANG === 'tr' && !phrase.seen) return q.reduce((a, x, i) => a + v[i - 1] + x);
    let s = made.get(q); if (s == null) made.set(q, s = html(q.reduce((a, x, i) => `${a}\u0001${i - 1}\u0002${x}`)));
    return s.replace(MARK, (_, i, alt) => { if (alt == null) return v[i]; const [one, many] = alt.split('|'); return many == null ? (parseFloat(v[i]) === 1 ? '' : one) : parseFloat(v[i]) === 1 ? one : many; });
  };
  return Object.assign(tag, { miss, phrase, page(root) { // index.html'de yazılı metinler
    if (LANG === 'tr') return; document.documentElement.lang = LANG;
    const w = document.createTreeWalker(root, 4); while (w.nextNode()) if (!/^(SCRIPT|STYLE)$/.test(w.currentNode.parentNode.tagName)) w.currentNode.data = phrase(w.currentNode.data);
    root.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach(e => ['aria-label', 'title', 'placeholder', 'alt'].forEach(a => { if (e.getAttribute(a)) e.setAttribute(a, phrase(e.getAttribute(a))); }));
  } });
})();
const $n = s => $t.phrase(s); // veri tablosundaki ad ve notlar

if (typeof module !== 'undefined') module.exports = { LANG, LOC, LANGS, $t, $n };
