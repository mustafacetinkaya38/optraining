{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (x, d = 1) => (+x.toFixed(d)).toLocaleString('tr');
const pct = x => Math.round(x * 100);
const low = s => s.toLocaleLowerCase('tr');
const SHORT = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'];
const dayShort = (i, L) => L === 7 ? SHORT[i] : `${i + 1}`;
const STATE = { good: 'Yerinde', low: 'Az uyarı', over: 'Toparlanmaz', none: 'Çalışmıyor', aux: 'Yardımcı' };
const KEY = 'optraining';

let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const S = { text: saved.text ?? PRESETS.find(p => p.id === 'ppl').text, rir: saved.rir ?? 1, rest: saved.rest ?? 120, undo: [], cat: null, mus: null, prog: null, res: null, sug: [] };
const fb = () => ({ rir: S.rir, rest: S.rest });

/* ---------- açıklamalar ---------- */
const names = ks => { const a = ks.map(k => low(MUSCLES[k].name)); return a.length > 3 ? `${a.slice(0, 3).join(', ')} ve ${a.length - 3} kas daha` : a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ve ${a.at(-1)}`; };
function why(id) {
  const r = S.res, M = k => r.mus[k], ks = r.keys;
  const unsaid = S.prog.def.rir == null && S.prog.sessions.some(s => s.items.some(i => i.rir == null));
  if (!r.sets) return 'Puanlamak için programını yapıştır.';
  switch (id) {
    case 'freq': { const f = [ks.filter(k => M(k).freq > 0 && M(k).freq < 1.6), ks.filter(k => M(k).freq >= 1.6 && M(k).freq < 2.9)], ok = ks.filter(k => M(k).freq >= 2.9);
      return ok.length >= ks.length - 1 ? 'Neredeyse her kas haftada 3 kez ya da daha sık çalışıyor. Hedef bu.' :
        `${f[0].length ? `Haftada yaklaşık 1 kez çalışan: ${names(f[0])}. Asıl kayıp burada, 2'ye çıkarmak en büyük farkı yaratır. ` : ''}${f[1].length ? `Haftada 2 civarı: ${names(f[1])}. 3'e çıkarmanın ek katkısı küçük.` : ''}`; }
    case 'vol': { const t = ks.filter(k => M(k).tired.length || M(k).perSession > 6);
      return t.length ? `Seans başı set fazla: ${names(t)}. Haftada 3 çalışan kas için 1-3 set, haftada 2 için 4-5 set toparlanabilir.` : 'Seans başı setler bir sonraki antrenmana kadar toparlanabilir düzeyde.'; }
    case 'net': { const b = ks.filter(k => M(k).freq && M(k).net < 1);
      return b.length ? `Hafta sonunda elde kalan uyarı düşük: ${names(b)}. Araya giren boş günler kazancın çoğunu geri alıyor.` : 'Uyarılar, aradaki kas kaybını rahatça karşılıyor.'; }
    case 'rir': return unsaid ? `Programda yazmıyor; ${S.rir === 0 ? 'tükeniş' : `${S.rir} tekrar kala`} varsaydım. Yanlışsa soldan değiştir.` : 'En iyisi 1-2 tekrar kala bitirmek. Her seti tükenişe götürmek toparlanmayı uzatır, 5 tekrar kala bırakmak ise neredeyse hiç uyarı vermez.';
    case 'fit': { const used = [...new Set(S.prog.sessions.flatMap(s => s.items.map(i => i.ex)))].filter(e => EX[e] && !EX[e].neutral);
      const w = used.filter(e => EX[e].alt), mid = used.filter(e => EX[e].fit < 9.5).sort((a, b) => EX[a].fit - EX[b].fit);
      return w.length ? `Daha iyi seçeneği olan hareketler: ${w.slice(0, 4).map(e => EX[e].name).join(', ')}. Stabil ve hedef kası doğrudan çalıştıran hareketler daha yüksek puan alır.` : `Hareketler stabil ve hedef kası doğrudan çalıştırıyor. ${mid.length ? `Tam puanın altındakiler: ${mid.slice(0, 3).map(e => `${EX[e].name} (${num(EX[e].fit)})`).join(', ')}.` : ''}`; }
    case 'full': { const m = ks.filter(k => !M(k).freq), h = ks.filter(k => M(k).freq && M(k).net < 1);
      return m.length ? `Hiç doğrudan çalışmayan: ${names(m)}.` : h.length ? `Ancak koruma düzeyinde kalan: ${names(h)}.` : 'Büyük kasların hepsi programda.'; }
    case 'rep': return '5-8 tekrar ve 2,5-3 dakika dinlenme tam puan alır. Yüksek tekrar ve kısa dinlenme aynı uyarıyı daha çok yorgunlukla verir.';
  }
}
const ABOUT = {
  freq: 'Kas haftada kaç kez çalışıyor ve günler dengeli dağılmış mı. 3 ve 4 kez tam puan, 2 kez buna yakın, 1 kez belirgin düşük.',
  vol: 'Seans başı set, bir sonraki antrenmana kadar toparlanıyor mu. 2 set 2 günden kısa, 4 set 2 günden biraz uzun, 6 set 3 günden uzun, 8-10 set 4 günden uzun sürer.',
  net: 'Haftalık toplam uyarıdan boş günlerin kas kaybı çıkınca ne kalıyor.',
  rir: '0,5-2 tekrar kala tam puan. 5 tekrar kala neredeyse sıfır.',
  fit: 'Stabilite, hedef kası doğrudan çalıştırma, yüklenebilirlik.',
  full: '13 ana kas grubundan programda kaçı var ve en azından gelişecek kadar uyarı alıyor mu.',
  rep: '5-8 tekrar ve 2,5 dakikadan uzun dinlenme tam puan.',
};

/* ---------- çizim ---------- */
function plates() {
  const weakest = [...S.res.cats].sort((a, b) => (b.max - b.pts) - (a.max - a.pts))[0].id, sel = S.cat || weakest;
  $('bar').innerHTML = S.res.cats.map(c => `<button class="plate" id="p-${c.id}" data-cat="${c.id}" aria-pressed="${c.id === sel}" style="flex:${c.max + 12} 1 0" aria-label="${c.name}: ${num(c.pts, 0)} / ${c.max}">
    <i style="--h:${pct(c.part)}%;--c:var(--${c.color})"></i><span>${num(c.pts, 0)}<small>/${c.max}</small></span><em>${c.short}</em></button>`).join('');
  const c = S.res.cats.find(c => c.id === sel);
  $('catwhy').innerHTML = `<b>${c.name}, ${num(c.pts, 0)}/${c.max}.</b> ${esc(why(sel))}`;
}
function muscles() {
  const r = S.res, all = Object.keys(MUSCLES);
  const sel = S.mus || r.keys.filter(k => MUSCLES[k].w >= .5).sort((a, b) => r.mus[a].score - r.mus[b].score)[0];
  document.querySelectorAll('.m').forEach(p => { const k = p.dataset.m; p.setAttribute('class', `m ${r.mus[k].state} ${k === sel ? 'sel' : ''}`); });
  const L = r.cycle, cells = Array.from({ length: L * Math.ceil(6 / L) }, (_, i) => i); // kısa döngüler tekrar edilerek gösterilir
  $('week').style.setProperty('--n', cells.length); $('week').classList.toggle('tight', cells.length > 8);
  $('week').innerHTML = `<div class="wk head"><span></span>${cells.map(i => `<span>${dayShort(i, L)}</span>`).join('')}<span></span></div>` + all.filter(k => MUSCLES[k].w || r.mus[k].weekly).map(k => {
    const m = r.mus[k];
    return `<button class="wk" id="w-${k}" data-m="${k}" aria-pressed="${k === sel}"><span>${MUSCLES[k].name}</span>${cells.map(i => { const d = m.days[i % L];
      return `<i class="${d.sets >= (k === 'fdelt' ? .5 : 1) ? 'hit' : m.cover[i % L] ? 'on' : ''}">${d.sets ? num(d.sets) : ''}</i>`; }).join('')}<span class="tag ${m.state}">${STATE[m.state === 'none' && m.weekly ? 'aux' : m.state]}</span></button>`;
  }).join('');
  const m = r.mus[sel], t = m.tired[0];
  const from = Object.entries(m.from).sort((a, b) => b[1] - a[1]).map(([e, s]) => `${EX[e].name} (${num(s)})`).join(', ');
  $('detail').innerHTML = `<h3>${MUSCLES[sel].name}${MUSCLES[sel].w ? `, ${m.score}/100` : ''}</h3><p>${!m.freq ? (m.weekly ? 'Yalnızca yardımcı olarak çalışıyor, seans başına 1 tam set bile almıyor.' : 'Programda bu kası çalıştıran hareket yok.') :
    `Haftada ${num(m.freq)} kez, seans başı ortalama ${num(m.perSession)} set, toplam ${num(m.weekly)}. ${t ? `${L === 7 ? `${DAYS[t.day]} gününün` : `${t.day + 1}. günün`} seti için yaklaşık ${num(t.need)} gün gerek, sonraki antrenmana ${t.gap} gün var.` :
      m.cover.some(x => !x) ? `${L === 7 ? 'Haftanın' : `${L} günlük döngünün`} ${m.cover.filter(x => !x).length} günü uyarısız geçiyor.` : 'Toparlanma süresi yeterli.'}`}</p>${from ? `<p class="small">Haftalık setlerin kaynağı: ${from}</p>` : ''}${MUSCLES[sel].w ? '' : '<p class="small">Bu kas puana katılmıyor.</p>'}`;
}
function suggestions() {
  $('sug').innerHTML = S.sug.length ? S.sug.map((s, i) => `<div class="fix"><b>+${s.gain}</b><div><strong>${esc(s.title)}</strong><p>${esc(s.why)}</p></div><button id="fix-${i}" data-fix="${i}">Uygula, ${s.to} olsun</button></div>`).join('')
    : `<p>${S.res.sets ? 'Kayda değer bir eksik bulamadım. Bundan sonrası ağırlıkları artırmak ve toparlandığını takip etmek.' : 'Önce programını yapıştır.'}</p>`;
}
function editor() {
  const L = S.prog.cycle;
  $('cycle').value = L;
  $('cards').innerHTML = S.prog.sessions.map((s, si) => `<div class="card"><h3>${esc(/^(pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar|gün \d|\d\. ?gün)/i.test(s.name) ? 'Antrenman' : s.name)}</h3>
    <div class="days">${Array.from({ length: L }, (_, i) => `<button id="d-${si}-${i}" data-day="${si},${i}" aria-pressed="${s.days.includes(i)}" aria-label="${dayName(i, L)}">${dayShort(i, L)}</button>`).join('')}</div>
    <div class="it cols"><span>Hareket</span><span>Set</span><span>Tekrar</span><span></span></div>
    ${s.items.map((it, ii) => { const e = EX[it.ex], id = `${si}-${ii}`;
      return `<div class="it ${e ? '' : 'bad'}">${e ? `<span>${e.name}<small>${e.neutral ? 'Puana katılmıyor' : `Uygunluk ${num(e.fit)}/10${e.note ? `. ${e.note}` : ''}`}</small></span>`
        : `<span>${esc(it.raw)}<small>Tanımadım, puana katılmadı. Hangisi?</small><select id="x-${id}" data-map="${si},${ii}" aria-label="Hareketi seç"><option value="">Hareket seç</option>${OPTIONS}</select></span>`}
        <input class="num" id="s-${id}" data-set="${si},${ii}" type="number" min="1" max="20" value="${it.sets}" aria-label="Set sayısı" ${e ? '' : 'disabled'}>
        <input class="num" id="r-${id}" data-rep="${si},${ii}" value="${it.reps ? fmtReps(it.reps) : ''}" placeholder="${fmtReps(S.res.def.reps)}" aria-label="Tekrar aralığı" ${e ? '' : 'disabled'}>
        <button id="del-${id}" data-del="${si},${ii}" aria-label="${esc(e ? e.name : it.raw)} hareketini sil">×</button></div>`; }).join('')}
    <form class="add" data-add="${si}"><input id="a-${si}" list="exlist" placeholder="Hareket ekle" aria-label="Eklenecek hareket"><button>Ekle</button></form></div>`).join('')
    || '<p>Henüz antrenman yok. Yukarıya programını yapıştır ya da bir örnek yükle.</p>';
}
const OPTIONS = [...EXERCISES].sort((a, b) => a.name.localeCompare(b.name)).map(e => `<option value="${e.id}">${e.name}</option>`).join('');
function compare() {
  const BASE = PRESETS.map(p => ({ name: p.name, text: p.text, total: analyze(parse(p.text), fb()).total }));
  const rows = BASE.filter(b => b.text.trim() !== S.text.trim());
  const same = BASE.find(b => b.text.trim() === S.text.trim());
  if (S.res.sets) rows.push({ name: same ? `${same.name} (yüklü program)` : 'Senin programın', total: S.res.total, you: 1 });
  $('cmp').innerHTML = rows.sort((a, b) => b.total - a.total).map(b => `<div class="cmp ${b.you ? 'you' : ''}"><span>${b.name}</span><div><i style="width:${b.total}%"></i></div><b>${b.total}</b></div>`).join('');
}

function render() {
  const focus = document.activeElement?.id;
  S.prog = parse(S.text); S.res = analyze(S.prog, fb()); S.sug = S.res.sets ? suggest(S.prog, fb()) : [];
  $('total').textContent = S.res.total;
  $('verdict').textContent = S.res.sets ? verdict(S.res.total) : 'Programını bekliyor';
  const same = PRESETS.find(p => p.text.trim() === S.text.trim());
  $('preset').value = same ? same.id : '';
  $('sample').textContent = same ? 'Örnek program. Silip kendi programını yapıştırabilirsin.' : '';
  $('drir').value = S.rir; $('drest').value = S.rest; $('undo').disabled = !S.undo.length;
  for (const [id, k] of [['drir', 'rir'], ['drest', 'rest']]) { const own = S.prog.def[k] != null; $(id).disabled = own; $(`${id}-n`).textContent = own ? `Programdan: ${k === 'rir' ? `RIR ${num(S.prog.def.rir)}` : fmtRest(S.prog.def.rest)}` : ''; }
  const bad = S.prog.sessions.flatMap(s => s.items).filter(i => !i.ex).length;
  $('notes').innerHTML = [...S.prog.notes, ...(bad ? [`${bad} hareketi tanımadım. Aşağıdaki düzenleyiciden hangisi olduğunu seçebilirsin.`] : [])].map(n => `<li>${esc(n)}</li>`).join('');
  plates(); suggestions(); muscles(); editor(); compare();
  if (focus && focus !== 'text') $(focus)?.focus({ preventScroll: true });
  try { localStorage.setItem(KEY, JSON.stringify({ text: S.text, rir: S.rir, rest: S.rest })); } catch {}
}
function setText(t) {
  if (t === S.text) return;
  S.undo.push(S.text); if (S.undo.length > 50) S.undo.shift();
  S.text = t; $('text').value = t; render();
}
const change = fn => { const p = clone(S.prog); fn(p); p.sessions = p.sessions.filter(s => s.items.length); setText(serialize(p)); };
const at = (p, v) => { const [s, i] = v.split(',').map(Number); return [p.sessions[s], i]; };

/* ---------- olaylar ---------- */
$('figs').innerHTML = figure(FRONT, 'Vücudun önü') + figure(BACK, 'Vücudun arkası');
$('preset').innerHTML = '<option value="">Kendi programın</option>' + PRESETS.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
$('exlist').innerHTML = EXERCISES.map(e => `<option value="${e.name}">`).join('');
$('cats').innerHTML = CATS.map(c => `<div class="cat"><b>${c.max}</b><strong>${c.name}</strong><span>${ABOUT[c.id]}</span></div>`).join('');

let timer, before = null;
$('text').addEventListener('input', e => {
  if (before === null) before = S.text;
  clearTimeout(timer); timer = setTimeout(() => {
    if (before !== e.target.value) { S.undo.push(before); if (S.undo.length > 50) S.undo.shift(); }
    before = null; S.text = e.target.value; S.mus = S.cat = null; render();
  }, 350);
});
$('preset').addEventListener('change', e => { const p = PRESETS.find(p => p.id === e.target.value); if (p) { S.mus = S.cat = null; setText(p.text); } });
$('undo').addEventListener('click', () => { if (S.undo.length) { S.text = S.undo.pop(); $('text').value = S.text; render(); } });
$('clear').addEventListener('click', () => { setText(''); $('text').focus(); });
$('copy').addEventListener('click', async e => {
  const r = S.res, b = e.target, out = [`Optraining puanım: ${r.total}/100 (${verdict(r.total)})`, ...r.cats.map(c => `${c.name}: ${num(c.pts, 0)}/${c.max}`), '', S.text].join('\n');
  try { await navigator.clipboard.writeText(out); b.textContent = 'Kopyalandı'; } catch { b.textContent = 'Kopyalanamadı'; }
  setTimeout(() => { b.textContent = 'Sonucu kopyala'; }, 1800);
});
$('cycle').innerHTML = '<option value="7">Haftalık</option>' + [2, 3, 4, 5, 6, 8, 9, 10, 12, 14].map(n => `<option value="${n}">${n === 2 ? 'Gün aşırı (2 günlük döngü)' : `${n} günlük döngü`}</option>`).join('');
$('cycle').addEventListener('change', e => change(p => {
  const L = +e.target.value, n = p.sessions.length; p.cycle = L;
  /* antrenmanları yeni takvime eşit aralıklarla dağıt */
  if (L === 7) p.sessions.forEach((s, i) => { s.days = n === 1 ? [0, 2, 4] : [SLOTS[Math.min(7, n)][i % 7]]; });
  else p.sessions.forEach((s, i) => { s.days = [Math.floor(i * Math.max(1, L / n)) % L]; });
}));
$('drir').addEventListener('change', e => { S.rir = +e.target.value; render(); });
$('drest').addEventListener('change', e => { S.rest = +e.target.value; render(); });

document.addEventListener('click', e => {
  const t = e.target.closest('[data-cat],[data-m],[data-fix],[data-day],[data-del]'); if (!t) return;
  const d = t.dataset;
  if (d.cat) { S.cat = d.cat; plates(); $(`p-${d.cat}`).focus(); }
  else if (d.m) { S.mus = d.m; muscles(); if (t.id) $(t.id).focus(); }
  else if (d.fix) { const s = S.sug[+d.fix]; S.mus = S.cat = null; setText(serialize(s.program)); document.querySelector('.result').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if (d.day) change(p => { const [s, i] = at(p, d.day); if (!s.days.includes(i)) s.days = [...s.days, i].sort((a, b) => a - b); else if (s.days.length > 1) s.days = s.days.filter(x => x !== i); });
  else if (d.del) change(p => { const [s, i] = at(p, d.del); s.items.splice(i, 1); });
});
document.addEventListener('change', e => {
  const d = e.target.dataset, v = e.target.value;
  if (d.set) change(p => { const [s, i] = at(p, d.set); s.items[i].sets = Math.min(20, Math.max(1, Math.round(+v) || 1)); });
  else if (d.rep) { const r = v.match(/\d+/g); change(p => { const [s, i] = at(p, d.rep); s.items[i].reps = r ? [Math.min(r[0], r[1] || r[0]), Math.max(r[0], r[1] || r[0])] : null; }); render(); }
  else if (d.map && v) change(p => { const [s, i] = at(p, d.map); s.items[i].ex = v; });
});
document.addEventListener('submit', e => {
  const si = e.target.dataset.add; if (si == null) return; e.preventDefault();
  const inp = $(`a-${si}`), id = matchExercise(inp.value);
  if (!id) { inp.setCustomValidity('Bu hareketi bulamadım, listeden seç.'); inp.reportValidity(); inp.oninput = () => inp.setCustomValidity(''); return; }
  change(p => p.sessions[si].items.push({ ex: id, raw: '', sets: 2, reps: [5, 8], rir: null, rest: null })); $(`a-${si}`)?.focus();
});

/* ---------- telefona kurulum ---------- */
let ask = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').addEventListener('click', async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; $('install').hidden = true; });
if (location.protocol.startsWith('http') && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

$('text').value = S.text;
render();
}
