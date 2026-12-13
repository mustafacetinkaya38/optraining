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
const VERSION = '2.0'; // her yayında artır

let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const known = a => (Array.isArray(a) ? a : []).filter(k => BEST[k]).slice(0, 3);
const S = { text: saved.text ?? '', empty: Array.isArray(saved.empty) ? saved.empty : [], cyc: saved.cyc || 7, sets: saved.sets || 2, ans: { days: [0, 2, 4], eod: false, time: 60, gear: 'gym', focus: [], ...saved.ans }, reps: saved.reps || [8, 12], rir: saved.rir ?? 1, rest: saved.rest ?? 120, recovery: saved.recovery ?? 1, focus: known(saved.focus), keep: known(saved.keep), undo: [], cat: null, mus: null, prog: null, res: null, sug: [] };
const fb = () => ({ reps: S.reps, rir: S.rir, rest: S.rest, recovery: S.recovery, focus: S.focus, keep: S.keep });

/* ---------- açıklamalar ---------- */
const names = ks => { const a = ks.map(k => low(MUSCLES[k].name)); return a.length > 3 ? `${a.slice(0, 3).join(', ')} ve ${a.length - 3} kas daha` : a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ve ${a.at(-1)}`; };
function why(id) {
  const r = S.res, M = k => r.mus[k], ks = r.keys.filter(k => !M(k).held || (id === 'vol'));
  const unsaid = S.prog.def.rir == null && S.prog.sessions.some(s => s.items.some(i => i.rir == null));
  if (!r.sets) return 'Antrenmanını ekledikçe plakalar dolacak.';
  switch (id) {
    case 'freq': { const f = [ks.filter(k => M(k).freq > 0 && M(k).freq < 1.6), ks.filter(k => M(k).freq >= 1.6 && M(k).freq < 2.9)], ok = ks.filter(k => M(k).freq >= 2.9);
      return ok.length >= ks.length - 1 ? 'Neredeyse her kas haftada 3 kez ya da daha sık çalışıyor. Hedef bu.' :
        `${f[0].length ? `Haftada yaklaşık 1 kez çalışan: ${names(f[0])}. Asıl kayıp burada, 2'ye çıkarmak en büyük farkı yaratır. ` : ''}${f[1].length ? `Haftada 2 civarı: ${names(f[1])}. 3'e çıkarmanın ek katkısı küçük.` : ''}`; }
    case 'vol': { const t = ks.filter(k => M(k).tired.length || M(k).perSession > 6);
      return t.length ? `Seans başı set fazla: ${names(t)}. ${S.recovery > 1 ? 'Yavaş toparlandığın için haftada 3 çalışan kasta ön bacak, baldır, omuz ve üst sırt için 2, diğerleri için 1 set yeter.' : S.recovery < 1 ? 'Haftada 3 çalışan kasta 3 set senin için toparlanabilir.' : 'Haftada 3 çalışan kasta göğüs ve kol için 2, diğerleri için 3 set toparlanabilir.'}` : (few => few.length ? `Toparlanma sorunu yok ama bazı kaslarda seans başı set az: ${names(few)}. Haftada 2 çalışan kasta en az 3, haftada 1 çalışanda en az 5 set gerekir.` : 'Seans başı setler bir sonraki antrenmana kadar toparlanabilir düzeyde.')(ks.filter(k => !M(k).held && M(k).freq && M(k).volScore < .9)); }
    case 'net': { const b = ks.filter(k => M(k).freq && M(k).net < 1);
      return b.length ? `Hafta sonunda elde kalan uyarı düşük: ${names(b)}. Araya giren boş günler kazancın çoğunu geri alıyor.` : (mid => mid.length ? `Kas kaybını karşılıyor ama hedefin altında kalanlar: ${names(mid)}. Daha az boş gün ya da toparlanabildiğin kadar ek set bu puanı artırır.` : 'Uyarılar, aradaki kas kaybını rahatça karşılıyor.')(ks.filter(k => M(k).freq && M(k).netScore < .85)); }
    case 'rir': return unsaid ? `Programda yazmıyor; ${S.rir === 0 ? 'tükeniş' : `${S.rir} tekrar kala`} varsaydım. Yanlışsa yukarıdaki seçeneklerden değiştir.` : 'En iyisi 1-2 tekrar kala bitirmek. Her seti tükenişe götürmek toparlanmayı uzatır, 5 tekrar kala bırakmak ise neredeyse hiç uyarı vermez.';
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
  vol: 'Seans başı set, bir sonraki antrenmana kadar toparlanıyor mu. 2 set 2 günden kısa, 4 set 2 günden biraz uzun, 6 set 3 günden uzun, 8-10 set 4 günden uzun sürer. Göğüs, biceps ve triceps %20, arka bacak %10 daha yavaş; ön bacak, baldır, yan ve arka omuz, üst sırt %10 daha hızlı sayılır. Haftada 2 çalışan kasta 3, 1 çalışanda 5 setin altı da puan kırar.',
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
  $('weekh').textContent = L === 7 ? 'Kas kas haftan' : 'Kas kas döngün';
  $('week').style.setProperty('--n', cells.length); $('week').classList.toggle('tight', cells.length > 8);
  $('week').innerHTML = `<div class="wk head"><span></span>${cells.map(i => `<span class="${i && i % L === 0 ? 'turn' : ''}">${dayShort(i % L, L)}</span>`).join('')}<span></span></div>` + all.filter(k => MUSCLES[k].w || r.mus[k].weekly).map(k => {
    const m = r.mus[k];
    return `<button class="wk" id="w-${k}" data-m="${k}" aria-pressed="${k === sel}"><span>${MUSCLES[k].name}</span>${cells.map(i => { const d = m.days[i % L];
      return `<i class="${d.sets >= (k === 'fdelt' ? .5 : 1) ? 'hit' : m.cover[i % L] ? 'on' : ''}">${d.sets ? num(d.sets) : ''}</i>`; }).join('')}<span class="tag ${m.state}">${STATE[m.state === 'none' && m.weekly ? 'aux' : m.state]}</span></button>`;
  }).join('');
  const m = r.mus[sel], t = m.tired[0];
  const from = Object.entries(m.from).sort((a, b) => b[1] - a[1]).map(([e, s]) => `${EX[e].name} (${num(s)})`).join(', ');
  $('detail').innerHTML = `<h3>${MUSCLES[sel].name}${MUSCLES[sel].w ? `, ${m.score}/100` : ''}</h3><p>${!m.freq ? (m.weekly ? 'Yalnızca yardımcı olarak çalışıyor, seans başına 1 tam set bile almıyor.' : 'Programda bu kası çalıştıran hareket yok.') :
    `Haftada ${num(m.freq)} kez, seans başı ortalama ${num(m.perSession)} set, toplam ${num(m.weekly)}. ${t ? `${L === 7 ? `${DAYS[t.day]} gününün` : `${t.day + 1}. günün`} seti için yaklaşık ${num(t.need)} gün gerek, sonraki antrenmana ${t.gap} gün var.` :
      m.cover.some(x => !x) ? `${L === 7 ? 'Haftanın' : `${L} günlük döngünün`} ${m.cover.filter(x => !x).length} günü uyarısız geçiyor.` : 'Toparlanma süresi yeterli.'}`}</p>${from ? `<p class="small">Haftalık setlerin kaynağı: ${from}</p>` : ''}${MUSCLES[sel].w ? '' : '<p class="small">Bu kas puana katılmıyor.</p>'}${['low', 'none'].includes(m.state) ? `<button data-more="${sel}">${MUSCLES[sel].name} için hareket ekle</button>` : ''}`;
}
function priorities() {
  const left = Object.keys(BEST).filter(k => !S.focus.includes(k) && !S.keep.includes(k));
  for (const [id, list, label] of [['addfocus', S.focus, 'Kas seç'], ['addkeep', S.keep, 'Kas seç']]) {
    $(id).innerHTML = `<option value="">${list.length < 3 ? label : 'En fazla 3 kas'}</option>` + left.map(k => `<option value="${k}">${MUSCLES[k].name}</option>`).join(''); $(id).disabled = list.length >= 3;
  }
  S.tips = {};
  $('focus').innerHTML = S.focus.map(k => { const c = S.tips[k] = S.res.sets ? focusCheck(S.prog, fb(), k) : [];
    return `<div class="pri"><h3>${MUSCLES[k].name}<button id="un-${k}" data-un="${k}" aria-label="${MUSCLES[k].name} önceliğini kaldır">×</button></h3>${c.length ? `<ul>${c.map((x, i) => `<li class="${x.ok ? 'ok' : 'no'}"><span>${esc(x.text)}</span>${x.btn ? `<button id="tip-${k}-${i}" data-tip="${k},${i}">${esc(x.btn)}${x.total !== S.res.total ? ` <small>puan ${x.total}</small>` : ''}</button>` : ''}</li>`).join('')}</ul>` : '<p>Önce programını gir.</p>'}</div>`; }).join('');
  $('keep').innerHTML = S.keep.map(k => { const m = S.res.mus[k];
    return `<div class="pri"><h3>${MUSCLES[k].name}<button id="un-${k}" data-un="${k}" aria-label="${MUSCLES[k].name} korumasını kaldır">×</button></h3><p>${!m.freq ? 'Hiç doğrudan çalışmıyor. Korumak için haftada en az 3 set gerek, o yüzden puanda hâlâ eksik görünüyor.' : m.held ? `Haftada ${num(m.weekly)} setle korunuyor, puanda eksik sayılmıyor.${m.weekly > 6 ? ' Koruma için bu kadarı gerekmez, azaltıp payı öncelikli kasına ayırabilirsin.' : ''}` : m.weekly < 3 ? `Haftada ${num(m.weekly)} set korumaya tam yetmiyor, 3 sete tamamla.` : `Haftada ${num(m.weekly)} set var ama korumaya tam yetmiyor. Setleri tükenişe daha yakın bitir.`}</p></div>`; }).join('');
  const held = S.keep.filter(k => S.res.mus[k].helped);
  $('kept').textContent = held.length && S.res.sets ? `Korumada saydığın kaslar eksik sayılmadı: ${names(held)}.` : '';
}
function suggestions() {
  $('sug').innerHTML = S.sug.length ? S.sug.map((s, i) => `<div class="fix"><b>+${s.gain}</b><div><strong>${esc(s.title)}</strong><p>${esc(s.why)}</p></div><button id="fix-${i}" data-fix="${i}">Uygula, ${s.to} olsun</button></div>`).join('')
    : `<p>${S.res.sets ? 'Kayda değer bir eksik bulamadım. Bundan sonrası ağırlıkları artırmak ve toparlandığını takip etmek.' : 'Önce programını gir.'}</p>`;
}
const OPTIONS = [...EXERCISES].sort((a, b) => a.name.localeCompare(b.name)).map(e => `<option value="${e.id}">${e.name}</option>`).join('');
const REPS = ['4-6', '5-8', '6-10', '8-12', '10-15', '15-20'];
const title = s => /^(pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar|gün \d|\d\. ?gün)/i.test(s.name) ? 'Antrenman' : s.name || 'Antrenman';
const tally = s => `${s.items.length} hareket, ${num(s.items.reduce((a, i) => a + i.sets, 0))} set`;
function planList() {
  const p = work(), L = p.cycle, any = p.sessions.length > 0;
  $('start').hidden = any; $('addses').hidden = !any; $('clear').hidden = !any; $('remake').hidden = !any; $('cyc').hidden = !any;
  $('cycle').value = L; [...$('cycle').options].forEach(o => { o.disabled = +o.value < p.sessions.length; }); // her antrenmana bir gün düşmeli
  $('plan').innerHTML = p.sessions.map((s, i) => { const bad = s.items.filter(x => !x.ex).length;
    return `<button class="ses ${s.items.length ? '' : 'todo'}" id="ses-${i}" data-open="${i}"><b>${esc(title(s))}</b><span>${L === 7 ? '' : 'Gün '}${s.days.map(d => dayShort(d, L)).join(' ')}</span><em>${s.items.length ? tally(s) : 'Hareket ekle'}${bad ? `, <mark>${bad} tanınmadı</mark>` : ''}</em></button>`; }).join('');
}

/* ---------- antrenman penceresi: hareketleri seçerek girme ---------- */
let D = null; // açık pencere: { p, i, view, k, q, sets, before, dirty, force }
const ses = () => D.p.sessions[D.i];
const nameMuscles = s => { const n = norm(s.name || ''); return FOR_NAME.filter(([re]) => re.test(n)).flatMap(([, ks]) => ks); };
const order = s => [...new Set([...nameMuscles(s), ...Object.keys(MUSCLES)])]; // antrenman adına uyan kaslar önce
const lead = e => Math.max(...Object.values(e.mus));
const isLead = (e, k) => e.mus[k] > 0 && e.mus[k] === lead(e);
const direct = (s, k) => s.items.reduce((a, i) => a + (EX[i.ex] && isLead(EX[i.ex], k) ? i.sets : 0), 0);
const byFit = (a, b) => b.fit - a.fit;
function found() { // aranan ya da seçili kasın hareketleri
  const q = D.q.trim();
  if (!q) return [['', EXERCISES.filter(e => isLead(e, D.k)).sort(byFit)],
    ['Bu kası da çalıştıranlar', EXERCISES.filter(e => e.mus[D.k] && !isLead(e, D.k)).sort(byFit)]];
  const t = toks(q), best = matchExercise(q);
  const hit = EXERCISES.filter(e => e.id === best || [e.name, ...e.aliases].some(a => { const w = toks(a); return t.every(x => w.some(y => y.startsWith(x) || near(x, y))); }));
  return [['', hit.sort((a, b) => (b.id === best) - (a.id === best) || byFit(a, b))]];
}
const stepper = (id, n, i) => `<div class="step"><button id="less-${id}" data-step="${i},-1" aria-label="Set azalt">−</button><b>${num(n)}<small>set</small></b><button id="more-${id}" data-step="${i},1" aria-label="Set ekle">+</button></div>`;
function results() {
  const s = ses();
  $('hits').innerHTML = found().map(([h, es]) => es.length ? `${h ? `<h3>${h}</h3>` : ''}${es.map(e => { const i = s.items.findIndex(x => x.ex === e.id);
    const label = `<span>${e.name}<small>${Object.keys(e.mus).filter(k => isLead(e, k)).map(k => low(MUSCLES[k].name)).join(', ') || 'puana katılmaz'}${e.neutral ? '' : ` <em class="f${e.fit >= 8.5 ? 3 : e.fit >= 7 ? 2 : 1}">${num(e.fit)}/10</em>`}</small></span>`;
    return `<div class="exr ${i < 0 ? '' : 'in'}">${i < 0 ? `<button class="pick" id="pick-${e.id}" data-pick="${e.id}">${label}<i aria-hidden="true">+</i></button>` : label + stepper(e.id, s.items[i].sets, i)}</div>`; }).join('')}` : '').join('')
    || '<p class="nores">Bu adla hareket bulamadım. Başka adıyla dene ya da kasını seçip en benzerini ekle.</p>';
  $('chips').innerHTML = order(s).map(k => { const n = direct(s, k); return `<button id="chip-${k}" data-chip="${k}" aria-pressed="${!D.q.trim() && k === D.k}">${MUSCLES[k].name}${n ? ` <small>${num(n)}</small>` : ''}</button>`; }).join('');
  const ks = order(s).filter(k => MUSCLES[k].w), next = ks.slice(ks.indexOf(D.k) + 1).find(k => !direct(s, k));
  $('next').hidden = !next; if (next) { $('next').dataset.chip = next; $('next').textContent = `Sonraki: ${low(MUSCLES[next].name)}`; }
  $('sum').textContent = s.items.length ? tally(s) : 'Dokunarak ekle';
}
function dialog() {
  if (D.view === 'ask') return askView();
  if (D.view === 'made') return madeView();
  if (D.view === 'swap') return swapView();
  const s = ses(), L = D.p.cycle;
  if (D.view === 'pick') {
    $('dlg').innerHTML = `<header><button id="back" data-back aria-label="Antrenmana dön">‹</button><h2>${esc(title(s))}</h2><span id="sum" aria-live="polite"></span></header>
      <div class="find"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Hareket ara: bench, barfiks, curl" aria-label="Hareket ara"><div id="chips"></div></div>
      <div class="body" id="hits"></div><footer><button id="next"></button><button class="main" data-back>Bitti</button></footer>`;
    results();
    return;
  }
  const cur = it => it.reps ? fmtReps(it.reps) : '', todo = D.p.sessions.findIndex((x, i) => i !== D.i && !x.items.length);
  $('dlg').innerHTML = `<header><input id="sname" value="${esc(title(s))}" maxlength="40" aria-label="Antrenman adı"><button class="main" data-close autofocus>Bitti</button></header>
    <div class="body"><div class="days" style="--n:${Math.min(7, L)}">${Array.from({ length: L }, (_, i) => `<button id="d-${i}" data-day="${i}" aria-pressed="${s.days.includes(i)}" aria-label="${dayName(i, L)}">${dayShort(i, L)}</button>`).join('')}</div>
    ${s.items.map((it, i) => { const e = EX[it.ex], up = `<div class="tools"><button id="swl-${i}" data-swap="${D.i},${i}">Değiştir</button>${i ? `<button class="up" id="up-${i}" data-up="${i}" aria-label="Yukarı taşı">↑</button>` : ''}</div>`;
      return e ? `<div class="row2"><div class="nm">${e.name}${e.neutral ? '<small>Puana katılmaz</small>' : `<small>${num(e.fit)}/10${e.note ? `. ${e.note}` : ''}</small>`}</div>${up}
        <label class="rp"><select id="rp-${i}" data-reps="${i}" aria-label="Tekrar"><option value="">${fmtReps(D.p.def.reps || S.reps)}</option>${[...new Set([cur(it), ...REPS])].filter(Boolean).map(r => `<option ${r === cur(it) ? 'selected' : ''}>${r}</option>`).join('')}</select>tekrar</label>${stepper(`i${i}`, it.sets, i)}</div>`
        : `<div class="row2 bad"><div class="nm">${esc(it.raw)}<small>Tanımadım, hangisi?</small></div><button class="up" id="del-${i}" data-del="${i}" aria-label="${esc(it.raw)} satırını sil">×</button><select id="x-${i}" data-map="${i}" aria-label="Hareketi seç"><option value="">Hareket seç</option>${OPTIONS}</select></div>`; }).join('') || '<p class="nores">Henüz hareket yok.</p>'}
    <button class="addex" id="addex" data-topick>Hareket ekle</button>${todo >= 0 && s.items.length ? `<button class="addex main" data-go="${todo}">Sıradaki antrenman: ${esc(title(D.p.sessions[todo]))}</button>` : ''}</div>
    <footer><button data-dup>Antrenmanı kopyala</button><button data-kill>Antrenmanı sil</button></footer>`;
}
/* ---------- program oluşturma: sorular, sonuç, hareket değiştirme ---------- */
const PLACES = { gym: 'Makineli salon', basic: 'Kablo, dambıl, barbell', home: 'Evde dambıl ve sehpa' };
const FOCUSABLE = Object.keys(BEST);
const opt = (kind, v, label, on) => `<button id="o-${kind}-${v}" data-opt="${kind},${v}" aria-pressed="${!!on}">${label}</button>`;
function askView() {
  const a = D.a;
  $('dlg').innerHTML = `<header><h2>Sana program kurayım</h2><button data-close>Vazgeç</button></header><div class="body asks">
    <h3>Haftada kaç gün gidebilirsin?</h3><div class="opts">${[1, 2, 3, 4, 5, 6].map(n => opt('n', n, n, !a.eod && a.days.length === n)).join('')}${opt('n', 'eod', 'Gün aşırı', a.eod)}</div>
    ${a.eod ? '<p class="small">Bir gün antrenman, bir gün dinlenme. Günler her hafta kayar.</p>' : `<p class="small">Günlerin farklıysa dokunup değiştir.</p><div class="days">${DAYS.map((d, i) => `<button id="o-d-${i}" data-opt="d,${i}" aria-pressed="${a.days.includes(i)}" aria-label="${d}">${SHORT[i]}</button>`).join('')}</div>`}
    <h3>Bir antrenmana ne kadar vaktin var?</h3><div class="opts">${[45, 60, 75, 90].map(t => opt('t', t, `${t} dk`, a.time === t)).join('')}</div>
    <h3>Nerede çalışıyorsun?</h3><div class="opts">${Object.entries(PLACES).map(([k, v]) => opt('g', k, v, a.gear === k)).join('')}</div>
    <h3>Geri kalan bir kasın var mı?</h3><p class="small">Seansın başına alırım, toparlanabiliyorsan 1 set fazla veririm. En fazla 3, boş da geçebilirsin.</p>
    <div class="opts">${FOCUSABLE.map(k => opt('f', k, MUSCLES[k].name, a.focus.includes(k))).join('')}</div>
    </div><footer><button class="main" id="build" data-build>Programı oluştur</button></footer>`;
}
function answer(kind, v) {
  const a = D.a;
  if (kind === 'n') { a.eod = v === 'eod'; if (!a.eod) a.days = DAYS_FOR[+v]; }
  else if (kind === 'd') { const i = +v, has = a.days.includes(i); if (has ? a.days.length > 1 : a.days.length < 6) a.days = has ? a.days.filter(x => x !== i) : [...a.days, i].sort((x, y) => x - y); }
  else if (kind === 't') a.time = +v;
  else if (kind === 'g') a.gear = v;
  else a.focus = a.focus.includes(v) ? a.focus.filter(x => x !== v) : a.focus.length < 3 ? [...a.focus, v] : a.focus;
}
function build() {
  const a = D.a; S.ans = a; S.focus = [...a.focus]; S.keep = S.keep.filter(k => !a.focus.includes(k));
  D.p = buildPlan({ ...a, days: a.eod ? [0] : a.days, cycle: a.eod ? 2 : 7, keep: S.keep, recovery: S.recovery }); D.i = 0; D.view = 'made'; touch(); madeView(); $('done').focus();
}
function madeView() {
  const p = D.p, r = analyze(p, fb()), n = D.a.eod ? 3.5 : D.a.days.length;
  const tip = n < 3 ? `Haftada ${n} günle ulaşılabilecek puan sınırlı. Bir gün daha ayırabilirsen en büyük farkı o yaratır.` : r.keys.some(k => r.mus[k].tired.length) ? 'Seçtiğin günler birbirine yakın olduğu için bazı kaslar tam toparlanamıyor. Araya boş gün koyabilirsen puan artar.' : '';
  $('dlg').innerHTML = `<header><h2>Programın hazır</h2><b class="big">${r.total}<small>/100</small></b></header><div class="body made">
    ${tip ? `<p>${tip}</p>` : ''}<p>Yapamadığın ya da sevmediğin hareket varsa değiştir. Gerisi böyle kalabilir.</p>
    ${p.sessions.map((s, si) => { const sets = s.items.reduce((a, i) => a + i.sets, 0);
      return `<h3>${esc(s.name)} <small>${p.cycle === 2 ? 'Gün aşırı' : s.days.map(d => SHORT[d]).join(' ')}, ${sets} set, yaklaşık ${Math.round(sets * 3.6 / 5) * 5} dk</small></h3>
      ${s.items.map((it, i) => `<div class="exr"><span>${EX[it.ex].name}<small>${it.sets} set, ${fmtReps(it.reps)} tekrar, ${leads(EX[it.ex])}</small></span><button id="sw-${si}-${i}" data-swap="${si},${i}" aria-label="${EX[it.ex].name} hareketini değiştir">Değiştir</button></div>`).join('')}`; }).join('')}
    <p class="after">Her seti 1 tekrar kala bitir, setler arası 3 dakika dinlen. Bütün setlerde 8 tekrara ulaşınca ağırlığı artır.</p>
    </div><footer><button data-again>Cevapları değiştir</button><button class="main" id="done" data-close>Böyle iyi</button></footer>`;
}
const leads = e => Object.keys(e.mus).filter(k => isLead(e, k)).map(k => low(MUSCLES[k].name)).join(', ');
/* yeni programda hareket her antrenmanda, düzenlemede yalnızca açık antrenmanda değişir */
function swapped(p, w, id) {
  const q = clone(p), hit = w.from === 'made' ? q.sessions : [q.sessions[w.si]];
  hit.forEach(s => { if (!s.items.some(i => i.ex === id)) s.items.forEach(i => { if (i.ex === w.ex) i.ex = id; }); });
  return q;
}
function swapView() {
  const w = D.w, old = EX[w.ex], k = Object.keys(old.mus).find(k => isLead(old, k)), there = D.p.sessions[w.si].items.map(i => i.ex);
  const all = EXERCISES.filter(e => !e.neutral && isLead(e, k) && !there.includes(e.id)).sort(byFit), can = e => w.from !== 'made' || canDo(e.id, D.a.gear);
  const rows = es => es.map(e => `<div class="exr"><button class="pick" id="to-${e.id}" data-to="${e.id}"><span>${e.name}<small>${leads(e)}${e.note ? `. ${e.note}` : ''}</small></span><em class="f${e.fit >= 8.5 ? 3 : e.fit >= 7 ? 2 : 1}">${num(e.fit)}/10</em></button></div>`).join('');
  const yes = all.filter(can), no = all.filter(e => !can(e));
  $('dlg').innerHTML = `<header><button id="back" data-back aria-label="Geri">‹</button><h2>${old.name} yerine</h2></header><div class="body" id="hits">
    <p class="small lead1">${MUSCLES[k].name} hareketleri, en uygunu üstte. Şu anki ${num(old.fit)}/10.</p>
    ${rows(yes)}${no.length ? `<h3>Sende olmayan alet isteyenler</h3>${rows(no)}` : ''}${all.length ? '' : '<p class="nores">Bu kas için başka hareket yok.</p>'}</div>`;
}
function openSwap(si, i) { D.w = { from: D.view, si, i, ex: D.p.sessions[si].items[i].ex, y: $('dlg').querySelector('.body').scrollTop }; D.view = 'swap'; swapView(); $('back').focus(); }
function endSwap() { const w = D.w; D.view = w.from; dialog(); $('dlg').querySelector('.body').scrollTop = w.y; $(w.from === 'made' ? `sw-${w.si}-${w.i}` : `swl-${w.i}`)?.focus({ preventScroll: true }); }

function openDialog(i, view = 'list', k) {
  if (D) return; // kapanmakta olan pencere bitmeden yenisi açılmasın
  D = { p: work(), i, view, q: '', sets: S.sets, before: snap(), dirty: false, a: clone(S.ans) }; D.k = k || (ses() ? order(ses())[0] : 'chest');
  dialog(); $('dlg').showModal(); document.documentElement.classList.add('modal');
  history.pushState({ dlg: 1 }, '');
}
function touch() { // her dokunuşta kaydet ki yanlışlıkla kapanınca emek gitmesin
  if (!D.dirty) { D.dirty = true; remember(D.before); }
  S.text = commit(D.p); save();
}
function closeDialog() { // telefonun geri tuşu da aynı yoldan kapatır
  if (D.force) return; D.force = true;
  if (history.state?.dlg) history.back(); else $('dlg').close();
}
function toList() { D.view = 'list'; D.q = ''; dialog(); $('addex').focus(); }
function toPick(i = D.i) { D.i = i; D.view = 'pick'; D.q = ''; const ks = order(ses()).filter(k => MUSCLES[k].w); D.k = ks.find(k => !direct(ses(), k)) || ks[0]; dialog(); $('back').focus(); }
addEventListener('popstate', () => {
  if (!D) return;
  const up = !D.force && (D.view === 'swap' ? endSwap : D.view === 'pick' && ses().items.length ? toList : null);
  if (up) { up(); history.pushState({ dlg: 1 }, ''); } else $('dlg').close();
});
$('dlg').addEventListener('cancel', e => { e.preventDefault(); if (history.state?.dlg) history.back(); else $('dlg').close(); });
$('dlg').addEventListener('close', () => {
  const { i, dirty } = D; D = null; document.documentElement.classList.remove('modal');
  if (dirty) { S.mus = S.cat = null; $('text').value = S.text; }
  render(); ($(`ses-${i}`) || $('addses')).focus({ preventScroll: true });
});
$('dlg').addEventListener('input', e => {
  if (e.target.id === 'q') { D.q = e.target.value; results(); $('hits').scrollTop = 0; }
  else if (e.target.id === 'sname') { ses().name = e.target.value; touch(); }
});
$('dlg').addEventListener('change', e => {
  const d = e.target.dataset, v = e.target.value;
  if (d.reps) { const r = v.split('-').map(Number); ses().items[+d.reps].reps = v ? [r[0], r[1] ?? r[0]] : null; touch(); }
  else if (d.map && v) { ses().items[+d.map].ex = v; touch(); dialog(); }
});
$('dlg').addEventListener('click', e => {
  if (e.target === $('dlg')) return closeDialog(); // pencerenin dışına dokunuldu
  const t = e.target.closest('button'); if (!t || D.force) return;
  const d = t.dataset, s = ses();
  const redraw = () => { const y = $('dlg').querySelector('.body').scrollTop; if (D.view === 'pick') results(); else dialog(); $('dlg').querySelector('.body').scrollTop = y; $(t.id)?.focus({ preventScroll: true }); };
  if ('close' in d) closeDialog();
  else if ('back' in d) D.view === 'swap' ? endSwap() : toList();
  else if (d.opt) { answer(...d.opt.split(',')); redraw(); }
  else if ('build' in d) build();
  else if ('again' in d) { D.view = 'ask'; dialog(); $('build').focus({ preventScroll: true }); }
  else if (d.swap) openSwap(...d.swap.split(',').map(Number));
  else if (d.to) { D.p = swapped(D.p, D.w, d.to); touch(); endSwap(); }
  else if ('topick' in d) toPick();
  else if (d.go) toPick(+d.go);
  else if (d.chip) { D.k = d.chip; D.q = $('q').value = ''; results(); $('hits').scrollTop = 0; const c = $(`chip-${D.k}`); $('chips').scrollLeft = c.offsetLeft - $('chips').offsetLeft - 16; c.focus({ preventScroll: true }); }
  else if (d.pick) { s.items.push({ ex: d.pick, raw: '', sets: D.sets, reps: null, rir: null, rest: null }); touch(); if (D.q) { D.k = order(s).find(k => isLead(EX[d.pick], k)) || D.k; $('q').select(); } redraw(); if (!D.q) $(`more-${d.pick}`)?.focus({ preventScroll: true }); }
  else if (d.step) {
    const [i, by] = d.step.split(',').map(Number), it = s.items[i]; it.sets = Math.min(20, by > 0 ? Math.floor(it.sets) + 1 : Math.ceil(it.sets) - 1);
    if (it.sets < 1) { s.items.splice(i, 1); touch(); redraw(); (D.view === 'pick' ? $(`pick-${it.ex}`) : $('addex'))?.focus({ preventScroll: true }); } // sıfıra inen hareket çıkar
    else { if (D.view === 'pick') S.sets = D.sets = it.sets; touch(); redraw(); } // sıradaki hareket de bu sayıyla eklensin
  }
  else if (d.del) { s.items.splice(+d.del, 1); touch(); redraw(); }
  else if (d.up) { const i = +d.up; s.items.splice(i - 1, 0, ...s.items.splice(i, 1)); touch(); redraw(); $(`up-${i - 1}`)?.focus({ preventScroll: true }); }
  else if (d.day) { const i = +d.day; if (!s.days.includes(i)) s.days = [...s.days, i].sort((a, b) => a - b); else if (s.days.length > 1) s.days = s.days.filter(x => x !== i); touch(); redraw(); }
  else if ('dup' in d) { const used = D.p.sessions.flatMap(x => x.days);
    D.p.sessions.push({ ...clone(s), name: `${title(s)} 2`, days: [freeDay(used, D.p.cycle)] }); D.i = D.p.sessions.length - 1; touch(); dialog(); $('sname').select(); }
  else if ('kill' in d) { D.p.sessions.splice(D.i, 1); touch(); closeDialog(); D.i = 0; }
});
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
  $('verdict').textContent = S.res.sets ? verdict(S.res.total) : 'Programını gir';
  const same = PRESETS.find(p => p.text.trim() === S.text.trim());
  $('preset').value = same ? same.id : '';
  $('dreps').value = fmtReps(S.reps); $('drir').value = S.rir; $('drest').value = S.rest; $('drec').value = S.recovery; $('undo').disabled = !S.undo.length; $('undo').hidden = !S.undo.length && !S.text && !S.empty.length;
  for (const [id, k] of [['dreps', 'reps'], ['drir', 'rir'], ['drest', 'rest']]) { const own = S.prog.def[k] != null; $(id).disabled = own; $(`${id}-n`).textContent = own ? `Programdan: ${k === 'reps' ? fmtReps(S.prog.def.reps) : k === 'rir' ? `RIR ${num(S.prog.def.rir)}` : fmtRest(S.prog.def.rest)}` : ''; }
  $('ask').hidden = !S.prog.ask; if (S.prog.ask) $('askn').textContent = `haftada ${S.prog.sessions[0].days.length}`;
  const bad = S.prog.sessions.flatMap(s => s.items).filter(i => !i.ex).length;
  $('notes').innerHTML = [...S.prog.notes, ...(bad ? [`${bad} hareketi tanımadım. Antrenmana dokunup hangisi olduğunu seçebilirsin.`] : [])].map(n => `<li>${esc(n)}</li>`).join('');
  for (const id of ['fixes', 'muscles', 'own', 'copy']) $(id).hidden = !S.res.sets;
  plates(); suggestions(); muscles(); priorities(); planList(); compare();
  if (focus && focus !== 'text') $(focus)?.focus({ preventScroll: true });
  save();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ text: S.text, empty: S.empty, cyc: S.cyc, sets: S.sets, ans: S.ans, reps: S.reps, rir: S.rir, rest: S.rest, recovery: S.recovery, focus: S.focus, keep: S.keep })); } catch {}
}
const snap = () => ({ text: S.text, empty: S.empty, cyc: S.cyc });
function remember(x) { S.undo.push(x); if (S.undo.length > 50) S.undo.shift(); }
function setText(t) {
  if (t === S.text) return;
  remember(snap()); S.text = t; $('text').value = t; render();
}
/* metin yalnızca hareketi olan antrenmanları taşır, boş antrenmanlar S.empty içinde bekler */
function work() {
  const p = clone(S.prog); if (!p.sessions.length) p.cycle = S.cyc;
  p.sessions = [...p.sessions, ...clone(S.empty)].sort((a, b) => (a.days[0] ?? 99) - (b.days[0] ?? 99));
  return p;
}
function commit(p) {
  const full = p.sessions.filter(s => s.items.length); S.cyc = p.cycle;
  S.empty = p.sessions.filter(s => !s.items.length).map(s => ({ name: s.name, days: s.days, items: [] }));
  return full.length ? serialize({ ...p, sessions: full }) : '';
}
const freeDay = (used, L) => Math.max(0, Array.from({ length: L }, (_, i) => i).findIndex(i => !used.includes(i)));
function change(fn) { const p = work(), was = snap(); fn(p); const t = commit(p); if (t !== S.text) { remember(was); S.text = $('text').value = t; } render(); }

/* ---------- olaylar ---------- */
$('figs').innerHTML = figure(FRONT, 'Vücudun önü') + figure(BACK, 'Vücudun arkası');
$('preset').innerHTML = '<option value="">Kendi programın</option>' + PRESETS.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
$('dreps').innerHTML = REPS.map(r => `<option>${r}</option>`).join('');
$('splits').innerHTML = SPLITS_START.map((x, i) => `<button data-split="${i}">${x.name}</button>`).join('');
$('cats').innerHTML = CATS.map(c => `<div class="cat"><b>${c.max}</b><strong>${c.name}</strong><span>${ABOUT[c.id]}</span></div>`).join('');

let timer, before = null;
$('text').addEventListener('input', e => {
  if (before === null) before = snap();
  clearTimeout(timer); timer = setTimeout(() => {
    if (before.text !== e.target.value) remember(before);
    before = null; S.empty = []; S.text = e.target.value; S.mus = S.cat = null; render();
  }, 350);
});
$('preset').addEventListener('change', e => { const p = PRESETS.find(p => p.id === e.target.value); if (p) { S.mus = S.cat = null; setText(p.text); S.empty = []; render(); } });
for (const id of ['ready', 'remake']) $(id).addEventListener('click', () => openDialog(0, 'ask'));
$('undo').addEventListener('click', () => { if (S.undo.length) { Object.assign(S, S.undo.pop()); $('text').value = S.text; render(); } });
$('clear').addEventListener('click', () => { remember(snap()); S.text = $('text').value = ''; S.empty = []; S.cyc = 7; render(); $('splits').firstChild.focus(); });
$('addses').addEventListener('click', () => { const p = work(), name = `Antrenman ${p.sessions.length + 1}`;
  S.empty = [...S.empty, { name, days: [freeDay(p.sessions.flatMap(s => s.days), p.cycle)], items: [] }]; render();
  openDialog(work().sessions.findIndex(s => !s.items.length && s.name === name)); });
$('copy').addEventListener('click', async e => {
  const r = S.res, b = e.target, out = [`Optraining puanım: ${r.total}/100 (${verdict(r.total)})`, ...r.cats.map(c => `${c.name}: ${num(c.pts, 0)}/${c.max}`), '', S.text].join('\n');
  try { await navigator.clipboard.writeText(out); b.textContent = 'Kopyalandı'; } catch { b.textContent = 'Kopyalanamadı'; }
  setTimeout(() => { b.textContent = 'Sonucu kopyala'; }, 1800);
});
$('cycle').innerHTML = '<option value="7">Haftalık</option>' + [2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14].map(n => `<option value="${n}">${n === 2 ? 'Gün aşırı (2 günlük döngü)' : `${n} günlük döngü`}</option>`).join('');
$('cycle').addEventListener('change', e => change(p => {
  const L = +e.target.value, n = p.sessions.length; if (!n) return;
  /* sıklığı olabildiğince koruyarak yeni takvime eşit aralıklarla dağıt */
  const now = p.sessions.reduce((a, s) => a + s.days.length, 0) / p.cycle; let T = n * Math.max(1, Math.round(now * L / n));
  while (T > L) T -= n; if (L === 7 && n === 1) T = Math.min(3, T); T = Math.max(n, T); p.cycle = L;
  p.sessions.forEach(s => { s.days = []; });
  for (let j = 0; j < T; j++) p.sessions[j % n].days.push(L === 7 ? SLOTS[T][j] : Math.floor(j * L / T));
}));
$('dreps').addEventListener('change', e => { S.reps = e.target.value.split('-').map(Number); render(); });
$('drir').addEventListener('change', e => { S.rir = +e.target.value; render(); });
$('drec').addEventListener('change', e => { S.recovery = +e.target.value; render(); });
for (const [id, key] of [['addfocus', 'focus'], ['addkeep', 'keep']]) $(id).addEventListener('change', e => { if (e.target.value) { S[key] = [...S[key], e.target.value]; render(); } });
$('drest').addEventListener('change', e => { S.rest = +e.target.value; render(); });

document.addEventListener('click', e => {
  const t = e.target.closest('[data-cat],[data-m],[data-fix],[data-open],[data-split],[data-more],[data-un],[data-tip],[data-ask]'); if (!t) return;
  const d = t.dataset;
  if (d.ask) { setText(`${d.ask}: Antrenman\n${S.text}`); $('text').scrollTop = 0; $('total').scrollIntoView({ block: 'center' }); } // kendi notları metinde kalsın diye yalnızca başlık ekle
  else if (d.cat) { S.cat = d.cat; plates(); $(`p-${d.cat}`).focus(); }
  else if (d.m) { S.mus = d.m; muscles(); if (t.id) $(t.id).focus(); }
  else if (d.fix) { const s = S.sug[+d.fix]; S.mus = S.cat = null; setText(serialize(s.program)); S.empty = []; render(); document.querySelector('.result').scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if (d.un) { const back = S.focus.includes(d.un) ? 'addfocus' : 'addkeep'; S.focus = S.focus.filter(k => k !== d.un); S.keep = S.keep.filter(k => k !== d.un); render(); $(back).focus(); }
  else if (d.tip) { const [k, i] = d.tip.split(','); setText(serialize(S.tips[k][i].program)); $(`un-${k}`)?.focus({ preventScroll: true }); }
  else if (d.open) openDialog(+d.open, work().sessions[+d.open].items.length ? 'list' : 'pick');
  else if (d.split) { const x = SPLITS_START[+d.split]; S.empty = x.sessions.map(([name, days]) => ({ name, days, items: [] })); S.cyc = x.cycle || 7; S.sets = x.sets; render(); openDialog(0, 'pick'); }
  else if (d.more) openDialog(Math.max(0, work().sessions.findIndex(s => nameMuscles(s).includes(d.more))), 'pick', d.more);
});

/* ---------- sürüm ve telefona kurulum ---------- */
$('ver').textContent = `v${VERSION}`;
$('ver').addEventListener('click', () => location.reload());
let ask = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').addEventListener('click', async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; $('install').hidden = true; });
if (location.protocol.startsWith('http') && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

$('text').value = S.text;
render();
}
