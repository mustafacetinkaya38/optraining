/* Antrenman kaydının mantığı. Arayüzden bağımsızdır, test.js ile test edilir.
   Kayıt: { id: başlangıç zamanı, end, name, key: programdaki adı, day: haftanın ya da döngünün günü, items: [{ ex, sets: [{ w: kilo, r: tekrar }] }] } */
if (typeof require !== 'undefined' && typeof analyze === 'undefined') Object.assign(globalThis, require('./engine.js'), require('./data.js'));

const DAY_MS = 864e5, WATCH = 21; // ilerleme son 21 güne bakılarak değerlendirilir
const BODY = 70; // vücut ağırlığıyla yapılan harekette varsayılan ağırlık: 0 kg ile 10 kg ek ağırlık aynı çizgide kıyaslanabilsin

const HELP = ['apullup']; // yazılan kilo destektir: azaldıkça hareket zorlaşır
/* Tahmini tek tekrar (Epley). Ağırlıksız hareket de kıyaslanabilsin diye vücut ağırlığı eklenir */
const oneRM = (s, body) => (body < 0 ? Math.max(1, BODY - s.w) : s.w + (body ? BODY : 0)) * (1 + s.r / 30);
const bodyOf = (ex, sets) => HELP.includes(ex) ? -1 : sets.some(s => !s.w) ? 1 : 0;
/* Hareketin geçmişi, eskiden yeniye. until verilirse ondan önceki kayıtlar */
function historyOf(list, ex, until = Infinity) {
  const all = list.filter(x => x.id < until).flatMap(x => x.items.filter(i => i.ex === ex && i.sets.length).map(i => ({ t: x.id, sets: i.sets }))).sort((a, b) => a.t - b.t);
  const body = bodyOf(ex, all.flatMap(x => x.sets));
  return all.map(x => ({ ...x, body, best: Math.max(...x.sets.map(s => oneRM(s, body))), top: x.sets.reduce((a, s) => oneRM(s, body) > oneRM(a, body) ? s : a) }));
}
/* up: ilerliyor, stall: son 3 haftanın en iyisi öncekileri geçmedi, down: belirgin geriledi, new: karar vermek için erken */
function progressOf(list, ex) {
  const all = historyOf(list, ex); if (!all.length) return { all, status: 'new', gain: 0 };
  const last = all[all.length - 1].t, late = all.filter(x => x.t > last - WATCH * DAY_MS), old = all.filter(x => x.t <= last - WATCH * DAY_MS), top = a => Math.max(...a.map(x => x.best));
  const gain = all.length > 1 ? all[all.length - 1].best / all[0].best - 1 : 0;
  if (late.length < 3 || !old.length) return { all, gain, status: 'new' };
  const ratio = top(late) / top(old); return { all, gain, status: ratio > 1.005 ? 'up' : ratio < .97 ? 'down' : 'stall' };
}
const stepOf = (w, lb) => lb ? (w >= 13 ? 5 : 2.5) / 2.20462 : w >= 100 ? 5 : w >= 30 ? 2.5 : 1;
/* Bu antrenmanın hedefi. Geçen sefer bütün setler üst tekrara ulaştıysa ağırlık artar, değilse aynı ağırlıkla devam */
function goalOf(list, ex, reps, sets, until, lb) {
  const h = historyOf(list, ex, until), last = h[h.length - 1], [lo, hi] = reps;
  if (!last) return { last: null, up: false, sets: Array.from({ length: sets }, () => ({ w: null, r: lo })) };
  const help = HELP.includes(ex), neat = w => lb ? Math.round(w * 2.20462 / 2.5) * 2.5 / 2.20462 : w, next = w => neat(help ? Math.max(0, w - stepOf(w, lb)) : w + stepOf(w, lb)), up = last.sets[0].w > 0 && last.sets.length >= Math.min(sets, 2) && last.sets.every(s => s.r >= hi), at = i => last.sets[Math.min(i, last.sets.length - 1)];
  return { last, up, sets: Array.from({ length: sets }, (_, i) => up ? { w: next(at(i).w), r: lo } : { ...at(i) }) };
}
/* Sıradaki antrenman: haftalık programda bugünkü ya da ilk gelen gün, döngüde son yapılandan sonraki */
function nextUp(list, program, now = Date.now()) {
  const seq = program.sessions.flatMap((s, i) => s.items.some(x => x.ex) ? s.days.map(d => ({ i, d })) : []).sort((a, b) => a.d - b.d); if (!seq.length) return null;
  const last = list[list.length - 1], same = x => program.sessions[x.i].name === (last.key ?? last.name);
  if ((program.cycle || 7) !== 7) { let at = last ? seq.findIndex(x => x.d === last.day) : -1; if (last && at < 0) at = seq.findIndex(same); return { ...seq[(at + 1) % seq.length], today: false }; }
  const today = (new Date(now).getDay() + 6) % 7, done = last && new Date(last.id).toDateString() === new Date(now).toDateString();
  const midnight = t => new Date(t).setHours(0, 0, 0, 0), ago = last ? Math.round((midnight(now) - midnight(last.id)) / DAY_MS) : 99;
  for (let k = done ? 1 : 0, skip = false; ; k++) for (const x of seq.filter(x => x.d === (today + k) % 7)) {
    if (!skip && last && same(x)) { // gününden önce yapılan antrenman bir daha önerilmez
      skip = true; const before = Math.min(...seq.filter(same).map(y => (today - ago - y.d + 700) % 7)); if (k + ago < before) continue; }
    return { ...x, today: !k };
  }
}
/* Biten antrenmanın özeti. Rekor: hareketin önceki bütün kayıtlarından iyi bir set */
function summaryOf(list, x) {
  const sets = x.items.reduce((a, i) => a + i.sets.length, 0), records = x.items.filter(i => { const old = historyOf(list, i.ex, x.id); if (!old.length || !i.sets.length) return false;
    const body = old[0].body || bodyOf(i.ex, i.sets), best = a => Math.max(...a.map(s => oneRM(s, body))); return best(i.sets) > best(old.flatMap(o => o.sets)) * 1.0001; }).map(i => i.ex);
  return { sets, minutes: Math.max(1, Math.round(((x.end || x.id) - x.id) / 6e4)), records };
}
/* Yerinde sayan kaslar: programdaki ana hareketlerinden çoğu 3 haftadır ilerlemiyorsa. Puan modeli tahmindir, asıl ölçü ağırlıklardır */
function stuckMuscles(list, program) {
  const used = [...new Set(program.sessions.flatMap(s => s.items.map(i => i.ex)))].filter(id => EX[id] && !EX[id].neutral), out = [];
  for (const k of Object.keys(MUSCLES).filter(k => MUSCLES[k].w)) {
    const mine = used.filter(id => EX[id].mus[k] === 1).map(id => ({ id, ...progressOf(list, id) })).filter(x => x.status !== 'new'), bad = mine.filter(x => x.status !== 'up');
    if (bad.length && bad.length > mine.length / 2) out.push({ k, down: bad.some(x => x.status === 'down'), ex: bad.map(x => x.id) });
  }
  return out;
}
/* Yedekten gelen ya da saklanan veri: yalnızca tanınan hareketler ve makul sayılar kalır */
function cleanLog(raw) {
  const n = (x, max) => typeof x === 'number' && isFinite(x) && x >= 0 && x <= max, seen = new Set();
  return (Array.isArray(raw) ? raw : []).filter(x => x && n(x.id, 4e12) && x.id > 0 && Array.isArray(x.items) && !seen.has(x.id) && seen.add(x.id)).map(x => ({
    id: x.id, end: n(x.end, 4e12) && x.end >= x.id ? x.end : x.id, name: String(x.name || $t`Antrenman`).slice(0, 60), ...(typeof x.key === 'string' && { key: x.key.slice(0, 60) }), ...(Number.isInteger(x.day) && x.day >= 0 && { day: x.day }),
    items: x.items.filter(i => i && EX[i.ex] && Array.isArray(i.sets)).map(i => ({ ex: i.ex, sets: i.sets.filter(s => s && n(s.w, 1000) && n(s.r, 200) && s.r >= 1).map(s => ({ w: s.w, r: s.r })) })).filter(i => i.sets.length),
  })).filter(x => x.items.length).sort((a, b) => a.id - b.id);
}
/* "82,5" ve "82.5" aynı. Okunamayan ya da boş değer null */
const readNum = t => { const s = String(t ?? '').trim().replace(',', '.'); return /^\d+(\.\d+)?$/.test(s) ? +s : null; };

if (typeof module !== 'undefined') module.exports = { oneRM, historyOf, progressOf, goalOf, nextUp, summaryOf, stuckMuscles, cleanLog, HELP, readNum, stepOf };
