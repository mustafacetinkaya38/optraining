/* Antrenman kaydının mantığı. Arayüzden bağımsızdır, test.js ile test edilir.
   Kayıt: { id: başlangıç zamanı, end, name, key: programdaki adı, day: haftanın ya da döngünün günü, items: [{ ex, sets: [{ w: kilo, r: tekrar }] }] } */
if (typeof require !== 'undefined' && typeof analyze === 'undefined') Object.assign(globalThis, require('./engine.js'), require('./data.js'));

const DAY_MS = 864e5, midnight = t => new Date(t).setHours(0, 0, 0, 0), WATCH = 21; // ilerleme son 21 güne bakılarak değerlendirilir
const BODY = 70; // vücut ağırlığıyla yapılan harekette varsayılan ağırlık: 0 kg ile 10 kg ek ağırlık aynı çizgide kıyaslanabilsin

const HELP = ['apullup']; // yazılan kilo destektir: azaldıkça hareket zorlaşır
/* Tahmini tek tekrar (Epley). Ağırlıksız hareket de kıyaslanabilsin diye vücut ağırlığı eklenir */
const oneRM = (s, body) => (body < 0 ? Math.max(1, -body - s.w) : s.w + (body ? BODY : 0)) * (1 + s.r / 30);
/* Destekli harekette vücut ağırlığı eksi işaretle tutulur. Desteği 45 kilodan fazla olan daha ağırdır, yoksa 75'ten 70 kilo desteğe inen kişi yerinde sayıyor görünür */
const bodyOf = (ex, sets) => HELP.includes(ex) ? -Math.max(BODY, ...sets.map(s => s.w + 25)) : sets.some(s => !s.w) ? 1 : 0;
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
  if ((program.cycle || 7) !== 7) { let at = last ? seq.findIndex(x => x.d === last.day && same(x)) : -1; if (last && at < 0) at = seq.findIndex(x => x.d === last.day); if (last && at < 0) at = seq.findIndex(same); return { ...seq[(at + 1) % seq.length], today: false }; }
  const today = (new Date(now).getDay() + 6) % 7, done = last && new Date(last.id).toDateString() === new Date(now).toDateString();
  if (done) { // bugüne iki antrenman yazılmış ve biri yapılmışsa sırada öbürü var
    const did = list.filter(x => new Date(x.id).toDateString() === new Date(now).toDateString()).map(x => x.key ?? x.name), plan = seq.filter(x => x.d === today);
    const left = plan.filter(x => { const n = did.indexOf(program.sessions[x.i].name); if (n >= 0) did.splice(n, 1); return n < 0; }); if (left.length && left.length < plan.length) return { ...left[0], today: true }; }
  const ago = last ? Math.round((midnight(now) - midnight(last.id)) / DAY_MS) : 99;
  for (let k = done ? 1 : 0, skip = false; ; k++) for (const x of seq.filter(x => x.d === (today + k) % 7)) {
    if (!skip && last && same(x)) { // gününden önce yapılan antrenman bir daha önerilmez
      skip = true; const before = Math.min(...seq.filter(same).map(y => (today - ago - y.d + 700) % 7)); if (k + ago < before) continue; }
    return { ...x, today: !k };
  }
}
/* Biten antrenmanın özeti. Rekor: hareketin önceki bütün kayıtlarından iyi bir set */
function summaryOf(list, x) {
  const sets = x.items.reduce((a, i) => a + i.sets.length, 0), records = x.items.filter(i => { const old = historyOf(list, i.ex, x.id); if (!old.length || !i.sets.length) return false;
    const body = HELP.includes(i.ex) ? bodyOf(i.ex, [...i.sets, ...old.flatMap(o => o.sets)]) : old[0].body || bodyOf(i.ex, i.sets), best = a => Math.max(...a.map(s => oneRM(s, body))); return best(i.sets) > best(old.flatMap(o => o.sets)) * 1.0001; }).map(i => i.ex);
  return { sets, minutes: Math.max(1, Math.round(((x.end || x.id) - x.id) / 6e4)), records };
}
/* Yerinde sayan kaslar: programdaki ana hareketlerinden çoğu 3 haftadır ilerlemiyorsa. Puan modeli tahmindir, asıl ölçü ağırlıklardır */
function stuckMuscles(list, program) {
  const used = [...new Set(program.sessions.flatMap(s => s.items.map(i => i.ex)))].filter(id => EX[id] && !EX[id].neutral), out = [];
  for (const k of Object.keys(MUSCLES).filter(k => MUSCLES[k].w)) {
    const mine = used.filter(id => aimsAt(EX[id], k)).map(id => ({ id, ...progressOf(list, id) })).filter(x => x.status !== 'new'), bad = mine.filter(x => x.status !== 'up');
    if (bad.length && bad.length > mine.length / 2) out.push({ k, down: bad.some(x => x.status === 'down'), ex: bad.map(x => x.id) });
  }
  return out;
}
const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/* Kayıttan toparlanma hızı (ayardaki çarpan): .8 hızlı, 1 normal, 1.5 yavaş, null karar için erken.
   Her harekette bu antrenmanın en iyi seti bir öncekiyle, aynı kasın son çalıştığı günden beri geçen gün sayısına göre kıyaslanır. Saate bakılmaz: akşamdan iki gün sonraki sabaha da 2 gün denir.
   Yardımcı olarak en az 1 set alan kas da çalışmış sayılır. Tek kötü gün değil, son 8 haftanın ortancası konuşur.
   Yalnızca kasın önceki antrenmanda 2-3 set aldığı günler sayılır, ayardaki soru gibi: 1 set her hızda toparlanır, 5 set kimsede 2 günde toparlanmaz.
   Hareketin kendi önceki kaydı 14 günden eskiyse o süre toparlanma değil, uzun ara demektir.
   Eşikler tercih: bir aralıkta en az 6 kıyas ve 3 hareket, en az 3 haftalık kayıt */
function recoveryOf(list, now = Date.now()) {
  const near = list.filter(x => x.id > now - 56 * DAY_MS && x.id <= now).sort((a, b) => a.id - b.id); if (near.length < 6 || near[near.length - 1].id - near[0].id < WATCH * DAY_MS) return null;
  const load = (x, k) => x.items.reduce((a, i) => a + (EX[i.ex]?.mus[k] || 0) * i.sets.length, 0);
  const last = {}, vol = {}, best = {}, got = { one: [], two: [], long: [] };
  for (const x of near) {
    const hit = new Set();
    for (const i of x.items) { const e = EX[i.ex]; if (!e || e.neutral || !i.sets.length) continue;
      const ks = Object.keys(MUSCLES).filter(k => aimsAt(e, k)), seen = ks.map(k => last[k]).filter(Boolean), body = HELP.includes(i.ex) ? bodyOf(i.ex, list.flatMap(y => y.items.filter(z => z.ex === i.ex).flatMap(z => z.sets))) : list.some(y => y.items.some(z => z.ex === i.ex && z.sets.some(s => !s.w))) ? 1 : 0, top = Math.max(...i.sets.map(s => oneRM(s, body)));
      if (seen.length && best[i.ex] && x.id - best[i.ex].t <= 14 * DAY_MS) { const at = Math.max(...seen), gap = !ks.every(k => last[k] !== at || vol[k] >= 2 && vol[k] <= 3.5) ? Infinity : Math.round((midnight(x.id) - midnight(at)) / DAY_MS), to = gap === 1 ? 'one' : gap === 2 ? 'two' : gap === 3 || gap === 4 ? 'long' : null; if (to) got[to].push({ ex: i.ex, d: top / best[i.ex].top - 1 }); }
      best[i.ex] = { top, t: x.id }; ks.forEach(k => hit.add(k)); }
    for (const k in MUSCLES) if (load(x, k) >= 1) hit.add(k);
    hit.forEach(k => { last[k] = x.id; vol[k] = load(x, k); });
  }
  const mid = a => a.length >= 6 && new Set(a.map(x => x.ex)).size >= 3 ? median(a.map(x => x.d)) : null, one = mid(got.one), two = mid(got.two), long = mid(got.long);
  if (two != null && two < -.015 && long != null && long > .005) return 1.5; // 2 günde düşüyor, 3 günde geri geliyor
  if (one != null && one >= 0 && (two == null || two >= 0)) return .8; // ertesi gün bile düşmüyor
  return two != null && two >= 0 ? 1 : null;
}
/* Kası ilerlerken kendisi 3 haftadır ilerlemeyen hareketler. late: 'same' aynı kasın başka bir hareketinden sonra, 'end' seansın ikinci yarısında yapılıyor (ikisi birdense 'same'), öne almak denenir; değilse başka hareket denenir.
   Önce yapılan harekette güç daha çok artar (Nunes ve ark. 2021) */
const sameMuscle = (a, b) => Object.keys(MUSCLES).some(k => MUSCLES[k].w && aimsAt(EX[a], k) && aimsAt(EX[b], k));
/* Öne alınınca gireceği yer: kendisi öncelikli bir kası çalıştırmıyorsa baştaki öncelikli hareketlerin arkası */
function frontAt(items, ex, focus = []) {
  const first = id => !!EX[id] && focus.some(k => aimsAt(EX[id], k)); if (first(ex)) return 0;
  let n = 0; while (n < items.length && items[n].ex !== ex && first(items[n].ex)) n++; return n;
}
function lateIn(items, ex, focus) {
  const all = items.filter(i => EX[i.ex] && !EX[i.ex].neutral), at = all.findIndex(i => i.ex === ex);
  if (at <= frontAt(all, ex, focus)) return false;
  return all.slice(0, at).some(i => sameMuscle(i.ex, ex)) ? 'same' : all.length >= 4 && at >= all.length / 2 && 'end';
}
function stuckMoves(list, program, focus = []) {
  const bad = new Set(stuckMuscles(list, program).flatMap(x => x.ex)), out = [], used = [...new Set(program.sessions.flatMap(s => s.items.map(i => i.ex)))].filter(id => EX[id]);
  const fine = id => used.some(o => o !== id && sameMuscle(id, o) && progressOf(list, o).status === 'up'); // aynı kasın başka bir hareketi ilerliyor
  const moved = id => list.filter(w => w.items.some(i => i.ex === id)).slice(-5).some(w => lateIn(w.items, id, focus)); // yeni başa alındı: 5 antrenman bekle
  program.sessions.forEach((s, si) => { const all = s.items.filter(i => EX[i.ex] && !EX[i.ex].neutral);
    all.forEach(it => { const late = lateIn(s.items, it.ex, focus); if (bad.has(it.ex) || out.some(x => x.ex === it.ex) || !fine(it.ex) || !late && moved(it.ex)) return; const p = progressOf(list, it.ex); if (p.status === 'stall' || p.status === 'down') out.push({ ex: it.ex, si, i: s.items.indexOf(it), down: p.status === 'down', late }); }); });
  return out;
}
/* Yedek hatırlatması: en az 8 kayıt varken, hiç yedek yoksa ya da son yedekten beri yeni kayıt olup 30 gün geçtiyse veya 10 kayıt eklendiyse. Ertelenince 14 gün ya da 8 kayıt susar */
function backupDue(count, { backedAt = 0, backedCount = 0, snoozeUntil = 0, snoozeCount = 0 } = {}, now = Date.now()) {
  if (count < 8 || (now < snoozeUntil && count < snoozeCount + 8)) return false;
  const fresh = count - backedCount; return !backedAt || fresh >= 10 || (fresh > 0 && now - backedAt >= 30 * DAY_MS);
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

if (typeof module !== 'undefined') module.exports = { oneRM, historyOf, progressOf, goalOf, nextUp, summaryOf, stuckMuscles, stuckMoves, frontAt, recoveryOf, backupDue, cleanLog, HELP, readNum, stepOf };
