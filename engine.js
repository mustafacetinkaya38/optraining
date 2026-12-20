/* Metin -> program -> puan. Arayüzden bağımsızdır, test.js ile test edilir. */
if (typeof require !== 'undefined' && typeof MUSCLES === 'undefined') Object.assign(globalThis, require('./data.js'));

const DAYS = [$t`Pazartesi`, $t`Salı`, $t`Çarşamba`, $t`Perşembe`, $t`Cuma`, $t`Cumartesi`, $t`Pazar`];
const DAY_WORDS = {
  pazartesi: 0, pzt: 0, pts: 0, monday: 0, mon: 0, sali: 1, sal: 1, tuesday: 1, tue: 1,
  carsamba: 2, car: 2, crs: 2, wednesday: 2, wed: 2, persembe: 3, per: 3, prs: 3, thursday: 3, thu: 3,
  cuma: 4, cum: 4, friday: 4, fri: 4, cumartesi: 5, cmt: 5, cts: 5, saturday: 5, sat: 5, pazar: 6, paz: 6, sunday: 6, sun: 6,
};
/* Gün yazılmamışsa antrenmanlar haftaya böyle dağıtılır */
const SLOTS = [[], [0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 4, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]];
/* Süreyle yapılan hareketler: yanındaki saniye dinlenme değil, setin kendisidir */
const HOLDS = ['plank', 'splank', 'copen', 'wallsit', 'lsit'];
const HEAD_WORDS = new Set(('gun gunu gunler day antrenman antrenmani workout push pull legs leg upper lower full fullbody body ust alt tum vucut itis cekis ' +
  'bacak kol gogus omuz sirt kanat karin arms arm chest back shoulders shoulder biceps triceps on arka ve and a b c d split haftada program programi ' +
  'programim ulppl pplul pplpp pplppl arnold anterior posterior abs core ppl kez kere defa x hafta bolgesel torso limbs limb extremities govde uzuv kollar bacaklar kuvvet hipertrofi agir hafif guc strength hypertrophy heavy light volume hacim').split(' '));
const OFF_WORDS = ['off', 'dinlenme', 'rest', 'bos', 'tatil', 'izin'];
const DEFAULTS = { rir: 1, rest: 150, reps: [8, 12], recovery: 1 }; // recovery: kişinin toparlanma çarpanı, yavaş 1.5 (48 yerine 72 saat), hızlı .8

/* ---------- metin ---------- */
const norm = s => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[×✕*]/g, 'x').replace(/[–—−]/g, '-').replace(/°/g, '').replace(/(\d),(\d)(?=\s*(?:-\s*\d+(?:[.,]\d+)?\s*)?(?:dk|dakika|min|rir))/g, '$1.$2').replace(/(rir\s*:?\s*\d),(\d)/g, '$1.$2');
const SPLITS = { pullup: 'pull up', pullups: 'pull up', pulldown: 'pull down', pulldowns: 'pull down', pushdown: 'push down', pushdowns: 'push down',
  pushup: 'push up', pushups: 'push up', chinup: 'chin up', chinups: 'chin up', pullover: 'pull over', pecdeck: 'pec deck', pectech: 'pec deck', facepull: 'face pull', facepulls: 'face pull',
  benchpress: 'bench press', legpress: 'leg press', legcurl: 'leg curl', situp: 'sit up', situps: 'sit up', crunches: 'crunch', flye: 'fly', flyes: 'fly', flies: 'fly', flys: 'fly', tbar: 't bar', stepup: 'step up',
  db: 'dumbbell', dumbell: 'dumbbell', dumble: 'dumbbell', dumbel: 'dumbbell', dambil: 'dumbbell', dumbbells: 'dumbbell', bb: 'barbell', barbel: 'barbell', halter: 'barbell',
  presi: 'press', pres: 'press', makinesi: 'machine', makinede: 'machine', makina: 'machine', kabloda: 'cable', lats: 'lat', raises: 'raise', rows: 'row', curls: 'curl',
  extensions: 'extension', ekstansiyon: 'extension', ekstensiyon: 'extension', egzersizi: '', hareketi: '',
  benc: 'bench', bencpres: 'bench press', bencpress: 'bench press', skuat: 'squat', skuvat: 'squat', skwat: 'squat', squad: 'squat', dedlift: 'deadlift', detlift: 'deadlift',
  inklayn: 'incline', inclayn: 'incline', dambel: 'dumbbell', reys: 'raise', reyz: 'raise', kurl: 'curl', flay: 'fly', kalf: 'calf', makine: 'machine', kablo: 'cable', kurek: 'row', egim: 'incline', extensionu: 'extension', ekstansiyonu: 'extension', ekstensiyonu: 'extension', itisi: 'itis', cekisi: 'cekis', acisi: 'acis', kaldirisi: 'kaldiris', kivirmasi: 'curl', bukmesi: 'bukme', uzatmasi: 'uzatma', rowi: 'row', kivirma: 'curl', egimli: 'incline', dambillar: 'dumbbell' };
const SPLIT_KEYS = Object.keys(SPLITS).filter(k => k.length > 6 && SPLITS[k].includes(' '));
const splitWord = t => t in SPLITS ? SPLITS[t] : SPLITS[SPLIT_KEYS.find(k => near(k, t))] ?? t;
const toks = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').flatMap(t => splitWord(t).split(' ')).filter(Boolean);

function near(a, b) { // tek harflik yazım hatası
  if (a === b) return true; if (a[0] !== b[0] && Math.min(a.length, b.length) < 7) return false; // "yarın" karın değildir
  if (a.startsWith('ceki') && b.startsWith('ceki')) return false; // çekiş ile çekiç ayrı hareket
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, e = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++e > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return e + (a.length - i) + (b.length - j) <= 1;
}
/* Ekipman kelimeleri hareket adından daha az ayırt edicidir */
const GEAR = new Set(['machine', 'cable', 'dumbbell', 'barbell', 'seated', 'single', 'smith']);
/* Satırdaki son hareket kelimesi türü belirler: "incline bench curl" bir curl'dür, bench değil */
const NOUNS = new Set('curl row raise press extension fly squat deadlift shrug crunch thrust lunge kickback crusher down up over'.split(' '));
let INDEX;
function matchExercise(text) {
  INDEX = INDEX || EXERCISES.flatMap(e => [e.name, e.tr, EN[e.tr], ...e.aliases].filter(Boolean).map(a => ({ id: e.id, t: toks(a) })));
  const line = toks(text), noun = line.filter(w => NOUNS.has(w)).pop();
  let best = null, score = 0;
  for (const a of INDEX) {
    let s = 0;
    for (const t of a.t) {
      const hit = line.find(l => near(l, t));
      if (!hit) { s = -1; break; }
      s += (GEAR.has(t) ? 2 : t.length) + (hit === t ? .2 : 0);
    }
    if (noun && s > 0 && !a.t.includes(noun)) s *= .5;
    if (s === score && s > 0 && a.t.length === best.t.length && a.t.every(t => best.t.includes(t)) && ` ${line.join(' ')} `.includes(` ${a.t.join(' ')} `) && !` ${line.join(' ')} `.includes(` ${best.t.join(' ')} `)) s += .01; // aynı kelimeler farklı sırada: high to low, low to high
    if (s > score) { score = s; best = a; }
  }
  return best && best.id;
}

/* Tükenişten sonra da devam eden yöntemler. rir -1 olarak tutulur */
const BEYOND = /(?:\+\s*(?:\d+\s*)?)?(?:\bdrop ?sets?\b|\brest[ -]?pause\b|\btukenis\w* (?:otesi\w*|sonrasi\w*)|\b(?:forced|zorlama|yardimli) (?:reps?|tekrar\w*)|\bnegatif tekrar\w*|\+\s*(?:\d+\s*)?negati[fv]\w*|\bbeyond failure\b|\brir\s*:?\s*-\s*1\b)/;
const DATE = /(?<!\d)(?:\d{1,2}([./-])\d{1,2}\1(?:19|20)\d\d|(?:19|20)\d\d([./-])\d{1,2}\2\d{1,2})(?!\d)/g; // "Push 19/12/2026": tarih tekrar listesi değildir
function parseSets(raw) {
  let s = norm(raw).replace(DATE, ' '), m;
  const o = { sets: null, reps: null, rir: null, rest: null }; s = s.replace(/x\s*[(\[]\s*(\d+(?:\s*-\s*\d+)?)\s*[)\]]/g, 'x$1').replace(/x\s*(?:amrap|tukenis\w*|failure)\b/, 'xmax').replace(/[(\[]\s*(\d+\s*x\s*\d+(?:\s*-\s*\d+)?)\s*[)\]]/, ' $1 ');
  const cut = re => { const r = s.match(re); if (r) s = s.replace(re, ' '); return r; };
  const range = (a, b) => b ? [Math.min(+a, +b), Math.max(+a, +b)] : [+a, +a];
  const mid = (a, b) => b ? (+a + +b) / 2 : +a, dot = x => x.replace(',', '.'); // "2-3 set" 2,5 set sayılır ve metne öyle yazılır

  if (cut(BEYOND)) { o.rir = -1; cut(/\brir\s*:?\s*-?\d|\btukenis\w*/); } // tükenişin ötesi
  else if ((m = cut(/tukenis\w*\s*(\d(?:\.\d)?)(?:\s*-\s*(\d(?:\.\d)?))?\s*(?:tekrar|reps?)?\s*(?:kala|once)\b/) || cut(/(?<![\d.x-])(\d)(?:\s*-\s*(\d))?\s*(?:tekrar\s*kala|reps?\s*(?:in reserve|left|shy|short))\b(?:\s*(?:of|from|to)\s*failure)?/))) o.rir = mid(m[1], m[2]); // "tükenişe 1-2 tekrar kala", "2 tekrar kala"
  else if ((m = cut(/@?\brir\s*:?\s*(\d(?:\.\d)?)(?:\s*-\s*(\d(?:\.\d)?))?/) || cut(/@?\b(\d(?:\.\d)?)(?:\s*-\s*(\d(?:\.\d)?))?\s*rir\b/))) o.rir = mid(m[1], m[2]);
  else if ((m = cut(/@?\brpe\s*:?\s*(\d+(?:\.\d)?)(?:\s*-\s*(\d+(?:\.\d)?))?/))) o.rir = Math.max(0, 10 - mid(m[1], m[2]));
  else if (/x\s*(?:f|max|fail)\b/.test(s)) { o.rir = 0; s = s.replace(/x\s*(?:f|max|fail)\b/, 'x '); }
  else if (cut(/tukenis\w*|\bfailure\b|\bto fail\w*|\bamrap\b/)) o.rir = 0;

  cut(/\d+(?:[.,]\d+)?\s*(?:kg|kilo|lbs?|libre)\b/);
  const timed = cut(/(\d+)\s*x\s*\d+(?:\s*-\s*\d+)?\s*(?:sn|saniye|sec|dk|dakika|min)\b/); // plank 3x60sn
  if (timed) o.sets = +timed[1];
  if ((m = cut(/(\d+(?:\.\d+)?)(?:\s*-\s*(\d+(?:\.\d+)?))?\s*(?:dk|dakika|minutes?|mins?)\b/))) o.rest = mid(m[1], m[2]) * 60;
  else if ((m = cut(/(\d+)(?:\s*-\s*(\d+))?\s*(?:sn|saniye|seconds?|secs?)\b/))) o.rest = mid(m[1], m[2]);
  if (o.rest) cut(/\b(?:dinlenme|rest|ara)\b/);

  if (o.sets) { /* süreli set */ }
  else if ((m = s.match(/(?<![\d.,])\d+\s*x\s*\d+(?:\s*-\s*\d+)?(?:\s*[,+\/]\s*\d+\s*x\s*\d+(?:\s*-\s*\d+)?)+/))) { // "3x5, 1x8"
    s = s.replace(m[0], ' '); const all = [...m[0].matchAll(/(\d+)\s*x\s*(\d+)(?:\s*-\s*(\d+))?/g)].map(x => [+x[1], +x[2], +(x[3] || x[2])]); o.sets = all.reduce((a, x) => a + x[0], 0); o.reps = [Math.min(...all.map(x => x[1])), Math.max(...all.map(x => x[2]))];
  } else if ((m = cut(/(\d+)\s*(?:set|sets|seri)\b\s*[:x]?\s*(\d+(?:\s*[,\/-]\s*\d+){2,})(?![\d.,])/))) { const r = m[2].match(/\d+/g).map(Number); o.sets = +m[1]; o.reps = [Math.min(...r), Math.max(...r)]; }
  else if (!/\d\s*x\s*\d|\bset/.test(s) && (m = cut(/(?<![\d.,])\d+(?:\s*[,\/-]\s*\d+){2,}(?![\d.,])/))) { const r = m[0].match(/\d+/g).map(Number); o.sets = r.length; o.reps = [Math.min(...r), Math.max(...r)]; } // "12/10/8"
  else if ((m = cut(/(\d+)\s*x\s*(\d+)((?:\s*[,\/]\s*\d+)+)/))) {
    const r = [m[2], ...m[3].match(/\d+/g)].map(Number); o.sets = +m[1]; o.reps = [Math.min(...r), Math.max(...r)];
  } else if ((m = cut(/(?<![\d.,])(\d[.,]5|\d+)(?:\s*-\s*(\d+))?\s*(?:set|sets|seri)\b\s*(?:x|,|:|of)?\s*(\d+)(?:\s*-\s*(\d+))?\s*(?:tekrar|reps?|tk)?/))) {
    o.sets = mid(dot(m[1]), m[2]); o.reps = range(m[3], m[4]);
  } else if ((m = cut(/(?<![\d.,])(\d[.,]5|\d+)\s*x\s*(\d+)(?:\s*-\s*(\d+))?\s*(?:tekrar|reps?|tk)?/))) {
    o.sets = +dot(m[1]); o.reps = range(m[2], m[3]);
    if (o.sets > 10 && o.reps[1] <= 10) [o.sets, o.reps] = [o.reps[0], [o.sets, o.sets]];
  } else {
    if ((m = cut(/(\d+)(?:\s*-\s*(\d+))?\s*(?:tekrar|reps?|tk)\b/))) o.reps = range(m[1], m[2]);
    if ((m = cut(/(?<![\d.,])(\d[.,]5|\d+)(?:\s*-\s*(\d+))?\s*(?:set|sets|seri)\b/))) o.sets = mid(dot(m[1]), m[2]);
    else if ((m = cut(/(?:^|\s)(\d+)\s*x(?=\s|$)/) || cut(/(?:^|\s)x\s*(\d+)(?=\s|$)/))) o.sets = +m[1];
    if (o.sets && /^\s*[fm](ax)?\b|\b(f|max)\s*$/.test(s)) { o.rir = 0; s = s.replace(/\b(f|max)\s*$/, ''); }
  }
  if (!o.reps && !o.sets && (m = cut(/^\s*(?:tekrar|reps?)\s*:?\s*(\d+)(?:\s*-\s*(\d+))?\s*$/))) o.reps = range(m[1], m[2]); // ayar satırı: "Tekrar 5-8"
  if (o.reps && !o.reps[0]) o.reps = null; // "3x0": tekrar yazılmamış say
  if (o.sets) o.sets = Math.min(20, Math.max(.5, o.sets));
  o.name = s;
  return o;
}

/* Antrenman günlüğü: "Leg extension x2 80x9 aynı, son tekrar yarım". Burada 80x9 set x tekrar değil kilo x tekrardır.
   Öyle bir metinse her hareketi "ad SETxTEKRAR" satırına çevirir, değilse null döner. */
const LOG_PAIR = /(?<![\d.,])(\d+(?:[.,]\d+)?)\s*(?:kg|kilo)?\s*x\s*(\d+)(?![\d.,]*\s*(?:sn|saniye|sec|dk|dakika|min|kg|kilo))/g;
const isLoad = w => /[.,]/.test(w) ? !/^[0-5][.,]5$/.test(w) : +w > 30; // 27.5x6 ya da 80x9 ancak kilo olabilir, 2.5x8 ise iki buçuk settir
const load = p => /k/.test(p[0]) || isLoad(p[1]);
function fromLog(text) {
  const lines = String(text).split(/\r?\n/).map(l => l.replace(/^[\s•·▪●\-–>#]+/, '').replace(/^\d+[.)]\s+(?=\D)/, m => /g[uü]n/i.test(l) ? m : '').trim().replace(/^45\s*(?:°|derece|degrees?)\s*/i, '45 ')); // açı yazısı baştan kısalır, yoksa çiftlerin yeri kayar
  const pairs = lines.map(l => [...norm(l).matchAll(LOG_PAIR)]), first = pairs.filter(p => p.length).map(p => p[0]);
  const loads = first.filter(p => load(p)).length;
  if (!loads || first.filter(p => +p[1] <= 6 && !load(p)).length > loads) return null;
  const XN = /(?:^|\s)x\s*(\d)(?=\s|$)/, bare = n => n.replace(LOG_PAIR, m => ' '.repeat(m.length)), marks = lines.some(l => XN.test(bare(norm(l)))); // "x2" kullanan biri yazmadığında 1 seti kastediyordur
  const run = (n, ps) => { let c = ps.length ? 1 : 0; while (c < ps.length && /^[\s,;/]*$/.test(n.slice(ps[c - 1].index + ps[c - 1][0].length, ps[c].index))) c++; return c; }; // "60x10 70x8 80x6" = 3 set
  const out = []; let last = null, assumed = 0, combo = false;
  lines.forEach((line, i) => {
    const angle = /^45 (?=hip|hyper|leg|back|side)/.test(norm(line)) ? 3 : 0; // "45° hip extension 20x10": baştaki sayı kilo değil sehpanın açısı
    const n = norm(line), t = toks(line), day = t[0] in DAY_WORDS || /^(?:gun|day)\s*\d|^\d+\s*\.?\s*gun\b|\beod\b|gun asiri|gunde bir|^dongu|^cycle/.test(n);
    if (!line || day || /^(isinma|warm ?up|soguma)/.test(n)) { out.push(line); if (day) last = null; return; }
    const light = pairs[i].filter(p => !load(p)), std = light.length === 1 && +light[0][1] <= 6 ? light[0] : null, sets = bare(n).match(XN) || bare(n).match(/\b(\d)\s*set\b/), listed = marks ? 1 : Math.max(1, run(n, pairs[i]));
    const reps = pairs[i].map(p => +p[2]), said = n.match(/\d(?:kg|kilo)?\s*(?:y?l[ae]|ile)\s+(\d{1,2})(?![\d.,]|\s*x)/); // "66yla 11"
    if (said) reps.push(+said[1]);
    const from = n.slice(angle).search(/(?:^|\s)x\s*\d(?=\s|$)|\d/), at = from < 0 ? -1 : from + angle, head = (at < 0 ? line : line.slice(0, at)).trim(), rir = parseSets(line).rir;
    if (!/[a-z]{2}/.test(norm(head))) { // ad yok: önceki hareketin devamı
      if (last && reps.length) { last.reps.push(...reps); last.rir = rir ?? last.rir; } else out.push(line);
      return;
    }
    const parts = head.split('+').map(x => x.trim()), id = matchExercise(parts[0]);
    const heading = t.filter(w => !/^x?\d+x?$/.test(w)).every(w => HEAD_WORDS.has(w) || w in DAY_WORDS);
    if (heading || (!id && !reps.length && !sets)) { out.push(line); return; } // gün başlığı, ayar ya da serbest not
    if (parts.length > 1 && id && matchExercise(parts[1])) combo = true;
    if (!std && !sets && listed === 1) assumed++;
    last = { name: id ? parts[0] : head, sets: sets ? +sets[1] : std ? +std[1].replace(',', '.') : listed, reps, rir }; out.push(last);
  });
  return { assumed, combo, text: out.map(x => typeof x === 'string' ? x
    : `${x.name} ${x.reps.length ? `${x.sets}x${Math.min(...x.reps)}-${Math.max(...x.reps)}` : $t`${x.sets} set`}${x.rir != null ? ` ${rirText(x.rir)}` : ''}`).join('\n') };
}

/* Gün yazmanın kısa yolları: "Pt Ça Cu", "Her gün", "Hafta içi", "Pazartesi - Cuma arası", "Pazar hariç her gün". Hepsi açık gün adlarına çevrilir */
const DAY_SHORT = { pt: 0, sa: 1, ca: 2, cs: 2, pe: 3, pr: 3, cu: 4, ct: 5, cr: 5, pz: 6, pzr: 6 };
const DAY_ANY = '(?:' + [...Object.keys(DAY_WORDS), ...Object.keys(DAY_SHORT)].sort((a, b) => b.length - a.length).join('|') + ')';
const DAY_RUN = new RegExp('^' + DAY_ANY + '\\b(?:(?:\\s*[,/&+.-]\\s*|\\s+ve\\s+|\\s+)' + DAY_ANY + '\\b)*\\.?'), DAY_ONE = new RegExp('\\b' + DAY_ANY + '\\b', 'g');
const DAY_SPAN = new RegExp('^(' + DAY_ANY + ")(?:'?d[ae]n)?\\s*(?:-|ile|ve|\\s)\\s*(" + DAY_ANY + ")(?:'?y?[ae])?\\s*(?:arasi(?:nda)?(?:\\s*her gun)?|kadar(?:\\s*her gun)?|her gun)");
const DAY_BUT = new RegExp('^(' + DAY_ANY + '(?:(?:\\s*[,/&+]\\s*|\\s+ve\\s+)' + DAY_ANY + ')*)\\s*(?:gunu|gunleri)?\\s*(?:haric|disinda)\\s*(?:haftanin\\s*)?her gun[u]?');
const dayNo = w => DAY_WORDS[w] ?? DAY_SHORT[w];
function spellDays(line) {
  const s = line.normalize('NFC'), n = norm(s.replace(/°/g, ' ')); if (n.length !== s.length) return line; // "45°" satırın boyunu değiştirmesin
  let m, d; const every = [0, 1, 2, 3, 4, 5, 6];
  if ((m = n.match(DAY_BUT))) { const not = m[1].match(DAY_ONE).map(dayNo); d = every.filter(x => !not.includes(x)); }
  else if ((m = n.match(DAY_SPAN))) { const a = dayNo(m[1]), b = dayNo(m[2]); d = every.slice(0, (b - a + 7) % 7 + 1).map(i => (a + i) % 7); }
  else if ((m = n.match(/^hafta ?ici(?:\s*her gun[u]?)?\b/))) d = [0, 1, 2, 3, 4];
  else if ((m = n.match(/^hafta ?sonu\b/))) d = [5, 6];
  else if ((m = n.match(/^(?:haftanin\s*)?her gun[u]?\b|^every ?day\b|^daily\b/))) d = every;
  else if ((m = n.match(DAY_RUN))) { const w = m[0].match(DAY_ONE), after = n.slice(m[0].length).trim(); if (w.every(x => x in DAY_WORDS) || (w.length < 2 && after && after[0] !== ':' && after[0] !== '-')) return line; d = [...new Set(w.map(dayNo))]; }
  if (!d) return line;
  const rest = s.slice(m[0].length).replace(/^[\s:.,-]+/, '');
  return `${d.sort((a, b) => a - b).map(i => DAYS[i]).join(', ')}${rest ? ': ' + rest : d.length > 1 ? $t`: Antrenman` : ''}`;
}

/* "Upper (Mon, Thu)" ve "Full body (Pt, Ça, Cu)": antrenman adından sonra parantezde yazılan günler başa alınır */
function daysFirst(line) {
  const m = line.match(/^([^():]*\p{L}{2}[^():]*)\(([^()]*)\)\s*(?::\s*(.*))?$/u); if (!m || toks(m[1])[0] in DAY_WORDS || parseSets(m[1]).sets) return line;
  const [list, rest = ''] = spellDays(m[2].trim()).split(':'), w = toks(list); if (!w.length || !w.every(x => x in DAY_WORDS) || (rest && rest.trim() !== $t`Antrenman`)) return line;
  return `${[...new Set(w.map(x => DAY_WORDS[x]))].sort((a, b) => a - b).map(d => DAYS[d]).join(', ')}: ${m[3]?.trim() || m[1].trim()}`;
}

/* "Her gün 100 şınav" ve altında liste olmayan "Pazartesi: Bench, Row, Squat" satırlarını hareket satırlarına açar */
function unfold(text, notes) {
  const angle = x => /^45\s+(?:derece|degrees?|hip|hyper|leg|back|side)/.test(norm(x)); // "45 hip extension": 45 tekrar değil sehpanın açısı
  const bulk = x => { if (angle(x.trim())) return null; const m = x.trim().match(/^(\d{2,4})\s*(?:tane|adet|tekrar)?\s+(\D+)$/); if (!m || +m[1] < 30 || /^(kg|kilo|lb|x|sn|dk|set|sec|min)\b/.test(norm(m[2])) || !matchExercise(m[2])) return null;
    const sets = Math.min(20, Math.ceil(+m[1] / 20)); notes.push($t`"${x.trim()}" yazmışsın, ${sets} set 20 tekrar olarak saydım.`); return `${m[2].trim()} ${sets}x20`; };
  const lines = text.split('\n'), isDay = l => toks(l)[0] in DAY_WORDS, out = [];
  lines.forEach((l, i) => {
    const c = l.indexOf(':'), next = lines.slice(i + 1).find(x => x.trim());
    if (isDay(l) && c > 0 && l.slice(c + 1).trim() && !parseSets(l.slice(c + 1)).sets && (!next || isDay(next))) {
      const parts = l.slice(c + 1).split(/[,;+•]/).map(x => x.trim()).filter(Boolean), known = x => !toks(x).every(w => HEAD_WORDS.has(w)) && matchExercise(x);
      if (parts.every(x => bulk0(x) || known(x))) { out.push(l.slice(0, c + 1), ...parts.map(x => bulk(x) || x)); return; }
    }
    out.push(bulk(l) || l);
  });
  return out.join('\n');
}
/* Tek satırdaki hareketleri ayırır. Virgülden sonra sayı geliyorsa yalnızca arkasında bir hareket adı varsa bölünür: "3x10, 8, 6" ve "3x5, 1x8" aynı hareketin setleridir */
function splitItems(text) {
  const out = [], bits = text.split(/([;•+]|,(?!5(?!\d)))/); for (let i = 0; i < bits.length; i += 2) { const part = bits[i], extra = norm(`+${part}`); // "3x8 + drop set": ayrı hareket değil, önceki setlerin nasıl bittiği
    if (out.length && BEYOND.test(extra) && !matchExercise(extra.replace(BEYOND, ' '))) { out[out.length - 1] += ` +${part}`; continue; }
    if (out.length && /^\s*\d/.test(part) && !(/[a-z]{2}/.test(norm(part)) && matchExercise(part))) out[out.length - 1] += `,${part}`; else out.push(part); }
  return out;
}
/* "Pazartesi - Göğüs / Triceps", "Gün 1 Push", "Salı (Sırt)": günden sonra yazılan antrenman adı. Yalnızca gün yazıyorsa satır olduğu gibi kalır */
const DAY_HEAD = /^(?:(?:gun|day)\s*\d+|\d+\s*\.?\s*gun|gunu|gunleri|ve(?=\s)|[\s\-,:.&/+|()]+)/;
function dayless(name) {
  const s = name.normalize('NFC'), n = norm(s); if (n.length !== s.length) return name;
  let i = 0, m; while (i < n.length && (m = n.slice(i).match(DAY_HEAD) || (/^[a-z]+/.exec(n.slice(i))?.[0] in DAY_WORDS && n.slice(i).match(/^[a-z]+/)))) i += m[0].length;
  const rest = s.slice(i).replace(/[\s:]+$/, ''), open = /\(/.test(s.slice(0, i)) && !rest.includes('(') ? rest.replace(/\)$/, '') : rest;
  return /\p{L}{2}/u.test(open) ? open : name;
}
const bulk0 = x => /^\d{2,4}\s+\D+$/.test(x) && matchExercise(x.replace(/^\d+\s+/, ''));

function parse(text) {
  text = String(text).split(/\r?\n/).map(l => l.replace(/^[\s•·▪●\-–>#]+/, '')).map(l => daysFirst(spellDays(l))).join('\n');
  const sessions = [], notes = [], def = {}; text = unfold(text, notes); const log = fromLog(text);
  if (log) {
    notes.push($t`Bunu antrenman günlüğü olarak okudum: "80x9" 80 kiloyla 9 tekrar, "x2" 2 set.${log.assumed ? $t` Set yazmadığın ${log.assumed} hareketi 1 set saydım.` : ''}`);
    if (log.combo) notes.push($t`"+" ile yazdığın ikinci hareketi aynı setin devamı saydım. Ayrı set yapıyorsan alt satıra yaz.`);
    text = log.text;
  }
  let cur = null, repeat = 1, total = 0, cycle = 0, eod = 0, lastOff = 0, numbered = false, anyOff = false, idx = 0;
  const open = (name, days, o = {}) => {
    if (cur && !cur.items.length && !cur.days && cur.times) { // "Push Pull Legs x2" ya da "Haftada 4 gün Upper Lower" üst başlığı
      if (/g[uü]n/i.test(cur.name)) total = cur.times; else repeat = cur.times;
    }
    if (cur && !cur.items.length && (cur.days || cur.n) && !days && !o.n && !o.times) { days = cur.days; o = { n: cur.n, multi: cur.multi }; } // gün bir satırda, antrenman adı alt satırda
    cur = { name, days, items: [], ...o }; sessions.push(cur);
  };

  const addItem = raw => {
    const p = parseSets(raw), id = matchExercise(p.name);
    const letters = toks(p.name).some(t => /[a-z]{2}/.test(t));
    if (!id && !letters) return false;
    if (!id && !p.sets) return false;
    if (!cur) open($t`Antrenman`, null);
    const plain = EX[id]?.neutral, timed = plain || (HOLDS.includes(id) && !/\b(?:dinlen\w*|rest|ara)\b/.test(norm(raw))); // "Koşu bandı 20 dk", "Plank 60 sn": süre dinlenme değildir
    if (!p.sets && !plain) notes.push($t`"${raw.trim()}" için set sayısı yazmıyor, 3 set varsaydım.`);
    cur.items.push({ ex: id, raw: raw.trim(), sets: p.sets || (plain ? 1 : 3), reps: p.reps, rir: p.rir, rest: timed ? null : p.rest });
    return true;
  };

  for (let line of String(text).split(/\r?\n/)) {
    line = line.replace(/^[\s•·▪●\-–>#]+/, '').replace(/^\d+[.)]\s+(?=\D)/, m => /g[uü]n/i.test(line) ? m : '').trim();
    if (!line || /^(isinma|warm ?up|soguma|cool ?down)/.test(norm(line))) continue;
    const t = toks(line.replace(/\([^)]*\)/g, m => /\d|pzt|sal|[çc]ar|per|cum|cmt|paz|\b(?:mon|tue|wed|thu|fri|sat|sun)/i.test(m) ? m : ' ') || line), dated = /(?<!\d)\d{1,2}([./-])\d{1,2}\1\d\d(?!\d)/, p = parseSets(dated.test(line) && !matchExercise(line) ? line.replace(dated, ' ') : line); // "Push 19/12/26"
    const headDays = line.includes(':') ? toks(line.split(':')[0]).filter(w => w in DAY_WORDS) : []; // "Pazartesi: Salı ekibi" yalnızca pazartesidir
    const days = [...new Set((headDays.length ? headDays : t.filter(w => w in DAY_WORDS)).map(w => DAY_WORDS[w]))];
    /* haftaya bağlı olmayan düzenler: "Döngü: 4 gün", "FBEOD", "gün aşırı", "2 günde bir" */
    const nl = norm(line), cyc = nl.match(/^(?:dongu|cycle)\s*:?\s*(\d+)|^(\d+)\s*(?:gunluk\s*dongu|day cycle)/), every = nl.match(/\b(\d)\s*gunde\s*(?:bir|1)\b/);
    if (cyc) { cycle = Math.min(14, Math.max(1, +(cyc[1] || cyc[2]))); continue; }
    if (!headDays.length && !/^gun\s*\d[^:]*:/.test(nl) && (/\b(fb)?eod\b|every other day|gun asiri/.test(nl) || (every && +every[1] > 1))) {
      eod = every ? +every[1] : 2;
      if (!p.sets) { if (cur && !cur.items.length) cur = null; open(line.includes(':') && line.split(':')[1].trim() || (/eod/.test(nl) || /full|tum/.test(nl) ? $t`Full body` : $t`Antrenman`), null); continue; }
    }
    const num = nl.match(/^(?:gun|day)\s*(\d+)\b|^(\d+)\s*\.?\s*gun\b/);
    const colon = line.indexOf(':'), dayHead = colon > 0 ? nl.slice(0, nl.indexOf(':')) : nl;
    /* "Gün 1, Gün 4: Upper" ya da "Gün 1 ve 4: Upper"; iki nokta yoksa yalnızca "gün" yanındaki sayılar */
    const multi = num && (colon > 0 && /^[\d\s,.&+/]*$/.test(dayHead.replace(/gun|day|ve/g, '')) ? dayHead.match(/\d+/g)
      : [...dayHead.matchAll(/(?:gun|day)\s*(\d+)|(\d+)\s*\.?\s*gun\b/g)].map(m => m[1] || m[2])).map(Number);

    // "Pazartesi: bench 3x8, squat 3x5" ya da "Pazartesi bench 3x8"
    const startsDay = t[0] in DAY_WORDS || num;
    const words = t.filter(w => !/^x?\d+x?$/.test(w));
    const all = words.length && words.every(w => HEAD_WORDS.has(w) || w in DAY_WORDS);
    const onlyHead = all && !p.reps && !/\b(set|sets|seri)\b/.test(norm(line));
    if (startsDay && p.sets && !onlyHead) {
      const rest = colon > 0 ? line.slice(colon + 1) : line.replace(/^\S+\s*/, '');
      const head = colon > 0 ? line.slice(0, colon) : line.split(/\s/)[0];
      open(head.trim(), days.length ? days : null, { n: num && +(num[1] || num[2]), multi });
      if (num) numbered = true;
      splitItems(rest).forEach(x => x.trim() && addItem(x));
      continue;
    }
    if (p.sets && !onlyHead && addItem(line)) continue;
    const off = words.some(w => OFF_WORDS.includes(w)) && !p.rest;
    const times = norm(line).match(/x\s*(\d)\b|\b(\d)\s*x(?!\s*\d)|haftada\s*(\d)|(\d)\s*(?:gun|kez|kere|defa)\b/);
    const headish = days.length || num || all;
    if (off && (days.length || num || words.length <= 2)) { anyOff = true; cur = null; idx++; if (num) { numbered = true; lastOff = Math.max(lastOff, ...multi); } continue; }
    // ayar satırı: "RIR 1", "dinlenme 3 dk", "tekrar 5-8"
    if ((p.rest || p.rir != null || p.reps) && !headish && !matchExercise(p.name)) {
      if (p.rest && /dinlen|\brest\b|\bara/.test(norm(line))) def.rest = p.rest; if (p.rir != null) def.rir = p.rir; if (p.reps) def.reps = p.reps;
      continue;
    }
    if (headish || (colon === line.length - 1 && !matchExercise(line))) {
      const n = times && !num ? +(times[1] || times[2] || times[3] || times[4]) : 0;
      const only = words.every(w => ['ppl', 'ulppl', 'pplul', 'pplpp', 'pplppl', 'arnold', 'haftada', 'program', 'programi', 'programim', 'split', $t`kez`, 'kere', 'defa', 'x', 'gun'].includes(w));
      if (only && !days.length && !num) { if (n && words.includes('gun')) total = n; else if (n && n <= 4) repeat = n; continue; }
      let name = line.replace(/:$/, '');
      if ((days.length || num) && colon > 0) name = line.slice(colon + 1).trim() || name; else if (days.length || num) name = dayless(name);
      open(name, days.length ? days : null, { n: num && +(num[1] || num[2]), multi, times: n || 0 });
      if (num) numbered = true;
      idx++;
      continue;
    }
    if (!addItem(line)) notes.push($t`"${line}" satırını anlayamadım, atladım.`);
  }

  const used = sessions.filter(s => s.items.length);
  /* gün yazmayan tek antrenman: sıklığı bilemeyiz. Vücudun çoğunu çalıştırıyorsa haftada 3 varsay, arayüz sorsun */
  const ask = used.length === 1 && !used[0].days && !cycle && !eod && !numbered && !total && repeat === 1 && !used[0].times;
  if (ask) {
    const hit = new Set(used[0].items.flatMap(i => EX[i.ex] ? Object.keys(MUSCLES).filter(k => MUSCLES[k].w && EX[i.ex].mus[k] === 1) : []));
    if (hit.size >= 8) used[0].times = 3;
  }
  const loose = used.filter(s => !s.days);
  const top = Math.max(0, lastOff, ...loose.flatMap(s => s.multi || [s.n || 0])), many = loose.some(s => s.multi?.length > 1);
  if (!cycle && eod && loose.length === used.length) cycle = Math.min(14, eod * loose.length);
  if (!cycle && numbered && loose.length === used.length && loose.every(s => s.n) && (top > 7 || (top < 7 && lastOff === top))) {
    cycle = Math.min(14, top); notes.push($t`Programı ${cycle} günde bir başa dönen döngü olarak okudum.`); // "Gün 1 push ... Gün 4 dinlenme"
  }
  if (cycle === 1) { used.forEach(s => { s.days = [0, 1, 2, 3, 4, 5, 6]; }); cycle = 7; } // bir günlük döngü her gün demektir, aynı puanı ve önerileri alsın
  else if (cycle) {
    used.forEach((s, i) => { s.days = s.multi?.length ? s.multi.map(d => d - 1) : s.days || [(i * (eod || 1)) % cycle]; });
  } else if (loose.length) {
    if (numbered && (anyOff || many || top > 5) && loose.every(s => s.n)) loose.forEach(s => { s.days = s.multi.map(d => d - 1); });
    else {
      if (total) repeat = Math.max(1, Math.floor(total / loose.length));
      const reps = loose.map(s => s.times || repeat), slots = [];
      for (let r = 0; r < Math.max(...reps); r++) loose.forEach((s, i) => { if (r < reps[i]) slots.push(s); });
      const plan = SLOTS[Math.min(7, slots.length)];
      loose.forEach(s => { s.days = []; });
      slots.slice(0, 7).forEach((s, i) => s.days.push(plan[i]));
      if (!ask) notes.push($t`Gün yazmadığın için antrenmanları ${plan.map(d => DAYS[d]).join(', ')} olarak yerleştirdim. Antrenmana dokunup değiştirebilirsin.`);
    }
  }
  return { sessions: used.map(({ name, days, items }) => ({ name, days: [...new Set(days)].filter(d => d >= 0 && d < (cycle || 7)).sort((a, b) => a - b), items })), def, notes, cycle: cycle || 7, ask };
}

const dayName = (d, cycle) => cycle === 7 ? DAYS[d] : $t`Gün ${d + 1}`;
const rirText = r => r < 0 ? $t`tükeniş ötesi` : $t`RIR ${r}`;
const fmtReps = r => !r ? '' : r[0] === r[1] ? `${r[0]}` : `${r[0]}-${r[1]}`;
const fmtRest = s => s >= 60 && s % 30 === 0 ? $t`${s / 60} dk` : $t`${s} sn`; // 75 sn "1.3 dk" yazılıp 78 diye okunmasın
/* Metne yazılınca set ya da dinlenme günü sanılacak adları ayıklar */
const cleanName = n => { const c = (n || '').replace(/:|\d+\s*[x×*]\s*\d*|\d+\s*set\S*/gi, ' ').replace(/\s+/g, ' ').trim(); return !c || toks(c).some(w => OFF_WORDS.includes(w)) ? $t`Antrenman` : c; };
function serialize(p) {
  const out = p.sessions.map(s => [
    `${s.days.map(d => dayName(d, p.cycle || 7)).join(', ') || $t`Gün seçilmedi`}: ${cleanName(s.name)}`,
    ...s.items.map(i => !i.ex ? i.raw : [EX[i.ex].name, i.reps ? `${i.sets}x${fmtReps(i.reps)}` : $t`${i.sets} set`,
      i.rir != null ? rirText(i.rir) : '', i.rest ? $t`dinlenme ${fmtRest(i.rest)}` : ''].filter(Boolean).join(' ')),
  ].join('\n'));
  const d = p.def, tail = [d.reps && $t`Tekrar ${fmtReps(d.reps)}`, d.rir != null && rirText(d.rir), d.rest && $t`Dinlenme ${fmtRest(d.rest)}`].filter(Boolean);
  return [(p.cycle || 7) !== 7 && $t`Döngü: ${p.cycle} gün`, ...out, tail.join('\n')].filter(Boolean).join('\n\n');
}

/* ---------- model ---------- */
const lerp = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const p = pts[i - 1], q = pts[i]; return p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); }
  return pts[pts.length - 1][1];
};
const clamp = x => Math.max(0, Math.min(1, x));
/* Seans uyarısı: 1 set = 1 birim, 6 set = 2 birim (1. set en yüksek uyarı, 5-6 set ≈ 2 kat) */
const stimulus = s => s <= 0 ? 0 : s < 1 ? s : 1 + Math.log(s) / Math.log(6);
/* 3 set haftada 1 = koruma olacak şekilde: 5 uyarısız günün kaybı 3 setlik uyarıya eşit (48 saat uyarı sonrası atrofi) */
const ATROPHY = stimulus(3) / 5;
const NET_TARGET = 3.6; // haftada 3 x ~2 set ya da FBEOD ~1.5 set civarı
/* Toparlanma süresi (1 RIR, normal kas): 1-3 set 48 saatte (3×'te 1-3 set, 2×'te 3-5 set), 6-8 set tükenişe 4-6 gün sürer. Tek set bile 24 saatte tam toparlanmaz */
const RECOVERYDAYS_P = [[0, 0], [1, 1.1], [2, 1.6], [3, 2], [4, 2.45], [6, 3.55], [9, 4.8], [14, 6.5], [20, 7.5]], recoveryDays = s => lerp(RECOVERYDAYS_P, s);
/* Uyarıcı tekrarlar ve RIR: yüksek eşikli lifler yalnızca tükenişe son ~5 tekrarda uyarılır.
   Ölçümlerde büyüme tükenişten uzaklaştıkça azalıyor ama birden kesilmiyor (Robinson ve ark. 2024), bu yüzden eğri yumuşak iner. Tükeniş ötesi (-1: drop set, rest-pause, zorlama) yüksek CNS yorgunluğu, hasar ve ödem üretir */
const EFFORT_P = [[0, 1], [1, 1], [2, .95], [3, .85], [4, .71], [5, .56], [6, .42], [8, .22], [10, .1]], effort = rir => lerp(EFFORT_P, rir);
const EFFORTSCORE_P = [[-1, .50], [0, .92], [.5, 1], [2, 1], [3, .85], [4, .65], [5, .45], [6, .3], [8, .12], [10, .05]], effortScore = rir => lerp(EFFORTSCORE_P, rir);
/* Bir setin uyarısı tekrar, dinlenme ve harekete bağlı. 4-8 tekrar tatlı nokta: 5RM'de 1. tekrardan tam katılım, yüksek tekrarda kalsiyum iyonu (Ca²⁺) ve CNS yorgunluğu artar.
   Kısa dinlenmede supraspinal CNS yorgunluğu geçmez, sonraki setlerin motor ünite katılımı düşer; ilk set etkilenmez */
const REPSTIM_P = [[1, .35], [2, .55], [3, .75], [4, .94], [5, 1], [20, 1], [30, .85], [50, .6], [100, .2]], repStim = r => lerp(REPSTIM_P, r);
const RESTSTIM_P = [[30, .15], [60, .62], [90, .82], [120, .94], [150, 1]], restStim = s => lerp(RESTSTIM_P, s);
const FITSTIM_P = [[4, .5], [5.5, .85], [7, 1]], fitStim = f => lerp(FITSTIM_P, f);
const FITSCORE_P = [[3, 0], [5, .45], [7, .72], [9, .95], [10, 1]], fitScore = f => lerp(FITSCORE_P, f);
const LONG_P = [[15, 1], [18, .98], [21, .96], [26, .93], [32, .89], [40, .83], [50, .75], [65, .64], [90, .5]], longStim = n => lerp(LONG_P, n); // uzun antrenmanda kümülatif supraspinal CNS yorgunluğu sonraki hareketlerin motor ünite katılımını düşürür
const REPCOST_P = [[1, .6], [3, .92], [4, .95], [8, 1], [10, 1.06], [12, 1.14], [15, 1.25], [20, 1.38], [30, 1.55]], repCost = r => lerp(REPCOST_P, r); // yüksek tekrar aynı uyarıyı daha fazla Ca²⁺ hasarı ve CNS yorgunluğuyla verir
const FAILCOST_P = [[-1, 1.7], [0, 1.25], [1, 1], [2, .92], [3, .82], [5, .60], [8, .45]], failCost = rir => lerp(FAILCOST_P, rir); // 0 RIR son tekrarı orantısız Ca²⁺ hasarı üretir; 1-2 RIR en iyi SFR
const REPSCORE_P = [[1, .2], [3, .65], [4, .96], [5, 1], [8, 1], [10, .88], [12, .76], [15, .58], [20, .38], [30, .18]], repScore = r => lerp(REPSCORE_P, r);
const RESTSCORE_P = [[30, 0], [60, .35], [90, .70], [120, .88], [150, .96], [180, 1]], restScore = s => lerp(RESTSCORE_P, s);
const ISO_REST = 1.25; // izole harekette nefes ve genel yorgunluk daha az, aynı dinlenme daha çok toparlar: 2,5 dk, çok eklemli hareketin 3 dk'sı yerine geçer. Oran tasarım tahmini
/* Hareketin dinlenmesi: satırında yazan, yoksa programın sonunda yazan, yoksa ayarlardaki (izole hareketlerin ayrı ayarı olabilir) */
const restOf = (it, own, set) => it.rest ?? own?.rest ?? (EX[it.ex]?.big ? null : set?.restIso) ?? set?.rest ?? DEFAULTS.rest;
/* Frekans eğrisi: 1× en büyük kayıp; 1→2 en büyük sıçrama; 3× daha iyi; 3,5× (FBEOD) 0 atrofi günüyle teorik zirve; 4×+ üst üste günlerle düşer */
const FREQ_P = [[0, 0], [1, .25], [2, .80], [3, .96], [3.5, 1], [4, .94], [5, .85], [6, .78], [7, .70]];
/* recoveryDays'in tam tersi: bu kadar günde kaç set toparlanır */
const SETSIN_P = RECOVERYDAYS_P.map(([s, d]) => [d, s]), setsIn = days => lerp(SETSIN_P, days);
/* Tek tam set hiçbir kasta 1,1 günden önce toparlanmış sayılmaz: hızlı toparlanan kasın çarpanı (0,9) her gün çalışmayı bedavaya getirmesin */
const DAY1 = recoveryDays(1), needDays = (s, rec) => { const x = recoveryDays(s); return Math.max(Math.min(x, DAY1), x * rec); }, setsFor = (days, rec) => Math.min(setsIn(days / rec), days < DAY1 ? setsIn(days) : Infinity);
const OVERLAP = .72; // ertesi gün aynı kasa verilen uyarının ne kadarı sayılır: kas hâlâ önceki 48 saatlik uyarı penceresinde olduğu için %20-40'ı (ort. %28) boşa gider
/* Gereken dinlenme / eldeki dinlenme -> toparlanma çarpanı. Kalsiyum hasarı (ECCF) geçmeden girilen antrenman motor ünite katılımını ve gerilimi düşürür */
const READY_P = [[1, 1], [1.1, .94], [1.35, .78], [1.7, .64], [2.2, .52], [3, .4], [5, .28]], readiness = x => lerp(READY_P, x);
/* Haftalık toplam set çok düşükse (1-3 set/hafta) sıklık tek başına açığı tam kapatmaz */
const WEEKSETS_P = [[0, .45], [2, .55], [3, .74], [4, .92], [5.5, 1]], weekSets = s => lerp(WEEKSETS_P, s);
const INDIRECT = .7; // doğrudan hareketi olmayan, yalnızca yardımcı çalışan kas: tek başına yeterli uyarı almaz (ön omuz hariç)
const CLEARS = .25; // üst üste günlerin ardından uzun boşluk varsa yorgunluk hafta bitmeden bir miktar atılır, ancak 48 saat ilkesi gereği ceza belirgin kalır
const WORN = .28; // kronik toparlanamama durumunda uyarı sıfırlanmaz ama çok düşük kalır
const USEFUL = 6; // bir antrenmanda 6 setten sonrası pratikte boşa sayılır
const nearOf = k => k === 'fdelt' ? .33 : k === 'sdelt' ? .55 : MUSCLES[k].w === 1 ? .67 : .5; // sınırın en az ne kadarı yapılsın; büyük kaslarda ~2/3, yan omuz ~2 set, ön omuz göğüsten pay alır

/* Öncelik sırası: toparlanabilir hacim + frekans + net uyarı (60) ve tükenişe yakınlık (15) en belirleyici; hareket seçimi (8) ve tekrar/dinlenme (7) bunların ardından gelir */
const CATS = [
  { id: 'vol', name: $t`Toparlanabilir hacim`, short: $t`Hacim`, max: 28, color: 'red' },
  { id: 'freq', name: $t`Frekans`, short: $t`Frekans`, max: 20, color: 'blue' },
  { id: 'net', name: $t`Haftalık net uyarı`, short: $t`Net uyarı`, max: 12, color: 'yellow' },
  { id: 'rir', name: $t`Tükenişe yakınlık`, short: $t`Tükeniş`, max: 15, color: 'yellow' },
  { id: 'full', name: $t`Kas kapsamı`, short: $t`Kapsam`, max: 10, color: 'green' },
  { id: 'fit', name: $t`Hareket seçimi`, short: $t`Hareket`, max: 8, color: 'green' },
  { id: 'rep', name: $t`Tekrar ve dinlenme`, short: $t`Tekrar`, max: 7, color: 'white' },
];

const PART_NEED = { quads: ['legext', 'sissy', 'slegext', 'rnordic'], hams: ['slcurl', 'llcurl', 'nordic', 'sslcurl', 'slidecurl'] }; // bu hareketlerden biri yoksa kasın bir bölümü az çalışır
const MUSCLE_IDS = Object.keys(MUSCLES).filter(k => !MUSCLES[k].side), SIDE_IDS = Object.keys(MUSCLES).filter(k => MUSCLES[k].side), SUM = (on, days, f) => { let a = 0; for (const d of on) a += days[d][f]; return a; };
const PARTS_OF = new Map(), partsOf = ex => { let l = PARTS_OF.get(ex); if (!l) { l = Object.entries(ex.mus).map(([k, c]) => [k, c]); l.top = Math.max(...l.map(x => x[1])); PARTS_OF.set(ex, l); } return l; };
const SIDE_OF = new Map(EXERCISES.filter(e => e.side).map(e => { const l = Object.entries(e.side); l.top = Math.max(...l.map(x => x[1]), ...Object.values(e.mus)); return [e, l]; }));
/* side: puana katılmayan yeni kasların setleri, sıklığı ve toparlanması. Yalnızca Kaslar sekmesi ister, puan bu hesabı hiç kullanmaz */
const sideMuscles = (program, fallback) => analyze(program, { ...fallback, keep: [], focus: [] }, true).mus;
function analyze(program, fallback = {}, side = false) {
  const def = { ...DEFAULTS, ...fallback, ...program.def };
  const L = program.cycle || 7, week = 7 / L; // döngü uzunluğu ve haftada kaç döngü döndüğü
  const mus = {}, keep = def.keep || []; // keep: kullanıcının koruma düzeyinde bıraktığı kaslar, puana hiç katılmaz
  const ids = side ? SIDE_IDS : MUSCLE_IDS;
  for (const k of ids) { const days = []; for (let i = 0; i < L; i++) days.push({ sets: 0, eff: 0, one: 0, fat: 0, base: 0 }); mus[k] = { id: k, days, from: {} }; }
  const q = { n: 0, w: 0, rir: 0, fit: 0, rep: 0, rest: 0 };

  const load = Array(L).fill(0); for (const s of program.sessions) for (const d of s.days) for (const it of s.items) if (EX[it.ex] && !EX[it.ex].neutral && !(keep.length && partsOf(EX[it.ex]).every(([k, c], _, l) => c < l.top || keep.includes(k)))) load[d] += it.sets; // o gün yapılan toplam set; korumadaki kasın seti hiçbir yerde sayılmaz
  for (const s of program.sessions) { const times = s.days.length; if (times) for (const it of s.items) {
    const ex = EX[it.ex]; if (!ex || (side ? !ex.side : ex.neutral)) continue;
    const rir = it.rir ?? def.rir, reps = it.reps || def.reps, rest = restOf(it, program.def, fallback) * (ex.big ? 1 : ISO_REST), mid = (reps[0] + reps[1]) / 2, n = it.sets, list = side ? SIDE_OF.get(ex) : partsOf(ex), top = list.top;
    const first = effort(rir) * repStim(mid), tiring = restStim(rest), fit = fitOf(ex, fallback.gear), fine = fitStim(fit), worth = n * Math.min(1, first / .85); // worth: uyarı vermeyen setin iyi hareketle yapılmış olması da az sayılır
    q.n += n * times;
    if (!list.every(x => x[1] < top || keep.includes(x[0]))) { // yalnızca korumadaki kas için yapılan hareket kalite puanlarına da karışmaz
      q.w += n * times; q.rir += times * n * effortScore(rir) * (.3 + .7 * repStim(mid)); q.fit += times * worth * fitScore(fit);
      q.rep += times * worth * repScore(mid); q.rest += times * worth * restScore(rest);
    }
    const tire = ex.fat * failCost(rir) * repCost(mid);
    for (const [k, c] of list) { if (!c) continue; const m = mus[k], x = n * c;
      if (top === 1) m.real = true; // abductor, chop gibi bölgesel hareketler tek başına kası çalışmış saydırmaz
      if (c === 1) m.direct = (m.direct || 0) + n * times; // doğrudan set
      for (const d of s.days) { const day = m.days[d];
        day.sets += x; day.eff += x * first * fine * tiring; day.one += x * first * fine; day.fat += x * tire; day.base += x * ex.fat; }
      m.from[it.ex] = (m.from[it.ex] || 0) + x * times;
    }
  } }

  /* Kasın o günkü ilk tam seti dinç yapılır (yardımcı set yarım), kısa dinlenme sonrakileri düşürür. Dinç pay günün setlerine eşit dağıtılır: hareketlerin sırası ve setleri satırlara bölmek sonucu değiştirmez */
  for (const k of ids) for (const day of mus[k].days) if (day.sets) day.eff += (day.one - day.eff) * Math.min(1, 1 / day.sets);

  for (const k of ids) {
    const m = mus[k], least = k === 'fdelt' ? .5 : 1, on = []; if (m.real) for (let i = 0; i < L; i++) if (m.days[i].sets >= least) on.push(i);
    const setSum = SUM(on, m.days, 'sets');
    m.freq = on.length * week;
    m.weekly = 0; for (const d of m.days) m.weekly += d.sets;
    m.perSession = on.length ? setSum / on.length : 0;
    const cover = { size: 0 }, lit = Array(L).fill(false); for (const d of on) { lit[d] = lit[(d + 1) % L] = true; } for (const x of lit) if (x) cover.size++;
    m.cover = lit;
    /* tükenişten uzak set uyarı vermez: frekans, hacim ve eksik kas puanı da ona göre düşer */
    const long = on.length ? on.reduce((a, d) => a + longStim(load[d]), 0) / on.length : 1, real = on.length ? long * clamp(SUM(on, m.days, 'eff') / setSum / .85) : 0;
    const fresh1 = on.length ? long * clamp(SUM(on, m.days, 'one') / setSum / .85) : 0; // dinlenmeden bağımsız kalite: kısa dinlenmeyle yapılan ek set, o seti hiç yapmamaktan kötü olamaz
    m.quality = fresh1; m.freqScore = fresh1 * lerp(FREQ_P, m.freq) * (on.length ? .7 + .3 * cover.size / Math.min(L, 2 * on.length) : 0);
    const fat = SUM(on, m.days, 'fat') / Math.max(1e-9, setSum), near = Math.min(L, ...on.map((d, i) => on.length === 1 ? L : (on[(i + 1) % on.length] - d + L) % L));
    m.max = on.length ? Math.max(.5, Math.floor(Math.min(USEFUL, setsFor(near / def.recovery, MUSCLES[k].rec || 1) / fat) * 2 + .05) / 2) : 0; // en kısa arada toparlanabilecek set
    /* Antrenmanın sınırı kendinden sonraki araya göre; aynı antrenman 2 ve 3 günlük aralarla tekrarlanıyorsa kısa olan ara sayılır. 5-12 tekrar ve 1 tekrar kala ile toparlanabilecek set alınır, yorucu setler hacmi dolu göstermesin */
    const base = SUM(on, m.days, 'base') / Math.max(1e-9, setSum), half = x => Math.max(.5, Math.floor(x * 2 + .05) / 2);
    const limit = gap => { const can = setsFor(gap / def.recovery, MUSCLES[k].rec || 1); return Math.max(half(Math.min(USEFUL, can / fat)), half(Math.min(USEFUL, can / base))); };
    const needOf = d => needDays(m.days[d].fat, MUSCLES[k].rec || 1) * def.recovery;
    const total = on.reduce((a, d) => a + needOf(d), 0), pile = Math.max(1, total / L); // gereken dinlenme döngüye sığmıyorsa yorgunluk hiç sıfırlanmaz, birikir
    let vol = 0, w = 0, stim = 0, ready = 0, rest = 0, kept = 0, far = 0; m.tired = []; m.tight = 0; m.worn = false;
    on.forEach((d, i) => {
      const D = m.days[d], gap = on.length === 1 ? L : (on[(i + 1) % on.length] - d + L) % L;
      const need = needOf(d), strict = readiness(Math.max(need / gap, pile ** 1.35)), alone = gap < 2 && total <= L - 1 ? Math.max(strict, Math.min(1 - CLEARS * (1 - strict), readiness(need / 2))) : strict, rec = Math.max(WORN, alone);
      const junk = Math.min(1, USEFUL / D.sets);
      const dose = keep.includes(k) ? 1 : lerp([[0, 0], [nearOf(k), .95], [1, 1]], D.sets / limit(gap < 2 ? gap : Math.max(2, near))); // toparlanabildiğin sürece her ek set puan getirir, tatlı noktadan sonra getiri azalır
      const fresh = on.length > 1 && (d - on[(i + on.length - 1) % on.length] + L) % L < 2 ? OVERLAP : 1; // bir önceki antrenmanın etkisi sürüyor mu
      kept += fresh; vol += D.sets * rec * junk * dose * fresh; w += D.sets;
      stim += stimulus(D.eff) * rec * fresh; ready += rec * fresh / on.length;
      if (need > gap + .01) m.tight++; // sınırın biraz üstü; tahmin payı olduğu için ancak %10 aşınca uyarılır
      rest += alone / on.length;
      if (gap / need < .9) m.tired.push({ day: d, gap, need });
      if (need / gap >= 1.25) far++;
    });
    const aid = m.direct || k === 'fdelt' || keep.includes(k) ? 1 : INDIRECT;
    m.freqPlan = m.freqScore / long; m.freqScore *= on.length ? Math.max(WORN, ready) * aid : 0; // toparlanmadan yapılan antrenman tam frekans sayılmaz
    m.ready = on.length ? Math.max(WORN, ready) : 0; m.volScore = w ? aid * real * vol / w * (keep.includes(k) ? 1 : lerp([[.5, .45], [1, .6], [1.75, 1]], m.freq) * (k === 'fdelt' ? 1 : weekSets(m.weekly * week))) : 0; // bir antrenmanda en çok 6 set işe yarar: haftada 1 çalışan kasın toparlanma payının bir kısmı boş kalır
    m.net = on.length ? (stim - ATROPHY * (L - cover.size)) * week : 0;
    m.netScore = clamp(m.net / NET_TARGET) ** .7 * fresh1 * (on.length ? m.ready ** .5 : 1); // haftada 1'den 2'ye büyük, 2'den 3'e küçük fark
    m.have = m.freq ? aid * fresh1 * (m.net >= 1 ? 1 : .5) : clamp(m.weekly * week / 2) * .5;
    if (k === 'lats') { // kanat: frontal ve sagittal düzlemler farklı lifleri hedefler; tek düzlemde hafif kesinti
      m.planes = [...new Set(Object.keys(m.from).map(id => LAT_PLANE[id]).filter(Boolean))];
      if (m.freq && !keep.includes(k) && m.planes.length === 1) { m.freqScore *= .85; m.netScore *= .75; m.have *= .65; }
    }
    /* Ön bacakta rectus femoris press ve squat'ta çok az büyür, leg extension ister. Arka bacakta biceps femoris kısa başı kalçayı geçmez, leg curl ister */
    const need = PART_NEED[k]; m.gap = !!need && m.freq > 0 && !keep.includes(k) && !Object.keys(m.from).some(id => need.includes(id));
    if (m.gap) { m.freqScore *= .92; m.netScore *= .8; m.have *= .75; }
    if (keep.includes(k) && on.length) { // kaybı karşılayacak uyarı varsa korumadaki kas eksik sayılmaz
      const held = real / long * clamp(stim / Math.max(1e-9, ATROPHY * (L - cover.size)));
      m.held = held > .99; m.freqScore = Math.max(m.freqScore, held); m.netScore = Math.max(m.netScore, held); m.have = Math.max(m.have, held);
    }
    m.score = Math.round(100 * (20 * m.freqScore + 28 * m.volScore + 12 * m.netScore) / 60);
    /* Kasın durumu: üst üste günün kesintisi frekansta görünür, kası "yetersiz" yapmaz. Uzun antrenmanın kesintisi de setin kendi kusuru sayılmaz */
    const plain = on.length ? m.score / (kept / on.length) / long : 0, sound = fresh1 / long;
    m.worn = m.tired.length > 0 && sound > .6 && (rest < .8 || m.tired.length === on.length || far > on.length / 2); // uzun bir ara ortalamayı kurtarsa da antrenmanların çoğundan toparlanamayan kas iyi durumda değildir. sınırı biraz aşan değil, gerçekten toparlanamayan. Yalnızca toparlanmaya bakar: aynı setle daha seyrek çalışan kas hiçbir zaman daha yorgun görünmez. Setleri zaten etkisizse suç toparlanmada değil
    m.state = !m.freq ? 'none' : m.worn || m.perSession > 8 ? 'over' : plain >= (m.tight && sound > .6 ? 50 : 66) && (m.held || m.perSession >= .7 * nearOf(k) * m.max) ? 'good' : 'low';
    if (m.state === 'low' && m.net >= 1) m.have *= .65; // az çalışan kas kapsamı tam doldurmaz
  }

  if (side) { for (const k in mus) { mus[k].weekly *= week; for (const e in mus[k].from) mus[k].from[e] *= week; } return { mus }; }
  const keys = Object.keys(MUSCLES).filter(k => MUSCLES[k].w), scored = keys.filter(k => !keep.includes(k)), W = scored.reduce((a, k) => a + MUSCLES[k].w, 0);
  const avg = f => scored.reduce((a, k) => a + MUSCLES[k].w * mus[k][f], 0) / W;
  const have = avg('have'), breadth = Math.min(1, scored.reduce((a, k) => a + MUSCLES[k].w * (mus[k].freq ? .4 + .6 * clamp(mus[k].weekly * week / 4) : clamp(mus[k].weekly * week / 2) * .5), 0) / W / .95), n = q.w || 1; // kalite puanları ancak vücudun tamamı çalışıyorsa tam verilir
  const live = scored.filter(k => mus[k].freq), rested = live.length ? live.reduce((a, k) => a + MUSCLES[k].w * mus[k].ready, 0) / live.reduce((a, k) => a + MUSCLES[k].w, 0) : 1, hard = load.reduce((a, x) => a + x * (1 + longStim(x)) / 2, 0) / Math.max(1, load.reduce((a, x) => a + x, 0)), good = breadth * (.5 + .5 * rested) * hard; // toparlanılamayan setin iyi yapılmış olması az değerli
  const part = { freq: avg('freqScore'), vol: avg('volScore'), net: avg('netScore'), rir: q.rir / n * good, fit: q.fit / n * good,
    full: have * (.5 + .5 * rested), rep: (q.rep / n * .55 + q.rest / n * .45) * good };
  const cats = CATS.map(c => ({ ...c, part: part[c.id], own: ['rir', 'fit', 'rep'].includes(c.id) && good ? part[c.id] / good : part[c.id], pts: c.max * part[c.id] }));
  for (const k in mus) { mus[k].weekly *= week; for (const e in mus[k].from) mus[k].from[e] *= week; }
  const drag = [['some', breadth], ['rest', .5 + .5 * rested], ['long', hard]].sort((a, b) => a[1] - b[1])[0][0]; // kalite puanını en çok düşüren: az çalışan kaslar, toparlanma ya da uzun antrenman
  return { cycle: L, good, drag, total: q.n ? Math.round(cats.reduce((a, c) => a + c.pts, 0)) : 0, raw: cats.reduce((a, c) => a + c.pts, 0), cats, mus, keys, scored, def,
    sets: q.n, longest: Math.max(0, ...load), days: new Set(program.sessions.flatMap(s => s.days)).size };
}

function verdict(t, worn = 0) { // worn: toparlanamayan kas sayısı. Tek kas bile toparlanamıyorsa "optimal" denmez
  if (worn >= 8 && t >= 40) return $t`Kasların çoğu toparlanamıyor`;
  if (worn >= 3 && t >= 68) return $t`İyi, ama toparlanamayan kaslar var`;
  return t >= 92 && !worn ? $t`Optimal` : t >= 82 ? $t`Optimale yakın` : t >= 68 ? $t`İyi temel, düzeltilecek yeri var` : t >= 40 ? $t`Optimalden uzak` : $t`Baştan kurmaya değer`;
}

/* ---------- öneriler: her biri programa gerçekten uygulanıp yeniden puanlanır ---------- */
const clone = p => JSON.parse(JSON.stringify(p));
const eachItem = (p, f) => p.sessions.forEach(s => s.items.forEach(i => EX[i.ex] && f(i, s)));
const BEST = { chest: ['pecdeck', 'mpress'], uchest: ['incmpress', 'inccfly'], lats: ['mpulldown', 'csrown'], uback: ['kelso', 'csrow'], sdelt: ['mlateral'], rdelt: ['revpec'], biceps: ['escurl', 'ccurl'],
  triceps: ['pushdown', 'ohext'], quads: ['legext', 'legpress'], hams: ['slcurl', 'hipext'], glutes: ['hipthrust'], calves: ['scalf'], abs: ['crunch'], adds: ['adductor'], fdelt: ['mohp'] };
const isRow = id => /row/i.test(EX[id].name);
const isMain = (id, k) => !!EX[id] && aimsAt(EX[id], k);
/* none: korumaya alınıp hiç çalıştırılmayan kaslar. Başka seçenek varsa onları yardımcı olarak çalıştıran hareket de seçilmez */
const sparing = (list, none = []) => { const l = none.length ? list.filter(id => !none.some(k => EX[id].mus[k])) : list; return l.length ? l : list; };

const SMALL = ['fdelt', 'forearm', 'erector']; // yardımcı payı küçük, ayrı hareket istemez
const PAIR = { chest: 'uchest', uchest: 'chest' }; // göğsün iki başı: hiçbir hareket birini öbüründen tamamen ayıramaz, yarım pay izole sayılmayı bozmaz
const NO_LOAD = ['pushup', 'bwsquat', 'plank', 'invrow', 'situp', 'legraise', 'abwheel', 'copen', 'dpushup', 'bwtri', 'splank', 'vup', 'lylegraise', 'lsit', 'hobraise', 'obcrunch', 'pistol', 'wallsit', 'slidecurl', 'slabd', 'bandwalk', 'sladd', 'seatlift']; // yükü artırılamayan hareket 5-8 tekrara çekilemez
const canLoad = id => !EX[id].neutral && !NO_LOAD.includes(id); // kardiyo ve plank 5-8 tekrara çevrilmez
const moreTired = (a, b) => a.keys.some(x => a.mus[x].tired.length > b.mus[x].tired.length);
const suits = (s, k) => { if (s.mus) return s.mus.includes(k) || (k === 'fdelt' && s.mus.includes('sdelt')); const t = kindOf(s.name); return t ? PARTS[t].plan.includes(k === 'fdelt' ? 'sdelt' : k) : s.items.some(i => EX[i.ex]?.mus[k]); };
/* Antrenmanın girdiği en dolu günün seti. Aynı güne iki antrenman yazılmışsa (Üst + Alt) süreyi paylaşırlar */
const setsOf = s => { let n = 0; for (const i of s.items) n += i.sets; return n; };
const dayLoad = (p, s) => { let more = 0; if (p.sessions.length > 1) for (const d of s.days) { let n = 0; for (const x of p.sessions) if (x !== s && x.days.includes(d)) n += setsOf(x); if (n > more) more = n; } return setsOf(s) + more; };
/* Puana katkısı az diye kas yetersiz bırakılmasın: çalıştığı günlere, iyi duruma gelene kadar en çok 3 set eklenir.
   Gelemiyorsa (haftada 1 gün gibi) hiç eklenmez, orada çözüm set değil frekans */
function topUp(program, opts = {}, only) {
  let p = clone(program), r = analyze(p, opts); const done = [], cap = opts.cap || 24, gear = opts.gear || 'gym', picks = GEAR_PICKS[gear];
  const tired = moreTired;
  for (let turn = 0; turn < 2; turn++) for (const k of r.keys) { // ikinci tur: bir kasa eklenen set öbürünü de değiştirmiş olabilir
    if (!['low', 'none'].includes(r.mus[k].state) || r.mus[k].held || opts.skip?.includes(k) || opts.off?.includes(k) || (k === 'fdelt' && !opts.focus?.includes('fdelt') && r.mus[k].freq) || (only && !only.includes(k))) continue;
    const alone = POOL.filter(x => x.mus[k] === 1 && isolates(x.id, k) && x.fit >= 5 && canDo(x.id, gear)).sort((a, b) => b.fit - a.fit).map(x => x.id);
    for (const solo of [false, true]) { // önce eldeki hareketler; yardımcı kası yoruyorsa izole hareket
      const q = clone(p), list = sparing(solo ? alone : picks[k], opts.none); let ok = false;
      for (let n = 0; n < 3 && !ok; n++) { let put = 0;
        for (const s of q.sessions) if (s.days.length && dayLoad(q, s) < cap && suits(s, k)) {
          const had = s.items.filter(i => isMain(i.ex, k) && i.sets < 3 && (!solo || isolates(i.ex, k))).sort((a, b) => Object.keys(EX[a.ex].mus).length - Object.keys(EX[b.ex].mus).length || a.sets - b.sets)[0];
          const ex = had ? had.ex : list.find(id => !s.items.some(i => i.ex === id)); if (!ex) continue; put++;
          if (had) had.sets++; else s.items.push({ ex, raw: '', sets: 1, reps: [5, 8], rir: null, rest: null }); }
        const t = analyze(q, opts); if (!put || tired(t, r)) break;
        if (t.mus[k].state === 'good' && t.raw >= r.raw - .1) { p = q; r = t; ok = true; }
      }
      if (ok) { done.push(k); break; }
    } }
  return { program: p, done };
}
/* Ana ilke: sonraki antrenmana kadar toparlanabilecek sete yaklaş, aşma. Önce sınırından en uzak büyük kas, vakit kalırsa küçükler.
   Set önce programda olmayan ikinci bir harekete yazılır: farklı hareket kasın farklı bölgesini çalıştırabilir */
function nearUp(program, opts = {}) {
  let p = clone(program), r = analyze(p, opts); const done = [], stuck = new Set(), cap = opts.cap || 20, gear = opts.gear || 'gym', picks = opts.picks || GEAR_PICKS[gear], keep = opts.keep || [], focus = opts.focus || [];
  const want = nearOf, tight = (a, b) => a.keys.some(x => a.mus[x].tight > b.mus[x].tight);
  for (let n = 0; n < 80; n++) {
    const k = r.keys.filter(k => !stuck.has(k) && !keep.includes(k) && (k !== 'fdelt' || focus.includes('fdelt')) && r.mus[k].freq && r.mus[k].perSession < want(k) * r.mus[k].max - .01)
      .sort((a, b) => want(b) - want(a) || r.mus[a].perSession / r.mus[a].max - r.mus[b].perSession / r.mus[b].max)[0]; if (!k) break;
    const alone = POOL.filter(x => isolates(x.id, k) && x.fit >= 8 && canDo(x.id, gear)).sort((a, b) => b.fit - a.fit).map(x => x.id); let ok = false;
    for (const list of [sparing(picks[k], opts.none), alone]) { const q = clone(p); let put = 0;
      for (const s of q.sessions) if (s.days.length && suits(s, k) && dayLoad(q, s) < cap) {
        const fresh = picks[k].includes(list[0]) || !s.items.some(i => isolates(i.ex, k)) ? list.find(id => !s.items.some(i => i.ex === id)) : null;
        const had = s.items.filter(i => isMain(i.ex, k) && i.sets < 3 && (list !== alone || isolates(i.ex, k))).sort((a, b) => a.sets - b.sets)[0]; if (!fresh && !had) continue; put++;
        if (fresh && s.items.filter(i => isMain(i.ex, k)).length < 3) { const at = s.items.findLastIndex(i => isMain(i.ex, k)); s.items.splice(at < 0 ? s.items.length : at + 1, 0, { ex: fresh, raw: '', sets: 1, reps: [5, 8], rir: null, rest: null }); } else if (had) had.sets++; else put--; }
      const t = analyze(q, opts); if (put && t.raw >= r.raw - .3 && !tight(t, r) && !moreTired(t, r)) { p = q; r = t; ok = true; if (!done.includes(k)) done.push(k); break; } }
    if (!ok) stuck.add(k);
  }
  return { program: p, done };
}
/* Süre dolduğu için yetersiz kalan kasa yer açar: set eklenir, taşan antrenmandan en az kaybettiren set çıkar. İyi durumdaki hiçbir kas bozulmaz */
function swapIn(program, opts = {}) {
  let p = clone(program), r = analyze(p, opts); const cap = opts.cap || 20;
  const worse = (t, r, k) => t.keys.some(x => x !== k && ((r.mus[x].state === 'good' && t.mus[x].state !== 'good') || (r.mus[x].freq && !t.mus[x].freq)));
  const only = (s, it) => r.keys.some(x => isMain(it.ex, x) && !s.items.some(i => i !== it && isMain(i.ex, x) && (isolates(i.ex, x) || !isolates(it.ex, x)))); // kasın doğrudan çalıştıran son hareketi çıkmaz
  for (const k of r.keys.filter(k => r.mus[k].state === 'low' && !r.mus[k].held)) {
    let q = topUp(p, { ...opts, cap: cap + 2 }, [k]).program, ok = true;
    for (const s of q.sessions) while (ok && dayLoad(q, s) > cap) { let best = null;
      s.items.forEach((it, i) => { if (isMain(it.ex, k) || (it.sets <= 1 && only(s, it))) return; const old = s.items; s.items = old.map(x => ({ ...x })); if (it.sets > 1) s.items[i].sets--; else s.items.splice(i, 1);
        const t = analyze(q, opts); if (!worse(t, r, k) && (!best || t.raw > best.raw)) best = { raw: t.raw, items: s.items }; s.items = old; });
      if (best) s.items = best.items; else ok = false; }
    const t = ok && analyze(q, opts); if (t && t.mus[k].state === 'good' && t.raw >= r.raw - .5) { p = q; r = t; }
  }
  return p;
}
/* Son rötuş: bir seti başka bir kasa taşımak programı iyileştiriyorsa taşır. Setler tek tek eklendiği için ilk dağılım en iyisi olmayabilir */
function polish(program, opts = {}) {
  let p = clone(program); const from0 = opts.picks || GEAR_PICKS[opts.gear || 'gym'], picks = Object.fromEntries(Object.entries(from0).map(([k, l]) => [k, sparing(l, opts.none)])), keep = opts.keep || [], focus = opts.focus || [];
  const value = r => r.raw - 2 * r.keys.filter(k => r.mus[k].tired.length).length - r.keys.filter(k => r.mus[k].tight).length - 1.5 * r.keys.filter(k => r.mus[k].state === 'low' && r.mus[k].freq >= 1.9).length - 3 * r.keys.filter(k => !r.mus[k].freq).length; // hiç çalışmamak, az çalışmaktan kötü
  let now = value(analyze(p, opts));
  for (let n = 0; n < 12; n++) { let best = null;
    p.sessions.forEach((s, si) => { if (!s.days.length) return; s.items.forEach((it, i) => { if (!EX[it.ex]) return;
      const from = Object.keys(MUSCLES).filter(k => isMain(it.ex, k)); if (from.some(k => focus.includes(k) || keep.includes(k))) return;
      if (it.sets <= 1 && from.some(k => !s.items.some(x => x !== it && isMain(x.ex, k)))) return; // kasın o günkü son hareketi kalır
      const base = s.items.map(x => ({ ...x })); if (base[i].sets > 1) base[i].sets--; else base.splice(i, 1);
      for (const k of Object.keys(BEST)) { if (from.includes(k) || keep.includes(k) || (k === 'fdelt' && !focus.includes('fdelt')) || !suits(s, k) || !picks[k]) continue;
        const at = id => base.find(x => x.ex === id), id = [...picks[k]].sort((a, b) => (at(a)?.sets || 0) - (at(b)?.sets || 0))[0], had = at(id); if (had && had.sets >= 3) continue;
        const items = had ? base.map(x => x === had ? { ...x, sets: x.sets + 1 } : x) : [...base, { ex: id, raw: '', sets: 1, reps: [5, 8], rir: null, rest: null }];
        const old = s.items; s.items = items; const v = value(analyze(p, opts)); s.items = old;
        if (v > now + .1 && (!best || v > best.v)) best = { v, si, items }; } }); });
    if (!best) break; p.sessions[best.si].items = best.items; now = best.v;
  }
  return p;
}
/* En iyileme: tek tek set ekleme, çıkarma, hareket değiştirme ve başka kasa taşıma denenir, hiçbiri programı iyileştirmeyene kadar sürer.
   Kurallar: antrenman yalnızca kendi kaslarını çalıştırır, kas başına en çok 3 hareket, yalnızca iyi hareketler, süre aşılmaz, toparlanamayan kas oluşmaz */
const MAX_EX = 3;
function choices(s, k, opts = {}) { // bu antrenmanda bu kas için yapılabilecek iyi hareketler, önce kişinin ve uygulamanın seçtikleri
  const gear = opts.gear || 'gym', mine = (opts.picks || GEAR_PICKS[gear])[k] || [], fits = id => Object.keys(EX[id].mus).every(m => !isMain(id, m) || m === 'erector' || suits(s, m));
  return sparing([...new Set([...mine.filter(fits), ...POOL.filter(x => isMain(x.id, k) && !x.neutral && x.fit >= 8.5 && x.fat <= 1.25 && canDo(x.id, gear) && fits(x.id)).sort((a, b) => fitOf(b, gear) - fitOf(a, gear)).map(x => x.id)])], opts.none);
}
/* Tek hareket, ya da bacakta yalnızca bileşik hareket: leg press ön bacağın kalçadan geçen başını, RDL arka bacağın kısa başını az çalıştırır */
const oneSided = (k, used, mine = []) => mine.length > 1 && (used.length < 2 || (['quads', 'hams'].includes(k) && mine.some(id => isolates(id, k)) && !used.some(id => isolates(id, k))));
const worthOf = (p, opts = {}) => { const r = analyze(p, opts), picks = opts.picks || GEAR_PICKS[opts.gear || 'gym'], n = r.keys.filter(k => !(opts.keep || []).includes(k)), all = p.sessions.flatMap(s => s.items), liked = new Set(Object.values(picks).flat());
  return r.raw - 3 * n.filter(k => r.mus[k].tired.length).length - n.filter(k => r.mus[k].tight).reduce((a, k) => a + (r.mus[k].tired.length ? 2.5 : 5), 0) - n.filter(k => r.mus[k].state === 'low').reduce((a, k) => a + (MUSCLES[k].w === 1 ? 4.5 : 1.5), 0) - 12 * n.filter(k => !r.mus[k].freq).length - 5 * n.filter(k => r.mus[k].freq && !r.mus[k].direct && (k !== 'fdelt' || (opts.focus || []).includes('fdelt'))).length
    - .7 * n.filter(k => { const m = r.mus[k], times = m.freq * r.cycle / 7; return m.direct && k !== 'fdelt' && m.max >= (MUSCLES[k].w === 1 ? 2 : 3) && m.direct < 2 * times - .01; }).length // yer varken büyük kası 1 doğrudan setle geçiştirme
    - (up => up.length && up.every(i => isRow(i.ex)) ? 1.5 * p.sessions.filter(s => s.items.some(i => isMain(i.ex, 'lats')) && (opts.gear !== 'home' || s.items.some(i => isMain(i.ex, 'uback') && isRow(i.ex)))).length : 0)(all.filter(i => isMain(i.ex, 'lats'))) // kanat bütün programda yalnızca row ile çalışmasın, pulldown gibi bir hareketi de olsun (evde yok). A / B'de bir gün row, bir gün pulldown olabilir
    - (n.includes('lats') && r.mus.lats.planes.length === 1 && r.mus.lats.max >= 2 ? (p.sessions.every(s => !suits(s, 'lats') || suits(s, 'biceps')) ? 3.5 : .8) : 0) // kanat hem frontal hem sagittal çalışsın. Kol ayrı gündeyse (Arnold split) pulldown ile row birlikte bisepsi yorar, orada tek düzlem daha az eksi yazar
    - .8 * n.filter(k => MUSCLES[k].w === 1 && k !== 'sdelt' && r.mus[k].direct >= 2 * r.mus[k].freq * r.cycle / 7 - .01 && oneSided(k, [...new Set(all.map(i => i.ex).filter(id => isMain(id, k)))], picks[k])).length // büyük kasa iki set yazılıyorsa ikisi aynı hareket olmasın
    - (opts.ab ? 9 * n.reduce((a, k) => a + (MUSCLES[k].w >= .8 ? p.sessions.filter(s => suits(s, k) && !s.items.some(i => isMain(i.ex, k))).length : 0), 0) : 0) // A / B'de yalnızca küçük kaslar dönüşümlü çalışır, kol ve büyük kaslar her gün kendi hareketini alır
    - 2 * n.filter(k => MUSCLES[k].w === 1 && r.mus[k].freq >= 2.9 && r.mus[k].weekly < 5 - .01).length // büyük kasa haftada en az 5 set
    - .04 * r.sets * 7 / r.cycle - .08 * all.length - .1 * all.filter(i => !liked.has(i.ex)).length; }; // aynı puanı daha az set, daha az ve daha bildik hareketle veren program öne geçer
function climb(program, opts = {}, seen = new Map()) { // seen: daha önce puanlanmış programlar
  const p = clone(program), keep = opts.keep || [], focus = opts.focus || [], cap = opts.cap || 20, fixed = [...keep, ...focus], targets = Object.keys(BEST).filter(k => !keep.includes(k) && (k !== 'fdelt' || focus.includes('fdelt')));
  const mains = id => Object.keys(MUSCLES).filter(k => isMain(id, k)), locked = it => !EX[it.ex] || mains(it.ex).some(k => fixed.includes(k));
  const top = p.sessions.map(s => Math.max(cap, dayLoad(p, s))), lists = new Map(), pickOf = (s, k) => { const key = s.name + k; if (!lists.has(key)) lists.set(key, choices(s, k, opts)); return lists.get(key); };
  const rate = () => { const key = p.sessions.map(s => s.items.map(i => i.ex + i.sets).sort().join()).join('|'); let v = seen.get(key); if (v === undefined) seen.set(key, v = worthOf(p, opts)); return v; }; let now = rate(), full = null;
  const atTop = k => { if (!full) { const r = analyze(p, opts); full = new Set(r.keys.filter(x => r.mus[x].freq && (r.mus[x].direct || x === 'fdelt') && r.mus[x].perSession >= r.mus[x].max)); } return full.has(k); }; // sınırına gelmiş kasa set eklemek denenmez
  const plus = (items, s, k, id) => { const had = items.find(x => x.ex === id), list = pickOf(s, k); // tek iyi hareketi olan kasta (baldır, karın) o hareketten 4 sete kadar
    if (had) return had.sets >= (list.length > 1 ? 3 : 4) ? null : items.map(x => x === had ? { ...x, sets: x.sets + 1 } : x);
    return items.filter(x => isMain(x.ex, k)).length >= MAX_EX ? null : [...items, { ex: id, raw: '', sets: 1, reps: [5, 8], rir: null, rest: null }]; };
  const minus = (items, i) => items[i].sets > 1 ? items.map((x, j) => j === i ? { ...x, sets: x.sets - 1 } : x) : items.filter((_, j) => j !== i);
  for (let turn = 0, better = true; better && turn < 8; turn++) { better = false;
    p.sessions.forEach((s, si) => { if (!s.days.length) return; const can = targets.filter(k => suits(s, k)).flatMap(k => pickOf(s, k).slice(0, 4).map(id => [k, id]));
      const test = items => { if (!items || !items.length) return false; const old = s.items; s.items = items; const v = dayLoad(p, s) > top[si] ? -Infinity : rate(); if (v > now + .02) { now = v; full = null; return better = true; } s.items = old; return false; };
      const many = (items, n, k, id) => { for (; n > 0 && items; n--) items = plus(items, s, k, id); return items; };
      const refill = (items, from, to) => Object.keys(EX[from].mus).some(m => EX[from].mus[m] > (EX[to].mus[m] || 0) && can.some(([k, id]) => k === m && test(plus(items, s, k, id)))); // değişen hareketin yardımcı payı kaybolduysa aynı adımda tamamlanır
      for (const [k, id] of can) { while (!atTop(k) && test(plus(s.items, s, k, id))); for (const n of [2, 3]) if (!atTop(k)) test(many(s.items, n, k, id)); }
      for (let i = s.items.length - 1; i >= 0; i--) { if (locked(s.items[i])) continue; if (test(minus(s.items, i))) continue;
        for (const [k, id] of can) { const it = s.items[i]; if (!it || locked(it) || it.ex === id) continue;
          if (isMain(it.ex, k) && !s.items.some(x => x.ex === id) && (test(s.items.map((x, j) => j === i ? { ...x, ex: id } : x)) || refill(s.items.map((x, j) => j === i ? { ...x, ex: id } : x), it.ex, id))) continue; // aynı setle başka hareket
          if (atTop(k) && !isMain(it.ex, k)) continue;
          if (test(plus(minus(s.items, i), s, k, id))) { if (!s.items[i]) break; continue; }
          if (it.sets > 1 && test(many(s.items.filter((_, j) => j !== i), it.sets, k, id))) break; } } // hareketi bütün setleriyle taşı
    }); }
  return p;
}
/* Antrenman doluysa ya da geride kalan kas varsa iki yerden başlanır: eldeki program ve izole hareketleri bileşiklere çevrilmiş hâli. İkisi de tırmandırılır, iyisi kalır */
function refine(program, opts = {}) {
  const seen = new Map(), a = climb(program, opts, seen), cap = opts.cap || 20, fixed = [...(opts.keep || []), ...(opts.focus || [])];
  const behind = p => { const r = analyze(p, opts); return r.keys.some(k => !fixed.includes(k) && ((r.mus[k].freq >= 1.9 && (r.mus[k].state !== 'good' || r.mus[k].tired.length)) || (k !== 'fdelt' && r.mus[k].freq && !r.mus[k].direct))); };
  const onePlane = p => { const l = analyze(p, opts).mus.lats; return l.planes?.length === 1 && l.max >= 2 && !fixed.includes('lats'); };
  if (!a.sessions.some(s => dayLoad(a, s) >= cap) && !behind(a) && !onePlane(a)) return a;
  const b = clone(a); for (const s of b.sessions) for (const k of opts.focus?.includes('fdelt') ? ['chest', 'uchest', 'lats', 'quads', 'fdelt'] : ['chest', 'uchest', 'lats', 'quads']) { if (!suits(s, k) || fixed.includes(k)) continue;
    const big = choices(s, k, opts).find(id => Object.values(EX[id].mus).filter(Boolean).length > 1 && (k !== 'lats' || !isRow(id))), own = s.items.filter(i => isMain(i.ex, k)), n = Math.min(3, own.reduce((x, i) => x + i.sets, 0)); if (!big || !n) continue;
    const at = s.items.indexOf(own[0]); s.items = s.items.filter(i => !own.includes(i)); const had = s.items.find(i => i.ex === big); if (!had) s.items.splice(at, 0, { ex: big, raw: '', sets: n, reps: [5, 8], rir: null, rest: null }); }
  const c = climb(b, opts, seen); let best = worthOf(c, opts) > worthOf(a, opts) + .1 ? c : a;
  /* Hâlâ geride kalan kas varsa üçüncü başlangıç: sırt ve göğüs hareketleri izole olur, kol ertesi gün dinç çalışabilir (Arnold split, Torso / Limbs) */
  const free = (id, k) => isolates(id, k) || (k === 'lats' && isMain(id, k) && !EX[id].mus.biceps && !EX[id].mus.uback); // kanatta oturarak pullover: bisepsi ertesi güne dinç bırakır
  if (behind(best)) { const d = clone(best); for (const s of d.sessions) for (const k of ['chest', 'uchest', 'lats', 'uback']) { if (!suits(s, k) || fixed.includes(k)) continue;
    const alone = choices(s, k, opts).filter(id => free(id, k)); if (!alone.length) continue; // izolesi yoksa eldeki hareket silinmesin
    const own = s.items.filter(i => isMain(i.ex, k) && !free(i.ex, k)); let n = own.reduce((x, i) => x + i.sets, 0); s.items = s.items.filter(i => !own.includes(i));
    for (const id of alone) { const had = s.items.find(i => i.ex === id), add = Math.min(n, 3 - (had?.sets || 0)); if (add <= 0) continue; n -= add; if (had) had.sets += add; else s.items.push({ ex: id, raw: '', sets: add, reps: [5, 8], rir: null, rest: null }); } }
  for (const s of d.sessions) for (const [k, far] of [['biceps', 'lats'], ['triceps', 'chest']]) { if (!suits(s, k) || suits(s, far) || fixed.includes(k)) continue; // kolun kendi günü: doğrudan 3 sete kadar
    const own = s.items.filter(i => isMain(i.ex, k)), light = i => Math.max(...Object.keys(MUSCLES).filter(m => isMain(i.ex, m)).map(m => MUSCLES[m].w)), left = () => cap - dayLoad(d, s);
    while (!own.length && left() < 2) { const big = s.items.filter(i => i.sets > 2 && EX[i.ex] && !fixed.some(m => isMain(i.ex, m))).sort((a, b) => light(a) - light(b))[0]; if (!big) break; big.sets--; } // gün doluysa en az önemli 3 setlik hareket birer set verir
    const room = left(), add = Math.min(room, 3 - own.reduce((x, i) => x + i.sets, 0)), id = own[0]?.ex || choices(s, k, opts)[0]; if (add <= 0 || !id) continue;
    if (own[0]) own[0].sets += add; else s.items.push({ ex: id, raw: '', sets: add, reps: [5, 8], rir: null, rest: null }); }
  if (d.sessions.every(s => s.items.length)) { const e = climb(d, opts, seen); if (worthOf(e, opts) > worthOf(best, opts) + .1) best = e; } }
  /* Kanat tek düzlemde kaldıysa dördüncü başlangıç: öbür düzlemden bir hareket girer, row'un bir seti ona ve üst sırt hareketine bölünür. Tek tek set değiştirerek buraya ulaşılamıyor */
  if (onePlane(best)) { const gone = analyze(best, opts).mus.lats, f = clone(best); let put = 0;
    for (const s of f.sessions) { if (!suits(s, 'lats')) continue; const id = choices(s, 'lats', opts).find(x => LAT_PLANE[x] && LAT_PLANE[x] !== gone.planes[0]); if (!id) continue; put++;
      const one = ex => s.items.push({ ex, raw: '', sets: 1, reps: [5, 8], rir: null, rest: null }), row = s.items.find(i => isMain(i.ex, 'uback') && isRow(i.ex) && i.sets > 1), up = row && choices(s, 'uback', opts).find(x => isolates(x, 'uback') && !s.items.some(i => i.ex === x));
      one(id); if (up) { row.sets--; one(up); }
      while (dayLoad(f, s) > cap) { const big = s.items.filter(i => i.sets > 1 && !Object.keys(MUSCLES).some(k => isMain(i.ex, k) && fixed.includes(k))).sort((a, b) => Math.min(...Object.keys(MUSCLES).filter(k => isMain(a.ex, k)).map(k => MUSCLES[k].w)) - Math.min(...Object.keys(MUSCLES).filter(k => isMain(b.ex, k)).map(k => MUSCLES[k].w)))[0]; if (!big) break; big.sets--; } }
    if (put && f.sessions.every(s => dayLoad(f, s) <= Math.max(cap, ...best.sessions.map(x => dayLoad(best, x))))) { const g = climb(f, opts, seen); if (worthOf(g, opts) > worthOf(best, opts) + .1) best = g; } }
  return best;
}
/* Korumadaki kasa, korunmaya yeten en az set (haftada en az 3) */
function trimKept(program, opts = {}) {
  let p = clone(program), r = analyze(p, opts);
  for (const k of opts.keep || []) for (let go = r.mus[k].held; go;) { go = false;
    for (let si = 0; si < p.sessions.length && !go; si++) for (let i = p.sessions[si].items.length - 1; i >= 0 && !go; i--) { if (!isMain(p.sessions[si].items[i].ex, k)) continue;
      const q = clone(p), t = q.sessions[si].items; if (t[i].sets > 1) t[i].sets--; else t.splice(i, 1); if (!t.length) continue; const x = analyze(q, opts);
      if (x.mus[k].held && x.mus[k].weekly >= 3 && x.keys.every(m => m === k || m === 'fdelt' || x.mus[m].state === r.mus[m].state)) { p = q; r = x; go = true; } } }
  return p;
}

/* Toparlanamayan kas kalmasın: ya bir set azalır ya da o kası yardımcı olarak yoran hareket izole karşılığına döner.
   Her adımda fazlalığı azaltan seçeneklerden puanı en yüksek olanı seçilir, hiçbir kas programdan düşmez */
function easeOff(program, opts = {}) {
  let p = clone(program), r = analyze(p, opts); const gear = opts.gear || 'gym';
  const extra = r => r.keys.reduce((a, k) => a + r.mus[k].tired.reduce((b, t) => b + t.need / t.gap - .9, 0), 0);
  for (let left = extra(r), n = 0; left > 0 && n < 60; n++) {
    const tired = r.keys.filter(k => r.mus[k].tired.length); let best = null;
    p.sessions.forEach((s, si) => s.items.forEach((it, i) => { if (!EX[it.ex] || !tired.some(k => EX[it.ex].mus[k])) return;
      const main = r.keys.find(k => isMain(it.ex, k)), solo = main && !isolates(it.ex, main) && POOL.filter(x => isolates(x.id, main) && x.fit >= 7 && canDo(x.id, gear)).sort((a, b) => b.fit - a.fit)[0]?.id;
      const ways = [q => { const t = q.sessions[si].items; if (t[i].sets > 1) t[i].sets--; else t.splice(i, 1); }];
      if (solo) ways.push(q => { const t = q.sessions[si].items, had = t.find(x => x.ex === solo); if (had) { had.sets = Math.max(had.sets, Math.min(3, had.sets + t[i].sets)); t.splice(i, 1); } else t[i].ex = solo; });
      for (const way of ways) { const q = clone(p); way(q); if (!q.sessions[si].items.length) continue; const t = analyze(q, opts), x = extra(t);
        if (x < left - .01 && !t.keys.some(k => k !== 'fdelt' && r.mus[k].freq && !t.mus[k].freq) && (!best || t.raw > best.t.raw)) best = { q, t, x }; } }));
    if (!best) break; p = best.q; r = best.t; left = best.x;
  }
  return p;
}

/* Aynı antrenman üst üste günlere konmuşsa aradaki günleri boşaltır. Değişen bir şey yoksa null */
function spread(program) {
  const p = clone(program), L = p.cycle || 7; let cut = 0;
  const gap = (a, b) => { const x = (a - b + L) % L; return Math.min(x, L - x); }, tight = s => s.days.some((d, i) => s.days.some((x, j) => j !== i && gap(d, x) === 1));
  if (L <= 7) for (const s of p.sessions.filter(tight)) { // önce gün sayısını koruyarak aç: Pt Sa Ça -> Pt Ça Cu
    const busy = new Set(p.sessions.filter(x => x !== s).flatMap(x => x.days)), free = Array.from({ length: L }, (_, i) => i).filter(d => !busy.has(d));
    const sets = n => { const out = [], go = (a, i) => { if (a.length === n) return out.push(a); for (; i < free.length; i++) if (a.every(x => gap(x, free[i]) > 1)) go([...a, free[i]], i + 1); }; go([], 0); return out; };
    for (let n = s.days.length; n > 0; n--) { const all = sets(n); if (!all.length) continue; if (n < 2) break; const old = s.days, keepDays = a => a.filter(d => old.includes(d)).length;
      s.days = all.sort((a, b) => Math.min(...b.map((d, i) => (b[(i + 1) % n] - d + L) % L)) - Math.min(...a.map((d, i) => (a[(i + 1) % n] - d + L) % L)) || keepDays(b) - keepDays(a))[0]; cut++; break; } }
  for (const s of p.sessions) { const left = []; for (const d of s.days) if (left.some(x => (d - x + L) % L === 1 || (x - d + L) % L === 1)) cut++; else left.push(d); s.days = left; }
  return cut ? p : null;
}
/* Programı bozmadan adım adım düzeltir: eksik kaslar, setler, toparlanma, son rötuş */
function tune(program, opts = {}) {
  const big = Math.max(0, ...program.sessions.map(s => dayLoad(program, s))), all = { ...opts, skip: opts.keep, cap: TIME_SETS[opts.time] || (big > 20 ? 24 : 20) };
  const p = clone(program); p.def = { ...p.def, rir: 1, rest: 180 }; eachItem(p, i => { if (canLoad(i.ex)) i.reps = [5, 8]; i.rir = i.rest = null; });
  return polish(easeOff(nearUp(topUp(easeOff(p, all), all).program, all).program, all), all);
}
/* Daha iyi karşılığı, kişinin çalıştığı yerde yapılabiliyorsa */
function betterOf(id, gear = 'gym') {
  const alt = EX[id]?.alt; if (!alt || canDo(alt, gear)) return alt || null;
  const k = MUSCLE_IDS.find(m => isMain(id, m)); return (GEAR_PICKS[gear][k] || []).find(x => x !== id && fitOf(EX[x], gear) >= fitOf(EX[id], gear) + 1) || null;
}
/* Hareketi değiştirir; yenisi o antrenmanda zaten varsa setler birleşir. only: yalnızca bu antrenmanda */
const replaceEx = (p, id, alt, only = null) => { for (const s of p.sessions) if (!only || s === only) s.items = s.items.filter(i => { if (i.ex !== id) return true; const had = s.items.find(x => x !== i && x.ex === alt); if (had) { had.sets = Math.max(had.sets, Math.min(3, had.sets + i.sets)); return false; } i.ex = alt; return true; }); return p; };
/* Programda gerçekten daha iyi seçeneği olan hareketler. Seçenek yalnızca eldeki alete göre bulunduysa ve yerine konunca toparlanamayan kas artıyorsa (evde fly yerine bench, triceps dolu), puan düşüyorsa ya da zaten programdaysa (evde iki ayrı row) zayıf denmez */
function weakOf(program, opts = {}) {
  const gear = opts.gear || 'gym', ids = new Set(), used = new Set(); eachItem(program, i => { used.add(i.ex); if (betterOf(i.ex, gear)) ids.add(i.ex); });
  const over = p => { const r = analyze(p, opts); return [r.keys.filter(k => r.mus[k].tight || r.mus[k].tired.length).length, r.raw]; }; let now = null;
  return [...ids].filter(id => { const alt = betterOf(id, gear); if (alt === EX[id].alt) return true; if (used.has(alt)) return false; now ??= over(program); const then = over(replaceEx(clone(program), id, alt)); return then[0] <= now[0] && then[1] >= now[1]; });
}
function suggest(program, fallback) {
  const base = analyze(program, fallback); fallback = { ...fallback, none: [...(fallback?.keep || []).filter(k => !base.mus[k].freq), ...(fallback?.off || [])] }; // off: çalışmak istemediği kaslar, hiç hareket almaz
  const out = [], gear = fallback?.gear || 'gym', picks = gear === 'gym' ? BEST : GEAR_PICKS[gear]; // salonda izole hareket: eklenen set başka kası (korumadakini de) çalıştırmasın
  const add = (title, why, fn, min = .75) => {
    const p = clone(program); const q = fn(p) || p, r = analyze(q, fallback), gain = r.raw - base.raw;
    if (gain >= min && r.total >= base.total && serialize(q) !== serialize(program)) out.push({ title, why, program: q, gain: r.total - base.total, to: r.total, raw: r.raw });
  };
  const M = k => MUSCLES[k].name.toLocaleLowerCase(LOC);
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + $t` ve ` + a[a.length - 1];

  const sys = systemOf(program), best = bestOfSystem(program, fallback);
  if (best) add(sys ? $t`${sys.name} programını en iyi hâline getir` : $t`Günlerini bozmadan programını en iyi hâline getir`, $t`Günlerin ve antrenmanların aynı kalır. İyi hareketlerini korudum, eksik kasları ekledim, setleri toparlanabileceğin kadar yazdım.`, () => best);
  if (out.length) { out[0].keeps = true; if (partial(program) && !fallback?.keep?.length) out[0].why = $t`Programın vücudunun çoğunu çalıştırmıyor. Antrenman günlerin aynı kalır, kalan kasları da o günlere yaydım.`; }

  const thin = spread(program); // aynı antrenman üst üste günlerde: set azaltmaktan önce araya gün koymak gerekir
  if (thin) { const r = analyze(thin, fallback); if (r.total > base.total) { out.unshift({ title: $t`Araya bir gün koy`, why: $t`Aynı kasları üst üste günlerde çalıştırıyorsun. Ertesi gün çoğu kas toparlanmamış, önceki antrenmanın etkisi de geçmemiş olur. Bu yüzden ikinci antrenmanın bir kısmı boşa gider.`, program: thin, gain: r.total - base.total, to: r.total, first: true }); } }

  const often = base.scored.filter(k => base.mus[k].freq), rare = !thin && (program.cycle || 7) === 7 && !partial(program) && often.filter(k => base.mus[k].freq < 1.6).length > often.length / 2; // kasların çoğu haftada 1 kez çalışıyor: asıl kayıp bölünmede
  if ((thin && program.cycle !== 2) || rare) { // günlerini değiştirmek istemeyene: aynı günlerde daha iyi bir bölünme
    const days = [...new Set(program.sessions.flatMap(s => s.days))].sort((a, b) => a - b), big = program.sessions.some(s => dayLoad(program, s) > 20);
    const split = buildPlan({ ...fallback, quick: rare, time: fallback?.time || (big ? 90 : 75), cycle: program.cycle || 7, days, own: [...new Set(program.sessions.flatMap(s => s.items.map(i => i.ex)))].filter(id => EX[id]) }), r = analyze(split, fallback);
    if ((rare || split.sessions.length > 1) && r.total >= Math.max(base.total, best ? analyze(best, fallback).total : 0) + 5) out.push({ title: rare ? $t`Aynı günlerde ${list(split.sessions.map(s => s.name))} yap` : $t`Günlerini koru, antrenmanı böl: ${list(split.sessions.map(s => s.name))}`, why: rare ? $t`Şimdi çoğu kas haftada bir kez çalışıyor. Antrenman günlerin aynı kalır ama her kas haftada daha sık çalışır.` : $t`Aynı günlerde gelirsin ama üst üste gelen günlerde farklı kaslar çalışır, hepsi toparlanır.`, program: split, gain: r.total - base.total, to: r.total, raw: r.raw, split: true });
  }

  const heavy = base.scored.filter(k => base.mus[k].tired.length || base.mus[k].perSession > 6), was = out.length;
  if (heavy.length) add($t`Seans başına seti azalt`, $t`Bir sonraki antrenmana toparlanamayan ya da seansta 6 seti aşan kaslar: ${heavy.map(M).join(', ')}. Gerekirse kolu da yoran hareketi izole karşılığıyla değiştirdim.`, p => {
    const stuck = new Set();
    for (let n = 0; n < 90; n++) {
      const r = analyze(p, fallback), k = heavy.find(k => !stuck.has(k) && ( r.mus[k].tired.length || r.mus[k].perSession > 6)); if (!k) break;
      let big = null;
      p.sessions.forEach(s => s.items.forEach(i => { if (isMain(i.ex, k) && i.sets > 1 && (!big || i.sets > big.sets || (i.sets === big.sets && EX[i.ex].fit < EX[big.ex].fit))) big = i; }));
      if (!big) {
        let drop = null;
        p.sessions.forEach(s => s.items.forEach(i => { if (isMain(i.ex, k) && (!drop || EX[i.ex].fit < EX[drop.i.ex].fit)) drop = { s, i }; }));
        if (!drop || p.sessions.reduce((a, s) => a + s.items.filter(i => isMain(i.ex, k)).length, 0) < 2) { stuck.add(k); continue; }
        drop.s.items.splice(drop.s.items.indexOf(drop.i), 1);
      } else big.sets = Math.max(1, Math.ceil(big.sets) - 1);
    }
    return [easeOff(p, fallback), easeOff(clone(program), fallback)].sort((a, b) => analyze(b, fallback).raw - analyze(a, fallback).raw)[0];
  }, heavy.filter(k => base.mus[k].state === 'over').length >= 3 ? .1 : .75);
  if (out.length > was && program.sessions.every(s => s.items.every(i => i.sets <= 1))) { // zaten 1 set: hangi hareketin gittiği açıkça yazılır
    const has = p => new Set(p.sessions.flatMap(s => s.items.map(i => i.ex))), before = has(program), after = has(out[was].program), gone = [...before].filter(id => EX[id] && !after.has(id)).map(id => EX[id].name), fresh = [...after].filter(id => EX[id] && !before.has(id)).map(id => EX[id].name);
    Object.assign(out[was], { title: gone.length && fresh.length ? $t`${list(gone)} yerine ${list(fresh)} yap` : gone.length ? $t`${list(gone)} hareketini çıkar` : $t`Aynı kası yoran hareketleri azalt`, why: $t`Sonraki antrenmana toparlanamayan kaslar: ${heavy.map(M).join(', ')}. Zaten 1 set yapıyorsun, o yüzden bu kasları yardımcı olarak da yoran hareketi değiştirdim.` }); }
  if (out.length > was && out[was].gain < 3 && !base.scored.some(k => base.mus[k].state === 'over' || base.mus[k].tired.some(t => t.need / t.gap > 1.25))) out.pop(); // sınırı biraz aşmak uyarı değil, bir iki puan için set azalttırılmaz

  const FIRST = ['quads', 'lats', 'hams', 'chest', 'uback', 'glutes', 'sdelt', 'uchest', 'triceps', 'biceps', 'rdelt', 'calves', 'abs', 'adds', 'fdelt']; // yer azsa önce büyük gruplar
  const miss = base.scored.filter(k => !base.mus[k].freq && BEST[k]).sort((a, b) => FIRST.indexOf(a) - FIRST.indexOf(b));
  const had = out.length; if (miss.length) add($t`Eksik kasları ekle`, $t`Antrenmanlarına süre yettiğince 1-2 set ekledim.`, p => {
    const cap = Math.max(TIME_SETS[fallback?.time] || 20, 0), room = s => cap - dayLoad(p, s);
    const L = p.cycle || 7, days = p.sessions.filter(s => s.days.length); if (!days.length) return;
    miss.forEach(k => { const seen = new Set(), own = days.filter(s => suits(s, k));
      (own.length ? own : days).forEach(s => { if (s.days.some(d => seen.has(d) || seen.has((d + L - 1) % L) || seen.has((d + 1) % L)) || seen.size >= 3) return;
        const ex = sparing(picks[k], fallback.none)[0], sets = Math.min(2, room(s)), had = s.items.find(i => i.ex === ex); if (sets < 1) return;
        s.days.forEach(d => seen.add(d)); if (had) had.sets += sets; else s.items.push({ ex, raw: '', sets, reps: [5, 8], rir: null, rest: null }); }); });
  });

  if (out.length > had) { const now = analyze(out[had].program, fallback), put = miss.filter(k => now.mus[k].freq), left = miss.length - put.length; out[had].title = left > 0 ? $t`Eksik kasların bir kısmını ekle: ${list(put.map(M))}` : `${out[had].title}: ${list(put.map(M))}`; if (left) out[had].why += $t` ${list(miss.filter(k => !put.includes(k)).map(M)).replace(/^./, c => c.toLocaleUpperCase(LOC))} için yer kalmadı.`; }
  const room = { ...fallback, skip: fallback?.keep, cap: TIME_SETS[fallback?.time] }, top = topUp(program, room), filled = top.done.filter(k => base.mus[k].freq), rest = base.scored.filter(k => base.mus[k].state === 'low' && !filled.includes(k));
  if (filled.length) add($t`Yetersiz kasları tamamla: ${list(filled.map(M))}`, $t`Çalıştıkları antrenmanlara, toparlanabileceğin kadar set ekledim.${rest.length ? $t` ${list(rest.map(M))[0].toLocaleUpperCase(LOC)}${list(rest.map(M)).slice(1)} için set eklemek yetmiyor, hareketi ya da günleri değiştirmek gerekiyor.` : ''}`, () => topUp(program, room, filled).program, 0);

  const more = nearUp(program, { ...fallback, cap: TIME_SETS[fallback?.time] || 20 }), spare = more.done.filter(k => base.mus[k].freq);
  const fill = out.find(x => x.title.startsWith($t`Yetersiz kasları tamamla: ${''}`)), twin = fill && spare.some(k => filled.includes(k)); // aynı kaslar için iki ayrı kart çıkmaz, iyi olan kalır
  if (twin && analyze(more.program, fallback).raw > fill.raw) out.splice(out.indexOf(fill), 1);
  if (spare.length && (!twin || !out.includes(fill))) add($t`Toparlanma payın var: ${list(spare.map(M))}`, $t`Bu kaslarda sonraki antrenmana kadar toparlanabileceğin setin epey altındasın. Sınırı aşmadan set ekledim, olabildiğince farklı bir hareketle.`, () => more.program, spare.some(k => base.mus[k].state === 'low') ? .75 : 2);

  const weak = new Set(weakOf(program, fallback)); // Puan sekmesindeki uyarıyla aynı hareketler
  if (weak.size) add($t`Zayıf hareketleri değiştir`, [...weak].slice(0, 3).map(id => $t`${EX[id].name} yerine ${EX[betterOf(id, gear)].name}`).join('; ') + (weak.size > 3 ? $t` ve ${weak.size - 3} değişiklik daha.` : '.'),
    p => p.sessions.forEach(s => { s.items = s.items.filter(i => { const alt = weak.has(i.ex) && betterOf(i.ex, gear); if (!alt) return true; const had = s.items.find(x => x !== i && x.ex === alt); if (had) { had.sets = Math.max(had.sets, Math.min(3, had.sets + i.sets)); return false; } i.ex = alt; return true; }); }));
  let few = 0, many = 0; eachItem(program, i => { const r = i.reps || program.def?.reps || fallback?.reps || DEFAULTS.reps; (r[0] + r[1]) / 2 < 4 ? few += i.sets : many += i.sets; }); const shortReps = few > many;
  add($t`Tekrarları 4-8 aralığına çek`, shortReps ? $t`1-3 tekrarlık setler güç içindir, kas için yeterli uyarı vermez.` : $t`Aynı etkiyi daha az yorgunlukla alırsın, ağırlık takibi de kolaylaşır.`, p => { eachItem(p, i => { if (canLoad(i.ex)) i.reps = [5, 8]; }); });
  add($t`Setleri 1-2 tekrar kala bitir`, program.def?.rir < 0 || program.sessions.some(s => s.items.some(i => i.rir < 0)) ? $t`Drop set, rest-pause, negatif ve zorlama tekrar gibi tükeniş ötesi yöntemler çok yorar ve toparlanmayı uzatır, belirgin ek büyüme getirmez.` : $t`Set tükenişten ne kadar uzak biterse kası o kadar az büyütür. Her seti tükenişe götürmek ise toparlanmayı uzatır.`, p => { eachItem(p, i => { i.rir = null; }); p.def.rir = 1; });
  add($t`Setler arası 3 dk dinlen`, $t`Kısa dinlenmede sinir sistemi yorgunluğu bir sonraki setin uyarısını düşürür.`, p => { eachItem(p, i => { i.rest = null; }); p.def.rest = 180; });
  /* "En iyi hâli" başka hiçbir öneriden kötü olamaz: baştan kurulan program, kişinin programının ve en iyi tek düzeltmenin rötuşlanmış hâliyle yarışır */
  const own = out.find(x => x.keeps), sole = out.filter(x => !x.keeps && !x.first && !x.split).sort((a, b) => b.raw - a.raw)[0];
  if (own ? own.to < 96 : sole) { const ways = [sole && tune(sole.program, fallback), sole ? sole.program : tune(program, fallback)].filter(Boolean).map(q => [q, analyze(q, fallback)]).sort((a, b) => b[1].raw - a[1].raw)[0];
    const packed = r => r.keys.filter(k => r.mus[k].perSession > 6 || r.mus[k].tired.length).length; // puanı artsa da bir kası sınırının üstünde bırakan program önerilmez
    if (ways && ways[1].raw > (own ? own.raw + .5 : base.raw + 3) && (!own || packed(ways[1]) <= packed(analyze(own.program, fallback)))) { const x = { program: ways[0], gain: ways[1].total - base.total, to: ways[1].total, raw: ways[1].raw };
      if (own) Object.assign(own, x); else out.push({ title: sys ? $t`${sys.name} programını en iyi hâline getir` : $t`Günlerini bozmadan programını en iyi hâline getir`, why: $t`Günlerin ve antrenmanların aynı kalır. Eksik kasları ekledim, setleri toparlanabileceğin kadar yazdım.`, keeps: true, ...x }); } }
  const ready = out.find(x => x.keeps); if (ready) { const now = analyze(ready.program, fallback), got = miss.filter(k => now.mus[k].freq); ready.lead = true; if (got.length) ready.why = ready.why.replace($t`eksik kasları ekledim`, $t`eksik kasları (${list(got.map(M))}) ekledim`).replace($t`Eksik kasları ekledim`, $t`Eksik kasları (${list(got.map(M))}) ekledim`); }
  if (ready && ready.program.sessions.some(s => / A$/.test(s.name)) && !program.sessions.some(s => / A$/.test(s.name))) ready.why = ready.why.replace($t`Günlerin ve antrenmanların aynı kalır.`, $t`Günlerin aynı kalır. Antrenmanı A ve B diye ikiye ayırdım: seans kısalır, küçük kaslar dönüşümlü çalışır.`);
  const cut = out.find(x => x.split); if (cut && ready && cut.to > ready.to + 10) ready.lead = false; // aynı günlerde çok daha iyi bir bölme varsa önce o gösterilir
  const most = Math.max(0, ...out.map(x => x.to)); out.forEach(x => { if (x.first && x.to < most - 12) x.first = false; }); // asıl kayıp başka yerdeyse araya gün koymak ilk öneri olmaz
  return out.filter(x => x.gain > 0).sort((a, b) => !!b.first - !!a.first || !!b.lead - !!a.lead || b.gain - a.gain).slice(0, 6); // önce kişinin kendi sistemini düzelten öneri
}

/* ---------- öncelikli kas: puandan bağımsız kontrol listesi ---------- */
function focusCheck(program, fallback, k) {
  const base = analyze(program, fallback), m = base.mus[k], out = [], focus = fallback?.focus || [k];
  const mains = s => s.items.filter(i => isMain(i.ex, k)), live = program.sessions.filter(s => s.days.length);
  const used = [...new Set(live.flatMap(s => mains(s).map(i => i.ex)))].sort((a, b) => EX[b].fit - EX[a].fit);
  const best = used[0] && EX[used[0]].fit >= 8 ? used[0] : GEAR_PICKS[fallback?.gear || 'gym'][k][0];
  const put = (ok, text, btn, fn) => { const it = { ok, text }; if (fn) { const p = clone(program); if (fn(p) !== false) Object.assign(it, { btn, program: p, total: analyze(p, fallback).total }); } out.push(it); return it; };
  const addDays = (max = 1) => m.tired.length ? null : p => { // toparlanmayı bozmayan günlere 2'şer set ekle
    const before = m.tired.length, L = p.cycle || 7, left = p.sessions.filter(s => s.days.length && !mains(s).length); let added = 0;
    const apart = s => { const on = analyze(p, fallback).mus[k].days.flatMap((d, i) => d.sets >= (k === 'fdelt' ? .5 : 1) ? [i] : []); return Math.min(L, ...s.days.flatMap(d => on.filter(x => x !== d).map(x => Math.min((d - x + L) % L, (x - d + L) % L)))); };
    while (left.length) { // önce kasın çalıştığı günlere en uzak antrenman; ikinci günden sonra üst üste gün eklenmez
      const far = left.map(apart), at = far.indexOf(Math.max(...far)), [s] = left.splice(at, 1);
      if (added >= max || (added && far[at] < 2) || (used.length && analyze(p, fallback).mus[k].freq >= 2.9)) break; // yalnızca yardımcı çalışan kasın günü çok olsa da kendi hareketi yok
      for (const sets of [2, 1]) { s.items.unshift({ ex: best, raw: '', sets, reps: [5, 8], rir: null, rest: null }); const t = analyze(p, fallback).mus[k];
        if (t.tired.length > before || (sets > 1 && t.tight > m.tight)) s.items.shift(); else { added++; break; } }
    }
    return added > 0;
  };
  const times = (+m.freq.toFixed(1)).toLocaleString(LOC);
  if (!used.length) { put(false, m.weekly ? $t`Yalnızca yardımcı olarak çalışıyor, doğrudan çalıştıran hareket yok.` : $t`Programda bu kası çalıştıran hareket yok.`, $t`${EX[best].name} ekle`, addDays(3)); return out; }

  if (m.freq >= 2.9) put(true, $t`Haftada ${times} kez çalışıyor.`);
  else { const it = put(m.freq >= 1.9, $t`Haftada ${times} kez çalışıyor. ${m.freq >= 1.9 ? $t`Yeterli, 3'ün ek katkısı küçük.` : $t`2'ye çıkarmak en büyük farkı yaratır.`}`, $t`Bir güne daha ekle`, addDays());
    if (!it.btn && !m.tired.length && m.freq < 1.9) it.text += live.length < 2 ? $t` Program sekmesinde bu antrenmanı açıp ikinci bir gün seç.` : $t` Diğer antrenmanların buna çok yakın, günlerin arasını açman gerekir.`; }

  if (m.tired.length) { const it = put(false, $t`Sonraki antrenmana kadar toparlanamıyor. Gelişmemesinin sebebi bu olabilir, set eklemek işe yaramaz.`, $t`Setleri azalt`, p => {
    for (let n = 0; n < 40 && analyze(p, fallback).mus[k].tired.length; n++) {
      const big = p.sessions.flatMap(mains).sort((a, b) => b.sets - a.sets)[0];
      if (big.sets >= 2) { big.sets = Math.ceil(big.sets) - 1; continue; }
      const s = p.sessions.find(s => mains(s).length > 1); if (!s) return n > 0; // hepsi 1 set: en zayıf hareketi çıkar
      s.items.splice(s.items.indexOf(mains(s).sort((a, b) => EX[a.ex].fit - EX[b.ex].fit)[0]), 1);
    } });
    if (!it.btn) it.text += $t` Antrenmanların arasına bir gün daha koy.`;
  } else {
    /* asıl ölçü ağırlıklar: artmıyorsa toparlanma yetmiyordur, set azaltılır; artıyorsa set eklenebilir */
    const it = put(true, $t`Hesaba göre toparlanabiliyor. Ama ağırlıkların birkaç haftadır artmıyorsa büyük ihtimalle toparlanamıyorsun, seans başına 1 set azalt.`, $t`1 set azalt`, p => {
      let cut = 0;
      for (const s of p.sessions) {
        const all = mains(s).sort((a, b) => b.sets - a.sets || EX[a.ex].fit - EX[b.ex].fit); if (!all.length) continue;
        if (all[0].sets >= 2) { all[0].sets--; cut++; } else if (all.length > 1) { s.items.splice(s.items.indexOf(all[0]), 1); cut++; }
      }
      return cut > 0;
    });
    if (!it.btn) it.text = $t`Hesaba göre toparlanabiliyor. Ağırlıkların birkaç haftadır artmıyorsa setleri 1-2 tekrar daha erken bitir ya da araya bir gün koy.`;
    if (m.freq >= 1.9) { const p = clone(program); p.sessions.forEach(s => { const top = mains(s).sort((a, b) => EX[b.ex].fit - EX[a.ex].fit)[0]; if (top) top.sets++; });
      const r = analyze(p, fallback), x = r.mus[k];
      if (x.tired.length || x.perSession > 6) put(true, $t`Set sayısı sınırda, 1 set daha eklersen toparlanamazsın.`);
      else Object.assign(put(true, $t`Ağırlıkların düzenli artıyor ama kas yine geri kalıyorsa seans başına 1 set ekleyebilirsin.`), { btn: $t`1 set ekle`, program: p, total: r.total }); }
  }

  if (EX[used[0]].fit >= 8) put(true, $t`Doğrudan çalıştıran iyi bir hareketin var: ${EX[used[0]].name}.`);
  else if (best === used[0]) put(true, $t`${EX[best].name}, çalıştığın yerde bu kas için önerebileceğim en iyi hareket.`); // hareketin yanına yine kendisi önerilmez
  else if (Object.entries(EX[used[0]].mus).some(([o, c]) => c === 1 && o !== k)) put(false, $t`${EX[used[0]].name} başka kasları da yoruyor. Yanına ${EX[best].name} gibi doğrudan bir hareket eklemek iyi olur.`, $t`${EX[best].name} ekle`, p => {
    p.sessions.forEach(s => { const i = s.items.findIndex(i => i.ex === used[0]); if (i >= 0) s.items.splice(i, 0, { ex: best, raw: '', sets: 1, reps: [5, 8], rir: null, rest: null }); });
    return analyze(p, fallback).mus[k].tired.length <= m.tired.length; });
  else put(false, $t`${EX[used[0]].name} idare eder, ${EX[best].name} bu kası daha iyi çalıştırır.${EX[used[0]].note ? ` ${EX[used[0]].note}.` : ''}`, $t`${EX[best].name} ile değiştir`, p => { p.sessions.forEach(s => mains(s).forEach(i => { if (i.ex === used[0]) i.ex = best; })); });

  if (k === 'lats' && m.planes) {
    if (m.planes.length === 2) put(true, $t`Kanadı hem frontal hem sagittal düzlemde çalışıyorsun.`);
    else if (m.planes.length === 1) put(false, $t`Kanadı yalnızca ${m.planes[0]} düzlemde çalışıyorsun. ${planeTip(otherPlane(m.planes[0]), fallback?.gear)}`);
  }
  /* sıra: öncelikli olmayan bir hareket bu kasın önüne geçmiş mi */
  const isFocus = i => focus.some(f => isMain(i.ex, f)), late = s => { const i = s.items.findIndex(i => isMain(i.ex, k)); return i > 0 && s.items.slice(0, i).some(x => EX[x.ex] && !EX[x.ex].neutral && !isFocus(x)); };
  if (live.some(late)) put(false, $t`Seansın başında değil, önünde önceliği olmayan hareketler var.`, $t`Başa al`, p => p.sessions.forEach(s => { if (late(s)) s.items = [...s.items.filter(isFocus), ...s.items.filter(i => !isFocus(i))]; }));
  else put(true, $t`Seansın başında, dinçken çalışıyor.`);
  return out;
}

/* ---------- sorulara göre program kurma ---------- */
const GEAR_PICKS = { // ekipmana göre kas başına en uygun hareketler
  gym: { ...BEST, lats: ['mpulldown', 'csrown'], uback: ['csrow', 'kelso'] },
  basic: { chest: ['cablefly', 'dbbench'], uchest: ['incdb', 'inccfly'], lats: ['pulldown', 'cablerow'], uback: ['csrow', 'kelso'], sdelt: ['clateral'], rdelt: ['crear'], biceps: ['escurl', 'ccurl'], triceps: ['pushdown', 'ohext'],
    quads: ['bss', 'squat'], hams: ['rdl'], glutes: ['hipthrust'], calves: ['scalf'], abs: ['crunch'], adds: ['cadd'], fdelt: ['dbohp'] },
  home: { chest: ['dbbench', 'dbfly'], uchest: ['incdb'], lats: ['incdbrow', 'dbrow'], uback: ['kelso', 'csrow'], sdelt: ['dblateral'], rdelt: ['dbrear'], biceps: ['inccurl', 'dbcurl'], triceps: ['dbohext', 'skull'],
    quads: ['bss'], hams: ['rdl'], glutes: ['hipthrust'], calves: ['scalf'], abs: ['situp'], adds: ['copen'], fdelt: ['dbohp'] },
};
const NEEDS = { // hangi hareket hangi ortamda yapılamaz
  basic: 'apullup pecdeck mpress incmpress mdecpress smithinc smithbench mpulldown highrow flapf flaps csrown sarow mlateral mohp smithohp revpec mdip legext hack pendulum beltsq legpress hlegpress slegpress smithsq slcurl llcurl dcalf secalf abductor adductor gkick smithskull mcrunch smithrow viking smithcg neckmach rotary mhipflex slegext revhack vlegpress smithsplit sslcurl hipext'.split(' '),
  home: 'spullover cadd cfraise cablefly inccfly cuffl bench incbench decbench pulldown cgpulldown sapulldown pullover cablerow cablewrow larow tbar tbarn meadows bbrow bbrown facepull clateral ohp landpress crear rearpull escurl preacher prehammer ccurl bayesian ezcurl bbcurl rhammer pushdown xbodytri jmpress cgbench squat fsquat deadlift sumo rackpull trapdl gm crunch chop pallof hipext backext pullup chinup dips invrow nordic cablepress hilofly npullup ugpulldown oarmkneel bbcl lyinglat leancable cyraise ohext seatedohp cableohp sfacepull lyingcurl highcurl dragcurl crevcurl prevcurl saohext cskull ckick rgpush cwristf bbwrist wroller cerot irot csidebend rcsidebend ctwist lmtwist hobraise legraise deccrunch lsit chipflex revsquat ssb boxsq zercher spanish cabd larsen abwheel ballcrunch'.split(' '),
};
const BAR = ['pullup', 'chinup', 'dips', 'invrow', 'nordic', 'npullup', 'hobraise', 'legraise', 'deccrunch', 'lsit', 'ohext', 'abwheel', 'ballcrunch']; // evde bar, istasyon ya da ayak sabitleyici ister (ohext kablo, ama adı dambıllısı için de yazılıyor): önerilmez, ama yazan kişinin evde çalışmadığını da göstermez
const COMPACT = { gym: [['chest', 'mpress'], ['lats', 'mpulldown'], ['quads', 'legpress'], ['hams', 'rdl']], basic: [['chest', 'dbbench'], ['lats', 'pulldown'], ['quads', 'squat'], ['hams', 'rdl']], home: [['chest', 'dbbench'], ['lats', 'incdbrow'], ['quads', 'bss'], ['hams', 'rdl']] }; // tek sette birkaç kas
const canDo = (id, gear) => gear === 'gym' || !(NEEDS.basic.includes(id) || (gear === 'home' && NEEDS.home.includes(id)));
const TIME_SETS = { 45: 10, 60: 13, 75: 17, 90: 20 }; // minutesOf ile aynı hesap: hareket sayısı set sayısına yakınken bu kadar set sığar
const minutesOf = s => { const n = s.items.reduce((a, i) => a + i.sets, 0); return n ? Math.round((n * 3.6 + s.items.length * .6 + 6) / 5) * 5 : 0; }; // 3 dk dinlenmeyle bir set ~3,6 dk, her hareket için alet değiştirme, başta ısınma
const DAYS_FOR = [[], [0], [0, 3], [0, 2, 4], [0, 1, 3, 5], [0, 1, 2, 3, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]]; // gün sayısına göre aynı kasa araya bir gün koyabilen dağılım
const LOWER = ['quads', 'hams', 'glutes', 'adds', 'calves', 'abs'], UPPER = ['chest', 'uchest', 'lats', 'uback', 'sdelt', 'rdelt', 'triceps', 'biceps'];
const TYPES = { F: { name: $t`Full body`, mus: ['chest', 'uchest', 'lats', 'uback', 'quads', 'hams', 'glutes', 'adds', 'sdelt', 'rdelt', 'triceps', 'biceps', 'calves', 'abs'] }, U: { name: $t`Upper`, mus: UPPER }, L: { name: $t`Lower`, mus: LOWER } };

/* Bir set haftalık puana bundan az katıyorsa eklenmez. 0,04'ten 0,15'e çıkınca PPL haftada 80 setten 62'ye iniyor, puan 91'den 90'a:
   amaç süreyi doldurmak değil, sistemin en az setle en iyi hâli */
const MIN_GAIN = .15;
const PLAN_ORDER = Object.fromEntries(['chest', 'uchest', 'fdelt', ...TYPES.F.mus.filter(k => !PAIR[k])].map((k, i) => [k, i])); // omuz presi triceps'ten önce: yardımcı kas önceden yorulmasın

/* Haftada 3 kez aynı uzun full body yerine A / B: küçük kaslar ve ikinci hareketler günlere bölünür, seans kısalır. Daha iyi değilse tek antrenman kalır */
function alternate(program, opts) {
  if ((program.cycle || 7) !== 7 || program.sessions.length !== 1 || program.sessions[0].days.length < 3) return program;
  const s = program.sessions[0], size = x => x.items.reduce((a, i) => a + i.sets, 0); if (size(s) < 8) return program; opts = { ...opts, ab: true };
  const q = clone(program), side = i => ({ ...clone(s), mus: s.mus, name: `${s.name} ${'AB'[i]}`, days: s.days.filter((_, j) => j % 2 === i) }); q.sessions = [side(0), side(1)];
  const t = climb(q, opts);
  return worthOf(t, opts) > worthOf(program, opts) + .3 ? t : program;
}

/* Son arama: tırmanma yalnızca tek antrenmanın içinde adım attığı için günler arası takası bulamaz. Antrenmanlar arasında hareket takası, bir hareketi ya da bir kasın bütün
   hareketlerini çıkarma denenir. Hepsi bir kez puanlanır, yalnızca en iyi 8'i tırmandırılır. Puanı düşüren ya da sınırını aşan kas sayısını artıran program alınmaz. SHAKE hesap sınırıdır: süreye değil sayıya bakar, sonuç her cihazda aynı çıkar */
const SHAKE = 3000;
function shake(program, opts = {}) {
  const fixed = [...(opts.keep || []), ...(opts.focus || [])], mains = id => Object.keys(MUSCLES).filter(k => isMain(id, k)), free = i => EX[i.ex] && !mains(i.ex).some(k => fixed.includes(k));
  const top = program.sessions.map(s => Math.max(opts.cap || 20, dayLoad(program, s))), seen = new Map(), start = analyze(program, opts), floor = start.raw, over = r => r.keys.filter(k => r.mus[k].tight || r.mus[k].tired.length).length; let best = program, now = worthOf(program, opts), n = 0;
  const fits = (s, id) => mains(id).every(k => suits(s, k)), one = ex => ({ ex, raw: '', sets: 1, reps: [5, 8], rir: null, rest: null });
  const trade = (p, si, out, add) => { const s = p.sessions[si], had = s.items.find(i => i.ex === out); if (had.sets > 1) had.sets--; else s.items = s.items.filter(i => i !== had); const same = s.items.find(i => i.ex === add); if (same) same.sets++; else s.items.push(one(add)); return (!same || same.sets <= 3) && mains(add).every(k => s.items.filter(i => isMain(i.ex, k)).length <= MAX_EX); };
  const drop = (p, test) => { const q = clone(p); q.sessions.forEach((s, si) => { s.items = s.items.filter(i => !free(i) || !test(i.ex, si)); }); return q; };
  for (let turn = 0; turn < 3; turn++) { const from = best, tries = [];
    from.sessions.forEach((a, i) => { if (!a.days.length) return; for (const x of a.items) if (free(x)) tries.push(drop(from, (ex, si) => si === i && ex === x.ex));
      from.sessions.forEach((b, j) => { if (i === j || !b.days.length) return; for (const x of a.items) for (const y of b.items) { if (x.ex === y.ex || !free(x) || !free(y) || !fits(a, y.ex)) continue;
        const q = clone(from); if (!trade(q, i, x.ex, y.ex)) continue; tries.push(q); if (i < j && fits(b, x.ex)) { const t = clone(q); if (trade(t, j, y.ex, x.ex)) tries.push(t); } } }); });
    for (const k of Object.keys(BEST)) if (!fixed.includes(k) && from.sessions.some(s => s.items.some(i => isMain(i.ex, k)))) tries.push(drop(from, ex => isMain(ex, k)));
    const list = tries.filter(q => q.sessions.every(s => s.items.length)).map(q => [q, worthOf(q, opts)]).sort((a, b) => b[1] - a[1]).slice(0, 8); n += tries.length;
    for (const [q] of list) { if (n + seen.size > SHAKE) return best; const c = climb(q, opts, seen), v = worthOf(c, opts); if (v <= now + .02 || !c.sessions.every((s, i) => s.items.length && dayLoad(c, s) <= top[i])) continue;
      const r = analyze(c, opts); if (r.raw >= floor - .005 && over(r) <= over(start)) { best = c; now = v; } }
    if (best === from) break;
  }
  return best;
}

/* sessions verilirse o sistemin antrenmanlarını ve günlerini olduğu gibi doldurur. Verilmezse:
   Gidilebilen günlere tüm vücut / üst / alt dağıtımlarını dener, her birini puanı en çok artıran seti ekleyerek süre dolana kadar doldurur, en iyisini verir */
function buildPlan({ days = [0, 2, 4], cycle = 7, time = 60, gear = 'gym', focus = [], keep = [], recovery = 1, sessions = null, own = [], none = [], quick = false, mix = null } = {}) { // quick: öneri kartı için, ince ayar aramasını atlar
  if (quick && mix === null) { const o = { days, cycle, time, gear, focus, keep, recovery, sessions, own, none, quick }, [a, b] = [false, true].map(mix => buildPlan({ ...o, mix })), raw = p => analyze(p, { focus, keep, recovery, none, gear }).raw; return raw(b) > raw(a) ? b : a; } // arama atlandığı için kanadın iki düzlemli hâli de denenir, iyisi kalır
  if (!sessions && cycle === 7 && days.length === 7) { days = [0, 1]; cycle = 2; } // her gün antrenman: bir gün üst bir gün alt, böylece hiçbir kas üst üste çalışmaz
  const base = GEAR_PICKS[gear] || GEAR_PICKS.gym, picks = Object.fromEntries(Object.keys(base).map(k => { // own: kişinin zaten yaptığı iyi hareketler öne geçer
    const mine = own.filter(id => isMain(id, k) && EX[id].fit >= 7 && EX[id].fat <= 1.25 && canDo(id, gear)).sort((a, b) => EX[b].fit - EX[a].fit);
    return [k, sparing(mine.length ? [...new Set([...mine, ...base[k]])].slice(0, base[k].length) : base[k], none)]; }));
  if (!own.some(id => isMain(id, 'chest'))) picks.chest = [...picks.chest].sort((a, b) => isolates(b, 'chest') - isolates(a, 'chest')); // doldurma izole hareketten başlayınca arama daha iyi yere varıyor, zayıf hareket sonra değişir
  const row = id => /row/i.test(EX[id].name); // üst sırt hareketi zaten row ise kanada önce yukarıdan çekiş
  if (picks.uback.some(row) && row(picks.lats[0])) { const up = [...own, ...base.lats].find(id => isMain(id, 'lats') && EX[id].fit >= 7 && !row(id) && canDo(id, gear)); if (up) picks.lats = [...new Set([up, ...picks.lats])]; }
  const sides = picks.lats.map(id => LAT_PLANE[id]); if (mix && sides.length > 1 && new Set(sides).size === 1) { const alt = [...own, ...base.lats, ...BEST.lats].find(id => isMain(id, 'lats') && EX[id].fit >= 7 && EX[id].fat <= 1.25 && LAT_PLANE[id] !== sides[0] && canDo(id, gear) && !none.some(k => EX[id].mus[k])); if (alt) picks.lats = [...picks.lats.slice(0, -1), alt]; } // ikinci kanat hareketi öbür düzlemden
  const cap = TIME_SETS[time] || 15, fb = { focus, keep, recovery, none, gear };
  const rate = p => { const r = analyze(p, fb); return r.raw - 2 * r.keys.filter(k => r.mus[k].tired.length).length - r.keys.filter(k => r.mus[k].tight).length - .5 * p.sessions.length; }; // toparlanamayan kas ve gereksiz çeşit eksi yazar
  const item = (ex, sets) => ({ ex, raw: '', sets, reps: [5, 8], rir: null, rest: null });
  const frame = (plan, fill) => ({ cycle, def: { rir: 1, rest: 180 }, notes: [], sessions: Object.keys(TYPES).filter(t => plan.includes(t)).map(t => { const mus = TYPES[t].mus.filter(k => !none.includes(k)); return { mus, name: TYPES[t].name, days: days.filter((_, i) => plan[i] === t), items: fill ? mus.map(k => item(picks[k][0], 2)) : [] }; }) }); // none: hiç çalıştırılmayacak kaslar antrenmana girmez
  const clash = plan => cycle !== 7 ? 0 : 4 * days.filter((d, i) => { const j = days.indexOf((d + 1) % 7); return j >= 0 && (plan[i] === 'F' || plan[j] === 'F' || plan[i] === plan[j]); }).length; // aynı kas iki gün üst üste gelmesin
  let plans = ['']; if (!sessions) { for (const _ of days) plans = plans.flatMap(p => [...'FUL'].map(t => p + t));
  plans = plans.filter(p => p.includes('F') || (p.includes('U') && p.includes('L'))).map(p => [p, rate(frame(p, true)) - clash(p)]).sort((a, b) => b[1] - a[1]); plans = [...new Set([...plans.slice(0, 5), plans.find(x => !clash(x[0])) || plans[0], ...plans.filter(x => !/[UL]/.test(x[0]) && !clash(x[0]))])].map(x => x[0]); } // aynı kası üst üste getirmeyen en iyi düzen ve araları boşsa her gün tüm vücut hep denenir: kaba puanda geride kalsa da dolunca öne geçebiliyor

  const made = plans.map(plan => {
    const withFront = mus => focus.includes('fdelt') && mus.includes('sdelt') && !mus.includes('fdelt') ? ['fdelt', ...mus] : mus; // ön omuz normalde göğüs hareketlerinden pay alır, öncelikliyse kendi hareketi olur
    const p = sessions ? { cycle, def: { rir: 1, rest: 180 }, notes: [], sessions: sessions.map(s => ({ name: s.name, mus: s.mus, days: s.days, items: [] })) } : frame(plan), total = s => dayLoad(p, s);
    for (const s of p.sessions) s.mus = withFront(s.mus).filter(k => !none.includes(k));
    const put = (s, k) => { // hareketler sırayla: önce ilki, ikinci set öbürüne
      const at = id => s.items.find(i => i.ex === id), id = [...picks[k]].sort((a, b) => (at(a)?.sets || 0) - (at(b)?.sets || 0))[0], had = at(id);
      if (had) had.sets++; else s.items.push(item(id, 1));
      return () => { if (had) had.sets--; else s.items.pop(); };
    };
    const firsts = p.sessions.map(s => [...s.mus].sort((a, b) => focus.includes(b) - focus.includes(a) || keep.includes(a) - keep.includes(b) || MUSCLES[b].w - MUSCLES[a].w)); // önce her kasa doğrudan bir hareket. Antrenmanlar sırayla birer kas alır, aynı günü paylaşıyorlarsa ilki bütün süreyi doldurmasın
    for (let n = 0; firsts.some(l => n < l.length); n++) for (const [i, s] of p.sessions.entries()) { const k = firsts[i][n]; if (!k) continue;
      if (total(s) < cap && !s.items.some(i => isMain(i.ex, k) && (picks[k].includes(i.ex) || k === 'glutes'))) put(s, k); }
    for (let raw = rate(p); ;) {
      let best = null;
      for (const s of p.sessions) if (total(s) < cap) for (const k of s.mus) {
        const undo = put(s, k), r = rate(p), same = Math.max(...s.items.map(i => i.sets)); undo(); if (same > 3) continue;
        const gain = (r - raw) / s.days.length; // haftada iki kez yapılan antrenmana eklenen set iki set demek
        if (gain > MIN_GAIN && (!best || gain > best.gain)) best = { s, k, r, gain };
      }
      if (!best) break;
      put(best.s, best.k); raw = best.r;
    }
    for (const s of p.sessions) { const order = [...focus, ...s.mus], pos = i => { const n = order.findIndex(k => picks[k]?.includes(i.ex)); return n < 0 ? 99 : n; };
      s.items.sort((a, b) => pos(a) - pos(b)); }
    const all = { ...fb, gear, cap, picks }, full = nearUp(swapIn(topUp(p, all).program, all), all).program, eased = easeOff(trimKept(full, fb), all);
    p.sessions = topUp(eased, all).program.sessions; // toparlanma için azaltılan setten sonra yer açıldıysa yetersiz kas tamamlanır
    p.sessions = p.sessions.filter(s => s.items.length).sort((a, b) => a.days[0] - b.days[0]);
    return [p, rate(p) - (sessions ? 0 : clash(plan))];
  });
  made.sort((a, b) => b[1] - a[1]);
  const finish = start => { let done = polish(start, { ...fb, gear, picks }), spare = null;
  /* Süre dolduğu hâlde yetersiz kalan kas varsa aynı sette birkaç kası çalıştıran bileşik hareketlerle de dener, daha iyiyse onu verir */
  const now = analyze(done, fb), whole = p => { const r = analyze(p, fb); return now.keys.every(k => !now.mus[k].freq || r.mus[k].freq); };
  if (cycle <= 7 && done.sessions.some(s => dayLoad(done, s) >= cap) && now.scored.some(k => ['low', 'none'].includes(now.mus[k].state))) {
    const all = { ...fb, gear, cap, picks, skip: keep }, q = clone(done);
    for (const s of q.sessions) { const has = Object.keys(BEST).filter(k => s.items.some(i => isMain(i.ex, k)));
      s.items = COMPACT[gear in COMPACT ? gear : 'gym'].map(([k, id]) => has.includes(k) && !keep.includes(k) && item(own.filter(x => isMain(x, k) && !isolates(x, k) && EX[x].fit >= 7 && canDo(x, gear)).sort((a, b) => EX[b].fit - EX[a].fit)[0] || id, 1)).filter(Boolean).concat(s.items.filter(i => keep.some(k => isMain(i.ex, k)))); }
    if (q.sessions.every(s => s.items.length)) { const t = polish(easeOff(nearUp(topUp(q, all).program, all).program, all), all); if (rate(t) > rate(done) + 3 && t.sessions.every(s => dayLoad(t, s) <= cap)) { if (whole(t)) done = t; else spare = t; } }
  }
  if (!quick) { const o = { ...fb, gear, cap, picks }; done = refine(done, o); if (spare) { const x = refine(spare, o); if (whole(x) && worthOf(x, o) > worthOf(done, o) + .1) done = x; } } // bileşik hâl bir kası düşürdüyse hemen atılmaz: ince ayar o kası geri getirebiliyorsa ve sonuç daha iyiyse o kalır
  if (!quick) { const turned = alternate(done, { ...fb, gear, cap, picks }); done = shake(turned, { ...fb, gear, cap, picks, ab: turned !== done }); }
  return done; };
  /* Başka bir dağıtım (Full body ×2 ile Full body + Upper gibi) ince ayardan önce başa baş kaldıysa o da ince ayardan geçer, iyisi kalır */
  const shape = p => p.sessions.map(s => s.name.replace(/ [AB]$/, '') + s.days.length).sort().join(), near = !quick && !sessions && made.find(m => made[0][1] - m[1] < .5 && shape(m[0]) !== shape(made[0][0]));
  let done = finish(made[0][0]);
  if (near) { const other = finish(near[0]); if (rate(other) > rate(done) + .1) done = other; } // worthOf burada yanıltır: 2 gün 60 dk'da 73 yerine 66 alan dağıtımı seçiyor
  if (quick) done.sessions.forEach((s, n) => { for (const { ex } of [...s.items]) { const alt = betterOf(ex, gear); if (!alt || own.includes(ex)) continue; const t = clone(done); replaceEx(t, ex, alt, t.sessions[n]); if (worthOf(t, { ...fb, gear, picks }) > worthOf(done, { ...fb, gear, picks })) done = t; } }); // ince ayar atlandığı için zayıf hareket burada değişir
  if (analyze(done, fb).keys.some(k => analyze(done, fb).mus[k].tired.length)) { const t = easeOff(done, { ...fb, gear }); if (worthOf(t, { ...fb, gear, picks }) > worthOf(done, { ...fb, gear, picks }) - 3) done = t; } // toparlanamayan kas bırakma
  const order = [...focus, ...Object.keys(PLAN_ORDER)]; for (const s of done.sessions) { const pos = i => { const n = order.findIndex(k => isMain(i.ex, k)); return n < 0 ? 99 : n; }; s.items = s.items.map((x, i) => [x, i]).sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1]).map(x => x[0]); } // sonradan eklenen hareket kendi kasının yanına gelir
  for (const s of done.sessions) delete s.mus;
  return done;
}

/* Bir günü başka güne taşır. Hedef doluysa oradakiler taşıma yönünde ilk boş güne kadar birer gün kayar;
   o yönde boş gün yoksa geldiği yere doğru kayarlar. Sonuç: { eskiGün: yeniGün } */
function shiftDays(days, L, from, to) {
  const full = new Set(days), map = {}; if (from === to || !full.has(from)) return map;
  const step = Math.sign(to - from), run = dir => { const out = []; let d = to; while (d >= 0 && d < L && d !== from && full.has(d)) { out.push(d); d += dir; } return d >= 0 && d < L ? out.map(x => [x, x + dir]) : null; };
  for (const [a, b] of run(step) || run(-step)) map[a] = b;
  map[from] = to; return map;
}

/* ---------- programın sistemi ---------- */
const PART_BY = Object.fromEntries(Object.entries(PART_TR).flatMap(([k, n]) => [n, EN[n]].map(n => [toks(n).join(' '), k])));
/* Program başka dilde kaydedildiyse günleri, hareketleri ve antrenman adlarını şimdiki dile çevirir */
function toLang(text) {
  const p = parse(text); if (p.ask || !p.sessions.length) return text;
  for (const s of p.sessions) { const [, a, b = ''] = /^(.*?)(\s[A-F\d])?$/.exec(s.name), k = kindOf(a); if (k) s.name = PART_NAME[k] + b; else if (/^(antrenman|workout)$/i.test(a)) s.name = $t`Antrenman` + b; }
  return serialize(p);
}
const ALSO = { 'chest back': 'chestback', 'back chest': 'chestback', 'shoulders arms': 'deltarm', 'arms shoulders': 'deltarm', 'back biceps': 'backbi', 'chest triceps': 'chesttri', 'legs shoulders': 'legdelt', 'upper body': 'upper', 'lower body': 'lower', shoulder: 'delts', 'gogus sirt': 'chestback', 'sirt gogus': 'chestback', 'omuz kol': 'deltarm', 'kol omuz': 'deltarm', 'gogus triceps': 'chesttri', 'sirt biceps': 'backbi', 'bacak omuz': 'legdelt', bacak: 'legday', leg: 'legs', 'full body': 'full', fullbody: 'full', 'tum vucut': 'full', ust: 'upper', alt: 'lower', 'ust vucut': 'upper', 'alt vucut': 'lower', itis: 'push', cekis: 'pull', 'on zincir': 'front', 'arka zincir': 'rear' };
const kindOf = name => { const t = toks(String(name || '').replace(/\([^)]*\)/g, ' ')).filter(w => !/^(?:\d+|[a-f]|gun|gunu|antrenman|antrenmani|workout)$/.test(w)).join(' '); return PART_BY[t] || ALSO[t] || null; };
/* Antrenmanların haftadaki sırası bilinen bir sisteme uyuyorsa onu verir. Günler kaymış olabilir, sıra yeter */
function systemOf(p) {
  const seq = p.sessions.flatMap(s => s.days.map(d => [d, kindOf(s.name)])).sort((a, b) => a[0] - b[0]).map(x => x[1]), L = p.cycle || 7;
  if (!seq.length || seq.includes(null)) return null;
  const key = a => a.join().replaceAll('legday', 'legs'), turns = seq.map((_, i) => key([...seq.slice(i), ...seq.slice(0, i)]));
  return SYSTEMS.find(s => s.cycle === L && key(s.plan.map(x => x[1])) === key(seq)) || SYSTEMS.find(s => s.cycle === L && turns.includes(key(s.plan.map(x => x[1])))) || null;
}
/* Kişinin günlerini ve antrenman türlerini koruyup içini en iyi hâline getirir */
/* Ortalama frekans ve frekans puanı */
const oftenOf = (r, only = r.scored) => ({ avg: r.scored.filter(k => BEST[k]).reduce((a, k, _, ks) => a + r.mus[k].freq / ks.length, 0), pts: 20 * only.reduce((a, k) => a + MUSCLES[k].w * r.mus[k].freqPlan, 0) / Math.max(1e-9, only.reduce((a, k) => a + MUSCLES[k].w, 0)) }); // yalnızca günlere bakar, set fazlalığı karışmaz
/* Kasları belirgin şekilde daha sık çalıştıran sistemler. Frekans puanına 1 puandan az katan sistem listeye girmez */
function fasterSystems(p, opts = {}) {
  const r = analyze(p, opts), now = oftenOf(r), rare = r.keys.filter(k => !(opts.keep || []).includes(k) && r.mus[k].freq && r.mus[k].freq < 2.9);
  if (!rare.length || rare.length < Math.min(4, r.keys.filter(k => !(opts.keep || []).includes(k) && r.mus[k].freq).length)) return { now, rare, list: [] };
  const each = s => ({ cycle: s.cycle, def: {}, notes: [], sessions: systemSessions(s).map(x => ({ ...x, items: x.mus.flatMap(k => BEST[k]).map(ex => ({ ex, sets: 2, reps: null, rir: 1, rest: null })) })) }); // her kasa bolca set: frekansı yalnızca günler belirlesin
  const worked = r.scored.filter(k => BEST[k] && r.mus[k].freq), often = worked.reduce((a, k) => a + r.mus[k].freq, 0) / Math.max(1, worked.length), own = systemOf(p); // çalışmayan kas ortalamayı düşürüp aynı sıklıktaki sistemi "daha sık" göstermesin
  const same = r.scored.filter(k => r.mus[k].freq), base = oftenOf(r, same).pts; // sıklık yalnızca zaten çalışan kaslarda kıyaslanır, eksik kas ayrı öneridir
  return { now, rare, list: SYSTEMS.filter(s => s !== own).map(sys => { const x = analyze(each(sys), opts); return { sys, ...oftenOf(x), up: oftenOf(x, same).pts - base }; }).filter(x => x.up >= 1 && x.avg > Math.max(now.avg, often) + .251).sort((a, b) => b.avg - a.avg) };
}
/* Seçilen sistemin en iyi hâli, kişinin iyi hareketleriyle */
const fillSystem = (sys, p, opts = {}) => buildPlan({ time: 75, ...opts, own: [...new Set(p.sessions.flatMap(s => s.items.map(i => i.ex)))].filter(id => EX[id]), sessions: systemSessions(sys), cycle: sys.cycle });

/* Yalnızca birkaç kas çalıştıran program (yalnız kol, yalnız şınav): korunacak bir düzen yok, o günlere bütün vücut yayılır */
const partial = p => { const r = analyze(p); return Object.keys(BEST).filter(k => k !== 'uchest' && r.mus[k].freq).length <= 5; }; // göğsün iki başı burada tek kas sayılır
function bestOfSystem(p, opts = {}) {
  const live = p.sessions.filter(s => s.days.length && s.items.length), own = opts.own ?? [...new Set(live.flatMap(s => s.items.map(i => i.ex)))].filter(id => EX[id]);
  const now = analyze(p, opts), none = [...(opts.keep || []).filter(k => !now.mus[k].freq), ...(opts.off || [])], sessions = []; // korumaya alınıp hiç çalıştırılmayan kas programa sokulmaz
  if (!live.some(s => s.items.some(i => EX[i.ex] && !EX[i.ex].neutral)) && live.length && !opts.keep?.length) return buildPlan({ time: 75, ...opts, own, cycle: p.cycle || 7, days: [...new Set(live.flatMap(s => s.days))].sort((a, b) => a - b) }); // yalnızca kardiyo
  for (const s of live) { const k = kindOf(s.name), hit = Object.keys(BEST).filter(m => s.items.some(i => isMain(i.ex, m) || (PAIR[m] && isMain(i.ex, PAIR[m])))); // göğüs çalışan antrenmana iki baş da girer
    const whole = !k && ['chest', 'uchest', 'fdelt', 'lats', 'uback'].some(m => hit.includes(m)) && ['quads', 'hams'].some(m => hit.includes(m)) && hit.length >= 3; // StrongLifts gibi A / B programları
    const mus = (k ? PARTS[k].plan : whole ? PARTS.full.plan : hit).filter(m => !none.includes(m)); if (!mus.length) return null;
    const twin = k && sessions.find(x => x.kind === k && x.name.replace(/\s+[A-F\d]$/, '') === s.name.replace(/\s+[A-F\d]$/, '')); // Upper A ve Upper B tek antrenman olur
    if (twin) { twin.days = [...new Set([...twin.days, ...s.days])].sort((a, b) => a - b); twin.name = twin.name.replace(/\s+[A-F\d]$/, ''); } else sessions.push({ kind: k, name: s.name, days: [...s.days], mus }); }
  const long = live.some(s => dayLoad({ sessions: live }, s) > TIME_SETS[75]); // zaten uzun çalışıyorsa süresi kısaltılmaz
  if (partial(p) && !opts.keep?.length) return buildPlan({ time: long ? 90 : 75, ...opts, own, cycle: p.cycle || 7, days: [...new Set(live.flatMap(s => s.days))].sort((a, b) => a - b) });
  return sessions.length ? buildPlan({ time: long ? 90 : 75, ...opts, none, own, cycle: p.cycle || 7, sessions }) : null;
}

/* ---------- dengeli değiştirme: bileşik hareketi kas kas izole hareketlere böler ---------- */
const isolates = (id, k) => EX[id].mus[k] === 1 && !EX[id].neutral && Object.entries(EX[id].mus).every(([m, c]) => !c || m === k || (c < 1 && (SMALL.includes(m) || m === PAIR[k])));
function isoParts(session, exId, gear = 'gym') {
  const e = EX[exId], it = session.items.find(i => i.ex === exId); if (!e || !it) return null;
  const rest = session.items.filter(i => i !== it), parts = [], lost = [];
  for (const [k, c] of Object.entries(e.mus).sort((a, b) => b[1] - a[1])) {
    if (!c) continue;
    const want = c === 1 ? Math.max(1, Math.round(it.sets)) : Math.max(1, Math.ceil(it.sets * c - .5)); // 2 set squat: 2 ön bacak, 1 kalça, 1 iç bacak
    if (c < 1 && SMALL.includes(k)) { lost.push(k); continue; }
    if (c < 1 && e.mus[PAIR[k]] === 1) { if (parts.reduce((n, i) => n + i.sets * (EX[i.ex].mus[k] || 0), 0) < it.sets * c) lost.push(k); continue; } // göğsün öbür başının payı gelen göğüs hareketinden karşılanır, ayrı hareket istemez
    const fits = k !== 'lats' || !LAT_PLANE[exId] ? id => isolates(id, k) : LAT_PLANE[exId] === 'frontal' ? id => id === 'flapf' : id => e.mus.biceps && ['flaps', 'spullover'].includes(id); // kanat kendi düzleminde kalır: row oturarak pullover'a bölünür, pulldown'ın önerilecek izolesi yok, bölünmez
    const had = rest.filter(i => EX[i.ex] && fits(i.ex)).sort((a, b) => EX[b.ex].fit - EX[a.ex].fit)[0]; // zaten izole hareketi varsa ona set ekle
    if (had && it.sets * c <= .5 && k !== 'adds') { lost.push(k); continue; } // kendi hareketi olan kasın yarım seti tam sete yuvarlanmaz. İç bacak hariç: leg press onu ön bacak kadar büyütüyor (Kinoshita 2026), silinince haftada 1-2 set eksiliyordu
    const give = a => a.reduce((n, i) => n + i.sets * (EX[i.ex]?.mus[k] || 0), 0), mine = k === 'rdelt' && !aimsAt(e, k), fresh = mine ? give(parts) : 0, spare = mine ? give(rest) + fresh : 0; // row'un arka omuz payı: seansın kalanı o kadar set veriyorsa yeni set yazılmaz, yetmiyorsa yalnızca eksiği yazılır
    if (spare && spare >= it.sets * c - .5) { if (fresh < it.sets * c) lost.push(k); continue; } // eksik yarım set tam sete yuvarlanmaz
    const pick = had ? had.ex : POOL.filter(x => fits(x.id) && x.fit >= 5 && x.id !== exId && canDo(x.id, gear)).sort((a, b) => BEST[k]?.includes(b.id) - BEST[k]?.includes(a.id) || b.fit - a.fit)[0]?.id;
    if (pick) parts.push({ k, ex: pick, sets: Math.max(1, Math.floor(want - spare)), add: !!had }); else lost.push(k);
  }
  if (lost.some(k => MUSCLES[k].w && aimsAt(e, k))) return null; // ana hedefin karşılığı yoksa bölünmez: evde row'un yerine kanatsız hareketler gelmesin
  return parts.length > 1 && e.mus[parts[0].k] === 1 ? { parts, lost } : null;
}
function applyIso(session, exId, parts) {
  const at = session.items.findIndex(i => i.ex === exId), old = session.items[at], fresh = [];
  for (const x of parts) { const had = session.items.find(i => i.ex === x.ex); if (had) had.sets += x.sets; else fresh.push({ ex: x.ex, raw: '', sets: x.sets, reps: old.reps, rir: old.rir, rest: old.rest }); }
  session.items.splice(at, 1, ...fresh);
}

/* ---------- kanadın iki düzlemi: ekranda iki parça, toparlanmada ve puanda tek kas ---------- */
const otherPlane = p => p === 'frontal' ? 'sagittal' : 'frontal';
/* Haftalık kanat setlerinin düzlemlere dağılımı. rest: geniş tutuş row gibi düzlemi yazılmayanlar */
function latSets(m) {
  const out = { frontal: 0, sagittal: 0, rest: 0 }; for (const [id, n] of Object.entries(m.from)) out[LAT_PLANE[id] || 'rest'] += n; return out;
}
const latMissing = m => m.freq && m.planes?.length === 1 ? otherPlane(m.planes[0]) : null; // çalışan kanadın hiç çalışmayan düzlemi
const latAided = m => m.freq > 0 && m.planes?.length === 0; // yalnızca geniş tutuş row'ların yarım setleri var, iki düzlemde de kendi hareketi yok
/* Eksik düzlem için yapılabilecek şey, çalışılan yere göre */
const planeTip = (missing, gear) => missing === 'sagittal' ? gear === 'home' ? $t`Aynı toplam setle yanına dambıl row eklemek kanadın farklı bölgelerini de hedefler.` : $t`Aynı toplam setle yanına dar tutuş row eklemek kanadın farklı bölgelerini de hedefler.`
  : gear === 'home' ? $t`Dambıl ve sehpayla yapılacak iyi bir frontal kanat hareketi bilmiyorum. Barfiks demirin varsa geniş tutuş barfiks ekleyebilirsin.`
  : $t`Aynı toplam setle yanına geniş tutuş pulldown eklemek kanadın farklı bölgelerini de hedefler.`;
/* Haritadaki parçanın durumu: eksik düzlem sarı, çalışan parça kasın kendi durumunda */
const partState = (m, plane) => plane && (plane === latMissing(m) || (latAided(m) && m.state === 'good')) ? 'low' : m.state;
/* p programı q olunca hiç çalıştırılmaz hâle gelen düzlemler */
const planesIn = p => new Set(p.sessions.filter(s => s.days.length).flatMap(s => s.items.map(i => LAT_PLANE[i.ex]).filter(Boolean)));
const planesLost = (p, q) => { const left = planesIn(q); return [...planesIn(p)].filter(x => !left.has(x)); };

if (typeof module !== 'undefined') module.exports = { HOLDS, isolates, betterOf, weakOf, shake, sideMuscles, restOf, BAR, latSets, latMissing, latAided, planeTip, partState, planesLost, toLang, minutesOf, dayLoad, TIME_SETS, shiftDays, kindOf, systemOf, bestOfSystem, isoParts, applyIso, parse, parseSets, matchExercise, serialize, analyze, suggest, focusCheck, verdict, stimulus, ATROPHY, nearOf, topUp, swapIn, polish, refine, choices, worthOf, nearUp, easeOff, oftenOf, fasterSystems, fillSystem, buildPlan, DAYS_FOR, GEAR_PICKS, canDo, DAYS, CATS };
