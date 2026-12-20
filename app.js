{
$t.page(document.body); document.title = $n(document.title);
if (new URLSearchParams(location.search).has('lang')) { const q = new URLSearchParams(location.search); q.delete('lang'); history.replaceState(history.state, '', location.pathname + (String(q) ? `?${q}` : '') + location.hash); }
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (x, d = 1) => (+x.toFixed(d)).toLocaleString(LOC);
const pct = x => Math.round(x * 100);
const low = s => s.toLocaleLowerCase(LOC);
const SHORT = [$t`Pt`, $t`Sa`, $t`Ça`, $t`Pe`, $t`Cu`, $t`Ct`, $t`Pz`];
const dayShort = (i, L) => L === 7 ? SHORT[i] : `${i + 1}`;
const STATE = { over: $t`Sınırını aşan`, low: $t`Yetersiz`, none: $t`Hiç çalışmıyor`, good: $t`İyi durumda`, kept: $t`Korumada`, off: $t`Çalışmak istemediklerin`, aux: $t`Puana katılmayanlar` };
const PLANE = { frontal: $t`Kanat (frontal)`, sagittal: $t`Kanat (sagittal)` }; // haritada iki düzlemi gösteren iki parça, listede ve puanda tek Kanat
const PLANE_NOTE = $t`<p class="small">Kanat iki yönden çalışır. Frontal: kol yandan aşağı iner, geniş tutuş pulldown gibi. Sagittal: kol önden geriye çekilir, dar tutuş row gibi.</p>`;
const KEY = 'optraining';
const VERSION = '5.27'; // her yayında artır

let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
const known = a => (Array.isArray(a) ? a : []).filter(k => BEST[k]).slice(0, 3);
/* Çalışmak istemediğin küçük kaslar: sınır yok, işaretlenene hareket yazılmaz, puana katılmaz (v5.27) */
const SMALL = ['abs', 'obliques', 'neck', 'erector', 'cuff', 'forearm', 'hipflex'].filter(k => MUSCLES[k]), offOf = a => (Array.isArray(a) ? a : []).filter(k => SMALL.includes(k));
/* v5.6'dan önce göğüs tek kastı: o zaman seçilen göğüs iki başı birden anlatır. Yer yoksa (en çok 3 kas) olduğu gibi kalır */
const bothHeads = a => a.includes('chest') && !a.includes('uchest') && a.length < 3 ? a.flatMap(k => k === 'chest' ? ['chest', 'uchest'] : [k]) : a;
if (!saved.heads) for (const o of [saved, saved.guest?.mine]) if (o) { o.focus = bothHeads(known(o.focus)); o.keep = bothHeads(known(o.keep)); }
if (saved.text && (saved.lang || 'tr') !== LANG) saved.text = toLang(saved.text);
const S = { text: saved.text ?? '', empty: Array.isArray(saved.empty) ? saved.empty : [], cyc: saved.cyc || 7, sets: saved.sets || 2, ans: { days: [0, 2, 4], eod: false, time: 60, gear: 'gym', focus: [], sys: '', own: true, ...saved.ans }, reps: saved.reps || [8, 12], rir: saved.rir ?? 1, rest: saved.rest ?? 120, restIso: saved.restIso ?? null, recovery: saved.recovery === 1.3 ? 1.5 : saved.recovery ?? 1, recSaid: !!saved.recSaid || (saved.recovery ?? 1) !== 1, focus: known(saved.focus), keep: known(saved.keep), off: offOf(saved.off), body: saved.body === 'kadin' ? 'kadin' : 'erkek', tab: saved.tab || 'program', sysDays: 0, undo: [], start: Number.isFinite(saved.start) ? saved.start : null, guest: saved.guest || null, demo: !!saved.demo, wait: false, cat: null, mus: null, prog: null, res: null, sug: [], fast: { list: [] }, puanDirty: true };
/* Nerede çalıştığı söylenmediyse: bütün hareketleri evde yapılabiliyorsa ev, yoksa salon */
const placed = () => S.guest ? !!S.guest.gear : !!(S.ans.placed || S.ans.asked);
const place = () => { if (placed()) return S.guest ? S.guest.gear : S.ans.gear; const all = S.prog.sessions.flatMap(s => s.items).filter(i => EX[i.ex] && !EX[i.ex].neutral); return all.length > 3 && all.every(i => canDo(i.ex, 'home') || BAR.includes(i.ex)) ? 'home' : 'gym'; };
const fb = () => ({ reps: S.reps, rir: S.rir, rest: S.rest, restIso: S.restIso, recovery: S.recovery, focus: S.focus, keep: [...S.keep, ...S.off.filter(k => MUSCLES[k].w && !S.keep.includes(k))], off: S.off, gear: place() });
/* Başka bir programa geçilince önceki program için seçilen süre düşer, çalışma yeri kalır */
const untime = () => { if (S.ans.asked) S.ans = { ...S.ans, asked: false, placed: true }; };
/* Süre söylenmediyse 75 dakika, zaten daha uzun çalışıyorsa 90: programı kısaltılmaz */
const timed = () => S.ans.asked && !S.guest; // paylaşılan programda kendi süresi geçerli değildir
const timeOf = () => timed() ? S.ans.time : S.prog.sessions.some(s => s.days.length && dayLoad(S.prog, s) > TIME_SETS[75]) ? 90 : 75;
/* Seçilen süre bir günde doldu mu. Korumadaki kasların setleri ve aynı güne yazılan öbür antrenman da süreye girer */
const dayFull = () => S.prog.sessions.some(s => s.days.length && dayLoad(S.prog, s) >= TIME_SETS[S.ans.time]);
const fitAt = e => e.homeFit && place() === 'home' ? e.homeFit : e.fit; // hareketin kişinin çalıştığı yerdeki puanı

/* ---------- açıklamalar ---------- */
const names = ks => { const a = ks.map(k => low(MUSCLES[k].name)); return a.length > 3 ? $t`${a.slice(0, 3).join(', ')} ve ${a.length - 3} kas daha` : a.length < 2 ? a.join('') : $t`${a.slice(0, -1).join(', ')} ve ${a.at(-1)}`; };
function why(id) {
  const r = S.res, M = k => r.mus[k], ks = r.scored;
  const unsaid = S.prog.def.rir == null && S.prog.sessions.some(s => s.items.some(i => i.rir == null));
  if (!r.sets) return '';
  switch (id) {
    case 'freq': { const out = ks.filter(k => !M(k).freq), f = [ks.filter(k => M(k).freq > 0 && M(k).freq < 1.6), ks.filter(k => M(k).freq >= 1.6 && M(k).freq < 2.9)], ok = ks.filter(k => M(k).freq >= 2.9);
      const worn = ks.filter(k => M(k).freq >= 2.9 && M(k).worn); if (worn.length) return $t`Sık çalışıyor ama toparlanmadan: ${names(worn)}. Toparlanmadan yapılan antrenman frekans puanı kazandırmaz. Günlerin arasını açarsan daha az antrenmanla daha yüksek puan alırsın.`;
      return ok.length >= ks.length - 1 ? $t`Neredeyse her kas haftada 3 kez ya da daha sık çalışıyor. Hedef bu.` :
        `${out.length ? $t`Hiç doğrudan çalışmayan: ${names(out)}. ` : ''}${f[0].length ? $t`Haftada yaklaşık 1 kez çalışan: ${names(f[0])}. Asıl kayıp burada, 2'ye çıkarmak en büyük farkı yaratır. ` : ''}${f[1].length ? $t`Haftada 2 civarı: ${names(f[1])}. 3'e çıkarmanın ek katkısı küçük.` : ''}`; }
    case 'vol': { const tail = r.longest > 18 ? $t` En uzun antrenmanın ${num(r.longest)} set. 15 setten sonra sona kalan hareketlere yorgun girersin, bu yüzden puan biraz düşüyor.` : ''; const t = ks.filter(k => M(k).worn), big = ks.filter(k => M(k).perSession > 6), edge = ks.filter(k => M(k).tight || M(k).tired.length), out = ks.filter(k => !M(k).freq), far = r.cats.find(c => c.id === 'vol').part > .95 ? [] : ks.filter(k => M(k).freq && M(k).perSession < nearOf(k, S.focus) * M(k).max - .01);
      const limits = a => a.slice(0, 4).map(k => $t`${low(MUSCLES[k].name)} ${num(M(k).perSession)} (sınırı ${num(M(k).max)})`).join(', ') + (a.length > 4 ? $t` ve ${a.length - 4} kas daha` : '');
      return (t.length ? $t`Sınırını aşan kaslar, antrenman başına ortalama set: ${limits(t)}. Sonraki antrenmana kadar toparlanamazsın.` : big.length ? $t`Bir antrenmanda 6 setten fazla yapılan: ${names(big)}. Toparlanırsın ama 6 setten sonrası pek bir şey katmaz, o setleri başka bir güne taşımak daha iyi.` : edge.length ? $t`Sınırını biraz aşanlar, antrenman başına ortalama set: ${limits(edge)}. Yorgunluk yavaş yavaş birikir, ${edge.every(k => M(k).perSession - M(k).max <= 1) ? $t`antrenman başına 1 set azaltmak yeter` : $t`setlerini sınırına kadar azalt`}.` : far.length ? $t`Hiçbir kas sınırını aşmıyor. Sınırın epey altında kalanlar, antrenman başına ortalama set: ${limits(far)}. ${timed() && dayFull() ? $t`Seçtiğin ${S.ans.time} dakikaya bu kadar sığıyor, eklemek şart değil.` : $t`İstersen set ekleyebilirsin, şart değil.`}` : out.length ? $t`Çalışan kaslarda setler uygun. Puanı hiç çalışmayanlar düşürüyor: ${names(out)}.` : tail ? $t`Setlerin toparlanma sınırına uygun.` : $t`Setlerin toparlanma sınırına yakın ve onu aşmıyor. Hedef bu.`) + tail; }
    case 'net': { const b = ks.filter(k => M(k).freq && M(k).net < 1);
      return b.length ? $t`Hafta boyunca biriken etki düşük: ${names(b)}. Araya giren boş günler kazancın çoğunu geri alıyor.` : (mid => mid.length && mid.every(k => M(k).freq < 2.9) ? $t`Kas kaybını karşılıyor ama hedefin altında kalanlar: ${names(mid)}. Haftada 2 kez çalışan kas, aradaki boş günlerde kazancının bir kısmını geri verir. Set eklemek burada az kazandırır, asıl artış frekanstan gelir.` : mid.some(k => M(k).worn) ? $t`Toparlanmadan çalıştıkları için etkisi düşük kalan kaslar: ${names(mid.filter(k => M(k).worn))}. Araya gün koymak ya da seti azaltmak bu puanı artırır.` : mid.length ? $t`Kas kaybını karşılıyor ama hedefin altında kalanlar: ${names(mid)}. Daha az boş gün ya da toparlanabildiğin kadar ek set bu puanı artırır.` : ks.some(k => !M(k).freq) ? $t`Çalışan kaslarda biriken etki yeterli. Puanı hiç çalışmayanlar düşürüyor: ${names(ks.filter(k => !M(k).freq))}.` : $t`Biriken etki, boş günlerdeki kas kaybını rahatça karşılıyor.`)(ks.filter(k => M(k).freq && M(k).netScore < .85)); }
    case 'rir': return unsaid ? $t`Programda yazmıyor; ${S.rir < 0 ? $t`tükeniş ötesi` : S.rir === 0 ? $t`tükeniş` : $t`${S.rir} tekrar kala`} varsaydım. Yanlışsa Program sekmesindeki ayarlardan değiştir.` : $t`En iyisi 1-2 tekrar kala bitirmek. Her seti tükenişe götürmek toparlanmayı uzatır, tükenişten uzak biten set ise kası daha az büyütür.`;
    case 'fit': { const used = [...new Set(S.prog.sessions.flatMap(s => s.items.map(i => i.ex)))].filter(e => EX[e] && !EX[e].neutral);
      const w = weakOf(S.prog, fb()).filter(e => used.includes(e)), mid = used.filter(e => fitAt(EX[e]) < 9.5).sort((a, b) => fitAt(EX[a]) - fitAt(EX[b]));
      return w.length ? $t`Daha iyi seçeneği olan hareketler: ${w.slice(0, 4).map(e => EX[e].name).join(', ')}. Stabil ve hedef kası doğrudan çalıştıran hareketler daha yüksek puan alır.` : $t`Hareketler stabil ve hedef kası doğrudan çalıştırıyor. ${mid.length ? $t`Tam puanın altındakiler: ${mid.slice(0, 3).map(e => `${EX[e].name} (${num(fitAt(EX[e]))})`).join(', ')}.` : ''}`; }
    case 'full': { const m = ks.filter(k => !M(k).freq), h = ks.filter(k => M(k).freq && M(k).net < 1);
      return m.length ? $t`Hiç doğrudan çalışmayan: ${names(m)}.` : h.length ? $t`Ancak koruma düzeyinde kalan: ${names(h)}.` : $t`Büyük kasların hepsi programda.`; }
    case 'rep': return $t`4-8 tekrar ve 3 dakika dinlenme en az yorgunlukla en çok etkiyi verir. Çok tekrar toparlanmayı uzatır, kısa dinlenme sonraki seti zayıflatır.`;
  }
}
const ASKS = { vol: $t`Setler bir sonraki antrenmana kadar toparlanıyor mu?`, freq: $t`Kasların yeterince sık çalışıyor mu?`, net: $t`Hafta boyunca gelişmeye yetecek etki birikiyor mu?`, rir: $t`Setlerin yeterince zor bitiyor mu?`,
  fit: $t`Hareketlerin hedef kası doğrudan çalıştırıyor mu?`, full: $t`Atladığın kas var mı?`, rep: $t`Tekrar ve dinlenme süresi uygun mu?` };
const ABOUT = {
  freq: $t`Kas haftada kaç kez çalışıyor ve günler dengeli dağılmış mı. Gün aşırı (3,5×) ve haftada 3 kez en yüksek, 2 kez güçlü, 1 kez belirgin düşük; üst üste günler toparlanmayı bozar.`,
  vol: $t`Önemli olan haftalık toplam set değil, sonraki antrenmana kadar toparlanabileceğin set. Her kasın sınırı araya giren güne, kasa ve sana göre değişir. Toparlanabildiğin sürece her ek set puan getirir, sınırda tam puan alırsın; sınırı aşınca yorgunluk birikir ve puan düşer. Gün aşırı çalışan kasta sınır göğüs, biceps ve triceps için yaklaşık 2, kanat için 3, ön bacak ve yan omuz için 3,5 set. Yardımcı çalışan kasın seti yarım sayılır: 2 set bench, triceps için 1 set. Bir kasa tek antrenmanda 6 setten sonrası pek bir şey katmaz, toplamı 15 seti geçen antrenmanda da sona kalan hareketlere yorgun girersin, puan yavaş yavaş düşer. Kasına dokunursan kendi sınırını görürsün.`,
  net: $t`Her antrenmanın kası büyütme etkisi toplanır, 2 günden uzun süren boşluklardaki kayıp çıkarılır. İlk set en değerlisidir, 6 set yaklaşık onun 2 katı etki verir. Frekans, set sayısı ve toparlanmayı birlikte ölçer (12 puan).`,
  rir: $t`Set tükenişe ne kadar yakın biterse kası o kadar büyütür. 1-2 tekrar kala bitirmek tam puan alır. Her seti tükenişe götürmek toparlanmayı uzatır, 5 tekrar kala bırakılan set ise aşağı yukarı yarım iş görür.`,
  fit: $t`Hareket sabit mi, hedef kası doğrudan çalıştırıyor mu, ağırlığı kolay artırılıyor mu. Sıklık ve set sayısından sonra geldiği için 8 puan.`,
  full: $t`15 ana kas grubundan programda kaçı var ve en azından gelişecek kadar uyarı alıyor mu. Korumaya aldıkların sayılmaz.`,
  rep: $t`4-8 tekrar ve 3 dakika dinlenme tam puan (7 puan). Çok tekrar toparlanmayı uzatır, kısa dinlenme sonraki seti zayıflatır.`,
};

/* ---------- çizim ---------- */
/* Halter haftası: antrenman günleri bara takılı plaka, dinlenme günleri boş bar. where verilirse plakalar sürüklenir */
function strip(cells, L, where) { // cells[gün] = antrenman adı ya da boş
  const n = L < 7 ? 7 : L;
  return `<div class="strip ${n > 7 ? 'many' : ''} ${where ? 'drag' : ''}" style="--n:${n}" ${where ? `data-where="${where}" data-len="${L}"` : ''}>${Array.from({ length: n }, (_, i) => { const c = cells[i % L], day = L === 7 ? SHORT[i] : i % L + 1;
    return `<span data-slot="${i}" class="${c ? '' : 'rest'}" ${c && where ? $t`id="st-${where}-${i}" role="button" tabindex="${i < L ? 0 : -1}" aria-label="${esc(c)}, ${dayName(i % L, L)}. Taşımak için sürükle ya da sağ sol ok tuşlarına bas"` : ''}><i></i><b>${c && c !== $t`Antrenman` ? esc(c) : ''}</b><small>${day}</small></span>`; }).join('')}</div>`;
}
const label = name => { const k = kindOf(name); return k ? PARTS[k].short + (/\s[A-F]$/.exec(name)?.[0] || '') : name; }; // Full body A -> Full A
const sysStrip = (s, where) => strip(Object.fromEntries(s.plan.map(([d, k]) => [d, PARTS[k].short])), s.cycle, where);
const DRAG = $t`<p class="small">Plakaları sürükleyip günlerini değiştirebilirsin.</p>`;

function shares() { // en büyük kalan yöntemiyle yuvarla
  const cs = S.res.cats, out = cs.map(c => Math.floor(c.pts + 1e-9)); let left = S.res.total - out.reduce((a, b) => a + b, 0);
  for (const i of cs.map((c, i) => i).sort((a, b) => (cs[b].pts - out[b]) - (cs[a].pts - out[a]))) if (left > 0 && out[i] < cs[i].max - (cs[i].id === 'full' && S.res.scored.some(k => !S.res.mus[k].freq) ? 1 : 0)) { // atlanan kas varken kapsam tam puan görünmesin
    out[i]++; left--; }
  return Object.fromEntries(cs.map((c, i) => [c.id, out[i]]));
}
const dragged = () => { const ms = S.res.scored.map(k => S.res.mus[k]); return S.res.drag === 'long' ? $t`çok uzun antrenmanlar` : S.res.drag === 'rest' ? ms.some(m => m.worn) ? $t`toparlanamayan kaslar` : $t`kısa kalan dinlenme araları` : ms.some(m => !m.freq) ? $t`çalışmayan kaslar` : $t`haftada az set alan kaslar`; };
function plates() {
  const pts = shares();
  const weakest = [...S.res.cats].sort((a, b) => (b.max - b.pts) - (a.max - a.pts))[0].id, sel = S.cat || weakest;
  $('bar').innerHTML = S.res.cats.map(c => `<button class="plate" id="p-${c.id}" data-cat="${c.id}" aria-pressed="${c.id === sel}" style="flex:${c.max + 32} 1 0" aria-label="${c.name}: ${pts[c.id]} / ${c.max}">
    <i style="--h:${pct(c.part)}%;--c:var(--${c.color})"></i><b>${pts[c.id]}<s>/${c.max}</s></b><small>${c.short}</small></button>`).join('');
  const c = S.res.cats.find(c => c.id === sel);
  $('catwhy').innerHTML = `<h2>${c.name} <span>${pts[c.id]}/${c.max}</span></h2><p class="q">${ASKS[c.id]}</p><p>${esc(why(sel))}${['rir', 'fit', 'rep'].includes(sel) && c.max * c.own * (1 - S.res.good) >= 1 ? $t` Setlerin kendisi ${num(c.max * c.own)} puanlık, ama ${dragged()} yüzünden bir kısmı sayılmıyor.` : ''}</p>${['freq', 'net'].includes(sel) && S.fast.list.length ? $t`<button id="faster" data-faster>Frekansı artır</button>` : ''}`;
}
const GROUPS = [['over', $t`Sonraki antrenmana kadar dinlenemiyor ya da bir antrenmana çok set yığılıyor. Seans başına seti azalt.`], ['low', $t`Gelişmesi için az. Daha sık çalıştır ya da set ekle.`], ['none', $t`Programda bu kası doğrudan çalıştıran hareket yok.`], ['good', ''], ['kept', $t`Puanını etkilemiyorlar.`], ['off', $t`Çalışmak istemediğini söylediğin kaslar. Puanını etkilemezler, onlara hareket yazmam.`], ['aux', $t`Puanını etkilemezler. Çoğu başka hareketlerde yardımcı çalışır, istersen kendi hareketini de ekleyebilirsin.`]];
const pair = () => $('figs').querySelector(`[data-who=${S.body}]`);
const turn = () => { document.querySelectorAll('.pair').forEach(p => p.classList.toggle('on', p === pair())); $('figs').classList.remove('wait'); };
function body() { // yalnızca seçili çizimin iki resmi yüklenir, bir kez açılan çizim sayfada kalır
  if (!pair()) {
    const p = document.createElement('div'); p.className = 'pair'; p.dataset.who = S.body; p.left = 2;
    p.innerHTML = figure(`${S.body}-on`, $t`Vücudun önü`) + figure(`${S.body}-arka`, $t`Vücudun arkası`);
    const came = e => { if (e.type === 'error') e.target.closest('svg').classList.add('plain'); if (!--p.left && p === pair()) turn(); }; // resim gelmezse kaslar düz çizgiyle ayrılır
    p.querySelectorAll('image').forEach(i => { i.addEventListener('load', came); i.addEventListener('error', came); }); $('figs').append(p);
  }
  if (!pair().left || !document.querySelector('.pair.on')) turn(); // resimler inene kadar eski çizim durur
  else { const p = pair(); $('figs').classList.add('wait'); setTimeout(() => { if (p === pair()) turn(); }, 5000); }
  document.querySelectorAll('[data-body]').forEach(b => b.setAttribute('aria-pressed', b.dataset.body === S.body));
}
function muscles() {
  const r = S.res, all = Object.keys(MUSCLES), group = k => S.off.includes(k) ? 'off' : S.keep.includes(k) ? 'kept' : MUSCLES[k].w ? r.mus[k].state : 'aux', sel = S.mus;
  document.querySelectorAll('.m').forEach(p => { const k = p.dataset.m; p.setAttribute('class', `m ${MUSCLES[k].w && !S.keep.includes(k) && !S.off.includes(k) ? partState(r.mus[k], p.dataset.plane) : ''} ${k === sel ? 'sel' : ''}`); });
  document.querySelectorAll('#figs svg').forEach(v => outline(v, sel)); $('figs').classList.toggle('picked', !!document.querySelector('.m.sel'));
  const L = r.cycle, cells = Array.from({ length: L * Math.ceil(6 / L) }, (_, i) => i); // kısa döngüler tekrar edilerek gösterilir
  $('weekh').textContent = L === 7 ? $t`Kasların bu hafta` : $t`Kasların bu döngüde`;
  $('week').style.setProperty('--n', cells.length); $('week').classList.toggle('tight', cells.length > 8);
  $('week').innerHTML = `<div class="wk head"><span></span>${cells.map(i => `<span class="${i && i % L === 0 ? 'turn' : ''}">${dayShort(i % L, L)}</span>`).join('')}</div>` + GROUPS.map(([g, note]) => { const ks = all.filter(k => group(k) === g);
    return ks.length ? `<h2 class="grp ${g}">${STATE[g]} <span>${ks.length}</span></h2>${note ? `<p class="sub">${note}</p>` : ''}${ks.map(k => { const m = r.mus[k];
      return `<button class="wk" id="w-${k}" data-m="${k}" aria-expanded="${k === sel}"><span>${MUSCLES[k].name}${S.focus.includes(k) ? $t`<small>öncelikli</small>` : ''}${k === 'lats' && g !== 'kept' && latMissing(m) ? $t`<small class="one">tek düzlem</small>` : k === 'lats' && g !== 'kept' && latAided(m) ? $t`<small class="one">yalnız yardımcı</small>` : ''}</span>${cells.map(i => { const d = m.days[i % L];
        return `<i class="${m.freq && d.sets >= (k === 'fdelt' ? .5 : 1) ? 'hit' : m.cover[i % L] ? 'on' : ''}">${d.sets ? num(d.sets) : ''}</i>`; }).join('')}</button>${k === sel ? detail(k) : ''}`; }).join('')}` : ''; }).join('');
}
function detail(k) { // seçili kasın hemen altında açılır
  const r = S.res, L = r.cycle, m = r.mus[k], t = m.tired[0], w = MUSCLES[k].w, name = MUSCLES[k].name;
  const on = m.days.flatMap((d, i) => d.sets >= (k === 'fdelt' ? .5 : 1) ? [i] : []), gaps = on.map((d, i) => (on[(i + 1) % on.length] - d + L) % L || L); // kasın çalıştığı günler arasındaki boşluklar
  const from = Object.entries(m.from).sort((a, b) => b[1] - a[1]).map(([e, s]) => `${EX[e].name} (${num(s)})`).join(', ');
  S.tips = {}; const tips = S.focus.includes(k) ? S.tips[k] = focusCheck(S.prog, fb(), k) : [];
  const kept = !S.keep.includes(k) ? '' : !m.freq ? $t`Puanını etkilemiyor. Ama hiç çalıştırmazsan zamanla küçülür, korumak için haftada 3 set yeter.` : m.held ? $t`Haftada ${num(m.weekly)} setle korunuyor.${m.weekly > 6 ? $t` Bu kadarı gerekmez, azaltıp payı öncelikli kasına ayırabilirsin.` : ''}` : m.weekly < 3 ? $t`Haftada ${num(m.weekly)} set korumaya tam yetmeyebilir. Puanını etkilemez ama küçülsün istemiyorsan 3 sete tamamla.` : $t`Puanını etkilemiyor ama korumaya tam yetmeyebilir. Boş günler uzun ya da setler tükenişten uzak: 1 set ekle ya da setleri tükenişe daha yakın bitir.`;
  const plane = k === 'lats' && m.freq && m.planes?.length ? (m.planes.length === 2 ? $t`Kanadı iki düzlemde de çalışıyorsun.` : $t`Yalnızca ${m.planes[0]} düzlemde çalışıyorsun. ${planeTip(latMissing(m), place())}`) : k === 'lats' && latAided(m) ? $t`Kanat yalnızca geniş tutuş row'lardan yardımcı pay alıyor, kendi hareketi yok.` : '';
  const split = k === 'lats' && m.freq ? latSets(m) : null, part = (cls, t, n) => `<li class="${cls}"><span>${t}</span><b>${$t`${num(n)} set`}</b></li>`;
  const planes = !split ? '' : $t`<p class="small">Haftalık kanat setlerinin dağılımı:</p>` + `<ul class="planes">${['sagittal', 'frontal'].map(x => part(S.keep.includes(k) ? '' : partState(m, x), PLANE[x], split[x])).join('')}${split.rest ? part('', $t`Geniş tutuş row'lardan, düzlemi ayrılmadı`, split.rest) : ''}</ul>${PLANE_NOTE}`;
  return `<div class="detail" id="detail">${MUSCLES[k].about ? `<p class="small">${MUSCLES[k].about}</p>` : ''}<p>${!m.freq ? (m.weekly ? $t`Yalnızca yardımcı olarak çalışıyor, seans başına 1 tam set bile almıyor.` : $t`Programda bu kası çalıştıran hareket yok.`) :
    $t`Haftada ${num(m.freq)} kez, antrenman başına ortalama ${num(m.perSession)} set, toplam ${num(m.weekly)}. ${t ? $t`${L === 7 ? $t`${DAYS[t.day]} gününün` : $t`${t.day + 1}. günün`} seti için yaklaşık ${num(t.need)} gün gerek, sonraki antrenmana ${t.gap} gün var.` :
      m.tight ? $t`Setlerin toparlanma sınırının biraz üstünde.` : m.cover.some(x => !x) ? $t`${L === 7 ? $t`Haftanın` : $t`${L} günlük döngünün`} ${m.cover.filter(x => !x).length} günü boş geçiyor.` : $t`Toparlanma süresi yeterli.`} ${!w || S.keep.includes(k) ? '' : m.quality < .85 ? $t`Setlerin etkisi düşük: tükenişten uzak bitiyor, tekrar sayısı çok az, dinlenme kısa ya da antrenman çok uzun. Önce bunları düzelt, set ekleme.` : m.max >= 6 ? $t`Araya giren günler 6 setten toparlanmaya yeter, bir antrenmanda fazlası pek bir şey katmaz.` : gaps.length > 1 && Math.max(...gaps) > Math.min(...gaps) ? $t`En kısa aran ${Math.min(...gaps)} gün, ondan önceki antrenmanda yaklaşık ${num(m.max)} sete kadar toparlanabilirsin. Daha uzun aradan önce fazlasından da toparlanırsın.` : $t`Bu günlerle antrenman başına yaklaşık ${num(m.max)} sete kadar toparlanabilirsin.`}`}${w && !S.keep.includes(k) ? $t` Puanı ${m.score}/100.` : ''}</p>${planes}${plane ? `<p class="small">${plane}</p>` : ''}${m.gap ? `<p class="small">${k === 'quads' ? $t`Press ve squat ön bacağın bir bölümünü (rectus femoris) az çalıştırır. Yanına leg extension eklersen o da büyür.` : $t`Kalçadan yapılan hareketler arka bacağın bir bölümünü (kısa baş) çalıştırmaz. Yanına leg curl eklersen o da büyür.`}</p>` : ''}${from ? $t`<p class="small">Setlerin geldiği yer: ${from}</p>` : ''}${kept ? `<p>${kept}</p>` : ''}
    ${tips.length ? `<ul class="tips">${tips.map((x, i) => `<li class="${x.ok ? 'ok' : 'no'}"><span>${esc(x.text)}</span>${x.btn ? `<button id="tip-${k}-${i}" data-tip="${k},${i}">${esc(x.btn)}${x.total !== r.total ? $t`, puan ${x.total}` : ''}</button>` : ''}</li>`).join('')}</ul>` : ''}
    <div class="row">${!S.off.includes(k) && ((w && !S.keep.includes(k) && ['low', 'none'].includes(m.state)) || (MUSCLES[k].side && !Object.keys(m.from).some(id => EX[id].side[k] === 1))) ? $t`<button class="main" data-more="${k}">${name} hareketi ekle</button>` : ''}${BEST[k] ? $t`<button id="foc-${k}" data-pri="focus,${k}" aria-pressed="${S.focus.includes(k)}">Öne çıkar</button><button id="kee-${k}" data-pri="keep,${k}" aria-pressed="${S.keep.includes(k)}">Korumada tut</button>` : ''}${SMALL.includes(k) ? $t`<button id="off-${k}" data-pri="off,${k}" aria-pressed="${S.off.includes(k)}">Çalışmak istemiyorum</button>` : ''}</div>
    ${BEST[k] ? $t`<p class="small">Öne çıkar: zor gelişen kasına programın iyi davranıyor mu diye bakarım. Korumada tut: az çalıştırsan da hiç çalıştırmasan da puanını etkilemez. İkisinde de en fazla 3 kas.</p>` : ''}${SMALL.includes(k) ? $t`<p class="small">Çalışmak istemiyorum: bu kasa hareket yazmam, puanını da etkilemez. İstediğin kadar kası işaretleyebilirsin.</p>` : ''}</div>`;
}
function suggestions() {
  const [a, ...rest] = S.sug, often = S.fast.list.length > 0, short = S.res.scored.filter(k => ['low', 'none'].includes(S.res.mus[k].state)), over = S.res.scored.filter(k => S.res.mus[k].state === 'over'), held = S.keep;
  const row = (s, i) => `<div class="fix"><div><h3>${esc(s.title)}</h3><p>${esc(s.why)}</p></div><button id="fix-${i}" data-fix="${S.sug.indexOf(s)}">${s.gain ? $t`Uygula, ${s.to} olsun` : $t`Uygula, puan aynı`}</button></div>`,
    others = rest.length || often ? `<h2>${a ? $t`Diğer seçenekler` : $t`Daha yüksek puan için`}</h2>${often ? $t`<div class="fix"><div><h3>${S.fast.now.avg < 1.75 ? $t`Frekansın düşük` : $t`Frekansın daha iyi olabilir`}</h3><p>${S.fast.rare.length} kas grubu haftada 3 kereden az çalışıyor. Daha sık çalıştıran sistemlerden kendine uyanı seçebilirsin.</p></div><button id="faster2" data-faster>Frekansı artır</button></div>` : ''}${rest.map((s, i) => row(s, i + 1)).join('')}` : '';
  const tight = timed() && S.ans.time < 90 && (dayFull() || S.prog.sessions.some(s => minutesOf(s) >= S.ans.time - 6)); // geride kalan kas seans dolu olduğu için mi sığmıyor
  const where = placed() ? '' : $t`<div class="say place"><p><b>Nerede çalışıyorsun?</b> Önerdiğim hareketler buna göre değişir.</p><div class="opts">${Object.entries(PLACES).map(([k, v]) => `<button id="pl-${k}" data-place="${k}" aria-pressed="${place() === k}">${v}</button>`).join('')}</div></div>`;
  if (S.wait) { $('sug').innerHTML = where + $t`<div class="first" role="status"><h2>Önerilerin hazırlanıyor</h2><p>Puanını en çok ne artırır, tek tek deniyorum. Telefonda biraz sürebilir, bu sırada gezebilirsin.</p>${BUSY}</div>`; return; }
  $('sug').innerHTML = where + (a ? $t`<div class="first"><h2>İlk bunu yap</h2><h3>${esc(a.title)}</h3><p>${esc(a.why)}</p><button class="main" id="fix-0" data-fix="${S.sug.indexOf(a)}">${a.keeps ? $t`Programı göster, ${a.to} puan` : a.gain ? $t`Uygula, puanın ${a.to} olsun` : $t`Uygula, puan aynı kalır`}</button></div>${others}`
    : $t`<div class="first"><h2>${short.length || over.length ? $t`Bu düzenle daha iyisi zor` : often ? $t`Bu sistemin en iyi hâlindesin` : $t`Düzeltecek bir şey yok`}</h2><p>${over.some(k => S.res.mus[k].worn) ? $t`${names(over.filter(k => S.res.mus[k].worn)).replace(/^./, c => c.toLocaleUpperCase(LOC))} sonraki antrenmana kadar toparlanamıyor. Aynı kası çalıştıran günlerin arasını aç ya da setini azalt. ` : over.length ? $t`${names(over).replace(/^./, c => c.toLocaleUpperCase(LOC))} için bir antrenmana çok set yığılıyor, bir kısmını başka güne taşı. ` : ''}${short.length ? $t`${names(short).replace(/^./, c => c.toLocaleUpperCase(LOC))} hâlâ yetersiz. ${short.every(k => S.res.mus[k].freq < 1.6) ? $t`Set eklemek bunu çözmüyor` : $t`Bu günlere daha fazla set sığmıyor`}, ${often || short.every(k => S.res.mus[k].freq < 1.6) ? tight ? $t`daha sık çalışmaları gerekiyor ama ${S.ans.time} dakikaya sığmıyor. Daha uzun antrenman yapabiliyorsan Program sekmesindeki "Bana program kur" ile süreyi artır` : $t`daha sık çalışmaları gerekiyor` : $t`günlerin arasını açman gerekiyor`}. ` : often && !over.length ? $t`Bu günlerle puanını artıracak başka bir şey bulamadım. ` : ''}Bundan sonrası ağırlıkları artırmak ve toparlandığını takip etmek.</p></div>${others}`);
  $('kept').textContent = held.length ? $t`Korumaya aldığın kaslar puana katılmadı: ${names(held)}.` : '';
}
const BUSY = `<div class="busy" aria-hidden="true">${'<i></i>'.repeat(5)}</div>`;
const OPTIONS = [...EXERCISES].sort((a, b) => a.name.localeCompare(b.name)).map(e => `<option value="${e.id}">${e.name}</option>`).join('');
const REPS = ['4-6', '5-8', '6-10', '8-12', '10-15', '15-20'];
const title = s => /^(pazartesi|salı|çarşamba|perşembe|cuma|cumartesi|pazar|gün \d|\d\. ?gün|monday|tuesday|wednesday|thursday|friday|saturday|sunday|day \d|antrenman$|workout$)/i.test(s.name) ? $t`Antrenman` : s.name || $t`Antrenman`;
const tally = s => $t`${s.items.length} hareket, ${num(s.items.reduce((a, i) => a + i.sets, 0))} set`;
const SWAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/></svg>';
const row = (it, si, i, how) => `<button class="mv ${it.ex ? '' : 'bad'}" id="${how}-${si}-${i}" data-${it.ex ? `${how}="${si},${i}"` : `open="${si}"`}><span>${it.ex ? EX[it.ex].name : esc(it.raw)}${it.ex ? '' : $t`<small>Tanımadım, dokunup seç</small>`}</span><em>${!it.reps && (EX[it.ex]?.neutral || HOLDS.includes(it.ex)) ? $t`${num(it.sets)} set` : `${num(it.sets)} × ${fmtReps(it.reps || S.prog.def.reps || S.reps)}`}</em>${SWAP}</button>`;
const when = (s, L) => L === 7 ? s.days.map(d => SHORT[d]).join(', ') : $t`${s.days.map(d => d + 1).join(', ')}. gün`;
function planList() {
  const p = work(), L = p.cycle, sys = systemOf(p), cells = {};
  p.sessions.forEach(s => s.days.forEach(d => { cells[d] = cells[d] ? `${cells[d]}, ${label(title(s))}` : label(title(s)); }));
  $('strip').innerHTML = strip(cells, L, 'program') + DRAG;
  $('addses').classList.toggle('main', !S.empty.length); $('hint').hidden = !S.res.sets; // boş antrenman varken asıl iş onu doldurmak
  const n = p.sessions.reduce((a, s) => a + s.days.length, 0);
  $('sysname').textContent = `${sys ? `${sys.name}, ` : ''}${L === 7 ? $t`haftada ${n} gün` : L === 2 && n === 1 ? $t`gün aşırı` : $t`${L} günde ${n} antrenman`}`;
  $('chip').innerHTML = S.res.sets ? `<b>${S.res.total}</b>/100` : $t`Puan yok`; $('chip').setAttribute('aria-label', $t`Puanın ${S.res.total}, ayrıntısını gör`);
  $('plan').innerHTML = p.sessions.map((s, si) => $t`<article class="ses"><header><div><h2>${esc(title(s))}</h2><p>${when(s, L)}${s.items.length ? `, ${tally(s)}` : ''}</p></div><button id="ses-${si}" data-open="${si}" ${s.items.length ? '' : 'class="main"'} aria-label="${esc(title(s))} antrenmanını düzenle">${s.items.length ? $t`Düzenle` : $t`Hareket ekle`}</button></header>${s.items.map((it, i) => row(it, si, i, 'chg')).join('')}</article>`).join('');
}
/* ---------- sistemler ---------- */
let BASE = {}, baseKey = '';
function sysScore(s) {
  if (s.moved) return analyze(parse(systemText(s)), fb()).total;
  const key = JSON.stringify(fb()); if (key !== baseKey) { BASE = {}; baseKey = key; }
  return BASE[s.id] ??= analyze(parse(systemText(s)), fb()).total;
}
/* Sistemler kendi aralarında yıldızla kıyaslanır. Ölçü programla aynı puan modeli, ama en zayıf sistem 1, en iyisi 5 yıldız: kişinin kendi puanıyla karışmaz */
/* Kasları haftada ortalama 2,5 kezden az çalıştıran sistem en çok 4 yıldız alır: aynı setle 2 ve 3 frekansın puanı yakın çıkıyor, yıldız bu farkı silmesin (v5.27) */
const FREQ = {}, sysFreq = s => s.moved ? oftenOf(analyze(parse(systemText(s)))).avg : FREQ[s.id] ??= oftenOf(analyze(parse(systemText(s)))).avg;
function stars(s) {
  const all = SYSTEMS.map(sysScore), lo = Math.min(...all), hi = Math.max(...all), n = Math.min(sysFreq(s) < 2.5 ? 4 : 5, Math.round(2 * (1 + 4 * Math.max(0, Math.min(1, (sysScore(s) - lo) / Math.max(1, hi - lo))))) / 2);
  return `<span class="stars" role="img" aria-label="${$t`5 üzerinden ${num(n)} yıldız`}" style="--n:${n * 20}%">★★★★★</span>`;
}
const perWeek = s => s.cycle === 7 ? s.plan.length : 0; // 0: kayan döngü
function sysRows() {
  const now = S.res.sets && systemOf(S.prog), DAYN = [2, 3, 4, 5, 6, 0], want = S.sysDays;
  return $t`<p class="small">Yıldızlar sistemleri kendi aralarında kıyaslar, programının puanı değildir. Programının puanını hareketlerin, set sayın ve ayarların da belirler.</p><div class="opts" role="group" aria-label="Haftada kaç gün">${[['', $t`Hepsi`], ...DAYN.map(n => [n, n ? $t`${n} gün` : $t`Gün aşırı`])].map(([n, t]) => `<button id="sd-${n}" data-sysdays="${n}" aria-pressed="${String(want || '') === String(n) || (want === 'x' && n === 0)}">${t}</button>`).join('')}</div>`
    + DAYN.filter(n => !want || (want === 'x' ? n === 0 : n === want)).map(n => `<h2>${n ? $t`Haftada ${n} gün` : $t`Günleri kayan sistemler`}</h2>` + SYSTEMS.filter(s => perWeek(s) === n).sort((a, b) => sysScore(b) - sysScore(a))
      .map(s => `<button class="sys" id="sy-${s.id}" data-sys="${s.id}"><span class="t"><b>${s.name}${now?.id === s.id ? $t` <em>senin sistemin</em>` : ''}</b>${stars(s)}</span><span class="n">${s.note}</span>${sysStrip(s)}</button>`).join('')).join('');
}
function systems() {
  $('syslist').innerHTML = sysRows();
  $('presets').innerHTML = PRESETS.map(p => $t`<div class="exr"><span>${p.name}<small>${analyze(parse(p.text), fb()).total} puan</small></span><button id="pre-${p.id}" data-preset="${p.id}">Yükle</button></div>`).join('');
}

/* ---------- antrenman penceresi: hareketleri seçerek girme ---------- */
let D = null; // açık pencere: { p, i, view, k, q, sets, before, dirty, force }
const ses = () => D.p.sessions[D.i];
const nameMuscles = s => { const n = norm(s.name || ''); return FOR_NAME.filter(([re]) => re.test(n)).flatMap(([, ks]) => ks); };
const order = s => [...new Set([...nameMuscles(s), ...Object.keys(MUSCLES)])]; // antrenman adına uyan kaslar önce
const lead = e => Math.max(...Object.values(e.mus));
const musName = (e, k) => low(k === 'lats' && PLANE[LAT_PLANE[e.id]] || MUSCLES[k].name); // kanat: frontal mi sagittal mi, iki düzlem farklı lifleri çalıştırır
const isLead = (e, k) => MUSCLES[k]?.side ? e.side?.[k] === 1 : e.mus[k] > 0 && e.mus[k] === lead(e) && (e.mus[k] < 1 || aimsAt(e, k));
const aims = s => { const all = order(s).filter(k => MUSCLES[k].w), own = nameMuscles(s); return own.length ? all.filter(k => own.includes(k)) : all; }; // adı "Push" olan günde sırada yalnızca push kasları var
const direct = (s, k) => s.items.reduce((a, i) => a + (EX[i.ex] && isLead(EX[i.ex], k) ? i.sets : 0), 0);
const byFit = (a, b) => fitAt(b) - fitAt(a), fitTag = e => `<em class="f${fitAt(e) >= 8.5 ? 3 : fitAt(e) >= 6 ? 2 : 1}">${num(fitAt(e))}/10</em>`;
function found() { // aranan ya da seçili kasın hareketleri
  const q = D.q.trim();
  if (!q) return [['', EXERCISES.filter(e => isLead(e, D.k)).sort(byFit)],
    [$t`Bu kası da çalıştıranlar`, EXERCISES.filter(e => (e.mus[D.k] || e.side?.[D.k]) && !isLead(e, D.k)).sort(byFit)]];
  const t = toks(q), best = matchExercise(q);
  const hit = EXERCISES.filter(e => e.id === best || [e.name, ...e.aliases].some(a => { const w = toks(a); return t.every(x => w.some(y => y.startsWith(x) || near(x, y))); }));
  const named = q.length < 3 ? [] : Object.keys(MUSCLES).filter(k => t.every(x => toks(MUSCLES[k].name).some(y => y.startsWith(x)))); // kas adı yazan o kasın hareketlerini de görür
  return [['', hit.sort((a, b) => (b.id === best) - (a.id === best) || byFit(a, b))], ...named.map(k => [MUSCLES[k].name, EXERCISES.filter(e => isLead(e, k) && !hit.includes(e)).sort(byFit)])];
}
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
const stepper = (id, n, i) => $t`<div class="step"><button id="less-${id}" data-step="${i},-1" aria-label="Set azalt">−</button><b>${num(n)}<small>set</small></b><button id="more-${id}" data-step="${i},1" aria-label="Set ekle">+</button></div>`;
const blank = () => D.p.sessions.findIndex((x, i) => i !== D.i && !x.items.length); // hareketi girilmemiş başka antrenman
function results() {
  const s = ses();
  const list = found(), lats = list.some(([, es]) => es.some(e => LAT_PLANE[e.id] && isLead(e, 'lats')));
  $('hits').innerHTML = (lats && !D.q.trim() ? PLANE_NOTE : '') + (list.map(([h, es]) => es.length ? `${h ? `<h3>${h}</h3>` : ''}${es.map(e => { const i = s.items.findIndex(x => x.ex === e.id);
    const label = `<span>${e.name}<small>${leads(e) || $t`puana katılmaz`}${e.neutral && !e.side ? '' : ` ${fitTag(e)}`}</small></span>`;
    return `<div class="exr ${i < 0 ? '' : 'in'}">${i < 0 ? `<button class="pick" id="pick-${e.id}" data-pick="${e.id}">${label}<i aria-hidden="true">+</i></button>` : label + stepper(e.id, s.items[i].sets, i)}</div>`; }).join('')}` : '').join('')
    || $t`<p class="nores">Bu adla hareket bulamadım. Başka adıyla dene ya da kasını seçip en benzerini ekle.</p>`) + (lats && D.q.trim() ? PLANE_NOTE : '');
  $('chips').innerHTML = order(s).map(k => { const n = direct(s, k); return `<button id="chip-${k}" data-chip="${k}" aria-pressed="${!D.q.trim() && k === D.k}">${MUSCLES[k].name}${n ? ` <small>${num(n)}</small>` : ''}</button>`; }).join('');
  const ks = aims(s), next = ks.slice(ks.indexOf(D.k) + 1).find(k => !direct(s, k)), todo = next || !s.items.length ? -1 : blank(), b = $('next');
  b.hidden = !next && todo < 0; delete b.dataset.chip; delete b.dataset.go; b.classList.toggle('main', todo >= 0); $('picked').classList.toggle('main', todo < 0);
  if (next) { b.dataset.chip = next; b.textContent = $t`Sonraki: ${low(MUSCLES[next].name)}`; } else if (todo >= 0) { b.dataset.go = todo; b.textContent = $t`Sıradaki: ${title(D.p.sessions[todo])}`; }
  $('sum').textContent = s.items.length ? tally(s) : $t`Dokunarak ekle`;
}
function dialog() {
  if (D.view === 'busy') return busyView();
  if (D.view === 'ask') return askView();
  if (D.view === 'made') return madeView();
  if (D.view === 'swap') return swapView();
  if (D.view === 'sys') return sysView();
  if (D.view === 'one') return oneView();
  if (D.view === 'fast') return fastView();
  if (D.view === 'own') return ownView();
  if (D.view === 'paste') return pasteView();
  const s = ses(), L = D.p.cycle;
  if (D.view === 'pick') {
    $('dlg').innerHTML = $t`<header><button id="back" data-back aria-label="Antrenmana dön">${ARROW}</button><h2>${esc(title(s))}</h2><span id="sum" aria-live="polite"></span></header>
      <div class="find"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Hareket ara: bench, barfiks, curl" aria-label="Hareket ara"><div id="chips"></div></div>
      <div class="body" id="hits"></div><footer><button id="next"></button><button class="main" id="picked" data-back>Bitti</button></footer>`;
    results();
    return;
  }
  const cur = it => it.reps ? fmtReps(it.reps) : '', todo = blank();
  $('dlg').innerHTML = $t`<header><input id="sname" value="${esc(title(s))}" maxlength="40" aria-label="Antrenman adı"><button class="main" data-close autofocus>Bitti</button></header>
    <div class="body"><div class="days" style="--n:${Math.min(7, L)}">${Array.from({ length: L }, (_, i) => `<button id="d-${i}" data-day="${i}" aria-pressed="${s.days.includes(i)}" aria-label="${dayName(i, L)}">${dayShort(i, L)}</button>`).join('')}</div>
    ${s.items.map((it, i) => { const e = EX[it.ex], up = $t`<div class="tools"><button id="swl-${i}" data-swap="${D.i},${i}">Değiştir</button>${i ? $t`<button class="up" id="up-${i}" data-up="${i}" aria-label="Yukarı taşı"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg></button>` : ''}</div>`;
      return e ? $t`<div class="row2"><div class="nm">${e.name}${e.neutral ? $t`<small>Puana katılmaz</small>` : `<small>${num(fitAt(e))}/10${e.note ? `. ${e.note}` : ''}</small>`}</div>${up}
        <label class="rp"><select id="rp-${i}" data-reps="${i}" aria-label="Tekrar"><option value="">${fmtReps(D.p.def.reps || S.reps)}</option>${[...new Set([cur(it), ...REPS])].filter(Boolean).map(r => `<option ${r === cur(it) ? 'selected' : ''}>${r}</option>`).join('')}</select>tekrar</label>${stepper(`i${i}`, it.sets, i)}</div>`
        : $t`<div class="row2 bad"><div class="nm">${esc(it.raw)}<small>Tanımadım, hangisi?</small></div><button class="up" id="del-${i}" data-del="${i}" aria-label="${esc(it.raw)} satırını sil">×</button><select id="x-${i}" data-map="${i}" aria-label="Hareketi seç"><option value="">Hareket seç</option>${OPTIONS}</select></div>`; }).join('') || $t`<p class="nores">Henüz hareket yok. Aşağıdan ekle.</p>`}
    <button class="addex" id="addex" data-topick>Hareket ekle</button>${todo >= 0 && s.items.length ? $t`<button class="addex main" data-go="${todo}">Sıradaki antrenman: ${esc(title(D.p.sessions[todo]))}</button>` : !D.had && s.items.length ? $t`<button class="addex main" data-close>Puanımı gör</button>` : ''}</div>
    <footer><button data-dup>Antrenmanı kopyala</button><button data-kill>Antrenmanı sil</button></footer>`;
}
/* ---------- sistem seçme ---------- */
const sysBy = id => D?.mod?.id === id ? D.mod : SYSTEMS.find(s => s.id === id); // D.mod: günleri sürüklenerek değiştirilmiş sistem
function sysView() {
  $('dlg').innerHTML = $t`<header><h2>Sistemini seç</h2><button data-close>Vazgeç</button></header><div class="body sysl">${sysRows()}<button class="addex" data-blank>Listede yok, gün gün kendim kurayım</button></div>`;
}
/* Frekansı artır: daha sık çalıştıran sistemler, önce kişinin şu anki gün sayısı */
function fastView() {
  const { now, list } = S.fast, n = S.prog.cycle === 7 ? new Set(S.prog.sessions.flatMap(s => s.days)).size : 0, groups = [...new Set(list.map(x => perWeek(x.sys)))].sort((a, b) => (b === n) - (a === n) || (a || 9) - (b || 9));
  $('dlg').innerHTML = $t`<header><h2>Frekansı artır</h2><button data-close>Vazgeç</button></header><div class="body sysl">
    <p class="lead1">Kasların şu an haftada ortalama ${num(now.avg)} kez çalışıyor. Aşağıdakiler daha sık çalıştırır.</p><p class="small">Kendine uyanı seç. İyi hareketlerini koruyup o sistemin en iyi hâlini kurarım, beğenmezsen geri dönersin.</p>
    ${groups.map(g => `<h2>${g ? $t`Haftada ${g} gün` : $t`Günleri kayan sistemler`}${g && g === n ? $t` <small>şu anki gün sayın</small>` : ''}</h2>` + list.filter(x => perWeek(x.sys) === g).map(({ sys: s, avg }) => $t`<button class="sys" id="fa-${s.id}" data-fast="${s.id}"><span class="t"><b>${s.name}</b><strong>${num(avg)}<small> kez</small></strong></span><span class="n">${s.note}</span>${sysStrip(s)}</button>`).join('')).join('')}</div>`;
}
function unpick() { // önizlenen sistemi bırakıp listeye dön
  const id = D.fast; D.preview = D.built = false; D.fast = null; D.p = work(); D.trail = []; D.view = 'fast'; dialog(); $(`fa-${id}`)?.scrollIntoView({ block: 'center' }); $(`fa-${id}`)?.focus({ preventScroll: true });
}
function oneView() {
  const s = sysBy(D.sys), has = S.res.sets || S.empty.length;
  $('dlg').innerHTML = $t`<header><button id="back" data-back aria-label="Geri">${ARROW}</button><h2>${s.name}</h2>${stars(s)}</header><div class="body">
    <p class="lead1">${s.note}</p>${sysStrip(s, 'sys')}${DRAG}
    <div class="list2">${systemSessions(s).map(x => `<div><b>${x.name}</b><span>${when(x, s.cycle)}</span><p>${x.mus.map(k => low(MUSCLES[k].name)).join(', ')}</p></div>`).join('')}</div>
    ${has ? $t`<p class="small">Seçersen şu anki programının yerine geçer. Geri alabilirsin.</p>` : ''}</div>
    <footer class="stack"><button class="main" id="mine" data-mine>Hareketleri ben seçeyim</button><button data-fill>Bu sistemin en iyi hâlini bana kur</button><button class="quiet" data-tune>Önce günlerini değiştir</button></footer>`;
}
function startSystem(s) { // boş antrenmanlarla başla, hareketleri kişi seçsin
  const kinds = s ? systemSessions(s) : [{ name: $t`Antrenman 1`, days: [0] }];
  D.p = { cycle: s?.cycle || 7, def: {}, notes: [], sessions: kinds.map(x => ({ name: x.name, days: [...x.days], items: [] })) };
  D.sets = S.sets = s && s.plan.length / s.cycle > .6 && new Set(s.plan.map(x => x[1])).size > 1 ? 3 : 2; D.trail = []; untime(); touch(); toPick(0);
}
/* ---------- kendi döngün: kaç günde bir başa dönüyor, hangi gün ne var ---------- */
const DAY_KINDS = [$t`Push`, $t`Pull`, $t`Legs`, $t`Upper`, $t`Lower`, $t`Full body`, $t`Torso`, $t`Limbs`, $t`Göğüs`, $t`Sırt`, $t`Omuz`, $t`Kol`, $t`Bacak`, $t`Göğüs ve triceps`, $t`Sırt ve biceps`, $t`Göğüs ve sırt`, $t`Omuz ve kol`, $t`Bacak ve omuz`, $t`Anterior`, $t`Posterior`];
function openOwn(p) { // D.days[gün] = antrenman adı, boşsa dinlenme
  D.L = p.cycle || 7; D.days = {}; named(p).forEach(([n, s]) => s.days.forEach(d => { D.days[d] = D.days[d] ? `${D.days[d]}${BOTH}${n}` : n; }));
}
const BOTH = '\n', both = n => n.split(BOTH); // aynı güne iki antrenman yazılmışsa ikisi de o günde kalır
/* Adı aynı olan ya da hiç olmayan iki ayrı antrenman karışmasın: ikincisi B olur */
function named(p) { const seen = new Set(); return p.sessions.map(s => { const t = title(s); let n = t; for (const c of 'BCDEF') { if (!seen.has(n)) break; n = `${letters(t)} ${c}`; } seen.add(n); return [n, s]; }); }
const letters = n => /\s[A-F]$/.test(n) ? n.slice(0, -2) : n;
function dayOptions(i) {
  const cur = D.days[i] || '', used = [...new Set(Object.entries(D.days).filter(([d, n]) => +d !== i && +d < D.L && n).flatMap(x => both(x[1])))];
  const o = (v, t = both(v).join(' + ')) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(t)}</option>`;
  const next = [...new Set(used.map(letters))].map(b => `${b} ${[...'BCDEF'].find(c => !used.includes(`${b} ${c}`)) || 'F'}`);
  const fresh = [...DAY_KINDS, ...next], own = $t`Antrenman ${i + 1}`;
  return o('', $t`Dinlenme`) + (used.length ? $t`<optgroup label="Aynısını tekrar yap">${used.map(n => o(n)).join('')}</optgroup><optgroup label="Farklı hareketlerle">${next.map(n => o(n)).join('')}</optgroup>` : '')
    + $t`<optgroup label="Antrenman">${DAY_KINDS.filter(n => !used.includes(n)).map(n => o(n)).join('')}${cur && !used.includes(cur) && !fresh.includes(cur) ? o(cur) : ''}${cur === own || used.includes(own) ? '' : o(own, $t`Başka, adını sonra yazarım`)}</optgroup>`;
}
function ownSessions() {
  const out = []; for (let d = 0; d < D.L; d++) { for (const n of both(D.days[d] || '')) { if (!n) continue; const had = out.find(s => s.name === n); if (had) had.days.push(d); else out.push({ name: n, days: [d], items: [] }); } }
  return out;
}
function ownView() {
  const ss = ownSessions(), cells = {}; ss.forEach(s => s.days.forEach(d => { cells[d] = cells[d] ? `${cells[d]} + ${label(s.name)}` : label(s.name); }));
  $('dlg').innerHTML = $t`<header>${D.trail.length ? $t`<button id="back" data-back aria-label="Geri">${ARROW}</button>` : ''}<h2>Günlerini kur</h2><button data-close>Vazgeç</button></header><div class="body">
    <button class="wide" id="known" data-known>Bilinen bir sistemden doldur: PPL, ULPPL, Upper / Lower…</button>
    <h3>Antrenman günlerin nasıl?</h3>
    <div class="opts half"><button id="cy-7" data-mode="7" aria-pressed="${D.L === 7}">Haftanın belli günleri</button><button id="cy-4" data-mode="4" aria-pressed="${D.L !== 7}">Sırayla dönen döngü</button></div>
    ${D.L === 7 ? '' : $t`<div class="cyc"><div><b>Döngü kaç gün?</b><p class="small">Dinlenme günleri dahil. Bitince 1. güne dönersin. 7 gün istiyorsan "Haftanın belli günleri" aynı şey.</p></div>
      <div class="step"><button id="L-less" data-cyc="-1" aria-label="Bir gün azalt" ${D.L <= 2 ? 'disabled' : ''}>−</button><b aria-live="polite">${D.L}<small>gün</small></b><button id="L-more" data-cyc="1" aria-label="Bir gün artır" ${D.L >= 14 ? 'disabled' : ''}>+</button></div></div>`}
    ${strip(cells, D.L, 'own')}${ss.length ? DRAG : ''}
    <h3>Hangi gün ne yapıyorsun?</h3><p class="small">Boş bıraktığın gün dinlenme sayılır.</p>
    <div class="dayrows">${Array.from({ length: D.L }, (_, i) => `<label for="dk-${i}">${D.L === 7 ? DAYS[i] : $t`${i + 1}. gün`}</label><select id="dk-${i}" data-dk="${i}" class="${D.days[i] ? $t`set` : ''}">${dayOptions(i)}</select>`).join('')}</div></div>
    <footer class="stack"><button class="main" id="owngo" data-owngo ${ss.length ? '' : 'disabled'}>${!ss.length ? $t`Önce en az bir gün seç` : D.had ? $t`Günleri kaydet` : $t`Hareketleri gir`}</button>${D.had ? '' : $t`<button data-ownfill ${ss.length ? '' : 'disabled'}>Hareketleri benim için sen seç</button>`}</footer>`;
}
function ownSave() { // adı aynı kalan antrenmanın hareketleri korunur
  const old = named(D.p), ss = ownSessions().map(s => { const m = old.find(o => o[0] === s.name)?.[1], twin = !m && old.find(o => letters(o[0]) === letters(s.name))?.[1]; return { ...s, items: clone((m || twin)?.items || []) }; });
  D.p = { ...D.p, cycle: D.L, sessions: ss }; D.sets = S.sets = ss.reduce((a, s) => a + s.days.length, 0) / D.L > .6 && ss.length > 1 ? 3 : 2; D.trail = []; if (!ss.some(s => s.items.length)) untime(); touch();
  const todo = ss.findIndex(s => !s.items.length); if (todo >= 0) toPick(todo); else closeDialog();
}
/* ---------- metin ---------- */
function pasteView() {
  $('dlg').innerHTML = $t`<header><h2>${S.text ? $t`Metin olarak düzenle` : $t`Programını yapıştır`}</h2><button data-close>Vazgeç</button></header><div class="body">
    <label for="text" class="lead1">Notlarındaki gibi yapıştır, günleri, hareketleri ve setleri ben ayırırım.</label>
    <textarea id="text" name="program" autocomplete="off" spellcheck="false" placeholder="Pazartesi, Perşembe: Push&#10;Bench press 3x8&#10;Lateral raise 2x8&#10;&#10;Salı: Pull&#10;Barfiks 3 set 6-8 tekrar…">${esc(S.text)}</textarea><p id="read" role="status"></p></div><footer><button class="main" id="use" data-use>Puanla</button></footer>`;
  readText();
}
function readText() {
  const p = parse($('text').value), n = p.sessions.flatMap(s => s.items), bad = n.filter(i => !i.ex).length;
  $('use').disabled = !n.length;
  $('read').textContent = n.length ? $t`${p.sessions.length} antrenman, ${n.length} hareket, ${num(n.reduce((a, i) => a + i.sets, 0))} set okudum.${bad ? $t` ${bad} hareketi tanımadım, sonra seçebilirsin.` : ''}` : $('text').value.trim() ? $t`Hareket bulamadım. Her satıra bir hareket ve set sayısı yaz: Bench press 3x8.` : '';
}

/* ---------- program oluşturma: sorular, sonuç, hareket değiştirme ---------- */
const PLACES = { gym: $t`Makineli salon`, basic: $t`Kablo, dambıl, barbell`, home: $t`Evde dambıl ve sehpa` };
const FOCUSABLE = Object.keys(BEST);
const opt = (kind, v, label, on) => `<button id="o-${kind}-${v}" data-opt="${kind},${v}" aria-pressed="${!!on}">${label}</button>`;
const suits = (x, a) => a.eod ? x.cycle === 2 : perWeek(x) === a.days.length; // sistem, kişinin gidebildiği gün sayısına uyuyor mu
function askView() {
  const a = D.a, mine = a.sys === 'own', s = !mine && sysBy(a.sys), has = S.guest ? !!S.guest.mine?.text : S.res.sets > 0;
  D.sysTop ??= !!a.sys; // sistemi önceden belliyse en üstte, değilse sorular bitince sorulur
  const able = D.sysTop ? SYSTEMS : SYSTEMS.filter(x => suits(x, a)); // gün sorusundan sonra yalnızca o kadar günlük sistemler
  const which = !able.length ? '' : $t`<h3><label for="asys">${D.sysTop ? $t`Hangi sistemle?` : $t`Belirli bir sistem istiyor musun?`}</label></h3>
    <select id="asys"><option value="">En iyisini sen seç</option>${D.ownFill ? $t`<option value="own" ${mine ? 'selected' : ''}>Kurduğum günler</option>` : ''}${[2, 3, 4, 5, 6, 0].filter(n => able.some(x => perWeek(x) === n)).map(n => `<optgroup label="${n ? $t`Haftada ${n} gün` : $t`Günleri kayan`}">${able.filter(x => perWeek(x) === n).map(x => `<option value="${x.id}" ${x.id === a.sys ? 'selected' : ''}>${x.name}</option>`).join('')}</optgroup>`).join('')}</select>
    ${s ? $t`<p class="small">${s.note} Bu sistemin olabilecek en iyi hâlini kurarım.</p>${sysStrip(s, 'sys')}${DRAG}` : mine ? $t`<p class="small">Günlerin kurduğun gibi kalır, her antrenmanı en iyi hâliyle doldururum.</p>` : $t`<p class="small">Günlerine en çok puanı getiren dağılımı ben bulurum.${D.sysTop ? '' : $t` Listede yalnızca seçtiğin gün sayısına uyan sistemler var.`}</p>`}`;
  $('dlg').innerHTML = $t`<header><h2>Sana program kurayım</h2><button data-cancel>Vazgeç</button></header><div class="body asks">
    ${D.sysTop ? which : ''}${!s && !mine ? $t`<h3>Haftada kaç gün gidebilirsin?</h3><div class="opts">${[1, 2, 3, 4, 5, 6, 7].map(n => opt('n', n, n, !a.eod && a.days.length === n)).join('')}${opt('n', 'eod', $t`Gün aşırı`, a.eod)}</div>
    ${a.eod ? $t`<p class="small">Bir gün antrenman, bir gün dinlenme. Günler her hafta kayar.</p>` : $t`<p class="small">Günlerin farklıysa dokunup değiştir.</p><div class="days">${DAYS.map((d, i) => `<button id="o-d-${i}" data-opt="d,${i}" aria-pressed="${a.days.includes(i)}" aria-label="${d}">${SHORT[i]}</button>`).join('')}</div>`}` : ''}
    ${!s && !mine && !a.eod && a.days.length === 7 ? $t`<p class="small">7 günde tam dinlenme günün kalmaz. Kaslar sırayla dinlenir ama eklem ve genel yorgunluğu hesaba katmıyorum. 6 gün neredeyse aynı puanı verir.</p>` : ''}
    <h3>Bir antrenmana en fazla ne kadar vaktin var?</h3><div class="opts">${[45, 60, 75, 90].map(t => opt('t', t, $t`${t} dk`, a.time === t)).join('')}</div>
    <h3>Nerede çalışıyorsun?</h3><div class="opts">${Object.entries(PLACES).map(([k, v]) => opt('g', k, v, a.gear === k)).join('')}</div>${D.sysTop ? '' : which}
    ${has ? $t`<h3>Şu an yaptığın hareketler</h3><div class="opts">${opt('o', 1, $t`Uygun olanları koru`, a.own)}${opt('o', 0, $t`Hepsini sen seç`, !a.own)}</div>` : ''}
    <h3>Geri kalan bir kasın var mı?</h3><p class="small">Antrenmanın başına alırım ve doğrudan çalıştıran bir hareket veririm. Fazla set yazmam, toparlanmayı bozar. En fazla 3, boş da geçebilirsin.</p>
    <div class="opts">${FOCUSABLE.map(k => opt('f', k, MUSCLES[k].name, a.focus.includes(k))).join('')}</div>
    <h3>Fazla gelişmiş bir kasın var mı?</h3><p class="small">Küçülmeyecek kadar set yazarım, kalan vakit öbür kaslara gider. Puanını etkilemez. En fazla 3, boş da geçebilirsin.</p>
    <div class="opts">${FOCUSABLE.map(k => opt('k', k, MUSCLES[k].name, a.keep.includes(k))).join('')}</div>
    <h3>Çalışmak istemediğin kaslar var mı?</h3><p class="small">Bunlara hareket yazmam, puanını da etkilemezler. İstediğin kadar seçebilirsin.</p>
    <div class="opts">${SMALL.map(k => opt('x', k, MUSCLES[k].name, a.off.includes(k))).join('')}</div>
    </div><footer><button class="main" id="build" data-build>Programı kur</button></footer>`;
}
function answer(kind, v) {
  const a = D.a;
  if (kind === 'n') { a.eod = v === 'eod'; if (!a.eod) a.days = DAYS_FOR[+v]; }
  else if (kind === 'd') { const i = +v, has = a.days.includes(i); if (has ? a.days.length > 1 : a.days.length < 7) a.days = has ? a.days.filter(x => x !== i) : [...a.days, i].sort((x, y) => x - y); }
  else if (kind === 't') a.time = +v;
  else if (kind === 'g') a.gear = v;
  else if (kind === 'o') a.own = v === '1';
  else if (kind === 'x') { if (a.off.includes(v)) a.off = a.off.filter(x => x !== v); else { a.off = [...a.off, v]; a.focus = a.focus.filter(x => x !== v); a.keep = a.keep.filter(x => x !== v); } }
  else { const [key, other] = kind === 'k' ? ['keep', 'focus'] : ['focus', 'keep']; // bir kas ikisinde birden olamaz
    if (a[key].includes(v)) a[key] = a[key].filter(x => x !== v); else if (a[key].length < 3) { a[key] = [...a[key], v]; a[other] = a[other].filter(x => x !== v); a.off = a.off.filter(x => x !== v); } }
}
/* Paylaşılan programa bakarken kurulan program kişinin kendisi içindir: kendi hareketleri, çalıştığı yer, toparlanması ve kasları geçerlidir */
const habits = ({ reps, rir, rest, restIso, recovery, recSaid }) => ({ reps, rir, rest, restIso, recovery, recSaid });
const askMine = () => { const m = S.guest.mine || PLAIN(); Object.assign(D.a, { gear: S.ans.gear, focus: [...m.focus], keep: [...m.keep], off: [...(m.off || [])] }); };
function build() {
  const a = D.a, mine = a.sys === 'own' && { cycle: D.L, sessions: ownSessions().map(x => ({ ...x, mus: PARTS[kindOf(x.name) || 'full'].plan })) }, s = !mine && sysBy(a.sys), now = parse(S.guest ? S.guest.mine?.text || '' : D.before.text), me = S.guest ? habits(S.guest.mine || PLAIN()) : {};
  const own = a.own ? [...new Set(now.sessions.flatMap(x => x.items.map(i => i.ex)))].filter(id => EX[id] && canDo(id, a.gear)) : [];
  busy('ask', ['buildPlan', { ...a, keep: [...a.keep, ...a.off.filter(k => MUSCLES[k].w && !a.keep.includes(k))], none: a.off, own, recovery: me.recovery ?? S.recovery, ...(mine ? mine : s ? { sessions: systemSessions(s), cycle: s.cycle } : { days: a.eod ? [0] : a.days, cycle: a.eod ? 2 : 7 }) }], p => {
    Object.assign(S, me, { guest: null, ans: { ...a, sys: mine ? '' : a.sys, asked: true, placed: true }, focus: [...a.focus], keep: [...a.keep], off: [...a.off] });
    D.p = p; D.i = 0; D.view = 'made'; D.built = true; D.preview = D.asked = D.had && !S.demo; touch(); madeView(); $('done').focus(); // programı olan kişide "Kullan" beklenir, olmayanda hemen kaydedilir ki pencere kapanınca kaybolmasın
  });
}
const unask = b => Object.assign(S, { ans: b.ans, focus: b.focus, keep: b.keep, off: b.off || [] }, b.guest ? { guest: b.guest, ...habits(b) } : {}); // kullanılmayan programın cevapları da geçerli olmaz
function again() { // cevaplara dön
  if (D.preview) { unask(clone(D.before)); D.preview = D.built = D.asked = false; D.p = work(); }
  D.view = 'ask'; D.trail = D.ownFill ? ['own'] : []; dialog(); $('build').focus({ preventScroll: true });
}
/* Hesap sürerken pencere: vazgeçilebilir, geri tuşu da bir önceki adıma döner */
function busy(from, call, ok) { const me = D; D.from = from; D.view = 'busy'; dialog(); $('stop').focus(); far('plan', [call], ([p]) => { if (D === me && D.view === 'busy') ok(p); }); }
function unbusy() { halt('plan'); D.view = D.from; dialog(); $(D.from === 'ask' ? 'build' : 'dlg')?.focus({ preventScroll: true }); }
function busyView() {
  $('dlg').innerHTML = $t`<header><h2>Programını kuruyorum</h2><button id="stop" data-stop>Vazgeç</button></header><div class="body" role="status"><p class="lead1">Binlerce seçeneği deneyip günlerine en uygun olanını arıyorum. Telefonda 10-15 saniye sürebilir.</p>${BUSY}</div>`;
}
function madeView() {
  const p = D.p, r = analyze(p, fb()), s = systemOf(p), L = p.cycle, n = p.sessions.reduce((a, x) => a + x.days.length, 0) * 7 / L, rare = r.scored.filter(k => r.mus[k].freq && r.mus[k].freq < 1.6);
  const sets = Math.round(p.sessions.reduce((a, x) => a + x.days.length * x.items.reduce((b, i) => b + i.sets, 0), 0) * 7 / L);
  const time = timeOf(), full = Math.max(...p.sessions.map(x => dayLoad(p, x))) >= TIME_SETS[time] && r.total < 95; // set eklemeyi durduran süre mi, yoksa artık katmaması mı
  const plane = p.sessions.findIndex(x => x.items.some(i => LAT_PLANE[i.ex])); // kanat düzlemlerinin açıklaması ilk geçtiği antrenmanın altında
  const tip = r.scored.some(k => r.mus[k].worn) ? $t`Antrenman günlerin birbirine yakın olduğu için bazı kaslar tam toparlanamıyor. Araya boş gün koyabilirsen puan artar.`
    : s && rare.length > 2 ? $t`Bu sistemde ${names(rare)} haftada yalnızca 1 kez çalışıyor, puanı sınırlayan bu. Set eklemek bunu çözmez.` : n < 3 ? $t`Haftada ${n} günle ulaşılabilecek puan sınırlı. Bir gün daha ayırabilirsen en büyük farkı o yaratır.` : '';
  $('dlg').innerHTML = $t`<header><h2>${s ? $t`${s.name}, en iyi hâli` : $t`Programın hazır`}</h2><b class="big">${r.total}<small>/100</small></b></header><div class="body made">
    <p class="lead1">${full ? $t`Haftada ${sets} set. Yaklaşık ${time} dakikaya bu kadar sığıyor.` : $t`Haftada ${sets} set. Daha fazlası puana neredeyse hiç katmıyor, yalnızca yorar.`}${full && time < 90 ? $t` Daha uzun antrenman yapabilirsen puan artabilir.` : ''} ${$t`Yazan setler asıl setlerin, ısınma setleri ayrı.`}</p>${D.asked ? $t`<p class="small">Kullan'a basana kadar şimdiki programın değişmez.</p>` : ''}${tip ? `<p>${tip}</p>` : ''}<p><b>Bilmediğin ya da sevmediğin harekete dokun: nasıl yapıldığına bak, istersen değiştir.</b></p>
    ${p.sessions.map((x, si) => { const t = x.items.reduce((a, i) => a + i.sets, 0);
      return $t`<h3>${esc(x.name)} <small>${when(x, L)}, ${t} set, yaklaşık ${minutesOf(x)} dk</small></h3>${x.items.map((it, i) => `<button class="mv" id="sw-${si}-${i}" data-swap="${si},${i}"><span>${EX[it.ex].name}<small>${leads(EX[it.ex])}</small></span><em>${it.sets} × ${fmtReps(it.reps)}</em>${SWAP}</button>`).join('')}${si === plane ? PLANE_NOTE : ''}`; }).join('')}
    <p class="after">Her seti 1 tekrar kala bitir, setler arası 3 dakika dinlen. Bütün setlerde 8 tekrara ulaşınca ağırlığı artır.</p>
    </div><footer>${D.preview ? `<button data-cancel>${D.fast ? $t`Başka seç` : $t`Vazgeç`}</button>` : ''}${D.preview && !D.asked ? '' : $t`<button data-again>Cevapları değiştir</button>`}<button class="main" id="done" data-close>Kullan</button></footer>`;
}
const leads = e => Object.keys({ ...e.mus, ...e.side }).filter(k => isLead(e, k)).map(k => musName(e, k)).join(', ');
/* Değişiklik bu antrenmanda, istenirse aynı hareketin geçtiği bütün antrenmanlarda yapılır. id: yeni hareket, 'iso': dengeli, '': çıkar */
function swapped(p, w, id) {
  const q = clone(p);
  (w.all ? q.sessions : [q.sessions[w.si]]).forEach(s => {
    if (!s.items.some(i => i.ex === w.ex)) return;
    if (id === 'iso') { const x = isoParts(s, w.ex, gearNow()); if (x) applyIso(s, w.ex, x.parts); }
    else if (!id) s.items = s.items.filter(i => i.ex !== w.ex);
    else { const had = s.items.find(i => i.ex === id), old = s.items.find(i => i.ex === w.ex); if (had) { had.sets += old.sets; s.items = s.items.filter(i => i !== old); } else old.ex = id; }
  });
  return q;
}
/* Hareket adı tanıdık gelmeyen için: YouTube araması, yeni sekmede. Uygulamanın Türkçe adlarıyla video çıkmıyor, onlar İngilizce aranır. FIND: düz adı alakasız sonuç veren hareketler */
const FIND = { flapf: 'keenan flaps frontal plane lats', flaps: 'keenan flaps sagittal plane lats', pendulum: 'pendulum squat guide', spullover: 'seated cable pullover lats', larow: 'lat focused cable row technique' };
const howTo = (e, full) => $t`<a class="how" href="https://www.youtube.com/results?search_query=${encodeURIComponent(FIND[e.id] || (EN[e.tr] ? `${EN[e.tr]} exercise` : $t`${e.name} nasıl yapılır`))}" target="_blank" rel="noopener">${full ? $t`${e.name} nasıl yapılır?` : $t`Nasıl yapılır?`}</a>`;
const gearNow = () => D.a.gear;
const helps = e => Object.keys(e.mus).filter(k => e.mus[k] >= .5 && !SMALL.includes(k));
function swapView() {
  const w = D.w, old = EX[w.ex], k = Object.keys({ ...old.mus, ...old.side }).find(k => isLead(old, k)), s = D.p.sessions[w.si], there = s.items.map(i => i.ex), others = D.p.sessions.filter((x, i) => i !== w.si && x.items.some(i => i.ex === w.ex));
  const total = id => analyze(swapped(D.p, w, id), fb()).total, now = analyze(D.p, fb()).total;
  const iso = isoParts(s, w.ex, gearNow()), size = x => [x.items.reduce((a, i) => a + i.sets, 0), x.items.length], one = { ...w, all: false }, [n0, m0] = size(s), [n1, m1] = iso ? size(swapped(D.p, one, 'iso').sessions[w.si]) : [n0, m0];
  const longer = Math.round((n1 - n0) * 3.6 + (m1 - m0) * .6), more = n1 > n0 ? $t`Her kasa ayrı hareket. Antrenman ${num(n1 - n0)} set ve yaklaşık ${longer} dk uzar.` : $t`Her kasa ayrı hareket. Toplam set artmaz.`; // minutesOf ile aynı hesap
  const mine = helps(old), lose = e => mine.filter(m => !e.mus[m]);
  const all = EXERCISES.filter(e => (!e.neutral || MUSCLES[k]?.side) && isLead(e, k) && (e.id === w.ex || !there.includes(e.id))).sort(byFit), can = e => e.id === w.ex || canDo(e.id, gearNow()); // şu an yaptığı hareketin aleti vardır
  const drops = id => S.keep.includes('lats') ? '' : planesLost(D.p, swapped(D.p, w, id)).map(x => `<small class="one">${$t`${PLANE[x]} düzlemi kaybolur`}</small>`).join('');
  const worn = p => { const r = analyze(p, fb()); return r.scored.filter(k => r.mus[k].worn); }, tired = new Set(worn(D.p)), tires = id => { const ks = worn(swapped(D.p, w, id)).filter(k => !tired.has(k)); return ks.length ? `<small class="one over">${$t`${names(ks)} sınırını aşar`}</small>` : ''; }; // yardımcı yükü artan kas toparlanamayacaksa seçmeden önce görünür
  const line = e => { const cur = e.id === w.ex, gone = cur ? [] : lose(e); return `<button class="mv${cur ? ' cur' : ''}" id="to-${e.id}" ${cur ? 'data-back aria-current="true"' : `data-to="${e.id}"`}><span>${e.name}${cur ? $t` <b>şu anki</b>` : ''}<small>${gone.length ? $t`${names(gone)} çalışmaz` : e.note ? '' : names(helps(e)) || leads(e)}${e.note ? `${gone.length ? '. ' : ''}${e.note}` : ''}</small>${cur ? '' : drops(e.id) + tires(e.id)}</span>${fitTag(e)}</button>`; };
  const part = (h, es) => es.length ? `<h3>${h}</h3>${es.map(line).join('')}` : '', yes = all.filter(can);
  const side = k === 'lats' && LAT_PLANE[w.ex], whole = (a, b) => !!lose(a).length - !!lose(b).length || byFit(a, b), at = x => yes.filter(e => LAT_PLANE[e.id] === x).sort(whole); // kanatta önce aynı düzlem, içinde önce kas kaybettirmeyenler
  $('dlg').innerHTML = $t`<header><button id="back" data-back aria-label="Geri">${ARROW}</button><h2>${old.name} yerine</h2></header><div class="body" id="hits">
    ${CUE[old.id] ? `<p>${CUE[old.id]}.</p>` : ''}<p>${howTo(old, true)}</p>
    ${others.length ? $t`<label class="check"><input type="checkbox" id="wall" ${w.all ? 'checked' : ''}>${esc(others.map(title).join(', '))} içinde de değiştir</label>` : ''}
    ${!k ? $t`<p>Bu hareket puana katılmıyor, yerine geçecek bir karşılığı yok. Programında kalabilir.</p>` : iso ? '' : $t`<p class="small">Sağdaki sayı, hareketin o kas için 10 üzerinden ne kadar uygun olduğu.</p>`}${iso ? $t`<details class="first iso"><summary><span><b>${iso.parts.length} harekete böl</b><small>${more}</small></span></summary><p>${old.name} ${iso.parts.length} kası birden çalıştırıyor: ${names(iso.parts.map(x => x.k))}. Her birine ayrı hareket koyarsan hiçbirinin hacmini kaybetmezsin.</p>
      <ul>${iso.parts.map(x => `<li><b>${EX[x.ex].name}</b><span>${x.add ? $t`zaten var, +${num(x.sets)} set` : $t`${num(x.sets)} set`}, ${low(MUSCLES[x.k].name)}</span></li>`).join('')}</ul>
      <button class="main" id="to-iso" data-to="iso">${iso.parts.length} hareketle değiştir${((t) => t === now ? '' : $t`, puan ${t}`)(total('iso'))}</button>${iso.lost.filter(x => x !== 'forearm').length ? $t`<p class="small">${names(iso.lost.filter(x => x !== 'forearm')).replace(/^./, c => c.toLocaleUpperCase(LOC))} biraz daha az çalışır.</p>` : ''}${drops('iso')}</details>` : ''}
    ${side ? PLANE_NOTE + part($t`Aynı düzlem: ${low(PLANE[side])}`, at(side)) + part($t`Diğer düzlem: ${low(PLANE[otherPlane(side)])}`, at(otherPlane(side))) : mine.length > 1 ? part($t`Aynı kasları çalıştıran tek hareket`, yes.filter(e => !lose(e).length)) + part($t`Yalnızca bir kısmını çalıştıranlar`, yes.filter(e => lose(e).length)) : k ? part($t`${MUSCLES[k].name} hareketleri, en uygunu üstte`, yes) : ''}
    ${part($t`Sende olmayan alet isteyenler`, all.filter(e => !can(e)))}
    <button class="addex" id="to-" data-to="">Yerine bir şey koyma, çıkar</button></div>`;
}
function openSwap(si, i) { D.w = { from: D.view, si, i, ex: D.p.sessions[si].items[i].ex, all: D.view === 'made', y: $('dlg').querySelector('.body')?.scrollTop || 0 }; D.view = 'swap'; swapView(); $('back').focus(); }
function endSwap() { const w = D.w; if (w.from === 'page') return closeDialog(); D.view = w.from; dialog(); $('dlg').querySelector('.body').scrollTop = w.y; $(w.from === 'made' ? `sw-${w.si}-${w.i}` : `swl-${w.i}`)?.focus({ preventScroll: true }); }
const go = v => { D.trail.push(D.view); D.view = v; if (v === 'ask' && S.guest) askMine(); dialog(); $('dlg').querySelector('.body').scrollTop = 0; $('back')?.focus(); };

function openDialog(i, view = 'list', k, sys, item, program) {
  if (D) return; // kapanmakta olan pencere bitmeden yenisi açılmasın
  D = { p: work(), i, view, q: '', sys, trail: [], sets: S.sets, before: { ...snap(), ...(S.guest ? { guest: S.guest, ...habits(S) } : {}), ans: clone(S.ans), focus: [...S.focus], keep: [...S.keep], off: [...S.off] }, score: S.res.total, had: S.res.sets > 0, dirty: false, a: { ...clone(S.ans), gear: place(), focus: [...S.focus], keep: [...S.keep], off: [...S.off] } }; if (view === 'own') openOwn(D.p); if (view === 'ask') { D.a.sys = ''; const on = [...new Set(S.prog.sessions.flatMap(s => s.days))].sort((x, y) => x - y); if (S.guest) askMine(); else if (D.had && !S.demo && S.prog.cycle === 7 && on.length) Object.assign(D.a, { days: on, eod: false }); else if (D.had && !S.demo && S.prog.cycle === 2 && S.prog.sessions.length === 1) D.a.eod = true; } D.k = k || (ses() ? order(ses())[0] : 'chest'); // sistem kilitli gelmez, gün sorusu kişinin şimdiki günleriyle açılır
  if (program) { D.p = clone(program); D.preview = D.built = true; }
  if (view === 'swap') D.w = { from: 'page', si: i, i: item, ex: ses().items[item].ex, all: false, y: 0 };
  dialog(); $('dlg').showModal(); document.documentElement.classList.add('modal');
  history.pushState({ dlg: 1 }, '');
}
function touch() { // her dokunuşta kaydet ki yanlışlıkla kapanınca emek gitmesin. Önizlenen program "Kullan" denene kadar yalnızca pencerede durur
  if (D.preview) return;
  if (!D.dirty) { D.dirty = true; remember(D.before); }
  S.demo = false; S.text = commit(D.p); save();
}
function closeDialog() { // telefonun geri tuşu da aynı yoldan kapatır
  if (D.force) return; D.force = true;
  if (history.state?.dlg) history.back(); else $('dlg').close();
}
function toList() { D.view = 'list'; D.q = ''; dialog(); $('addex').focus(); }
function toPick(i = D.i) { D.i = i; D.view = 'pick'; D.q = ''; const ks = aims(ses()); D.k = ks.find(k => !direct(ses(), k)) || ks[0]; dialog(); $('back').focus(); }
addEventListener('popstate', () => {
  if (!D) return;
  const up = D.force ? null : D.view === 'busy' ? unbusy : D.view === 'swap' ? (D.w.from === 'page' ? null : endSwap) : D.view === 'pick' && ses().items.length ? toList : D.fast ? unpick : D.asked && D.view === 'made' ? again : D.trail.length ? () => { D.view = D.trail.pop(); dialog(); } : null;
  if (up) { up(); history.pushState({ dlg: 1 }, ''); } else $('dlg').close();
});
$('dlg').addEventListener('cancel', e => { e.preventDefault(); if (history.state?.dlg) history.back(); else $('dlg').close(); });
$('dlg').addEventListener('close', () => {
  /* left: paylaşılan programdan çıkıp kendi programını kurdu, o programın puanı kişinin eski puanı sayılmaz */
  const { i, dirty, had, score, built, sample, preview, before } = D; if (preview) unask(before); const left = before.guest && !S.guest; D = null; halt('plan'); if (left) S.start = null; else if (dirty && had && built) began(score); if (sample) S.start = null; $('dlg').innerHTML = ''; document.documentElement.classList.remove('modal');
  if (dirty) S.mus = S.cat = null;
  render();
  if (dirty) { // ilk kez elle girilen program tamamlanınca doğrudan puanı göster
    const done = S.res.sets && !S.empty.length; if (!had) show(done && !built ? 'puan' : 'program', true); else if (built) show('program', true);
    if (built) ensurePuan(); // öneriler, Puan sekmesine geçmeden arkada hazırlansın
    if (!had && built) toast($t`Program hazır. Salona gidince Antrenman sekmesinden başla.`, null);
    if (left) toast($t`Bu program artık senin.`); else if (had && S.res.total !== score) toast($t`Puan ${score} yerine ${S.res.total} oldu.`);
  }
  $(`ses-${i}`)?.focus({ preventScroll: true });
});
$('dlg').addEventListener('input', e => {
  if (e.target.id === 'q') { D.q = e.target.value; results(); $('hits').scrollTop = 0; }
  else if (e.target.id === 'text') { clearTimeout(timer); timer = setTimeout(() => D?.view === 'paste' && readText(), 250); }
  else if (e.target.id === 'sname') { ses().name = e.target.value; touch(); }
});
$('dlg').addEventListener('change', e => {
  const d = e.target.dataset, v = e.target.value;
  if (e.target.id === 'asys') { D.a.sys = v; dialog(); $('asys').focus(); return; }
  if (d.dk) { D.days[+d.dk] = v; const y = $('dlg').querySelector('.body').scrollTop; dialog(); $('dlg').querySelector('.body').scrollTop = y; $(e.target.id).focus({ preventScroll: true }); return; }
  if (e.target.id === 'wall') { D.w.all = e.target.checked; const y = $('hits').scrollTop; swapView(); $('hits').scrollTop = y; $('wall').focus({ preventScroll: true }); return; } // düzlem uyarısı ve puan buna göre değişir
  if (d.reps) { const r = v.split('-').map(Number); ses().items[+d.reps].reps = v ? [r[0], r[1] ?? r[0]] : null; touch(); }
  else if (d.map && v) { ses().items[+d.map].ex = v; touch(); dialog(); }
});
$('dlg').addEventListener('click', e => {
  if (e.target === $('dlg')) return closeDialog(); // pencerenin dışına dokunuldu
  const t = e.target.closest('button'); if (!t || D.force) return;
  const d = t.dataset, s = ses();
  const redraw = () => { const y = $('dlg').querySelector('.body').scrollTop; if (D.view === 'pick') results(); else dialog(); $('dlg').querySelector('.body').scrollTop = y; $(t.id)?.focus({ preventScroll: true }); };
  if ('close' in d) { if (D.preview) { D.preview = false; touch(); } closeDialog(); }
  else if ('stop' in d) unbusy();
  else if ('back' in d) { if (D.view === 'swap') endSwap(); else if (D.view === 'pick') toList(); else if (D.trail.length) { D.view = D.trail.pop(); dialog(); $(`sy-${D.sys}`)?.scrollIntoView({ block: 'center' }); } else closeDialog(); }
  else if ('sysdays' in d) { pickDays(d.sysdays); redraw(); $('dlg').querySelector('.body').scrollTop = 0; }
  else if (d.sys) { D.sys = d.sys; D.mod = null; go('one'); }
  else if ('mine' in d) startSystem(sysBy(D.sys));
  else if ('blank' in d) { if (!D.days) openOwn({ cycle: 7, sessions: [] }); D.trail = []; D.view = 'own'; dialog(); }
  else if ('known' in d) go('sys');
  else if ('tune' in d) { const s = sysBy(D.sys); openOwn({ cycle: s.cycle, sessions: systemSessions(s) }); D.view = 'own'; dialog(); }
  else if (d.cyc) { D.L = Math.min(14, Math.max(2, D.L + +d.cyc)); if (D.L === 7) D.L += +d.cyc; redraw(); } // 7 günlük döngü zaten haftadır
  else if (d.mode) { const was = D.L === 7; if (was !== (d.mode === '7')) { if (was) { const seq = ownSessions().flatMap(s => s.days.map(x => [x, s.name])).sort((x, y) => x[0] - y[0]).map(x => x[1]), one = [...new Set(seq)]; if (one.length && seq.length % one.length === 0 && seq.every((n, i) => n === one[i % one.length])) D.days = Object.fromEntries(one.map((n, i) => [i, n])); D.L = Math.max(2, Math.min(14, Math.max(-1, ...Object.keys(D.days).filter(k => D.days[k]).map(Number)) + 2)); if (!one.length) D.L = 4; if (D.L === 7) D.L = 8; } else D.L = 7; } redraw(); } // PPL ×2 döngüye çevrilince Push, Pull, Legs, dinlenme olur
  else if ('owngo' in d) ownSave();
  else if ('ownfill' in d) { D.ownFill = D.sysTop = true; D.a.sys = 'own'; go('ask'); }
  else if (d.fast) busy('fast', ['fillSystem', SYSTEMS.find(x => x.id === d.fast), S.prog, { ...fb(), time: timeOf() }], p => { D.fast = d.fast; D.p = p; D.i = 0; D.preview = D.built = true; D.view = 'made'; dialog(); $('dlg').querySelector('.body').scrollTop = 0; $('done').focus({ preventScroll: true }); });
  else if ('cancel' in d && D.fast) unpick();
  else if ('cancel' in d) { if (D.dirty) { S.undo.pop(); back(D.before); D.dirty = false; save(); } closeDialog(); } // cevaplardan kurulan program hemen kaydedilir, vazgeçince geri alınır
  else if ('fill' in d) { D.a.sys = D.sys; D.sysTop = true; go('ask'); }
  else if ('use' in d) { const t = $('text').value; if (!t.trim() && S.text) { closeDialog(); return DO.clear(); } if (t !== S.text) { remember(D.before); if (!kin(S.text, t)) untime(); S.text = t; S.empty = []; S.demo = false; D.dirty = D.sample = true; } closeDialog(); }
  else if (d.opt) { answer(...d.opt.split(',')); redraw(); }
  else if ('build' in d) build();
  else if ('again' in d) again();
  else if (d.swap) openSwap(...d.swap.split(',').map(Number));
  else if ('to' in d) { D.p = swapped(D.p, D.w, d.to); touch(); endSwap(); }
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
/* ---------- sekmeler ---------- */
const TABS = ['program', 'kayit', 'puan', 'kaslar', 'sistemler'];
let LOG = null; // antrenman kaydı, kayit.js
function ensurePuan() {
  if (!S.puanDirty) return;
  S.puanDirty = false; S.wait = S.res.sets > 0; plates(); suggestions(); // puan hemen görünür, öneriler arkadan gelir
  if (S.wait) far('puan', [['suggest', S.prog, { ...fb(), time: timeOf() }], ['fasterSystems', S.prog, fb()]], ([sug, fast]) => {
    S.wait = false; S.sug = sug; S.fast = fast; const f = document.activeElement?.id; $('bar').classList.remove('rack'); plates(); suggestions(); if (f) $(f)?.focus({ preventScroll: true });
  });
}
/* Uzun hesaplar arka plan işçisinde (hesap.js) yapılır. Aynı türden yeni iş gelirse eskisi bırakılır. İşçi açılamazsa hesap burada yapılır */
const NEAR = { buildPlan, suggest, fasterSystems, fillSystem }, crew = {}; let alone = typeof Worker === 'undefined';
function halt(kind) { const c = crew[kind]; if (c?.cb) { c.w?.terminate(); delete crew[kind]; } }
function far(kind, calls, cb) {
  halt(kind); const c = crew[kind] ||= {}; c.cb = cb;
  const mine = () => crew[kind] === c && c.cb === cb, end = out => { if (mine()) { c.cb = null; cb(out); } };
  const here = () => { if (!mine()) return; alone = true; c.w?.terminate(); c.w = null; setTimeout(() => { if (mine()) end(calls.map(([f, ...a]) => NEAR[f](...a))); }, 60); }; // önce "hazırlanıyor" yazısı çizilsin
  if (alone) return here();
  try { c.w ||= new Worker(`hesap.js?lang=${LANG}`); c.w.onmessage = e => e.data.out ? end(e.data.out) : here(); c.w.onerror = here; c.w.postMessage(calls); } catch { here(); }
}
function show(tab, top) {
  S.tab = TABS.includes(tab) ? tab : 'program'; const any = S.prog.sessions.length > 0 || S.empty.length > 0;
  $('home').hidden = any; $('tabs').hidden = !any; document.body.classList.toggle('start', !any);
  for (const t of TABS) $(`t-${t}`).hidden = !any || t !== S.tab;
  document.querySelectorAll('#tabs button').forEach(b => b.toggleAttribute('aria-current', b.dataset.tab === S.tab));
  $('notice').hidden = !any || !['program', 'puan'].includes(S.tab);
  $('notice').classList.toggle('ask', S.tab === 'puan');
  if (any && top && S.tab === 'puan') { $('bar').classList.add('rack'); setTimeout(() => $('bar').classList.remove('rack'), 900); }
  if (any && S.tab === 'puan') ensurePuan(); // öneriler ve sıklık listesi yalnızca Puan sekmesinde hesaplanır
  if (any && S.tab === 'kayit') LOG.draw();
  if (any && S.tab === 'sistemler') systems(); // yalnızca bakılınca hesapla
  history.replaceState(history.state, '', any ? `#${S.tab}` : location.pathname + location.search);
  if (top) { scrollTo(0, 0); $('toast').classList.remove('on'); } save();
}
let hush;
function toast(text, act = 'undo') {
  clearTimeout(hush); $('toast').innerHTML = `<span>${esc(text)}</span>${act && S.undo.length ? $t`<button data-do="undo">Geri al</button>` : ''}`; $('toast').classList.add('on');
  hush = setTimeout(() => $('toast').classList.remove('on'), 8000);
}

const HABITS = { reps: 'dreps', rir: 'drir', rest: 'drest', restIso: 'driso' }; // rest: çok eklemli hareketler, restIso: izole olanlar (null: aynı)
const bigEx = i => !!EX[i.ex]?.big;
function habit(k) { // programda kaç harekette yazıyor, hepsi aynı mı
  const of = k === 'restIso' ? 'rest' : k, all = S.prog.sessions.flatMap(s => s.items).filter(i => EX[i.ex] && !EX[i.ex].neutral && (k !== 'reps' || !HOLDS.includes(i.ex)) && (of !== 'rest' || bigEx(i) === (k === 'rest'))), own = all.map(i => i[of] ?? S.prog.def[of]).filter(v => v != null);
  return { full: all.length > 0 && own.length === all.length, said: own.length, same: new Set(own.map(String)).size === 1 ? own[0] : null };
}
function render() {
  const focus = document.activeElement?.id;
  S.prog = parse(S.text); S.res = analyze(S.prog, fb()); Object.assign(S.res.mus, sideMuscles(S.prog, fb())); S.puanDirty = true; S.wait = false; S.sug = []; S.fast = { list: [] }; halt('puan');
  $('total').textContent = S.res.total; $('verdict').textContent = verdict(S.res.total, S.res.scored.filter(k => S.res.mus[k].worn).length);
  $('empty').hidden = S.res.sets > 0; $('scored').hidden = !S.res.sets;
  $('drec').value = S.recovery === 1 && !S.recSaid ? '' : S.recovery; recHint(); $('dgear').value = place(); $('undo').hidden = !S.undo.length;
  for (const k in HABITS) { const h = habit(k), el = $(HABITS[k]), v0 = h.full ? h.same : S[k], mix = h.full && v0 == null, v = k === 'restIso' && h.full && v0 != null && v0 === habit('rest').same ? null : v0, // programda iki süre de aynı yazıyor
       val = mix ? 'mix' : v == null ? '' : k === 'reps' ? fmtReps(v) : String(v);
    el.querySelector('.own')?.remove(); if (![...el.options].some(o => o.value === val)) el.insertAdjacentHTML('afterbegin', `<option class="own" value="${val}">${mix ? $t`Karışık` : k === 'reps' ? val : k === 'rir' ? (v < 0 ? $t`Tükeniş ötesi` : $t`${num(v)} tekrar kala`) : fmtRest(v)}</option>`);
    el.value = val; $(`${HABITS[k]}-n`).textContent = h.full ? (h.same == null ? $t`Hareketlerinde farklı yazıyor. Değiştirirsen hepsi aynı olur.` : '') : h.said ? $t`${h.said} harekette ayrıca yazıyor, onlar değişmez.` : ''; }
  const bad = S.prog.sessions.flatMap(s => s.items).filter(i => !i.ex).length, notes = [...S.prog.notes, ...(bad ? [$t`${bad} hareketi tanımadım. Program sekmesinde üstüne dokunup hangisi olduğunu seç.`] : [])];
  $('guest').hidden = !S.guest; $('guest').className = S.guest ? 'first' : 'say'; if (S.guest) $('guest').innerHTML = $t`<h2>Seninle paylaşılan program: ${S.res.total}/100</h2><p>${S.guest.from && S.guest.from < S.res.total ? $t`Puanı ${S.guest.from} iken ${S.res.total} olmuş. ` : ''}${S.guest.mine ? $t`Kendi programın duruyor, kaybolmadı.` : $t`Seninki kaç puan alır?`}</p><div class="opts"><button class="main" data-do="mine">${S.guest.mine ? $t`Kendi programıma dön` : $t`Benim programım kaç puan?`}</button><button data-do="take">Bu programı kullan</button></div>`;
  else if (S.demo) { $('guest').hidden = false; $('guest').innerHTML = $t`<p><b>Bu bir örnek program.</b> Puan ve öneriler bu örneğe ait.</p><div class="opts"><button class="main" data-do="mine">Kendi programımı gir</button><button data-do="take">Bu programı kullan</button></div>`; }
  const left = work().sessions.map((s, i) => [title(s), i, s.items.length]).filter(x => !x[2]);
  $('notice').innerHTML = (S.res.sets && left.length ? $t`<div class="say"><p><b>Programın yarım.</b> Hareketi girilmeyen: ${esc(left.map(x => x[0]).join(', '))}. Puan şimdilik yalnızca girdiklerine göre, tamamlayınca değişir.</p><div class="opts"><button class="main" data-open="${left[0][1]}">${esc(left[0][0])} hareketlerini gir</button></div></div>` : '') + (S.prog.ask ? $t`<div class="say"><p><b>Bu antrenmanı ne sıklıkta yapıyorsun?</b> Gün yazmadığın için haftada ${S.prog.sessions[0].days.length} saydım.</p><div class="opts"><button data-ask="Pazartesi">Haftada 1</button><button data-ask="Pazartesi, Perşembe">Haftada 2</button><button data-ask="Pazartesi, Çarşamba, Cuma">Haftada 3</button><button data-ask="Gün aşırı">Gün aşırı</button></div></div>` : '')
    + (notes.length ? `<div class="say notes">${notes.map(n => `<p>${esc(n)}</p>`).join('')}</div>` : '');
  muscles(); planList(); show(S.tab);
  if (focus) $(focus)?.focus({ preventScroll: true });
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify({ lang: LANG, tab: S.tab, text: S.text, empty: S.empty, cyc: S.cyc, sets: S.sets, ans: S.ans, reps: S.reps, rir: S.rir, rest: S.rest, restIso: S.restIso, recovery: S.recovery, recSaid: S.recSaid, focus: S.focus, keep: S.keep, off: S.off, heads: 1, body: S.body, start: S.start, guest: S.guest, demo: S.demo })); } catch {}
}
const snap = () => ({ text: S.text, empty: S.empty, cyc: S.cyc, start: S.start, demo: S.demo, asked: S.ans.asked });
const back = ({ asked, ...x }) => { Object.assign(S, x); if (!x.ans && asked !== undefined && asked !== S.ans.asked) S.ans = { ...S.ans, asked }; }; // silinen programla birlikte onun süresi de geri gelir
/* Yeni metin eskisinin düzeltilmişi mi, yoksa başka bir program mı: hareketlerin yarısı aynıysa düzeltilmişidir */
const kin = (a, b) => { const ids = t => new Set(parse(t).sessions.flatMap(s => s.items.map(i => i.ex)).filter(Boolean)), was = ids(a), now = [...ids(b)]; return now.filter(x => was.has(x)).length * 2 >= now.length; };
/* Uygulamanın önerisiyle değişmeden önceki ilk puan: puan kartında ve bağlantıda "62 → 91" diye görünür */
const began = was => { if (S.start == null && was) S.start = was; };
const rose = () => S.start != null && S.res.total > S.start ? S.start : null;
function remember(x) { S.undo.push(x); if (S.undo.length > 50) S.undo.shift(); }
function setText(t) {
  if (t === S.text) return;
  remember(snap()); S.text = t; render();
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
const PLAIN = () => ({ reps: [8, 12], rir: 1, rest: 120, restIso: null, recovery: 1, recSaid: false, focus: [], keep: [], off: [] }); // varsayılan ayarlar
const freeDay = (used, L) => Math.max(0, Array.from({ length: L }, (_, i) => i).findIndex(i => !used.includes(i)));
function change(fn) { const p = work(), was = snap(); fn(p); const t = commit(p); if (t !== S.text) { remember(was); S.text = t; } render(); }

/* ---------- olaylar ---------- */
body();
addEventListener('online', () => { const bad = [...document.querySelectorAll('.pair')].filter(p => p.querySelector('.plain')); if (bad.length) { bad.forEach(p => p.remove()); body(); muscles(); } });
$('demo').innerHTML = sysStrip(SYSTEMS.find(s => s.id === 'ulppl'));
$('dreps').innerHTML = REPS.map(r => `<option>${r}</option>`).join('');
$('cats').innerHTML = CATS.map(c => `<div class="cat"><b>${c.max}</b><strong>${c.name}</strong><span>${ABOUT[c.id]}</span></div>`).join('');

let timer;
const pickDays = v => { S.sysDays = v === '' ? 0 : v === '0' ? 'x' : +v; };
const DO = {
  enter: () => { const o = $('enterhow').hidden; $('enterhow').hidden = !o; $('enter').setAttribute('aria-expanded', o); if (o) $('enterhow').querySelector('button').focus(); }, hand: () => openDialog(0, 'own'), days: () => openDialog(0, 'own'), systems: () => openDialog(0, 'sys'), ask: () => openDialog(0, 'ask'), paste: () => openDialog(0, 'paste'),
  demo: () => { setText(systemText(SYSTEMS.find(s => s.id === 'ul2'))); S.start = null; S.demo = true; untime(); render(); show('puan', true); },
  undo: () => { if (!S.undo.length) return; const t = S.tab; back(S.undo.pop()); S.mus = S.cat = null; render(); show(t); $('toast').classList.remove('on'); },
  clear: () => { remember(snap()); S.text = ''; S.empty = []; S.cyc = 7; S.start = null; S.demo = false; untime(); render(); show('program', true); toast(LOG.count() ? $t`Program silindi, antrenman kayıtların duruyor.` : $t`Program silindi.`); },
  mine: () => { if (S.demo && !S.guest) { Object.assign(S, { text: '', empty: [], cyc: 7, start: null, demo: false, undo: [], mus: null, cat: null }); untime(); render(); return openDialog(0, 'own'); }
    const m = S.guest?.mine; S.guest = null; S.undo = []; S.mus = S.cat = null;
    if (m) { back(m); render(); show('puan', true); } else { Object.assign(S, { text: '', empty: [], cyc: 7, start: null, demo: false, ...PLAIN() }); untime(); render(); show('program', true); openDialog(0, 'own'); } },
  take: () => { const g = S.guest; if (g?.mine) remember({ ...g.mine, ans: clone(S.ans) }); untime(); if (g?.gear) S.ans = { ...S.ans, gear: g.gear, placed: true }; S.guest = null; S.demo = false; render(); show('program', true); toast($t`Bu program artık senin.`); },
  add: () => { const p = work(), name = $t`Antrenman ${p.sessions.length + 1}`;
    S.empty = [...S.empty, { name, days: [freeDay(p.sessions.flatMap(s => s.days), p.cycle)], items: [] }]; render();
    openDialog(work().sessions.findIndex(s => !s.items.length && s.name === name)); },
};
/* ---------- bağlantı paylaşımı ve puan kartı ---------- */
const toB64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const fromB64 = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function packBytes(u8, dir) {
  const C = dir === 'in' ? globalThis.CompressionStream : globalThis.DecompressionStream;
  if (!C) return null;
  const st = new C('deflate-raw'), w = st.writable.getWriter();
  w.write(u8); w.close();
  return new Uint8Array(await new Response(st.readable).arrayBuffer());
}
async function encodeShare() {
  const obj = { t: S.text, g: place() }; // g: çalıştığı yer, bazı hareketlerin puanını değiştirir
  if (S.recovery !== 1) obj.rc = S.recovery;
  if (S.reps[0] !== 8 || S.reps[1] !== 12) obj.rp = S.reps;
  if (S.rir !== 1) obj.ri = S.rir;
  if (S.rest !== 120) obj.rs = S.rest;
  if (S.restIso != null) obj.r2 = S.restIso;
  if (S.focus.length) obj.f = S.focus;
  if (S.keep.length) obj.k = S.keep;
  if (S.off.length) obj.o = S.off;
  if ([...S.focus, ...S.keep].some(k => PAIR[k])) obj.h = 1; // göğsün başları ayrı seçildi
  if (rose()) obj.b = S.start;
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  try { const z = await packBytes(raw, 'in'); if (z && z.length < raw.length) return 'z.' + toB64(z); } catch {}
  return 'u.' + toB64(raw);
}
async function decodeShare(code) {
  if (!code || code.length < 3 || code.length > 12000) return null;
  const kind = code.slice(0, 2), body = code.slice(2);
  if (kind !== 'z.' && kind !== 'u.') return null;
  const bytes = fromB64(body), raw = kind === 'z.' ? await packBytes(bytes, 'out') : bytes;
  if (!raw) return null;
  const obj = JSON.parse(new TextDecoder().decode(raw));
  return obj && typeof obj.t === 'string' && obj.t.trim() ? obj : null;
}
function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
async function buildScoreCard() {
  if (document.fonts?.ready) await document.fonts.ready;
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d'), r = S.res, pts = shares(), p = work(), L = p.cycle, sys = systemOf(p);
  const worn = r.scored.filter(k => r.mus[k].worn).length, vText = verdict(r.total, worn);
  const C = { red: '#d6232a', blue: '#2a6fd6', yellow: '#f5bd02', green: '#1c9a4b', white: '#f4f5f6' };
  const DISP = '"Barlow Condensed","Arial Narrow",sans-serif', BODY = 'Barlow,system-ui,sans-serif';

  // Arka plan ve çerçeve
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  rr(ctx, 28, 28, W - 56, H - 56, 28); ctx.strokeStyle = '#24272c'; ctx.lineWidth = 2; ctx.stroke();

  // Üst bar: logo + marka + sistem adı
  const lx = 72, ly = 66, ls = 64, sc = ls / 512;
  ctx.save(); ctx.translate(lx, ly);
  rr(ctx, 0, 0, ls, ls, 112 * sc); ctx.fillStyle = '#15171a'; ctx.fill(); ctx.strokeStyle = '#2b2f35'; ctx.lineWidth = 2; ctx.stroke();
  for (const [x, y, w, h, rad, col] of [[44, 236, 424, 40, 12, '#c9ced3'], [84, 188, 58, 136, 16, '#1c9a4b'], [154, 154, 66, 204, 18, '#f5bd02'], [232, 116, 74, 280, 20, '#2a6fd6'], [318, 76, 86, 360, 22, '#d6232a']]) {
    rr(ctx, x * sc, y * sc, w * sc, h * sc, rad * sc); ctx.fillStyle = col; ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#f2f3f4'; ctx.font = `700 44px ${DISP}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.fillText($t`Optraining`, lx + ls + 18, ly + ls / 2 + 2);
  const nDays = p.sessions.reduce((a, s) => a + s.days.length, 0);
  const freqTxt = L === 7 ? $t`Haftada ${nDays} gün` : L === 2 && nDays === 1 ? $t`Gün aşırı` : $t`${L} günde ${nDays} antrenman`;
  const rightTag = sys ? `${sys.name} · ${freqTxt}` : freqTxt;
  ctx.fillStyle = '#b6bcc4'; ctx.font = `500 26px ${BODY}`; ctx.textAlign = 'right';
  ctx.fillText(rightTag.length > 42 ? rightTag.slice(0, 41) + '…' : rightTag, W - 72, ly + ls / 2 + 2);

  // Büyük puan + değerlendirme
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#f2f3f4'; ctx.font = `700 216px ${DISP}`;
  const from = rose(), scoreStr = String(r.total); let x0 = 70;
  if (from != null) { // önceki puan küçük ve soluk, ok, yeni puan
    ctx.fillStyle = '#8a919b'; ctx.font = `700 130px ${DISP}`; ctx.fillText(String(from), x0, 360); x0 += ctx.measureText(String(from)).width + 34;
    ctx.strokeStyle = '#8a919b'; ctx.lineWidth = 12; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x0, 316); ctx.lineTo(x0 + 84, 316); ctx.moveTo(x0 + 54, 286); ctx.lineTo(x0 + 84, 316); ctx.lineTo(x0 + 54, 346); ctx.stroke(); x0 += 122;
    ctx.fillStyle = '#f2f3f4'; ctx.font = `700 216px ${DISP}`;
  }
  const sw = ctx.measureText(scoreStr).width;
  ctx.fillText(scoreStr, x0, 360);
  ctx.fillStyle = '#6b727c'; ctx.font = `700 66px ${DISP}`;
  ctx.fillText('/100', x0 + sw + 10, 360);

  let vSize = 54; ctx.font = `700 ${vSize}px ${DISP}`;
  while (ctx.measureText(vText).width > W - 144 && vSize > 34) { vSize -= 2; ctx.font = `700 ${vSize}px ${DISP}`; }
  ctx.fillStyle = r.total >= 92 && !worn ? '#4fd07f' : (r.total < 40 || worn >= 8) ? '#ff8a8f' : '#f2f3f4';
  ctx.fillText(vText, 72, 434);

  const weeklySets = Math.round(p.sessions.reduce((a, s) => a + s.days.length * s.items.reduce((b, i) => b + i.sets, 0), 0) * 7 / L);
  const goodCount = r.scored.filter(k => r.mus[k].state === 'good').length;
  ctx.fillStyle = '#b6bcc4'; ctx.font = `500 28px ${BODY}`;
  ctx.fillText($t`Haftada ${weeklySets} set  ·  ${goodCount}/${r.scored.length} kas iyi durumda${S.keep.length ? $t`  ·  ${S.keep.length} korumada` : ''}`, 72, 488);

  // Halter plakaları (7 kategori)
  const bx = 72, by = 548, bw = W - 144, bh = 230, gap = 12;
  rr(ctx, bx - 14, by + bh / 2 - 11, bw + 28, 22, 10); ctx.fillStyle = '#6b727c'; ctx.fill();
  const totalFlex = r.cats.reduce((a, c) => a + c.max + 32, 0), usableW = bw - gap * (r.cats.length - 1);
  let cx = bx;
  for (const c of r.cats) {
    const pw = usableW * (c.max + 32) / totalFlex, fh = Math.max(0, Math.min(1, c.part)) * bh;
    rr(ctx, cx, by, pw, bh, 12); ctx.fillStyle = '#24272c'; ctx.fill();
    if (fh > 0) {
      ctx.save(); rr(ctx, cx, by, pw, bh, 12); ctx.clip();
      ctx.fillStyle = C[c.color] || '#f4f5f6'; ctx.fillRect(cx, by + bh - fh, pw, fh);
      ctx.restore();
    }
    rr(ctx, cx, by, pw, bh, 12); ctx.strokeStyle = '#545b65'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const midX = cx + pw / 2;
    ctx.fillStyle = '#f2f3f4'; ctx.font = `700 34px ${DISP}`;
    const pStr = String(pts[c.id]), mStr = `/${c.max}`, pw1 = ctx.measureText(pStr).width;
    ctx.font = `600 22px ${BODY}`; const pw2 = ctx.measureText(mStr).width;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f2f3f4'; ctx.font = `700 34px ${DISP}`; ctx.fillText(pStr, midX - (pw1 + pw2) / 2, by + bh + 44);
    ctx.fillStyle = '#b6bcc4'; ctx.font = `600 22px ${BODY}`; ctx.fillText(mStr, midX - (pw1 + pw2) / 2 + pw1, by + bh + 44);
    ctx.textAlign = 'center'; ctx.fillStyle = '#b6bcc4'; ctx.font = LANG === 'en' ? `500 26px ${DISP}` : `500 23px ${BODY}`;
    ctx.fillText(c.short, midX, by + bh + 76);
    cx += pw + gap;
  }

  // Alt kart: haftalık düzen + kas durumu özeti
  const kx = 72, ky = 900, kw = W - 144, kh = 310;
  rr(ctx, kx, ky, kw, kh, 20); ctx.fillStyle = '#15171a'; ctx.fill(); ctx.strokeStyle = '#2b2f35'; ctx.lineWidth = 2; ctx.stroke();

  const cells = {};
  p.sessions.forEach(s => s.days.forEach(d => { cells[d] = cells[d] ? `${cells[d]}, ${label(title(s))}` : label(title(s)); }));
  const slots = L < 7 ? 7 : L, sx = kx + 36, sy = ky + 48, swAll = kw - 72, colW = swAll / slots;
  rr(ctx, sx, sy + 28, swAll, 10, 5); ctx.fillStyle = '#6b727c'; ctx.fill();
  for (let i = 0; i < slots; i++) {
    const c = cells[i % L], mid = sx + colW * (i + .5), day = L === 7 ? SHORT[i] : String(i % L + 1);
    if (c) {
      const pw = Math.min(colW * .56, 56);
      rr(ctx, mid - pw / 2, sy, pw, 66, 9); ctx.fillStyle = '#2a6fd6'; ctx.fill();
      ctx.fillStyle = '#f2f3f4'; ctx.font = `600 ${slots > 7 ? 17 : 21}px ${BODY}`; ctx.textAlign = 'center';
      ctx.fillText(c.length > 9 ? c.slice(0, 8) + '…' : c, mid, sy + 96);
    }
    ctx.fillStyle = '#b6bcc4'; ctx.font = `500 ${slots > 7 ? 18 : 21}px ${BODY}`; ctx.textAlign = 'center';
    ctx.fillText(day, mid, sy + 128);
  }

  ctx.strokeStyle = '#2b2f35'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(kx + 36, ky + 214); ctx.lineTo(kx + kw - 36, ky + 214); ctx.stroke();

  const counts = [
    ['#1c9a4b', $t`İyi durumda`, goodCount],
    ['#f5bd02', $t`Yetersiz`, r.scored.filter(k => r.mus[k].state === 'low').length],
    ['#d6232a', $t`Sınırını aşan`, r.scored.filter(k => r.mus[k].state === 'over').length],
    ['#5b616a', $t`Eksik`, r.scored.filter(k => r.mus[k].state === 'none').length],
  ].filter(x => x[2] > 0);
  let mx = kx + 36; const my = ky + 268;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  for (const [col, lbl, cnt] of counts) {
    rr(ctx, mx, my - 10, 20, 20, 5); ctx.fillStyle = col; ctx.fill();
    ctx.fillStyle = '#f2f3f4'; ctx.font = `600 24px ${BODY}`;
    const txt = `${lbl}: ${cnt}`; ctx.fillText(txt, mx + 28, my + 1);
    mx += 28 + ctx.measureText(txt).width + 26;
  }

  // Alt bilgi
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = '#f2f3f4'; ctx.font = `700 38px ${DISP}`; ctx.fillText($t`Seninki kaç?`, 72, H - 62);
  ctx.textAlign = 'right'; ctx.fillStyle = '#b6bcc4'; ctx.font = `500 25px ${BODY}`; ctx.fillText('mustafacetinkaya38.github.io/optraining', W - 72, H - 64);

  return new Promise((res, rej) => cv.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/png'));
}
const shareUrl = async () => `${new URL('.', location.href).href}${LANG === 'tr' ? '' : `${LANG}/`}?p=${await encodeShare()}#puan`;
const boast = () => $t`Antrenman programım 100 üzerinden ${rose() != null ? `${rose()} → ` : ''}${S.res.total} puan aldı. Seninki kaç?`;
const touchy = () => matchMedia('(pointer:coarse)').matches;
$('share').addEventListener('click', async e => {
  const b = e.target; if (!S.res?.sets) return;
  try {
    const url = await shareUrl();
    if (touchy() && navigator.share) { try { await navigator.share({ text: boast(), url }); } catch (err) { if (err?.name !== 'AbortError') throw err; } }
    else if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(`${boast()} ${url}`); b.textContent = $t`Bağlantı kopyalandı`; }
    else prompt($t`Paylaşım bağlantısı:`, url);
  } catch { b.textContent = $t`Paylaşılamadı`; }
  setTimeout(() => { b.textContent = $t`Puanımı paylaş`; }, 1800);
});
$('card').addEventListener('click', async e => {
  const b = e.target; if (!S.res?.sets) return;
  b.disabled = true; b.textContent = $t`Hazırlanıyor...`;
  try {
    const url = await shareUrl(), blob = await buildScoreCard(), name = `optraining-puan-${S.res.total}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (touchy() && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: `${boast()} ${url}` }); b.textContent = $t`Paylaşıldı`; }
      catch (err) { if (err?.name !== 'AbortError') saveBlob(blob, name); b.textContent = $t`Puan kartı indir`; }
    } else {
      saveBlob(blob, name); b.textContent = $t`İndirildi`;
    }
  } catch { b.textContent = $t`Oluşturulamadı`; }
  b.disabled = false;
  setTimeout(() => { b.textContent = $t`Puan kartı indir`; }, 1800);
});
$('copy').addEventListener('click', async e => {
  const r = S.res, b = e.target, out = [$t`Optraining puanım: ${r.total}/100 (${verdict(r.total, r.scored.filter(k => r.mus[k].worn).length)})`, ...r.cats.map(c => `${c.name}: ${shares()[c.id]}/${c.max}`), '', S.text].join('\n');
  try { await navigator.clipboard.writeText(out); b.textContent = $t`Kopyalandı`; } catch { b.textContent = $t`Kopyalanamadı`; }
  setTimeout(() => { b.textContent = $t`Sonucu kopyala`; }, 1800);
});
/* Programın her hareketinde yazıyorsa ayar programın kendisini değiştirir, yazmıyorsa yalnızca boş olanlara uygulanır */
for (const k in HABITS) $(HABITS[k]).addEventListener('change', e => {
  const v = k === 'reps' ? e.target.value.split('-').map(Number) : k === 'restIso' && !e.target.value ? null : +e.target.value, full = habit(k).full, was = S.res.total, other = habit('rest'), both = k === 'rest' && other.same != null && habit('restIso').same === other.same; if (e.target.value === 'mix') return; S[k] = v;
  if (full && /^rest/.test(k)) change(p => { // öbür grubun süresi olduğu gibi kalır, izole "Aynı süre" ise o da değişir; hepsi aynı olursa tek satıra iner
    const all = p.sessions.flatMap(s => s.items).filter(i => EX[i.ex] && !EX[i.ex].neutral), base = p.def.rest, to = v ?? (other.full && other.same != null ? other.same : S.rest); all.forEach(i => { i.rest = both || bigEx(i) === (k === 'rest') ? to : i.rest ?? base ?? null; });
    delete p.def.rest; if (new Set(all.map(i => i.rest)).size === 1 && to != null) { p.def.rest = to; all.forEach(i => { i.rest = null; }); } });
  else if (full) change(p => { p.def[k] = v; p.sessions.forEach(s => s.items.forEach(i => { i[k] = null; })); }); else render();
  if (S.res.sets) toast(S.res.total === was ? $t`Değişti, puan aynı.` : $t`Puan ${was} yerine ${S.res.total}.`, full ? 'undo' : null);
});
const setPlace = k => { if (S.guest) S.guest.gear = k; else S.ans = { ...S.ans, gear: k, placed: true }; render(); }; // paylaşılan programda kendi ayarın değişmez
$('dgear').innerHTML = Object.entries(PLACES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('dgear').addEventListener('change', e => setPlace(e.target.value));
const SPEED = { 0.8: $t`hızlı`, 1: $t`normal`, 1.5: $t`yavaş` };
function recHint() { // antrenman kayıtları ayardan farklı bir hız gösteriyorsa söyler, kendiliğinden değiştirmez
  const g = S.guest ? null : LOG?.recovery(); $('drec-n').innerHTML = !g ? '' : g === S.recovery ? $t`Antrenman kayıtların da bunu gösteriyor.` : $t`Antrenman kayıtlarına göre ${SPEED[g]} toparlanıyorsun. <button data-rec="${g}">Buna geçir</button>`;
}
$('drec').addEventListener('change', e => setRec(e.target.value));
function setRec(v) {
  const was = S.res.total; S.recSaid = v !== ''; S.recovery = +v || 1; render(); if (!S.res.sets) return;
  const t = S.res.scored.filter(k => S.res.mus[k].worn), n = names(t);
  toast(`${S.res.total === was ? $t`Puan aynı.` : $t`Puan ${was} yerine ${S.res.total}.`} ${t.length ? $t`${n[0].toLocaleUpperCase(LOC) + n.slice(1)} bu setlerle toparlanamıyor, sana göre set sayısı Puan sekmesinde.` : $t`Bütün kasların bu setlerle toparlanıyor.`}`, null);
}

const apply = (p, ok) => { const was = S.res.total; S.mus = S.cat = null; S.empty = []; const t = serialize(p); if (t !== S.text) { remember(snap()); began(was); S.text = t; render(); } toast($t`${ok} Puan ${was} yerine ${S.res.total}.`); };
document.addEventListener('click', e => {
  const t = e.target.closest('button,.m'); if (!t || $('dlg').contains(t)) return;
  const d = t.dataset;
  if (d.tab) show(d.tab, true);
  else if (d.do) DO[d.do]();
  else if (d.ask) setText($t`${d.ask}: Antrenman\n${S.text}`); // kendi notları metinde kalsın diye yalnızca başlık ekle
  else if (d.place) { setPlace(d.place); toast($t`Tamam, önerileri buna göre yaptım. Program sekmesinden değiştirebilirsin.`, null); }
  else if (d.rec) { setRec(d.rec); LOG.draw(); }
  else if (d.body) { if (d.body === S.body) return; S.body = d.body; body(); muscles(); save(); }
  else if (d.cat) { S.cat = d.cat; plates(); $(`p-${d.cat}`).focus(); }
  else if (d.m) { S.mus = S.mus === d.m ? null : d.m; muscles(); if (t.id) $(t.id).focus({ preventScroll: true }); else $('detail')?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
  else if ('faster' in d) openDialog(0, 'fast');
  else if (d.fix) { const x = S.sug[+d.fix]; if (x.keeps) openDialog(0, 'made', null, null, null, x.program); else { apply(x.program, $t`Uygulandı.`); scrollTo(0, 0); } }
  else if (d.pri) { const [key, k] = d.pri.split(','), other = key === 'focus' ? 'keep' : 'focus';
    if (key === 'off') { if (S.off.includes(k)) S.off = S.off.filter(x => x !== k); else { S.off = [...S.off, k]; S.focus = S.focus.filter(x => x !== k); S.keep = S.keep.filter(x => x !== k); } return render(); } // sınır yok
    if (S[key].includes(k)) S[key] = S[key].filter(x => x !== k); else if (S[key].length < 3) { S[key] = [...S[key], k]; S[other] = S[other].filter(x => x !== k); S.off = S.off.filter(x => x !== k); } else return toast($t`En fazla 3 kas seçebilirsin.`, null);
    render(); }
  else if (d.tip) { const [k, i] = d.tip.split(','), p = S.tips[k][i].program; apply(p, $t`Uygulandı.`); S.mus = k; muscles(); }
  else if (d.chg) { const [si, i] = d.chg.split(',').map(Number); openDialog(si, 'swap', null, null, i); }
  else if (d.open) openDialog(+d.open, work().sessions[+d.open].items.length ? 'list' : 'pick');
  else if ('sysdays' in d) { pickDays(d.sysdays); systems(); $(t.id).focus({ preventScroll: true }); }
  else if (d.sys) openDialog(0, 'one', null, d.sys);
  else if (d.preset) { S.empty = []; S.demo = false; setText(PRESETS.find(p => p.id === d.preset).text); untime(); S.start = null; show('puan', true); toast($t`Örnek yüklendi.`); }
  else if (d.more) openDialog(Math.max(0, work().sessions.findIndex(s => nameMuscles(s).includes(d.more))), 'pick', d.more);
});

/* ---------- plakayı sürükleyerek gün değiştirme ---------- */
function moveDay(where, L, from, to) {
  const days = where === 'program' ? work().sessions.flatMap(s => s.days) : where === 'own' ? Object.keys(D.days).filter(d => D.days[d]).map(Number) : sysBy(D.view === 'ask' ? D.a.sys : D.sys).plan.map(x => x[0]);
  const map = shiftDays(days, L, from, to), at = d => map[d] ?? d;
  if (where === 'program') { const was = S.res.total; change(p => p.sessions.forEach(s => { s.days = s.days.map(at).sort((a, b) => a - b); })); toast(S.res.total === was ? $t`Günler değişti, puan aynı.` : $t`Günler değişti. Puan ${was} yerine ${S.res.total}.`); }
  else {
    if (where === 'own') D.days = Object.fromEntries(Object.entries(D.days).map(([d, n]) => n ? [at(+d), n] : null).filter(Boolean));
    else { const s = sysBy(D.view === 'ask' ? D.a.sys : D.sys); D.mod = { ...s, moved: true, plan: s.plan.map(([d, k]) => [at(d), k]).sort((a, b) => a[0] - b[0]) }; }
    const y = $('dlg').querySelector('.body').scrollTop; dialog(); $('dlg').querySelector('.body').scrollTop = y;
  }
}
let pull = null; // sürüklenen plaka
addEventListener('pointerdown', e => {
  const el = e.target.closest?.('.strip.drag span:not(.rest)'); if (!el || e.button || pull) return;
  const box = el.parentElement, L = +box.dataset.len, slot = +el.dataset.slot, n = box.children.length;
  pull = { el, box, L, slot, x: e.clientX, id: e.pointerId, w: box.clientWidth / n, lo: Math.floor(slot / L) * L, to: slot };
  pull.hi = Math.min(n, pull.lo + L) - 1; el.setPointerCapture(e.pointerId); el.classList.add('held'); e.preventDefault(); el.focus({ preventScroll: true });
});
addEventListener('pointermove', e => {
  if (!pull || e.pointerId !== pull.id) return; const { el, box, L, slot, w, lo, hi } = pull;
  const dx = Math.max((lo - slot) * w, Math.min((hi - slot) * w, e.clientX - pull.x)); pull.to = slot + Math.round(dx / w);
  const full = [...box.children].filter(x => !x.classList.contains('rest')), map = shiftDays(full.map(x => x.dataset.slot % L), L, slot % L, pull.to % L);
  full.forEach(x => { const d = x.dataset.slot % L; x.style.setProperty('--dx', x === el ? `${dx}px` : `${((map[d] ?? d) - d) * w}px`); }); // diğer plakalar gidecekleri yere kayar
});
const drop = e => { if (!pull || e.pointerId !== pull.id) return; const { el, box, L, slot, to } = pull; pull = null; el.classList.remove('held');
  if (e.type === 'pointerup' && to !== slot) moveDay(box.dataset.where, L, slot % L, to % L); else [...box.children].forEach(x => x.style.removeProperty('--dx')); };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
addEventListener('keydown', e => {
  const el = e.target.closest?.('.strip.drag span:not(.rest)'), by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!el || !by) return;
  const { where, len } = el.parentElement.dataset, from = +el.dataset.slot, to = from + by; e.preventDefault(); if (to < 0 || to >= +len) return;
  moveDay(where, +len, from, to); $(`st-${where}-${to}`)?.focus({ preventScroll: true });
});

/* ---------- sürüm ve telefona kurulum ---------- */
$('ver').textContent = `v${VERSION}`;
/* Dil menüsü. Yeni dil: dil.js'te LANGS, burada bayrak. Bayrak çizimdir, çünkü Windows bayrak emojisini göstermez */
const FLAGS = {
  tr: '<path fill="#e30a17" d="M0 0h60v40H0z"/><circle cx="21" cy="20" r="10" fill="#fff"/><circle cx="23.5" cy="20" r="8" fill="#e30a17"/><path fill="#fff" d="M24.2 20.0L33.2 17.1L27.7 24.8L27.7 15.2L33.2 22.9z"/>',
  en: '<path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="m0 0 60 40M60 0 0 40"/><path stroke="#c8102e" stroke-width="3" d="m0 0 60 40M60 0 0 40"/><path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/>',
};
{ const b = $('lang'), m = $('langs'), flag = l => `<svg class="flag" viewBox="0 0 60 40" aria-hidden="true">${FLAGS[l]}</svg>`, open = on => { m.hidden = !on; b.setAttribute('aria-expanded', on); };
  b.innerHTML = `${flag(LANG)}${LANG.toUpperCase()}`; b.setAttribute('aria-label', $t`Dil: ${LANGS[LANG]}`);
  m.innerHTML = Object.keys(LANGS).map(l => `<button lang="${l}" data-lang="${l}"${l === LANG ? ' aria-current="true"' : ''}>${flag(l)}${LANGS[l]}</button>`).join('');
  b.addEventListener('click', () => { open(m.hidden); if (!m.hidden) m.querySelector('[aria-current]').focus(); });
  m.addEventListener('click', e => { const l = e.target.closest('[data-lang]')?.dataset.lang; if (!l) return; if (l === LANG) { open(false); return b.focus(); } save(); location.href = `${location.pathname}?lang=${l}${location.hash}`; });
  document.addEventListener('click', e => { if (!e.target.closest('.lang')) open(false); });
  b.parentNode.addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) { open(false); b.focus(); } });
  b.parentNode.addEventListener('focusout', e => { if (e.relatedTarget && !b.parentNode.contains(e.relatedTarget)) open(false); }); }
$('ver').addEventListener('click', () => location.reload());
let ask = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').addEventListener('click', async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; $('install').hidden = true; });
if (location.protocol.startsWith('http') && 'serviceWorker' in navigator) { const sw = navigator.serviceWorker;
  if (!sw.controller) sw.addEventListener('controllerchange', () => document.querySelectorAll('#figs image').forEach(i => fetch(i.getAttribute('href')).catch(() => {})), { once: true }); // ilk açılışta resimler sw'den önce iner, çevrimdışı için bir kez daha istenir
  sw.register('sw.js').catch(() => {}); }

LOG = initLog({ $, S, esc, num, low, title, work, fb, toast, apply, show, SPEED, howTo, place });
const shared = new URLSearchParams(location.search).get('p');
if (shared) {
  render();
  decodeShare(shared).then(obj => {
    if (!obj) return;
    const own = S.guest ? S.guest.mine : S.text.trim() || S.empty.length ? { ...snap(), ...habits(S), focus: [...S.focus], keep: [...S.keep], off: [...S.off] } : null;
    if (!S.guest && [obj.t, toLang(obj.t)].includes(S.text)) { S.tab = 'puan'; history.replaceState(history.state, '', location.pathname + '#puan'); return render(); } // kendi bağlantısı
    S.guest = { mine: own, from: Number.isFinite(obj.b) && obj.b > 0 && obj.b < 100 ? Math.round(obj.b) : null, gear: Object.hasOwn(PLACES, obj.g) ? obj.g : null }; S.start = null; S.demo = false; // kendi programı kaydedilir, sayfa yenilense de kaybolmaz
    S.text = toLang(obj.t); S.empty = []; S.cyc = 7;
    S.recovery = typeof obj.rc === 'number' && [0.8, 1, 1.5].includes(obj.rc) ? obj.rc : 1;
    S.reps = Array.isArray(obj.rp) && obj.rp.length === 2 && obj.rp.every(x => typeof x === 'number' && x > 0 && x <= 100) ? obj.rp : [8, 12];
    S.rir = typeof obj.ri === 'number' && obj.ri >= -1 && obj.ri <= 10 ? obj.ri : 1;
    S.rest = typeof obj.rs === 'number' && obj.rs >= 15 && obj.rs <= 600 ? obj.rs : 120;
    S.restIso = typeof obj.r2 === 'number' && obj.r2 >= 15 && obj.r2 <= 600 ? obj.r2 : null; S.recSaid = S.recovery !== 1;
    const heads = obj.h ? known : a => bothHeads(known(a)); S.focus = heads(obj.f); S.keep = heads(obj.k).filter(k => !S.focus.includes(k)); S.off = offOf(obj.o).filter(k => !S.focus.includes(k) && !S.keep.includes(k));
    S.mus = S.cat = null; S.tab = 'puan';
    history.replaceState(history.state, '', location.pathname + '#puan');
    render();
  }).catch(() => {});
} else {
  const at = location.hash.slice(1); // sayfa yenilenince aynı sekmede kalır
  if (TABS.includes(at)) S.tab = at; else if (LOG.active()) S.tab = 'kayit'; // uygulama baştan açılınca yarım kalan antrenman önce gelir
  render();
}
}
