/* Metin -> program -> puan. Arayüzden bağımsızdır, test.js ile test edilir. */
if (typeof require !== 'undefined' && typeof MUSCLES === 'undefined') Object.assign(globalThis, require('./data.js'));

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const DAY_WORDS = {
  pazartesi: 0, pzt: 0, pts: 0, monday: 0, mon: 0, sali: 1, sal: 1, tuesday: 1, tue: 1,
  carsamba: 2, car: 2, crs: 2, wednesday: 2, wed: 2, persembe: 3, per: 3, prs: 3, thursday: 3, thu: 3,
  cuma: 4, cum: 4, friday: 4, fri: 4, cumartesi: 5, cmt: 5, cts: 5, saturday: 5, sat: 5, pazar: 6, paz: 6, sunday: 6, sun: 6,
};
/* Gün yazılmamışsa antrenmanlar haftaya böyle dağıtılır */
const SLOTS = [[], [0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 4, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]];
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
  benchpress: 'bench press', legpress: 'leg press', legcurl: 'leg curl', situp: 'sit up', situps: 'sit up', tbar: 't bar', stepup: 'step up',
  db: 'dumbbell', dumbell: 'dumbbell', dumble: 'dumbbell', dumbel: 'dumbbell', dambil: 'dumbbell', dumbbells: 'dumbbell', bb: 'barbell', barbel: 'barbell', halter: 'barbell',
  presi: 'press', pres: 'press', makinesi: 'machine', makinede: 'machine', makina: 'machine', kabloda: 'cable', lats: 'lat', raises: 'raise', rows: 'row', curls: 'curl',
  extensions: 'extension', ekstansiyon: 'extension', ekstensiyon: 'extension', egzersizi: '', hareketi: '',
  benc: 'bench', bencpres: 'bench press', bencpress: 'bench press', skuat: 'squat', skuvat: 'squat', skwat: 'squat', squad: 'squat', dedlift: 'deadlift', detlift: 'deadlift',
  inklayn: 'incline', inclayn: 'incline', dambel: 'dumbbell', reys: 'raise', reyz: 'raise', kurl: 'curl', flay: 'fly', kalf: 'calf', makine: 'machine', kablo: 'cable' };
const SPLIT_KEYS = Object.keys(SPLITS).filter(k => k.length > 6 && SPLITS[k].includes(' '));
const splitWord = t => t in SPLITS ? SPLITS[t] : SPLITS[SPLIT_KEYS.find(k => near(k, t))] ?? t;
const toks = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').flatMap(t => splitWord(t).split(' ')).filter(Boolean);

function near(a, b) { // tek harflik yazım hatası
  if (a === b) return true;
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
  INDEX = INDEX || EXERCISES.flatMap(e => [e.name, ...e.aliases].map(a => ({ id: e.id, t: toks(a) })));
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
    if (s > score) { score = s; best = a; }
  }
  return best && best.id;
}

function parseSets(raw) {
  let s = norm(raw), m;
  const o = { sets: null, reps: null, rir: null, rest: null };
  const cut = re => { const r = s.match(re); if (r) s = s.replace(re, ' '); return r; };
  const range = (a, b) => b ? [Math.min(+a, +b), Math.max(+a, +b)] : [+a, +a];
  const mid = (a, b) => b ? (+a + +b) / 2 : +a, dot = x => x.replace(',', '.'); // "2-3 set" 2,5 set sayılır ve metne öyle yazılır

  if ((m = cut(/tukenise?\s*(\d)\s*(?:tekrar|rep)?\s*kala/))) o.rir = +m[1];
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
  else if ((m = cut(/(\d+)\s*x\s*(\d+)((?:\s*[,\/]\s*\d+)+)/))) {
    const r = [m[2], ...m[3].match(/\d+/g)].map(Number); o.sets = +m[1]; o.reps = [Math.min(...r), Math.max(...r)];
  } else if ((m = cut(/(?<![\d.,])(\d[.,]5|\d+)(?:\s*-\s*(\d+))?\s*(?:set|sets|seri)\b\s*(?:x|,|:)?\s*(\d+)(?:\s*-\s*(\d+))?\s*(?:tekrar|reps?|tk)?/))) {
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
  const lines = String(text).split(/\r?\n/).map(l => l.replace(/^[\s•·▪●\-–>#]+/, '').replace(/^\d+[.)]\s+(?=\D)/, m => /g[uü]n/i.test(l) ? m : '').trim());
  const pairs = lines.map(l => [...norm(l).matchAll(LOG_PAIR)]), first = pairs.filter(p => p.length).map(p => p[0]);
  const loads = first.filter(p => load(p)).length;
  if (!loads || first.filter(p => +p[1] <= 6 && !load(p)).length > loads) return null;
  const XN = /(?:^|\s)x\s*(\d)(?=\s|$)/, marks = lines.some(l => XN.test(norm(l))); // "x2" kullanan biri yazmadığında 1 seti kastediyordur
  const run = (n, ps) => { let c = ps.length ? 1 : 0; while (c < ps.length && /^[\s,;/]*$/.test(n.slice(ps[c - 1].index + ps[c - 1][0].length, ps[c].index))) c++; return c; }; // "60x10 70x8 80x6" = 3 set
  const out = []; let last = null, assumed = 0, combo = false;
  lines.forEach((line, i) => {
    const n = norm(line), t = toks(line), day = t[0] in DAY_WORDS || /^(?:gun|day)\s*\d|^\d+\s*\.?\s*gun\b|\beod\b|gun asiri|gunde bir|^dongu/.test(n);
    if (!line || day || /^(isinma|warm ?up|soguma)/.test(n)) { out.push(line); if (day) last = null; return; }
    const std = pairs[i].find(p => !load(p) && +p[1] <= 6), sets = n.match(XN) || n.match(/\b(\d)\s*set\b/), listed = marks ? 1 : Math.max(1, run(n, pairs[i]));
    const reps = pairs[i].map(p => +p[2]), said = n.match(/\d(?:kg|kilo)?\s*(?:y?l[ae]|ile)\s+(\d{1,2})(?![\d.,]|\s*x)/); // "66yla 11"
    if (said) reps.push(+said[1]);
    const at = n.search(/(?:^|\s)x\s*\d(?=\s|$)|\d/), head = (at < 0 ? line : line.slice(0, at)).trim(), rir = parseSets(line).rir;
    if (!/[a-z]{2}/.test(norm(head))) { // ad yok: önceki hareketin devamı
      if (last && reps.length) { last.reps.push(...reps); last.rir = rir ?? last.rir; } else out.push(line);
      return;
    }
    const parts = head.split('+').map(x => x.trim()), id = matchExercise(parts[0]);
    const heading = t.filter(w => !/^x?\d+x?$/.test(w)).every(w => HEAD_WORDS.has(w) || w in DAY_WORDS);
    if (heading || (!id && !reps.length && !sets)) { out.push(line); return; } // gün başlığı, ayar ya da serbest not
    if (parts.length > 1 && id && matchExercise(parts[1])) combo = true;
    if (!std && !sets && listed === 1) assumed++;
    last = { name: id ? parts[0] : head, sets: std ? +std[1].replace(',', '.') : sets ? +sets[1] : listed, reps, rir }; out.push(last);
  });
  return { assumed, combo, text: out.map(x => typeof x === 'string' ? x
    : `${x.name} ${x.reps.length ? `${x.sets}x${Math.min(...x.reps)}-${Math.max(...x.reps)}` : `${x.sets} set`}${x.rir != null ? ` RIR ${x.rir}` : ''}`).join('\n') };
}

function parse(text) {
  const sessions = [], notes = [], def = {}, log = fromLog(text);
  if (log) {
    notes.push(`Bunu antrenman günlüğü olarak okudum: "80x9" 80 kiloyla 9 tekrar, "x2" 2 set.${log.assumed ? ` Set yazmadığın ${log.assumed} hareketi 1 set saydım.` : ''}`);
    if (log.combo) notes.push('"+" ile yazdığın ikinci hareketi aynı setin devamı saydım. Ayrı set yapıyorsan alt satıra yaz.');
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
    if (!cur) open('Antrenman', null);
    if (!p.sets) notes.push(`"${raw.trim()}" için set sayısı yazmıyor, 3 set varsaydım.`);
    cur.items.push({ ex: id, raw: raw.trim(), sets: p.sets || 3, reps: p.reps, rir: p.rir, rest: p.rest });
    return true;
  };

  for (let line of String(text).split(/\r?\n/)) {
    line = line.replace(/^[\s•·▪●\-–>#]+/, '').replace(/^\d+[.)]\s+(?=\D)/, m => /g[uü]n/i.test(line) ? m : '').trim();
    if (!line || /^(isinma|warm ?up|soguma|cool ?down)/.test(norm(line))) continue;
    const t = toks(line.replace(/\([^)]*\)/g, m => /\d|pzt|sal|[çc]ar|per|cum|cmt|paz/i.test(m) ? m : ' ') || line), p = parseSets(line);
    const headDays = line.includes(':') ? toks(line.split(':')[0]).filter(w => w in DAY_WORDS) : []; // "Pazartesi: Salı ekibi" yalnızca pazartesidir
    const days = [...new Set((headDays.length ? headDays : t.filter(w => w in DAY_WORDS)).map(w => DAY_WORDS[w]))];
    /* haftaya bağlı olmayan düzenler: "Döngü: 4 gün", "FBEOD", "gün aşırı", "2 günde bir" */
    const nl = norm(line), cyc = nl.match(/^dongu\s*:?\s*(\d+)|^(\d+)\s*gunluk\s*dongu/), every = nl.match(/\b(\d)\s*gunde\s*(?:bir|1)\b/);
    if (cyc) { cycle = Math.min(14, Math.max(1, +(cyc[1] || cyc[2]))); continue; }
    if (!headDays.length && !/^gun\s*\d[^:]*:/.test(nl) && (/\b(fb)?eod\b|every other day|gun asiri/.test(nl) || (every && +every[1] > 1))) {
      eod = every ? +every[1] : 2;
      if (!p.sets) { if (cur && !cur.items.length) cur = null; open(line.includes(':') && line.split(':')[1].trim() || (/eod/.test(nl) || /full|tum/.test(nl) ? 'Full body' : 'Antrenman'), null); continue; }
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
      rest.split(/[;•+]|,(?!\s*\d)/).forEach(x => x.trim() && addItem(x));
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
      const only = words.every(w => ['ppl', 'ulppl', 'pplul', 'pplpp', 'pplppl', 'arnold', 'haftada', 'program', 'programi', 'programim', 'split', 'kez', 'kere', 'defa', 'x', 'gun'].includes(w));
      if (only && !days.length && !num) { if (n && words.includes('gun')) total = n; else if (n && n <= 4) repeat = n; continue; }
      let name = line.replace(/:$/, '');
      if ((days.length || num) && colon > 0) name = line.slice(colon + 1).trim() || name;
      open(name, days.length ? days : null, { n: num && +(num[1] || num[2]), multi, times: n || 0 });
      if (num) numbered = true;
      idx++;
      continue;
    }
    if (!addItem(line)) notes.push(`"${line}" satırını anlayamadım, atladım.`);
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
    cycle = Math.min(14, top); notes.push(`Programı ${cycle} günde bir başa dönen döngü olarak okudum.`); // "Gün 1 push ... Gün 4 dinlenme"
  }
  if (cycle) {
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
      if (!ask) notes.push(`Gün yazmadığın için antrenmanları ${plan.map(d => DAYS[d]).join(', ')} olarak yerleştirdim. Antrenmana dokunup değiştirebilirsin.`);
    }
  }
  return { sessions: used.map(({ name, days, items }) => ({ name, days: [...new Set(days)].filter(d => d >= 0 && d < (cycle || 7)).sort((a, b) => a - b), items })), def, notes, cycle: cycle || 7, ask };
}

const dayName = (d, cycle) => cycle === 7 ? DAYS[d] : `Gün ${d + 1}`;
const fmtReps = r => !r ? '' : r[0] === r[1] ? `${r[0]}` : `${r[0]}-${r[1]}`;
const fmtRest = s => s >= 60 ? `${+(s / 60).toFixed(1)} dk` : `${s} sn`;
/* Metne yazılınca set ya da dinlenme günü sanılacak adları ayıklar */
const cleanName = n => { const c = (n || '').replace(/:|\d+\s*[x×*]\s*\d*|\d+\s*set\S*/gi, ' ').replace(/\s+/g, ' ').trim(); return !c || toks(c).some(w => OFF_WORDS.includes(w)) ? 'Antrenman' : c; };
function serialize(p) {
  const out = p.sessions.map(s => [
    `${s.days.map(d => dayName(d, p.cycle || 7)).join(', ') || 'Gün seçilmedi'}: ${cleanName(s.name)}`,
    ...s.items.map(i => !i.ex ? i.raw : [EX[i.ex].name, i.reps ? `${i.sets}x${fmtReps(i.reps)}` : `${i.sets} set`,
      i.rir != null ? `RIR ${i.rir}` : '', i.rest ? `dinlenme ${fmtRest(i.rest)}` : ''].filter(Boolean).join(' ')),
  ].join('\n'));
  const d = p.def, tail = [d.reps && `Tekrar ${fmtReps(d.reps)}`, d.rir != null && `RIR ${d.rir}`, d.rest && `Dinlenme ${fmtRest(d.rest)}`].filter(Boolean);
  return [(p.cycle || 7) !== 7 && `Döngü: ${p.cycle} gün`, ...out, tail.join('\n')].filter(Boolean).join('\n\n');
}

/* ---------- model ---------- */
const lerp = (pts, x) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (x - a) / (c - a);
  }
  return pts[pts.length - 1][1];
};
const clamp = x => Math.max(0, Math.min(1, x));
/* Seans uyarısı: 1 set = 1 birim, 6 set = 2 birim */
const stimulus = s => s <= 0 ? 0 : s < 1 ? s : 1 + Math.log(s) / Math.log(6);
/* 3 set haftada 1 = koruma olacak şekilde: 5 uyarısız günün kaybı 3 setlik uyarıya eşit */
const ATROPHY = stimulus(3) / 5;
const NET_TARGET = 3.6; // haftada 3 x ~2 set civarı
/* İlk set en pahalısı: tek setten bile ertesi güne tam toparlanılmaz. 24 saat sonra düşüş Refalo 2023 (6 set, 1 tekrar kala) ve McLester 2003'te (3 set) ölçüldü, tek set için ölçüm yok. Beardsley tablolarında 24 saatte 1-1,5 set çıkıyor ama tükenişe yakın 1 setin her gün toparlanacağını düşünmüyor */
const recoveryDays = s => lerp([[0, 0], [1, 1.1], [2, 1.6], [3, 2], [4, 2.4], [6, 3.2], [9, 4.3], [14, 6], [20, 7]], s);
const effort = rir => lerp([[0, 1], [1, 1], [2, .92], [3, .75], [4, .5], [5.5, .1], [7, 0]], rir);
const effortScore = rir => lerp([[0, .95], [.5, 1], [2, 1], [3, .75], [4, .45], [5.5, .1], [7, 0]], rir);
const failCost = rir => lerp([[0, 1.15], [1, 1], [3, .85]], rir);
const repScore = r => lerp([[1, .2], [3, .6], [5, 1], [8, 1], [10, .92], [12, .82], [15, .65], [20, .45], [30, .2]], r);
const restScore = s => lerp([[30, 0], [60, .4], [90, .85], [120, .95], [150, 1]], s);
/* Pelland 2025'te en iyi uyan eğri 1/frekans biçiminde: 1 -> 2 farkı, 2 -> 3 farkının 3 katı.
   Haftada 1'in değeri (.3) tercih, aradaki oran veriden. 5 ve üstü: ek fayda yok, toparlanma payı azalır. */
const FREQ = [0, .3, .825, 1, 1, .95, .9, .85];
/* recoveryDays'in tersi: bu kadar günde kaç set toparlanır */
const setsIn = days => lerp([[0, 0], [1.1, 1], [1.6, 2], [2, 3], [2.4, 4], [3.2, 6], [4.3, 9], [6, 14], [7, 20]], days);
const OVERLAP = .7; // ertesi gün aynı kasa verilen uyarının ne kadarı sayılır: kas önceki günün etkisiyle hâlâ çalıştığı için %20-40'ı boşa gider (Beardsley, Hypertrophy Past and Present 8. bölüm)
const USEFUL = 6; // bir antrenmanda bunun üstü boşa sayılır
const nearOf = (k, focus = []) => focus.includes(k) ? .85 : MUSCLES[k].w === 1 ? .7 : .5; // sınırın en az ne kadarı yapılsın; büyük kaslarda daha yakın

const CATS = [
  { id: 'vol', name: 'Toparlanabilir hacim', short: 'Hacim', max: 25, color: 'red' },
  { id: 'freq', name: 'Frekans', short: 'Frekans', max: 20, color: 'blue' },
  { id: 'net', name: 'Haftalık net uyarı', short: 'Net uyarı', max: 15, color: 'yellow' },
  { id: 'rir', name: 'Tükenişe yakınlık', short: 'Tükeniş', max: 15, color: 'yellow' },
  { id: 'fit', name: 'Hareket seçimi', short: 'Hareket', max: 10, color: 'green' },
  { id: 'full', name: 'Kas kapsamı', short: 'Kapsam', max: 10, color: 'green' },
  { id: 'rep', name: 'Tekrar ve dinlenme', short: 'Tekrar', max: 5, color: 'white' },
];

function analyze(program, fallback = {}) {
  const def = { ...DEFAULTS, ...fallback, ...program.def };
  const L = program.cycle || 7, week = 7 / L; // döngü uzunluğu ve haftada kaç döngü döndüğü
  const mus = {}, keep = def.keep || []; // keep: kullanıcının koruma düzeyinde bıraktığı kaslar, puana hiç katılmaz
  for (const k in MUSCLES) mus[k] = { id: k, days: Array.from({ length: L }, () => ({ sets: 0, eff: 0, fat: 0 })), from: {} };
  const q = { n: 0, w: 0, rir: 0, fit: 0, rep: 0, rest: 0, restW: 0 };

  for (const s of program.sessions) for (const d of s.days) for (const it of s.items) {
    const ex = EX[it.ex]; if (!ex || ex.neutral) continue;
    const rir = it.rir ?? def.rir, reps = it.reps || def.reps, rest = it.rest ?? def.rest;
    q.n += it.sets; const top = Math.max(...Object.values(ex.mus));
    if (!Object.keys(ex.mus).every(k => ex.mus[k] < top || keep.includes(k))) { // yalnızca korumadaki kas için yapılan hareket kalite puanlarına da karışmaz
      q.w += it.sets; q.rir += it.sets * effortScore(rir); q.fit += it.sets * clamp((ex.fit - 4) / 6);
      q.rep += it.sets * repScore((reps[0] + reps[1]) / 2); q.rest += it.sets * restScore(rest);
    }
    for (const [k, c] of Object.entries(ex.mus)) {
      if (!c) continue;
      if (Object.values(ex.mus).includes(1)) mus[k].real = true; // abductor, chop gibi bölgesel hareketler tek başına kası çalışmış saydırmaz
      const day = mus[k].days[d];
      day.sets += it.sets * c; day.eff += it.sets * c * effort(rir); day.fat += it.sets * c * ex.fat * failCost(rir);
      mus[k].from[it.ex] = (mus[k].from[it.ex] || 0) + it.sets * c;
    }
  }

  for (const k in mus) {
    const m = mus[k], least = k === 'fdelt' ? .5 : 1, on = m.days.map((d, i) => m.real && d.sets >= least ? i : -1).filter(i => i >= 0);
    m.freq = on.length * week;
    m.weekly = m.days.reduce((a, d) => a + d.sets, 0);
    m.perSession = on.length ? on.reduce((a, d) => a + m.days[d].sets, 0) / on.length : 0;
    const cover = new Set(on.flatMap(d => [d, (d + 1) % L]));
    m.cover = m.days.map((_, i) => cover.has(i));
    /* tükenişten uzak set uyarı vermez: frekans, hacim ve eksik kas puanı da ona göre düşer */
    const real = on.length ? clamp(on.reduce((a, d) => a + m.days[d].eff, 0) / on.reduce((a, d) => a + m.days[d].sets, 0) / .75) : 0;
    m.freqScore = real * lerp(FREQ.map((v, i) => [i, v]), m.freq) * (on.length ? .7 + .3 * cover.size / Math.min(L, 2 * on.length) : 0);
    const fat = on.reduce((a, d) => a + m.days[d].fat, 0) / Math.max(1e-9, on.reduce((a, d) => a + m.days[d].sets, 0)), near = Math.min(L, ...on.map((d, i) => on.length === 1 ? L : (on[(i + 1) % on.length] - d + L) % L));
    m.max = on.length ? Math.max(.5, Math.floor(Math.min(USEFUL, setsIn(near / (MUSCLES[k].rec || 1) / def.recovery) / fat) * 2 + .05) / 2) : 0; // en kısa arada toparlanabilecek set
    const needOf = d => recoveryDays(m.days[d].fat) * (MUSCLES[k].rec || 1) * def.recovery;
    const pile = Math.max(1, on.reduce((a, d) => a + needOf(d), 0) / L); // gereken dinlenme döngüye sığmıyorsa yorgunluk hiç sıfırlanmaz, birikir
    let vol = 0, w = 0, stim = 0, ready = 0; m.tired = []; m.tight = 0;
    on.forEach((d, i) => {
      const D = m.days[d], gap = on.length === 1 ? L : (on[(i + 1) % on.length] - d + L) % L;
      const need = needOf(d), alone = Math.min(1, (gap / need) ** 1.5), rec = alone / pile;
      const junk = Math.min(1, USEFUL / D.sets);
      const dose = keep.includes(k) ? 1 : lerp([[0, 0], [nearOf(k), .85], [1, 1]], D.sets / m.max); // toparlanabildiğin sürece her ek set puan getirir, sınırda tam puan
      vol += D.sets * rec * junk * dose; w += D.sets;
      const fresh = on.length > 1 && (d - on[(i + on.length - 1) % on.length] + L) % L < 2 ? OVERLAP : 1; // bir önceki antrenmanın etkisi sürüyor mu
      stim += stimulus(D.eff) * rec * fresh; ready += rec / on.length;
      if (need > gap + .01) m.tight++; // sınırın biraz üstü; tahmin payı olduğu için ancak %10 aşınca uyarılır
      if (alone < .85) m.tired.push({ day: d, gap, need });
    });
    m.freqPlan = m.freqScore; m.freqScore *= on.length ? ready : 0; // toparlanmadan yapılan antrenman frekans sayılmaz
    m.volScore = w ? real * vol / w : 0;
    m.net = on.length ? (stim - ATROPHY * (L - cover.size)) * week : 0;
    m.netScore = clamp(m.net / NET_TARGET);
    m.have = m.freq ? real * (m.net >= 1 ? 1 : .5) : clamp(m.weekly * week / 2) * .5;
    if (keep.includes(k) && on.length) { // kaybı karşılayacak uyarı varsa korumadaki kas eksik sayılmaz
      const held = real * clamp(stim / Math.max(1e-9, ATROPHY * (L - cover.size)));
      m.held = held > .99; m.freqScore = Math.max(m.freqScore, held); m.netScore = Math.max(m.netScore, held); m.have = Math.max(m.have, held);
    }
    m.score = Math.round(100 * (20 * m.freqScore + 25 * m.volScore + 15 * m.netScore) / 60);
    m.state = !m.freq ? 'none' : m.tired.length || m.perSession > 8 ? 'over' : m.score >= 75 && (m.held || m.perSession >= .6 * nearOf(k) * m.max) ? 'good' : 'low';
  }

  const keys = Object.keys(MUSCLES).filter(k => MUSCLES[k].w), scored = keys.filter(k => !keep.includes(k)), W = scored.reduce((a, k) => a + MUSCLES[k].w, 0);
  const avg = f => scored.reduce((a, k) => a + MUSCLES[k].w * mus[k][f], 0) / W;
  const have = avg('have'), breadth = Math.min(1, have / .6), n = q.w || 1; // tek kaslık program kalite puanlarını toplayamasın
  const part = { freq: avg('freqScore'), vol: avg('volScore'), net: avg('netScore'), rir: q.rir / n * breadth, fit: q.fit / n * breadth,
    full: have, rep: (q.rep / n * .6 + q.rest / n * .4) * breadth };
  const cats = CATS.map(c => ({ ...c, part: part[c.id], pts: c.max * part[c.id] }));
  for (const k in mus) { mus[k].weekly *= week; for (const e in mus[k].from) mus[k].from[e] *= week; }
  return { cycle: L, total: q.n ? Math.round(cats.reduce((a, c) => a + c.pts, 0)) : 0, raw: cats.reduce((a, c) => a + c.pts, 0), cats, mus, keys, scored, def,
    sets: q.n, days: new Set(program.sessions.flatMap(s => s.days)).size };
}

function verdict(t, worn = 0) { // worn: toparlanamayan kas sayısı. 3 ve üstünde puan yüksek olsa da "optimale yakın" denmez
  if (worn >= 3) t = Math.min(t, 81);
  return t >= 92 ? 'Optimal' : t >= 82 ? 'Optimale yakın' : t >= 68 ? 'İyi temel, düzeltilecek yeri var' : t >= 40 ? 'Optimalden uzak' : 'Baştan kurmaya değer';
}

/* ---------- öneriler: her biri programa gerçekten uygulanıp yeniden puanlanır ---------- */
const clone = p => JSON.parse(JSON.stringify(p));
const eachItem = (p, f) => p.sessions.forEach(s => s.items.forEach(i => EX[i.ex] && f(i, s)));
const BEST = { chest: ['pecdeck', 'incmpress'], lats: ['flapf', 'flaps'], uback: ['kelso', 'csrow'], sdelt: ['mlateral'], rdelt: ['revpec'], biceps: ['preacher', 'ccurl'],
  triceps: ['pushdown', 'ohext'], quads: ['legext', 'legpress'], hams: ['slcurl', 'hipext'], glutes: ['hipthrust'], calves: ['scalf'], abs: ['crunch'], adds: ['adductor'], fdelt: ['mohp'] };
const isMain = (id, k) => EX[id] && EX[id].mus[k] === 1;

const moreTired = (a, b) => a.keys.some(x => a.mus[x].tired.length > b.mus[x].tired.length);
const suits = (s, k) => { const t = kindOf(s.name); return t ? PARTS[t].plan.includes(k === 'fdelt' ? 'sdelt' : k) : s.items.some(i => EX[i.ex]?.mus[k]); };
/* Puana katkısı az diye kas yetersiz bırakılmasın: çalıştığı günlere, iyi duruma gelene kadar en çok 3 set eklenir.
   Gelemiyorsa (haftada 1 gün gibi) hiç eklenmez, orada çözüm set değil frekans */
function topUp(program, opts = {}, only) {
  let p = clone(program), r = analyze(p, opts); const done = [], cap = opts.cap || 24, gear = opts.gear || 'gym', picks = GEAR_PICKS[gear];
  const tired = moreTired;
  for (let turn = 0; turn < 2; turn++) for (const k of r.keys) { // ikinci tur: bir kasa eklenen set öbürünü de değiştirmiş olabilir
    if (!['low', 'none'].includes(r.mus[k].state) || r.mus[k].held || opts.skip?.includes(k) || (only && !only.includes(k))) continue;
    const alone = EXERCISES.filter(x => x.mus[k] === 1 && isolates(x.id, k) && x.fit >= 5 && canDo(x.id, gear)).sort((a, b) => b.fit - a.fit).map(x => x.id);
    for (const solo of [false, true]) { // önce eldeki hareketler; yardımcı kası yoruyorsa izole hareket
      const q = clone(p), list = solo ? alone : picks[k]; let ok = false;
      for (let n = 0; n < 3 && !ok; n++) { let put = 0;
        for (const s of q.sessions) if (s.days.length && s.items.reduce((a, i) => a + i.sets, 0) < cap && suits(s, k)) {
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
  const want = k => nearOf(k, focus), tight = (a, b) => a.keys.some(x => a.mus[x].tight > b.mus[x].tight);
  for (let n = 0; n < 80; n++) {
    const k = r.keys.filter(k => !stuck.has(k) && !keep.includes(k) && r.mus[k].freq && r.mus[k].perSession < want(k) * r.mus[k].max - .01)
      .sort((a, b) => want(b) - want(a) || r.mus[a].perSession / r.mus[a].max - r.mus[b].perSession / r.mus[b].max)[0]; if (!k) break;
    const alone = EXERCISES.filter(x => isolates(x.id, k) && x.fit >= 8 && canDo(x.id, gear)).sort((a, b) => b.fit - a.fit).map(x => x.id); let ok = false;
    for (const list of [picks[k], alone]) { const q = clone(p); let put = 0;
      for (const s of q.sessions) if (s.days.length && suits(s, k) && s.items.reduce((a, i) => a + i.sets, 0) < cap) {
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
  let p = clone(program), r = analyze(p, opts); const cap = opts.cap || 20, size = s => s.items.reduce((a, i) => a + i.sets, 0);
  const worse = (t, r, k) => t.keys.some(x => x !== k && ((r.mus[x].state === 'good' && t.mus[x].state !== 'good') || (r.mus[x].freq && !t.mus[x].freq)));
  const only = (s, it) => r.keys.some(x => isMain(it.ex, x) && !s.items.some(i => i !== it && isMain(i.ex, x) && (isolates(i.ex, x) || !isolates(it.ex, x)))); // kasın doğrudan çalıştıran son hareketi çıkmaz
  for (const k of r.keys.filter(k => r.mus[k].state === 'low' && !r.mus[k].held)) {
    let q = topUp(p, { ...opts, cap: cap + 2 }, [k]).program, ok = true;
    for (const s of q.sessions) while (ok && size(s) > cap) { let best = null;
      s.items.forEach((it, i) => { if (isMain(it.ex, k) || (it.sets <= 1 && only(s, it))) return; const old = s.items; s.items = old.map(x => ({ ...x })); if (it.sets > 1) s.items[i].sets--; else s.items.splice(i, 1);
        const t = analyze(q, opts); if (!worse(t, r, k) && (!best || t.raw > best.raw)) best = { raw: t.raw, items: s.items }; s.items = old; });
      if (best) s.items = best.items; else ok = false; }
    const t = ok && analyze(q, opts); if (t && t.mus[k].state === 'good' && t.raw >= r.raw - .5) { p = q; r = t; }
  }
  return p;
}
/* Son rötuş: bir seti başka bir kasa taşımak programı iyileştiriyorsa taşır. Setler tek tek eklendiği için ilk dağılım en iyisi olmayabilir */
function polish(program, opts = {}) {
  let p = clone(program); const picks = opts.picks || GEAR_PICKS[opts.gear || 'gym'], keep = opts.keep || [], focus = opts.focus || [];
  const value = r => r.raw - 2 * r.keys.filter(k => r.mus[k].tired.length).length - r.keys.filter(k => r.mus[k].tight).length - 1.5 * r.keys.filter(k => r.mus[k].state === 'low' && r.mus[k].freq >= 1.9).length - 3 * r.keys.filter(k => !r.mus[k].freq).length; // hiç çalışmamak, az çalışmaktan kötü
  let now = value(analyze(p, opts));
  for (let n = 0; n < 12; n++) { let best = null;
    p.sessions.forEach((s, si) => { if (!s.days.length) return; s.items.forEach((it, i) => { if (!EX[it.ex]) return;
      const from = Object.keys(MUSCLES).filter(k => isMain(it.ex, k)); if (from.some(k => focus.includes(k) || keep.includes(k))) return;
      if (it.sets <= 1 && from.some(k => !s.items.some(x => x !== it && isMain(x.ex, k)))) return; // kasın o günkü son hareketi kalır
      const base = s.items.map(x => ({ ...x })); if (base[i].sets > 1) base[i].sets--; else base.splice(i, 1);
      for (const k of Object.keys(BEST)) { if (from.includes(k) || keep.includes(k) || !suits(s, k) || !picks[k]) continue;
        const at = id => base.find(x => x.ex === id), id = [...picks[k]].sort((a, b) => (at(a)?.sets || 0) - (at(b)?.sets || 0))[0], had = at(id); if (had && had.sets >= 3) continue;
        const items = had ? base.map(x => x === had ? { ...x, sets: x.sets + 1 } : x) : [...base, { ex: id, raw: '', sets: 1, reps: [5, 8], rir: null, rest: null }];
        const old = s.items; s.items = items; const v = value(analyze(p, opts)); s.items = old;
        if (v > now + .1 && (!best || v > best.v)) best = { v, si, items }; } }); });
    if (!best) break; p.sessions[best.si].items = best.items; now = best.v;
  }
  return p;
}
/* Korumadaki kasa, korunmaya yeten en az set (haftada en az 3) */
function trimKept(program, opts = {}) {
  let p = clone(program), r = analyze(p, opts);
  for (const k of opts.keep || []) for (let go = r.mus[k].held; go;) { go = false;
    for (let si = 0; si < p.sessions.length && !go; si++) for (let i = p.sessions[si].items.length - 1; i >= 0 && !go; i--) { if (!isMain(p.sessions[si].items[i].ex, k)) continue;
      const q = clone(p), t = q.sessions[si].items; if (t[i].sets > 1) t[i].sets--; else t.splice(i, 1); if (!t.length) continue; const x = analyze(q, opts);
      if (x.mus[k].held && x.mus[k].weekly >= 3 && x.keys.every(m => m === k || x.mus[m].state === r.mus[m].state)) { p = q; r = x; go = true; } } }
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
      const main = r.keys.find(k => isMain(it.ex, k)), solo = main && !isolates(it.ex, main) && EXERCISES.filter(x => isolates(x.id, main) && x.fit >= 7 && canDo(x.id, gear)).sort((a, b) => b.fit - a.fit)[0]?.id;
      const ways = [q => { const t = q.sessions[si].items; if (t[i].sets > 1) t[i].sets--; else t.splice(i, 1); }];
      if (solo) ways.push(q => { const t = q.sessions[si].items, had = t.find(x => x.ex === solo); if (had) { had.sets += t[i].sets; t.splice(i, 1); } else t[i].ex = solo; });
      for (const way of ways) { const q = clone(p); way(q); if (!q.sessions[si].items.length) continue; const t = analyze(q, opts), x = extra(t);
        if (x < left - .01 && !t.keys.some(k => k !== 'fdelt' && r.mus[k].freq && !t.mus[k].freq) && (!best || t.raw > best.t.raw)) best = { q, t, x }; } }));
    if (!best) break; p = best.q; r = best.t; left = best.x;
  }
  return p;
}

/* Aynı antrenman üst üste günlere konmuşsa aradaki günleri boşaltır. Değişen bir şey yoksa null */
function spread(program) {
  const p = clone(program), L = p.cycle || 7; let cut = 0;
  for (const s of p.sessions) { const left = []; for (const d of s.days) if (left.some(x => (d - x + L) % L === 1 || (x - d + L) % L === 1)) cut++; else left.push(d); s.days = left; }
  return cut ? p : null;
}
function suggest(program, fallback) {
  const base = analyze(program, fallback), out = [];
  const add = (title, why, fn, min = .75) => {
    const p = clone(program); const q = fn(p) || p, r = analyze(q, fallback), gain = r.raw - base.raw;
    if (gain >= min && r.total >= base.total && serialize(q) !== serialize(program)) out.push({ title, why, program: q, gain: r.total - base.total, to: r.total });
  };
  const M = k => MUSCLES[k].name.toLocaleLowerCase('tr');
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ve ' + a[a.length - 1];

  const sys = systemOf(program), best = bestOfSystem(program, fallback);
  if (best) add(sys ? `${sys.name} programını en iyi hâline getir` : 'Günlerini bozmadan programını en iyi hâline getir', 'Günlerin ve antrenmanların aynı kalır. İyi hareketlerini korudum, eksik kasları ekledim, setleri toparlanabileceğin kadar yazdım.', () => best);
  if (out.length) out[0].keeps = true;

  const thin = spread(program); // aynı antrenman üst üste günlerde: set azaltmaktan önce araya gün koymak gerekir
  if (thin) { const r = analyze(thin, fallback); if (r.total > base.total) { out.unshift({ title: 'Araya bir gün koy', why: 'Aynı kasları üst üste günlerde çalıştırıyorsun. Ertesi gün çoğu kas toparlanmamış, önceki antrenmanın etkisi de geçmemiş olur. Bu yüzden ikinci antrenmanın bir kısmı boşa gider.', program: thin, gain: r.total - base.total, to: r.total, first: true }); } }

  const heavy = base.scored.filter(k => base.mus[k].tired.length || base.mus[k].perSession > 6);
  if (heavy.length) add('Seans başına seti azalt', `Bir sonraki antrenmana toparlanamayan ya da seansta 6 seti aşan kaslar: ${heavy.map(M).join(', ')}. Gerekirse kolu da yoran hareketi izole karşılığıyla değiştirdim.`, p => {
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
    return easeOff(p, fallback);
  }, 0);

  const miss = base.scored.filter(k => !base.mus[k].freq && BEST[k]);
  if (miss.length) add(`Eksik kasları ekle: ${list(miss.map(M))}`, 'Antrenmanlarına süre yettiğince 1-2 set ekledim.', p => {
    const cap = Math.max(TIME_SETS[fallback?.time] || 20, 0), room = s => cap - s.items.reduce((a, i) => a + i.sets, 0);
    const L = p.cycle || 7, days = p.sessions.filter(s => s.days.length); if (!days.length) return;
    miss.forEach(k => { const seen = new Set(), own = days.filter(s => suits(s, k));
      (own.length ? own : days).forEach(s => { if (s.days.some(d => seen.has(d) || seen.has((d + L - 1) % L) || seen.has((d + 1) % L)) || seen.size >= 3) return;
        const sets = Math.min(2, room(s)), had = s.items.find(i => i.ex === BEST[k][0]); if (sets < 1) return;
        s.days.forEach(d => seen.add(d)); if (had) had.sets += sets; else s.items.push({ ex: BEST[k][0], raw: '', sets, reps: [5, 8], rir: null, rest: null }); }); });
  });

  const room = { ...fallback, skip: fallback?.keep, cap: TIME_SETS[fallback?.time] }, top = topUp(program, room), filled = top.done.filter(k => base.mus[k].freq);
  if (filled.length) add(`Yetersiz kasları tamamla: ${list(filled.map(M))}`, 'Çalıştıkları antrenmanlara, toparlanabileceğin kadar set ekledim.', () => topUp(program, room, filled).program, 0);

  const more = nearUp(program, { ...fallback, cap: TIME_SETS[fallback?.time] || 20 });
  if (more.done.length) add(`Toparlanma payın var: ${list(more.done.map(M))}`, 'Bu kaslarda sonraki antrenmana kadar toparlanabileceğin setin epey altındasın. Sınırı aşmadan set ekledim, olabildiğince farklı bir hareketle.', () => more.program);

  const weak = new Set(); eachItem(program, i => { if (EX[i.ex].alt) weak.add(i.ex); });
  if (weak.size) add('Zayıf hareketleri değiştir', [...weak].slice(0, 3).map(id => `${EX[id].name} yerine ${EX[EX[id].alt].name}`).join('; ') + (weak.size > 3 ? ` ve ${weak.size - 3} değişiklik daha.` : '.'),
    p => p.sessions.forEach(s => { s.items = s.items.filter(i => { const alt = EX[i.ex]?.alt; if (!alt) return true; const had = s.items.find(x => x !== i && x.ex === alt); if (had) { had.sets += i.sets; return false; } i.ex = alt; return true; }); }));
  add('Tekrarları 5-8 aralığına çek', 'Aynı uyarıyı daha az yorgunlukla alırsın, ağırlık takibi kolaylaşır.', p => { eachItem(p, i => { i.reps = [5, 8]; }); });
  add('Setleri 1-2 tekrar kala bitir', 'Tükenişten 5 tekrar uzakta biten set neredeyse hiç uyarı vermez; her seti tükenişe götürmek ise toparlanmayı uzatır.', p => { eachItem(p, i => { i.rir = null; }); p.def.rir = 1; });
  add('Setler arası 3 dk dinlen', 'Kısa dinlenmede sinir sistemi yorgunluğu bir sonraki setin uyarısını düşürür.', p => { eachItem(p, i => { i.rest = null; }); p.def.rest = 180; });
  return out.sort((a, b) => !!b.first - !!a.first || !!b.keeps - !!a.keeps || b.gain - a.gain).slice(0, 6); // önce kişinin kendi sistemini düzelten öneri
}

/* ---------- öncelikli kas: puandan bağımsız kontrol listesi ---------- */
function focusCheck(program, fallback, k) {
  const base = analyze(program, fallback), m = base.mus[k], out = [], focus = fallback?.focus || [k];
  const mains = s => s.items.filter(i => isMain(i.ex, k)), live = program.sessions.filter(s => s.days.length);
  const used = [...new Set(live.flatMap(s => mains(s).map(i => i.ex)))].sort((a, b) => EX[b].fit - EX[a].fit);
  const best = used[0] && EX[used[0]].fit >= 8 ? used[0] : BEST[k][0];
  const put = (ok, text, btn, fn) => { const it = { ok, text }; if (fn) { const p = clone(program); if (fn(p) !== false) Object.assign(it, { btn, program: p, total: analyze(p, fallback).total }); } out.push(it); return it; };
  const addDays = (max = 1) => m.tired.length ? null : p => { // toparlanmayı bozmayan günlere 2'şer set ekle
    const before = m.tired.length; let added = 0;
    for (const s of p.sessions) {
      if (added >= max || !s.days.length || mains(s).length || analyze(p, fallback).mus[k].freq >= 2.9) continue;
      s.items.unshift({ ex: best, raw: '', sets: 2, reps: [5, 8], rir: null, rest: null });
      if (analyze(p, fallback).mus[k].tired.length > before) s.items.shift(); else added++;
    }
    return added > 0;
  };
  const times = (+m.freq.toFixed(1)).toLocaleString('tr');
  if (!used.length) { put(false, m.weekly ? 'Yalnızca yardımcı olarak çalışıyor, doğrudan çalıştıran hareket yok.' : 'Programda bu kası çalıştıran hareket yok.', `${EX[best].name} ekle`, addDays(3)); return out; }

  if (m.freq >= 2.9) put(true, `Haftada ${times} kez çalışıyor.`);
  else { const it = put(m.freq >= 1.9, `Haftada ${times} kez çalışıyor. ${m.freq >= 1.9 ? "Yeterli, 3'ün ek katkısı küçük." : "2'ye çıkarmak en büyük farkı yaratır."}`, 'Bir güne daha ekle', addDays());
    if (!it.btn && !m.tired.length && m.freq < 1.9) it.text += live.length < 2 ? ' Program sekmesinde bu antrenmanı açıp ikinci bir gün seç.' : ' Diğer antrenmanların buna çok yakın, günlerin arasını açman gerekir.'; }

  if (m.tired.length) { const it = put(false, 'Sonraki antrenmana kadar toparlanamıyor. Gelişmemesinin sebebi bu olabilir, set eklemek işe yaramaz.', 'Setleri azalt', p => {
    for (let n = 0; n < 40 && analyze(p, fallback).mus[k].tired.length; n++) {
      const big = p.sessions.flatMap(mains).sort((a, b) => b.sets - a.sets)[0];
      if (big.sets >= 2) { big.sets = Math.ceil(big.sets) - 1; continue; }
      const s = p.sessions.find(s => mains(s).length > 1); if (!s) return n > 0; // hepsi 1 set: en zayıf hareketi çıkar
      s.items.splice(s.items.indexOf(mains(s).sort((a, b) => EX[a.ex].fit - EX[b.ex].fit)[0]), 1);
    } });
    if (!it.btn) it.text += ' Antrenmanların arasına bir gün daha koy.';
  } else {
    /* asıl ölçü ağırlıklar: artmıyorsa toparlanma yetmiyordur, set azaltılır; artıyorsa set eklenebilir */
    const it = put(true, 'Hesaba göre toparlanabiliyor. Ama ağırlıkların birkaç haftadır artmıyorsa büyük ihtimalle toparlanamıyorsun, seans başına 1 set azalt.', '1 set azalt', p => {
      let cut = 0;
      for (const s of p.sessions) {
        const all = mains(s).sort((a, b) => b.sets - a.sets || EX[a.ex].fit - EX[b.ex].fit); if (!all.length) continue;
        if (all[0].sets >= 2) { all[0].sets--; cut++; } else if (all.length > 1) { s.items.splice(s.items.indexOf(all[0]), 1); cut++; }
      }
      return cut > 0;
    });
    if (!it.btn) it.text = 'Hesaba göre toparlanabiliyor. Ağırlıkların birkaç haftadır artmıyorsa setleri 1-2 tekrar daha erken bitir ya da araya bir gün koy.';
    if (m.freq >= 1.9) { const p = clone(program); p.sessions.forEach(s => { const top = mains(s).sort((a, b) => EX[b.ex].fit - EX[a.ex].fit)[0]; if (top) top.sets++; });
      const r = analyze(p, fallback), x = r.mus[k];
      if (x.tired.length || x.perSession > 6) put(true, 'Set sayısı sınırda, 1 set daha eklersen toparlanamazsın.');
      else Object.assign(put(true, 'Ağırlıkların düzenli artıyor ama kas yine geri kalıyorsa seans başına 1 set ekleyebilirsin.'), { btn: '1 set ekle', program: p, total: r.total }); }
  }

  if (EX[used[0]].fit >= 8) put(true, `Doğrudan çalıştıran iyi bir hareketin var: ${EX[used[0]].name}.`);
  else if (Object.entries(EX[used[0]].mus).some(([o, c]) => c === 1 && o !== k)) put(false, `${EX[used[0]].name} başka kasları da yoruyor. Yanına ${EX[best].name} gibi doğrudan bir hareket eklemek iyi olur.`, `${EX[best].name} ekle`, p => {
    p.sessions.forEach(s => { const i = s.items.findIndex(i => i.ex === used[0]); if (i >= 0) s.items.splice(i, 0, { ex: best, raw: '', sets: 1, reps: [5, 8], rir: null, rest: null }); });
    return analyze(p, fallback).mus[k].tired.length <= m.tired.length; });
  else put(false, `${EX[used[0]].name} idare eder, ${EX[best].name} bu kası daha iyi çalıştırır.${EX[used[0]].note ? ` ${EX[used[0]].note}.` : ''}`, `${EX[best].name} ile değiştir`, p => { p.sessions.forEach(s => mains(s).forEach(i => { if (i.ex === used[0]) i.ex = best; })); });

  /* sıra: öncelikli olmayan bir hareket bu kasın önüne geçmiş mi */
  const isFocus = i => focus.some(f => isMain(i.ex, f)), late = s => { const i = s.items.findIndex(i => isMain(i.ex, k)); return i > 0 && s.items.slice(0, i).some(x => EX[x.ex] && !EX[x.ex].neutral && !isFocus(x)); };
  if (live.some(late)) put(false, 'Seansın başında değil, önünde önceliği olmayan hareketler var.', 'Başa al', p => p.sessions.forEach(s => { if (late(s)) s.items = [...s.items.filter(isFocus), ...s.items.filter(i => !isFocus(i))]; }));
  else put(true, 'Seansın başında, dinçken çalışıyor.');
  return out;
}

/* ---------- sorulara göre program kurma ---------- */
const GEAR_PICKS = { // ekipmana göre kas başına en uygun hareketler
  gym: { ...BEST, lats: ['flapf', 'mpulldown'], uback: ['csrow', 'kelso'] },
  basic: { chest: ['cablefly', 'incdb'], lats: ['sapulldown', 'pulldown'], uback: ['csrow', 'kelso'], sdelt: ['clateral'], rdelt: ['crear'], biceps: ['ccurl', 'inccurl'], triceps: ['pushdown', 'ohext'],
    quads: ['bss', 'squat'], hams: ['hipext', 'rdl'], glutes: ['hipthrust'], calves: ['scalf'], abs: ['crunch'], adds: ['cadd'], fdelt: ['dbohp'] },
  home: { chest: ['incdb', 'dbfly'], lats: ['dbrow'], uback: ['csrow'], sdelt: ['dblateral'], rdelt: ['dbrear'], biceps: ['inccurl', 'dbcurl'], triceps: ['ohext', 'skull'],
    quads: ['bss'], hams: ['rdl'], glutes: ['hipthrust'], calves: ['scalf'], abs: ['situp'], adds: ['copen'], fdelt: ['dbohp'] },
};
const NEEDS = { // hangi hareket hangi ortamda yapılamaz
  basic: 'pecdeck mpress incmpress smithinc smithbench mpulldown flapf flaps spullover sarow mlateral mohp revpec legext hack pendulum legpress smithsq slcurl llcurl secalf abductor adductor gkick smithskull'.split(' '),
  home: 'cadd cfraise cablefly cuffl bench incbench decbench pulldown sapulldown pullover cablerow cablewrow tbar tbarn bbrow bbrown facepull clateral ohp crear preacher ccurl bbcurl pushdown cgbench squat fsquat deadlift trapdl gm crunch chop hipext backext'.split(' '),
};
const canDo = (id, gear) => gear === 'gym' || !(NEEDS.basic.includes(id) || (gear === 'home' && NEEDS.home.includes(id)));
const TIME_SETS = { 45: 12, 60: 16, 75: 20, 90: 24 }; // 3 dk dinlenmeyle bir set ~3,5 dk, gerisi ısınma
const DAYS_FOR = [[], [0], [0, 3], [0, 2, 4], [0, 1, 3, 5], [0, 1, 2, 3, 5], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]]; // gün sayısına göre aynı kasa araya bir gün koyabilen dağılım
const LOWER = ['quads', 'hams', 'glutes', 'adds', 'calves', 'abs'], UPPER = ['chest', 'lats', 'uback', 'sdelt', 'rdelt', 'triceps', 'biceps'];
const TYPES = { F: { name: 'Full body', mus: ['chest', 'lats', 'uback', 'quads', 'hams', 'glutes', 'adds', 'sdelt', 'rdelt', 'triceps', 'biceps', 'calves', 'abs'] }, U: { name: 'Upper', mus: UPPER }, L: { name: 'Lower', mus: LOWER } };

/* Bir set haftalık puana bundan az katıyorsa eklenmez. 0,04'ten 0,15'e çıkınca PPL haftada 80 setten 62'ye iniyor, puan 91'den 90'a:
   amaç süreyi doldurmak değil, sistemin en az setle en iyi hâli */
const MIN_GAIN = .15;
const PLAN_ORDER = Object.fromEntries([...TYPES.F.mus, 'fdelt'].map((k, i) => [k, i]));

/* sessions verilirse o sistemin antrenmanlarını ve günlerini olduğu gibi doldurur. Verilmezse:
   Gidilebilen günlere tüm vücut / üst / alt dağıtımlarını dener, her birini puanı en çok artıran seti ekleyerek süre dolana kadar doldurur, en iyisini verir */
function buildPlan({ days = [0, 2, 4], cycle = 7, time = 60, gear = 'gym', focus = [], keep = [], recovery = 1, sessions = null, own = [] } = {}) {
  if (!sessions && cycle === 7 && days.length === 7) { days = [0, 1]; cycle = 2; } // her gün antrenman: bir gün üst bir gün alt, böylece hiçbir kas üst üste çalışmaz
  const base = GEAR_PICKS[gear] || GEAR_PICKS.gym, picks = Object.fromEntries(Object.keys(base).map(k => { // own: kişinin zaten yaptığı iyi hareketler öne geçer
    const mine = own.filter(id => isMain(id, k) && EX[id].fit >= 7 && EX[id].fat <= 1.25 && canDo(id, gear)).sort((a, b) => EX[b].fit - EX[a].fit);
    return [k, mine.length ? [...new Set([...mine, ...base[k]])].slice(0, base[k].length) : base[k]]; }));
  const row = id => /row/i.test(EX[id].name); // üst sırt hareketi zaten row ise kanada önce yukarıdan çekiş ya da flap
  if (picks.uback.some(row) && row(picks.lats[0])) { const up = [...own, ...base.lats].find(id => isMain(id, 'lats') && EX[id].fit >= 7 && !row(id) && canDo(id, gear)); if (up) picks.lats = [...new Set([up, ...picks.lats])]; }
  const cap = TIME_SETS[time] || 15, fb = { focus, keep, recovery };
  const rate = p => { const r = analyze(p, fb); return r.raw - 2 * r.keys.filter(k => r.mus[k].tired.length).length - r.keys.filter(k => r.mus[k].tight).length - .5 * p.sessions.length; }; // toparlanamayan kas ve gereksiz çeşit eksi yazar
  const item = (ex, sets) => ({ ex, raw: '', sets, reps: [5, 8], rir: null, rest: null });
  const frame = (plan, fill) => ({ cycle, def: { rir: 1, rest: 180 }, notes: [], sessions: Object.keys(TYPES).filter(t => plan.includes(t)).map(t => ({ mus: TYPES[t].mus, name: TYPES[t].name, days: days.filter((_, i) => plan[i] === t), items: fill ? TYPES[t].mus.map(k => item(picks[k][0], 2)) : [] })) });
  const clash = plan => cycle !== 7 ? 0 : 4 * days.filter((d, i) => { const j = days.indexOf((d + 1) % 7); return j >= 0 && (plan[i] === 'F' || plan[j] === 'F' || plan[i] === plan[j]); }).length; // aynı kas iki gün üst üste gelmesin
  let plans = ['']; if (!sessions) { for (const _ of days) plans = plans.flatMap(p => [...'FUL'].map(t => p + t));
  plans = plans.filter(p => p.includes('F') || (p.includes('U') && p.includes('L'))).map(p => [p, rate(frame(p, true)) - clash(p)]).sort((a, b) => b[1] - a[1]); plans = [...new Set([...plans.slice(0, 5), plans.find(x => !clash(x[0])) || plans[0]])].map(x => x[0]); } // aynı kası üst üste getirmeyen en iyi düzen hep denenir

  const made = plans.map(plan => {
    const withFront = mus => focus.includes('fdelt') && mus.includes('sdelt') && !mus.includes('fdelt') ? ['fdelt', ...mus] : mus; // ön omuz normalde göğüs hareketlerinden pay alır, öncelikliyse kendi hareketi olur
    const p = sessions ? { cycle, def: { rir: 1, rest: 180 }, notes: [], sessions: sessions.map(s => ({ name: s.name, mus: s.mus, days: s.days, items: [] })) } : frame(plan), total = s => s.items.reduce((a, i) => a + i.sets, 0);
    for (const s of p.sessions) s.mus = withFront(s.mus);
    const put = (s, k) => { // hareketler sırayla: önce ilki, ikinci set öbürüne
      const at = id => s.items.find(i => i.ex === id), id = [...picks[k]].sort((a, b) => (at(a)?.sets || 0) - (at(b)?.sets || 0))[0], had = at(id);
      if (had) had.sets++; else s.items.push(item(id, 1));
      return () => { if (had) had.sets--; else s.items.pop(); };
    };
    for (const s of p.sessions) for (const k of [...s.mus].sort((a, b) => focus.includes(b) - focus.includes(a) || keep.includes(a) - keep.includes(b) || MUSCLES[b].w - MUSCLES[a].w)) // önce her kasa doğrudan bir hareket
      if (total(s) < cap && !s.items.some(i => isMain(i.ex, k) && (picks[k].includes(i.ex) || k === 'glutes'))) put(s, k);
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
    for (const s of p.sessions) for (const k of focus) if (s.mus.includes(k) && total(s) < cap) { // öncelikli kasa, toparlanabiliyorsa bir set fazla
      const undo = put(s, k); if (analyze(p, fb).mus[k].tired.length) undo();
    }
    for (const s of p.sessions) { const order = [...focus, ...s.mus], pos = i => { const n = order.findIndex(k => picks[k]?.includes(i.ex)); return n < 0 ? 99 : n; };
      s.items.sort((a, b) => pos(a) - pos(b)); }
    const all = { ...fb, gear, cap, picks }, full = nearUp(swapIn(topUp(p, all).program, all), all).program, eased = easeOff(trimKept(full, fb), all);
    p.sessions = topUp(eased, all).program.sessions; // toparlanma için azaltılan setten sonra yer açıldıysa yetersiz kas tamamlanır
    for (const s of p.sessions) delete s.mus;
    p.sessions = p.sessions.filter(s => s.items.length).sort((a, b) => a.days[0] - b.days[0]);
    return [p, rate(p) - (sessions ? 0 : clash(plan))];
  });
  const done = polish(made.sort((a, b) => b[1] - a[1])[0][0], { ...fb, gear, picks });
  const order = [...focus, ...Object.keys(PLAN_ORDER)]; for (const s of done.sessions) { const pos = i => { const n = order.findIndex(k => isMain(i.ex, k)); return n < 0 ? 99 : n; }; s.items = s.items.map((x, i) => [x, i]).sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1]).map(x => x[0]); } // sonradan eklenen hareket kendi kasının yanına gelir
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
const PART_BY = Object.fromEntries(Object.entries(PART_NAME).map(([k, n]) => [toks(n).join(' '), k]));
const ALSO = { bacak: 'legday', leg: 'legs', 'full body': 'full', fullbody: 'full', 'tum vucut': 'full', ust: 'upper', alt: 'lower', 'ust vucut': 'upper', 'alt vucut': 'lower', itis: 'push', cekis: 'pull', 'on zincir': 'front', 'arka zincir': 'rear' };
const kindOf = name => { const t = toks(String(name || '').replace(/\([^)]*\)/g, ' ')).filter(w => !/^(?:\d+|[a-f]|gun|gunu|antrenman|antrenmani)$/.test(w)).join(' '); return PART_BY[t] || ALSO[t] || null; };
/* Antrenmanların haftadaki sırası bilinen bir sisteme uyuyorsa onu verir. Günler kaymış olabilir, sıra yeter */
function systemOf(p) {
  const seq = p.sessions.flatMap(s => s.days.map(d => [d, kindOf(s.name)])).sort((a, b) => a[0] - b[0]).map(x => x[1]), L = p.cycle || 7;
  if (!seq.length || seq.includes(null)) return null;
  const key = a => a.join().replaceAll('legday', 'legs'), turns = seq.map((_, i) => key([...seq.slice(i), ...seq.slice(0, i)]));
  return SYSTEMS.find(s => s.cycle === L && key(s.plan.map(x => x[1])) === key(seq)) || SYSTEMS.find(s => s.cycle === L && turns.includes(key(s.plan.map(x => x[1])))) || null;
}
/* Kişinin günlerini ve antrenman türlerini koruyup içini en iyi hâline getirir */
/* Ortalama frekans ve frekans puanı */
const oftenOf = r => ({ avg: r.scored.filter(k => BEST[k]).reduce((a, k, _, ks) => a + r.mus[k].freq / ks.length, 0), pts: 20 * r.scored.reduce((a, k) => a + MUSCLES[k].w * r.mus[k].freqPlan, 0) / r.scored.reduce((a, k) => a + MUSCLES[k].w, 0) }); // yalnızca günlere bakar, set fazlalığı karışmaz
/* Kasları belirgin şekilde daha sık çalıştıran sistemler. Frekans puanına 1 puandan az katan sistem listeye girmez */
function fasterSystems(p, opts = {}) {
  const r = analyze(p, opts), now = oftenOf(r), rare = r.keys.filter(k => !(opts.keep || []).includes(k) && r.mus[k].freq && r.mus[k].freq < 2.9);
  if (rare.length < 4) return { now, rare, list: [] };
  const each = s => ({ cycle: s.cycle, def: {}, notes: [], sessions: systemSessions(s).map(x => ({ ...x, items: x.mus.flatMap(k => BEST[k]).map(ex => ({ ex, sets: 2, reps: null, rir: 1, rest: null })) })) }); // her kasa bolca set: frekansı yalnızca günler belirlesin
  return { now, rare, list: SYSTEMS.map(sys => ({ sys, ...oftenOf(analyze(each(sys), opts)) })).filter(x => x.pts >= now.pts + 1 && x.avg >= now.avg + .3).sort((a, b) => b.avg - a.avg) };
}
/* Seçilen sistemin en iyi hâli, kişinin iyi hareketleriyle */
const fillSystem = (sys, p, opts = {}) => buildPlan({ time: 75, ...opts, own: [...new Set(p.sessions.flatMap(s => s.items.map(i => i.ex)))].filter(id => EX[id]), sessions: systemSessions(sys), cycle: sys.cycle });

function bestOfSystem(p, opts = {}) {
  const live = p.sessions.filter(s => s.days.length && s.items.length), own = opts.own ?? [...new Set(live.flatMap(s => s.items.map(i => i.ex)))].filter(id => EX[id]);
  const now = analyze(p, opts), none = (opts.keep || []).filter(k => !now.mus[k].freq), sessions = []; // korumaya alınıp hiç çalıştırılmayan kas programa sokulmaz
  for (const s of live) { const k = kindOf(s.name), hit = Object.keys(BEST).filter(m => s.items.some(i => isMain(i.ex, m)));
    const mus = (k ? PARTS[k].plan : hit).filter(m => !none.includes(m)); if (!mus.length) return null;
    const twin = k && sessions.find(x => x.kind === k && x.name.replace(/\s+[A-F\d]$/, '') === s.name.replace(/\s+[A-F\d]$/, '')); // Upper A ve Upper B tek antrenman olur
    if (twin) { twin.days = [...new Set([...twin.days, ...s.days])].sort((a, b) => a - b); twin.name = twin.name.replace(/\s+[A-F\d]$/, ''); } else sessions.push({ kind: k, name: s.name, days: [...s.days], mus }); }
  return sessions.length ? buildPlan({ time: 75, ...opts, own, cycle: p.cycle || 7, sessions }) : null;
}

/* ---------- dengeli değiştirme: bileşik hareketi kas kas izole hareketlere böler ---------- */
const SMALL = ['fdelt', 'forearm', 'erector']; // yardımcı payı küçük, ayrı hareket istemez
const isolates = (id, k) => EX[id].mus[k] === 1 && !EX[id].neutral && Object.values(EX[id].mus).filter(Boolean).length === 1;
function isoParts(session, exId, gear = 'gym') {
  const e = EX[exId], it = session.items.find(i => i.ex === exId); if (!e || !it) return null;
  const rest = session.items.filter(i => i !== it), parts = [], lost = [];
  for (const [k, c] of Object.entries(e.mus).sort((a, b) => b[1] - a[1])) {
    if (!c) continue;
    const want = c === 1 ? Math.max(1, Math.round(it.sets)) : Math.max(1, Math.ceil(it.sets * c - .5)); // 2 set squat: 2 ön bacak, 1 kalça, 1 iç bacak
    if (c < 1 && SMALL.includes(k)) { lost.push(k); continue; }
    const had = rest.filter(i => EX[i.ex] && isolates(i.ex, k)).sort((a, b) => EX[b.ex].fit - EX[a.ex].fit)[0]; // zaten izole hareketi varsa ona set ekle
    const pick = had ? had.ex : EXERCISES.filter(x => isolates(x.id, k) && x.fit >= 5 && x.id !== exId && canDo(x.id, gear)).sort((a, b) => BEST[k]?.includes(b.id) - BEST[k]?.includes(a.id) || b.fit - a.fit)[0]?.id;
    if (pick) parts.push({ k, ex: pick, sets: want, add: !!had }); else lost.push(k);
  }
  return parts.length > 1 && isMain(parts[0].ex, parts[0].k) && e.mus[parts[0].k] === 1 ? { parts, lost } : null;
}
function applyIso(session, exId, parts) {
  const at = session.items.findIndex(i => i.ex === exId), old = session.items[at], fresh = [];
  for (const x of parts) { const had = session.items.find(i => i.ex === x.ex); if (had) had.sets += x.sets; else fresh.push({ ex: x.ex, raw: '', sets: x.sets, reps: old.reps, rir: old.rir, rest: old.rest }); }
  session.items.splice(at, 1, ...fresh);
}

if (typeof module !== 'undefined') module.exports = { shiftDays, kindOf, systemOf, bestOfSystem, isoParts, applyIso, parse, parseSets, matchExercise, serialize, analyze, suggest, focusCheck, verdict, stimulus, ATROPHY, nearOf, topUp, swapIn, polish, nearUp, easeOff, oftenOf, fasterSystems, fillSystem, buildPlan, DAYS_FOR, GEAR_PICKS, canDo, DAYS, CATS };
