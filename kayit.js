/* Antrenman sekmesi: sıradaki antrenman, canlı kayıt, dinlenme sayacı, gelişim ve geçmiş. Mantık log.js'te */
function initLog({ $, S, esc, num, low, title, work, fb, toast, apply, show, SPEED, howTo, place }) {
  const KEY = 'optraining-log'; let raw = {}; try { raw = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const okNow = n => n && n.id > 0 && Array.isArray(n.items) && n.items.every(i => EX[i.ex] && Array.isArray(i.sets) && Array.isArray(i.reps)) ? n : null;
  const L = { list: cleanLog(raw.list), now: okNow(raw.now), unit: ['kg', 'lb'].includes(raw.unit) ? raw.unit : /^en-US$/i.test(navigator.language) && LANG === 'en' ? 'lb' : 'kg' }, V = { open: null, day: null, all: false, done: null, change: null, sure: null };
  const B = Object.fromEntries(['backedAt', 'backedCount', 'snoozeUntil', 'snoozeCount'].map(k => [k, Number.isFinite(raw[k]) && raw[k] > 0 ? raw[k] : 0])); L.mute = raw.mute === true; // B: son yedek ve erteleme
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: 1, list: L.list, now: L.now, unit: L.unit, mute: L.mute, ...B })); return true; } catch { toast($t`Kaydedilemedi, telefonun hafızası dolu olabilir. Yedek indir.`, null); return false; } };

  const date = (t, o = { day: 'numeric', month: 'long', weekday: 'long' }) => new Date(t).toLocaleDateString(LOC, o), LB = 2.20462; // kayıtlar hep kg saklanır, lb yalnızca gösterirken ve yazarken çevrilir
  const shown = w => L.unit === 'lb' ? Math.round(w * LB * 10) / 10 : +w.toFixed(2), kg = w => `${shown(w).toLocaleString(LOC, { maximumFractionDigits: 2 })} ${L.unit}`;
  const bare = w => String(shown(w)).replace('.', LANG === 'tr' ? ',' : '.'), heavy = t => { const w = readNum(t); return w == null ? null : L.unit === 'lb' ? w / LB : w; };
  const called = s => title(s) !== $t`Antrenman` ? title(s) : !s.days.length ? $t`Antrenman` : (S.prog.cycle || 7) === 7 ? $t`${DAYS[s.days[0]]} antrenmanı` : $t`${s.days[0] + 1}. gün`;
  const setText = s => s.w ? `${kg(s.w)} × ${s.r}` : $t`${s.r} tekrar`;
  const setsText = sets => sets.every(s => s.w === sets[0].w) ? (sets[0].w ? `${kg(sets[0].w)} × ${sets.map(s => s.r).join(', ')}` : $t`${sets.map(s => s.r).join(', ')} tekrar`) : sets.map(setText).join(', ');
  const size = s => s.items.reduce((a, i) => a + (EX[i.ex] ? Math.max(1, Math.round(i.sets)) : 0), 0);
  const goal = it => goalOf(L.list, it.ex, it.reps, it.sets.length, L.now.id, L.unit === 'lb');
  const free = id => NO_LOAD.includes(id) || ['pullup', 'chinup', 'dips', 'benchdip', 'nordic', 'pike', 'sissy', 'backext', 'hipext', 'npullup', 'rnordic', 'rcsidebend'].includes(id) || (EX[id].neutral && !EX[id].side);

  /* ---------- canlı antrenman ---------- */
  function start(i, day) {
    const s = work().sessions[i], def = S.prog.def; if (!s) return;
    L.now = { id: Date.now(), at: 0, name: called(s), key: s.name, day: day ?? s.days[0], items: s.items.filter(x => EX[x.ex]).map(x => ({ ex: x.ex, reps: x.reps || def.reps || S.reps, rest: restOf(x, def, S), sets: Array.from({ length: Math.max(1, Math.round(x.sets)) }, () => ({ w: '', r: '', done: false })) })) };
    V.done = V.change = V.sure = null; save(); awake(); navigator.storage?.persist?.().catch(() => {}); draw(); scrollTo(0, 0);
  }
  const hint = (it, g, i) => { const prev = it.sets[i - 1]; return i && prev.done && (g.sets[i - 1].w == null || bare(g.sets[i - 1].w) !== prev.w) ? { w: heavy(prev.w), r: g.sets[i].r } : g.sets[i]; }; // ağırlığı bu antrenmanda değiştirdiysen sonraki set de onu önerir
  /* İsteğe bağlı ısınma: bugünkü kilonun ~%60'ıyla 1 set, ~3 tekrar. Zorunlu değil, puanı ve seti etkilemez */
  const warm = (it, g) => { const w = g.sets[0]?.w; if (!(w > 0) || HELP.includes(it.ex) || free(it.ex)) return ''; const u = L.unit === 'lb', x = u ? Math.round(w * .6 * LB / 5) * 5 / LB : Math.round(w * .6 / 2.5) * 2.5;
    return x > 0 && x < w ? $t`<p class="small warm">İsteğe bağlı ısınma: 1 set, ~3 tekrar, ${kg(x)}</p>` : ''; };
  function setRow(it, g, x, i) {
    const s = it.sets[i], h = hint(it, g, i);
    return $t`<div class="lset ${s.done ? 'done' : ''}" id="set-${x}-${i}"><span>${i + 1}</span>
      <input id="w-${x}-${i}" data-v="${x},${i},w" inputmode="decimal" autocomplete="off" maxlength="6" value="${esc(s.w)}" placeholder="${h.w == null ? (free(it.ex) ? '0' : L.unit) : bare(h.w)}" aria-label="${i + 1}. set, kilo">
      <input id="r-${x}-${i}" data-v="${x},${i},r" inputmode="numeric" autocomplete="off" maxlength="3" value="${esc(s.r)}" placeholder="${g.last ? h.r : fmtReps(it.reps)}" aria-label="${i + 1}. set, tekrar">
      <button id="t-${x}-${i}" data-log="tick,${x},${i}" aria-pressed="${s.done}" aria-label="${i + 1}. set ${s.done ? $t`yapıldı, geri al` : $t`yapıldı`}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500 10 17.500 19.500 7"/></svg></button></div>`;
  }
  function lift(it, x) {
    const g = goal(it), reps = fmtReps(it.reps), same = k => aimsAt(EX[it.ex], k), only = EX[it.ex].neutral && EX[it.ex].side, near = EXERCISES.filter(e => e.id !== it.ex && canDo(e.id, place()) && (only ? Object.keys(only).some(k => e.side?.[k] === 1) : !e.neutral && Object.keys(e.mus).some(k => aimsAt(e, k) && same(k)))).sort((a, b) => b.fit - a.fit);
    return $t`<article class="lift" id="lift-${x}"><header><h2>${EX[it.ex].name}</h2><button class="quiet" id="ch-${x}" data-log="change,${x}" aria-expanded="${V.change === x}">Değiştir</button></header>
      ${V.change === x ? $t`<div class="opts swapx"><select data-change="${x}" aria-label="Yerine yapacağın hareket"><option value="">Yerine ne yapacaksın?</option>${near.map(e => `<option value="${e.id}">${e.name}</option>`).join('')}</select><button data-log="skip,${x}">Bu antrenmanda yapma</button></div>` : ''}
      <p class="aim">${g.last ? $t`Geçen sefer ${setsText(g.last.sets)}. ${g.up ? $t`<b>Bugün ${HELP.includes(it.ex) ? $t`desteği ${kg(g.sets[0].w)}'a indir` : $t`${kg(g.sets[0].w)} dene`}</b>, hedef ${reps} tekrar.` : $t`Hedef ${reps} tekrar.${!x && g.last.sets[0].w ? $t` Bütün setlerin ${it.reps[1]} tekrara ulaşınca ${HELP.includes(it.ex) ? $t`desteği azalt` : $t`ağırlığı artır`}.` : ''}`}` : $t`İlk kayıt. Hedef ${reps} tekrar. Formun bozulmadan 1-2 tekrar daha yapabilecekken bırak.`}</p>
      ${warm(it, g)}${CUE[it.ex] ? `<p class="small cue">${CUE[it.ex]}.</p>` : ''}
      <div class="lset cap" aria-hidden="true"><span>Set</span><span>${HELP.includes(it.ex) ? $t`${L.unit} destek` : L.unit}</span><span>Tekrar</span><span></span></div>
      ${it.sets.map((_, i) => setRow(it, g, x, i)).join('')}
      <div class="more"><button class="quiet" id="plus-${x}" data-log="plus,${x}">Set ekle</button>${howTo(EX[it.ex])}${it.sets.length > 1 ? $t`<button class="quiet" id="minus-${x}" data-log="minus,${x}">Son seti çıkar</button>` : ''}</div></article>`;
  }
  const bar = () => $t`<div class="load" role="img" aria-label="${count()} set yapıldı">${L.now.items.map(it => `<span style="flex:${it.sets.length}">${it.sets.map(s => `<i class="${s.done ? 'on' : ''}"></i>`).join('')}</span>`).join('')}</div>`;
  const count = () => { const all = L.now.items.flatMap(i => i.sets); return `${all.filter(s => s.done).length}/${all.length}`; };
  const since = () => $t`${Math.max(0, Math.floor((Date.now() - L.now.id) / 6e4))} dk`;
  function live() {
    const n = L.now;
    return $t`<div class="lhead"><div><h1>${esc(n.name)}</h1><p><b id="lcount">${count()}</b> set <span id="ltime">${n.edit ? date(n.id) : since()}</span></p></div><div id="lbar">${bar()}</div></div>
      ${L.list.length || n.edit ? '' : $t`<div class="say firstlog"><p><b>Önce ısın.</b> Hafif kiloyla 1-2 set yap, bunları buraya yazma.</p><p><b>Kilonu bilmiyorsan</b> hafif başla. Hedef tekrarı rahat geçersen o seti ısınma say, kiloyu artırıp yeniden dene.</p></div>`}
      ${n.items.map(lift).join('')}
      <select id="lmore" aria-label="Harekete ekle"><option value="">Başka hareket ekle</option>${[...EXERCISES].filter(e => (!e.neutral || e.side) && !n.items.some(i => i.ex === e.id)).sort((a, b) => a.name.localeCompare(b.name)).map(e => `<option value="${e.id}">${e.name}</option>`).join('')}</select>
      <div class="ends"><button class="main" id="lend" data-log="finish">${n.edit ? $t`Değişikliği kaydet` : $t`Antrenmanı bitir`}</button><button class="quiet" id="ldrop" data-log="drop">${V.sure === 'drop' ? $t`Emin misin? Dokun, silinsin` : n.edit ? $t`Vazgeç` : $t`Kaydetmeden çık`}</button></div>`;
  }
  function tick(x, i) {
    const it = L.now.items[x], s = it.sets[i], el = k => $(`${k}-${x}-${i}`);
    if (s.done) { s.done = false; save(); return redo(x); }
    const g = goal(it), h = hint(it, g, i), w = s.w === '' ? h.w ?? (free(it.ex) ? 0 : null) : heavy(s.w), r = s.r === '' ? (g.last ? h.r : null) : readNum(s.r); // ilk kayıtta yazılmayan tekrar uydurulmaz
    const bad = w == null || w > 1000 ? ['w', $t`Kiloyu yaz. Ağırlıksız yaptıysan 0 yaz.`] : !r || r > 200 || r % 1 ? ['r', $t`Kaç tekrar yaptığını yaz.`] : null;
    if (bad) { el(bad[0]).setAttribute('aria-invalid', 'true'); el(bad[0]).focus(); return toast(bad[1], null); }
    Object.assign(s, { w: bare(w), r: String(r), done: true }); L.now.at = Date.now();
    const left = L.now.items.some(a => a.sets.some(b => !b.done)); if (!L.now.edit) { sound(); if (left) rest(it.rest); else stopRest(); } save(); redo(x); $(`t-${x}-${i}`)?.focus({ preventScroll: true });
  }
  function redo(x) { const t = document.createElement('template'); t.innerHTML = lift(L.now.items[x], x); $(`lift-${x}`).replaceWith(t.content); $('lbar').innerHTML = bar(); $('lcount').textContent = count(); if (V.sure === 'end') { V.sure = null; $('lend').textContent = $t`Antrenmanı bitir`; } }
  function finish() {
    const n = L.now, items = n.items.map(i => ({ ex: i.ex, sets: i.sets.filter(s => s.done || (s.w !== '' && s.r !== '')).map(s => ({ w: heavy(s.w), r: readNum(s.r) })) }));
    const [x] = cleanLog([{ id: n.id, end: n.edit ? n.end : n.at || Date.now(), name: n.name, key: n.key, day: n.day, items }]);
    if (!x) return toast($t`Henüz bir set işaretlemedin.`, null);
    const all = n.items.flatMap(i => i.sets), did = x.items.reduce((a, i) => a + i.sets.length, 0);
    if (!n.edit && V.sure !== 'end' && did < all.length) { V.sure = 'end'; $('lend').textContent = $t`${all.length - did} set kaldı, yine de bitir`; return; }
    const merged = {}; x.items.forEach(i => { (merged[i.ex] ||= { ex: i.ex, sets: [] }).sets.push(...i.sets); }); x.items = Object.values(merged); // aynı hareket iki kez eklendiyse birleşir
    const was = L.list; L.list = cleanLog([...L.list.filter(o => o.id !== x.id), x]); L.now = null; if (!save()) { L.list = was; L.now = n; return; }
    stopRest(); sleep(); V.done = x.id; V.change = V.sure = null; draw(); scrollTo(0, 0);
  }

  /* ---------- dinlenme sayacı ---------- */
  let clock = null, lock = null, audio = null;
  const sound = () => { if (L.mute) return; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} }; // ses ancak dokunuşla açılabiliyor
  const beep = () => { if (L.mute) return; try { [0, .22].forEach(d => { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(.0001, audio.currentTime + d); g.gain.exponentialRampToValueAtTime(.25, audio.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + d + .18); o.connect(g).connect(audio.destination); o.start(audio.currentTime + d); o.stop(audio.currentTime + d + .2); }); } catch {} };
  const awake = async () => { try { if (L.now && !L.now.edit && !lock && document.visibilityState === 'visible') { lock = await navigator.wakeLock?.request('screen') || null; lock?.addEventListener('release', () => { lock = null; }); } } catch {} }; // antrenman sürerken ekran kapanmaz
  const sleep = () => { lock?.release().catch(() => {}); lock = null; };
  function rest(sec) { L.now.rest = { until: Date.now() + sec * 1000, total: sec, told: false }; save(); beat(); }
  function stopRest() { if (L.now) delete L.now.rest; $('rest').hidden = true; document.body.classList.remove('resting'); }
  function beat() {
    clearTimeout(clock); const n = L.now; if (!n || n.edit) { $('rest').hidden = true; document.body.classList.remove('resting'); return; }
    if ($('ltime')) $('ltime').textContent = since();
    if (n.rest) { const left = Math.ceil((n.rest.until - Date.now()) / 1000);
      if (left <= -8) { stopRest(); save(); } else { const over = left <= 0;
        if (over && !n.rest.told) { n.rest.told = true; save(); if (left > -3) { navigator.vibrate?.([250, 120, 250]); beep(); } }
        $('rest').hidden = false; document.body.classList.add('resting'); $('rest').classList.toggle('over', over); $('rless').disabled = over; $('rmute').setAttribute('aria-pressed', !L.mute); $('rest').style.setProperty('--p', Math.max(0, Math.min(1, left / n.rest.total)));
        $('rleft').textContent = over ? $t`Sıradaki set` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; } }
    clock = setTimeout(beat, n.rest ? 250 : 15000);
  }

  /* ---------- gelişim ---------- */
  const SAY = { up: ['f3', $t`Artıyor`], stall: ['f2', $t`3 haftadır aynı`], down: ['f1', $t`Geriliyor`], new: ['', $t`Karar için erken`] };
  const pts = all => { const t0 = all[0].t, t1 = all[all.length - 1].t, lo = Math.min(...all.map(x => x.best)), hi = Math.max(...all.map(x => x.best)), pad = (hi - lo) * .15 || hi * .05 || 1; return all.map(x => [t1 > t0 ? (x.t - t0) / (t1 - t0) * 100 : 50, 100 - (x.best - lo + pad) / (hi - lo + 2 * pad) * 100]); };
  const line = p => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${p.map(a => a.map(v => v.toFixed(1)).join(' ')).join('L')}" vector-effect="non-scaling-stroke"/></svg>`;
  const dot = (p, i, c = '') => `<i class="${c}" data-i="${i}" style="left:${p[0].toFixed(1)}%;top:${p[1].toFixed(1)}%"></i>`;
  const read = x => `<b>${setText(x.top)}</b> ${date(x.t, { day: 'numeric', month: 'long' })}${x.body ? '' : $t`, tahmini tek tekrar ${kg(Math.round(x.best))}`}`;
  function trend(p) {
    const all = p.all.slice(-40), at = pts(all);
    return `<div class="detail"><p id="tread">${read(all[all.length - 1])}</p>${all.length > 1 ? $t`<div class="trend" id="trend" tabindex="0" role="img" aria-label="Her antrenmanın en iyi seti, ${all.length} kayıt. Sayılar altta yazıyor.">${line(at)}${at.map((a, i) => dot(a, i, i === all.length - 1 ? 'on' : '')).join('')}</div><p class="small ends2"><span>${date(all[0].t, { day: 'numeric', month: 'short' })}</span><span>${date(all[all.length - 1].t, { day: 'numeric', month: 'short' })}</span></p>` : ''}
      <ul class="rec">${[...p.all].reverse().slice(0, 8).map(x => `<li><span>${date(x.t, { day: 'numeric', month: 'short' })}</span><b>${setsText(x.sets)}</b></li>`).join('')}</ul></div>`;
  }
  function growth() {
    const mine = [...new Set(S.prog.sessions.flatMap(s => s.items.map(i => i.ex)))].filter(id => EX[id]), ids = [...new Set([...mine, ...L.list.flatMap(x => x.items.map(i => i.ex))])].filter(id => L.list.some(x => x.items.some(i => i.ex === id))); if (!ids.length) return '';
    V.tips = S.guest ? [] : stuckMuscles(L.list, S.prog).filter(x => !S.keep.includes(x.k) && !S.off.includes(x.k)).map(x => { const m = S.res.mus[x.k], few = m.state === 'low' && !m.tired.length, btns = focusCheck(S.prog, fb(), x.k).filter(t => t.btn), tip = btns.find(t => (few ? [$t`1 set ekle`, $t`Bir güne daha ekle`] : [$t`1 set azalt`, $t`Setleri azalt`]).includes(t.btn)); return { ...x, few, tip }; });
    V.moves = S.guest ? [] : stuckMoves(L.list, S.prog, S.focus).filter(x => !Object.keys(EX[x.ex].mus).some(m => aimsAt(EX[x.ex], m) && (S.keep.includes(m) || S.off.includes(m)))).slice(0, 3);
    const speed = S.guest ? null : recoveryOf(L.list), at = x => { const p = work(), si = p.sessions.findIndex(s => s.items.some(i => i.ex === x.ex)); return `${si},${p.sessions[si].items.findIndex(i => i.ex === x.ex)}`; };
    return `${speed && speed !== S.recovery ? $t`<div class="fix"><div><h3>Kayıtlarına göre ${SPEED[speed]} toparlanıyorsun</h3><p>${speed === 1.5 ? $t`Araya 2 gün girince ağırlıkların düşüyor, 3 gün girince geri geliyor.` : speed === .8 ? $t`Ertesi gün bile aynı ağırlıkları yapabiliyorsun.` : $t`Araya 2 gün girince ağırlıkların düşmüyor.`} Ayarında ${SPEED[S.recovery]} yazıyor. Değiştirirsen set sınırların ve önerilerin buna göre hesaplanır.</p></div><button data-rec="${speed}">Ayarı değiştir</button></div>` : ''}${V.tips.map((x, i) => $t`<div class="fix"><div><h3>${MUSCLES[x.k].name}: ${x.down ? $t`ağırlıkların geriliyor` : $t`3 haftadır ilerlemiyor`}</h3><p>${x.ex.map(id => EX[id].name).join(', ')} yerinde sayıyor. ${x.few ? $t`Bu kasın seti az, artırıp 2-3 hafta izle.` : $t`Toparlanamıyor olabilirsin. Önce uykuna ve yemeğine bak, düzelmezse antrenman başına 1 set azalt.`}</p></div>${x.tip ? `<button data-log="tip,${i}">${esc(x.tip.btn)}</button>` : ''}</div>`).join('')}${V.moves.map((x, i) => $t`<div class="fix"><div><h3>${EX[x.ex].name}: ${x.down ? $t`ağırlıkların geriliyor` : $t`3 haftadır ilerlemiyor`}</h3><p>${x.late === 'same' ? $t`Aynı kasın başka bir hareketinden sonra yaptığın için buna yorgun giriyor olabilirsin. Bu hareket senin için daha önemliyse öne alıp 2-3 hafta izle, arkaya geçen hareketin ağırlığı biraz düşebilir.` : x.late ? $t`Seansın sonlarında, yorgunken yapıyorsun. Öne alıp 2-3 hafta izle, önce yapılan harekette güç daha çok artar.` : $t`Aynı kasın başka bir hareketi ilerliyor, sorun bu harekette. Tekniğini kontrol et. Düzelmezse aynı kası çalıştıran başka bir hareketle değiştir.`}</p></div>${x.late ? $t`<button data-log="front,${i}">Öne al</button>` : $t`<button data-chg="${at(x)}">Değiştir</button>`}</div>`).join('')}
      <div class="grow">${ids.map(id => { const p = progressOf(L.list, id), [c, t] = SAY[p.status], all = p.all.slice(-12), at = pts(all), open = V.open === id;
        return `<button class="gr" id="gr-${id}" data-log="open,${id}" aria-expanded="${open}"><span>${EX[id].name}<small><em class="${c}">${t}</em></small></span><span class="spark">${all.length > 1 ? line(at) + dot(at[at.length - 1], 0, 'on') : ''}</span><b>${setText(p.all[p.all.length - 1].top)}</b></button>${open ? trend(p) : ''}`; }).join('')}</div>`;
  }

  /* ---------- boşta ---------- */
  function past() {
    const all = [...L.list].reverse(), cut = V.all ? all : all.slice(0, 8);
    return cut.map(x => { const s = summaryOf(L.list, x), open = V.day === x.id;
      return $t`<button class="gr past" id="day-${x.id}" data-log="day,${x.id}" aria-expanded="${open}"><span>${esc(x.name)}<small>${date(x.id)}</small></span><b>${s.sets} set${s.records.length ? $t`<small>${s.records.length} rekor</small>` : ''}</b></button>${open ? $t`<div class="detail"><ul class="rec">${x.items.map(i => `<li><span>${EX[i.ex].name}</span><b>${setsText(i.sets)}</b></li>`).join('')}</ul><p class="small">${s.minutes} dakika sürdü.</p><div class="row"><button data-log="edit,${x.id}">Düzenle</button><button data-log="del,${x.id}" id="del-${x.id}">${V.sure === x.id ? $t`Emin misin? Dokun, silinsin` : $t`Sil`}</button></div></div>` : ''}`; }).join('') + (all.length > cut.length ? $t`<button class="addex" data-log="all">Hepsini göster (${all.length})</button>` : '');
  }
  function idle() {
    const p = work(), ready = p.sessions.map((s, i) => [s, i]).filter(([s]) => s.items.some(i => EX[i.ex])), n = nextUp(L.list, p), s = n && p.sessions[n.i], def = S.prog.def;
    const done = V.done && L.list.find(x => x.id === V.done), sum = done && summaryOf(L.list, done);
    const ups = s ? s.items.filter(i => EX[i.ex] && !HELP.includes(i.ex)).map(i => [i.ex, goalOf(L.list, i.ex, i.reps || def.reps || S.reps, Math.max(1, Math.round(i.sets)), undefined, L.unit === 'lb')]).filter(x => x[1].up) : [];
    return $t`<h1>Antrenman</h1>
      ${V.prog ? $t`<div class="say saved"><p>Yedekte farklı bir program var. Yüklersen şimdiki programının yerine geçer.</p><button data-log="old">Yedekteki programı yükle</button></div>` : ''}
      ${apple && !S.guest ? $t`<div class="say saved"><h2>Önce ana ekrana ekle</h2><p>Safari, bir süre girmediğin sitelerin kayıtlarını silebilir. Paylaş düğmesine, sonra Ana Ekrana Ekle'ye dokun ve uygulamayı oradan aç. Burada kaydın varsa yedek indirip orada yükle.</p></div>` : ''}
      ${done ? $t`<div class="say saved" role="status"><h2>Kaydedildi</h2><p>${sum.sets} set, ${sum.minutes} dakika.${sum.records.length ? $t` <b>${sum.records.length} harekette rekor kırdın:</b> ${sum.records.map(id => EX[id].name).join(', ')}.` : ''}</p></div>` : ''}
      ${!S.guest && !V.prog && backupDue(L.list.length, B) ? $t`<div class="say saved" id="lback"><h2>${B.backedAt ? $t`Son yedeğin eskidi` : $t`Kayıtlarının yedeği yok`}</h2><p>${B.backedAt ? $t`Son yedekten beri ${L.list.length - B.backedCount} yeni antrenmanın var.` : $t`${L.list.length} antrenmanın yalnızca bu cihazda duruyor.`} Telefonun bozulursa ya da tarayıcı verin silinirse kaybolur.</p><div class="row"><button data-log="export">Yedek indir</button><button class="quiet" data-log="later">Sonra hatırlat</button></div></div>` : ''}
      ${S.guest ? $t`<p>Antrenman kaydetmek için önce kendi programına dön ya da bu programı kullan.</p>` : !s ? $t`<p>Programına hareket ekleyince buradan başlayabilirsin.</p><button class="main" data-tab="program">Programa git</button>` : $t`<div class="first next"><h2>${n.today ? $t`Bugün` : $t`Sırada`}: ${esc(called(s))}</h2>
        <p>${s.items.length} hareket, ${size(s)} set, yaklaşık ${minutesOf(s)} dakika${!n.today && p.cycle === 7 ? $t`. Günü ${LANG === 'tr' ? low(DAYS[n.d]) : DAYS[n.d]}` : ''}.</p>${ups.length ? $t`<p>Ağırlığı artıracağın hareketler: ${ups.slice(0, 4).map(([id, g]) => `${EX[id].name} (${kg(g.sets[0].w)})`).join(', ')}${ups.length > 4 ? $t` ve ${ups.length - 4} hareket daha` : ''}.</p>` : ''}
        <button class="main" id="lgo" data-log="start,${n.i},${n.d}">Antrenmana başla</button>${ready.length > 1 ? `<div class="opts other">${ready.filter(([, i]) => i !== n.i).map(([x, i]) => $t`<button data-log="start,${i}">${esc(called(x))} yap</button>`).join('')}</div>` : ''}</div>`}
      ${L.list.length ? $t`<div class="two"><div><h2>Gelişimin</h2>${growth()}</div><div><h2>Geçmiş</h2>${past()}</div></div>` : $t`<p class="sub">Yaptığın ağırlık ve tekrarı yaz. Bir dahaki sefere ne kaldırdığını hatırlatırım, ağırlığı ne zaman artıracağını ve hangi kasın yerinde saydığını söylerim.</p>`}
      <details><summary>Birim ve yedek</summary><p class="row" role="group" aria-label="Ağırlık birimi"><span>Ağırlık birimi</span>${['kg', 'lb'].map(u => `<button data-log="unit,${u}" id="u-${u}" aria-pressed="${L.unit === u}">${u}</button>`).join('')}</p><p>Kayıtların yalnızca bu cihazda durur. Telefon değiştirirsen ya da tarayıcı verisini silersen kaybolur, arada bir yedek indir.</p><div class="row">${L.list.length ? $t`<button data-log="export">Yedek indir</button>` : ''}<button data-log="import">Yedek yükle</button></div></details>`;
  }
  /* Yedek: program ve ayarlar da içinde. Yalnızca tanınan ve türü doğru alanlar geri yüklenir */
  const SHAPE = { lang: x => x in LANGS, text: x => typeof x === 'string' && x.trim() && x.length < 2e4, cyc: Number.isInteger, rir: Number.isFinite, rest: Number.isFinite, restIso: x => x === null || Number.isFinite(x), recovery: Number.isFinite, recSaid: x => typeof x === 'boolean', reps: x => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite), focus: Array.isArray, keep: Array.isArray, off: Array.isArray, heads: x => x === 1,
    ans: x => !!x && Object.hasOwn(GEAR_PICKS, x.gear) && Object.hasOwn(TIME_SETS, x.time) && Object.entries(x).every(([k, v]) => ['gear', 'time'].includes(k) || (['placed', 'asked'].includes(k) && typeof v === 'boolean')) }; // çalıştığı yer ve süre
  const mine = () => { const from = S.guest ? S.guest.mine || {} : S, { gear, time, placed, asked } = S.ans; return { ...Object.fromEntries(Object.keys(SHAPE).map(k => [k, from[k]])), lang: LANG, heads: 1, ans: { gear, time, placed: !!placed, asked: !!asked } }; }; // paylaşılan programa bakarken de kendi programı yedeklenir
  const sane = x => x && SHAPE.text(x.text) ? Object.fromEntries(Object.entries(SHAPE).filter(([k, ok]) => ok(x[k])).map(([k]) => [k, x[k]])) : null;
  /* Yedek başka dilde alınmışsa program uygulamanın diline çevrilir, dil değişmez. Eski yedekte dil yazmaz, o zaman Türkçe sayılır */
  const ours = p => p && { ...p, text: (p.lang || 'tr') === LANG ? p.text : toLang(p.text), lang: LANG };
  const restore = p => { localStorage.setItem('optraining', JSON.stringify({ ...p, tab: 'kayit' })); location.replace(location.pathname); };
  const apple = /iP(hone|ad|od)/.test(navigator.userAgent) && !navigator.standalone;
  function draw() {
    const f = document.activeElement?.id, more = $('t-kayit').querySelector('details')?.open; $('t-kayit').innerHTML = L.now ? live() : idle(); $('tab-kayit').classList.toggle('live', !!L.now);
    if (more && !L.now) $('t-kayit').querySelector('details').open = true;
    if (f) $(f)?.focus({ preventScroll: true }); beat();
  }

  /* ---------- olaylar ---------- */
  const settled = () => { if (!$('lback')) return; draw(); $('lgo')?.focus({ preventScroll: true }); }; // bant kapanınca odak boşta kalmasın
  const ACT = {
    start: (i, d) => start(+i, d == null ? undefined : +d), tick: (x, i) => tick(+x, +i), finish,
    plus: x => { L.now.items[+x].sets.push({ w: '', r: '', done: false }); save(); redo(+x); $(`plus-${x}`).focus({ preventScroll: true }); },
    minus: x => { L.now.items[+x].sets.pop(); save(); redo(+x); ($(`minus-${x}`) || $(`plus-${x}`)).focus({ preventScroll: true }); },
    change: x => { V.change = V.change === +x ? null : +x; draw(); }, skip: x => { if (L.now.items.length < 2) return toast($t`Son hareketi çıkaramazsın, antrenmandan çık.`, null); L.now.items.splice(+x, 1); V.change = null; save(); draw(); },
    drop: () => { if (V.sure !== 'drop' && L.now.items.some(i => i.sets.some(s => s.done)) && !L.now.edit) { V.sure = 'drop'; $('ldrop').textContent = $t`Emin misin? Dokun, silinsin`; return; } V.sure = null; stopRest(); L.now = null; save(); sleep(); draw(); scrollTo(0, 0); },
    open: id => { V.open = V.open === id ? null : id; draw(); }, day: id => { V.day = V.day === +id ? null : +id; V.sure = null; draw(); }, all: () => { V.all = true; draw(); },
    edit: id => { const x = L.list.find(o => o.id === +id); if (!x) return; const reps = ex => S.prog.sessions.flatMap(s => s.items).find(i => i.ex === ex)?.reps || S.prog.def.reps || S.reps;
      L.now = { id: x.id, end: x.end, name: x.name, key: x.key, day: x.day, edit: true, items: x.items.map(i => ({ ex: i.ex, reps: reps(i.ex), rest: 0, sets: i.sets.map(s => ({ w: bare(s.w), r: String(s.r), done: true })) })) }; V.done = null; save(); draw(); scrollTo(0, 0); },
    del: id => { if (V.sure !== +id) { V.sure = +id; return draw(); } V.sure = V.day = null; if (V.done === +id) V.done = null; if (+id <= B.backedAt && B.backedCount) B.backedCount--; L.list = L.list.filter(x => x.id !== +id); save(); draw(); toast($t`Antrenman silindi.`, null); },
    front: i => { const x = V.moves[+i]; if (!x) return; const p = clone(S.prog); p.sessions.forEach(s => { const n = s.items.findIndex(o => o.ex === x.ex); const to = frontAt(s.items, x.ex, S.focus); if (n > to) s.items.splice(to, 0, ...s.items.splice(n, 1)); }); apply(p, $t`Uygulandı.`); draw(); },
    tip: i => { const t = V.tips[+i]?.tip; if (t) { apply(t.program, $t`Uygulandı.`); draw(); } },
    export: () => { const url = URL.createObjectURL(new Blob([JSON.stringify({ v: 2, list: L.list, app: mine() })], { type: 'application/json' })), a = document.createElement('a'); a.href = url; a.download = `optraining-yedek-${new Date().toLocaleDateString('sv')}.json`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000); Object.assign(B, { backedAt: Date.now(), backedCount: L.list.length, snoozeUntil: 0, snoozeCount: 0 }); save(); settled(); },
    later: () => { Object.assign(B, { snoozeUntil: Date.now() + 14 * DAY_MS, snoozeCount: L.list.length }); save(); settled(); },
    less: () => { const r = L.now?.rest; if (!r || r.until <= Date.now()) return; r.until = Math.max(Date.now(), r.until - 3e4); save(); beat(); }, // en fazla 0'a iner: sayaç biter, uyarısını verir
    mute: () => { L.mute = !L.mute; if (L.mute) { audio?.close().catch(() => {}); audio = null; } else sound(); save(); beat(); },
    import: () => $('lfile').click(), unit: u => { L.unit = u; save(); draw(); }, old: () => restore(V.prog), more: () => { if (L.now?.rest) { L.now.rest.until = Math.max(Date.now(), L.now.rest.until) + 3e4; L.now.rest.total = Math.max(L.now.rest.total, (L.now.rest.until - Date.now()) / 1000); L.now.rest.told = false; save(); beat(); } }, pass: () => { stopRest(); save(); },
  };
  document.addEventListener('click', e => { const t = e.target.closest('[data-log]'); if (!t) return; const [a, ...v] = t.dataset.log.split(','); ACT[a]?.(...v); });
  document.addEventListener('click', () => { if (L.now?.rest && !audio) sound(); }); // sayfa yenilenince ses kapanır: sayaç sürerken ilk dokunuş (+30, -30, herhangi bir yer) geri açar
  const box = $('t-kayit');
  box.addEventListener('input', e => { const d = e.target.dataset.v; if (!d || !L.now) return; const [x, i, k] = d.split(','), s = L.now.items[x].sets[i]; s[k] = e.target.value.trim(); e.target.removeAttribute('aria-invalid'); if (s.done && (readNum(s.w) == null || !readNum(s.r))) { s.done = false; $(`set-${x}-${i}`).classList.remove('done'); $(`t-${x}-${i}`).setAttribute('aria-pressed', 'false'); $('lbar').innerHTML = bar(); $('lcount').textContent = count(); } save(); });
  box.addEventListener('focusin', e => { if (e.target.dataset.v) e.target.select(); });
  box.addEventListener('keydown', e => { const d = e.target.dataset.v; if (d && e.key === 'Enter') { const [x, i, k] = d.split(','); e.preventDefault(); if (k === 'w') $(`r-${x}-${i}`).focus(); else { e.target.blur(); if (!L.now.items[x].sets[i].done) tick(+x, +i); } }
    if (e.target.id === 'trend' && /^Arrow(Left|Right)$/.test(e.key)) { e.preventDefault(); const at = +(box.querySelector('#trend .on')?.dataset.i ?? 0); point(at + (e.key === 'ArrowLeft' ? -1 : 1)); } });
  box.addEventListener('change', async e => {
    const v = e.target.value, c = e.target.dataset.change;
    if (c && v) { const it = L.now.items[+c]; it.ex = v; it.sets.forEach(s => Object.assign(s, { w: '', r: '', done: false })); V.change = null; save(); draw(); }
    else if (e.target.id === 'lmore' && v) { L.now.items.push({ ex: v, reps: S.prog.def.reps || S.reps, rest: restOf({ ex: v }, S.prog.def, S), sets: [{ w: '', r: '', done: false }, { w: '', r: '', done: false }] }); save(); draw(); $(`lift-${L.now.items.length - 1}`).scrollIntoView({ block: 'center' }); }
  });
  $('lfile').addEventListener('change', async e => {
    const file = e.target.files[0]; if (!file) return;
    { try { const data = JSON.parse(await file.text()), p = ours(sane(data.app)), got = cleanLog(data.list), have = new Set(L.list.map(x => x.id)), fresh = got.filter(x => !have.has(x.id)); if (!got.length && !p) throw 0; const all = got.length && L.list.every(x => got.some(g => g.id === x.id)); L.list = cleanLog([...L.list, ...fresh]); if (all) Object.assign(B, { backedAt: Date.now(), backedCount: L.list.length }); // kayıtların hepsi bu dosyada, yeniden yedek istenmez
      if (!save()) return;
      if (p && !S.text.trim() && !S.guest) return restore(p); V.prog = p && !S.guest && p.text.trim() !== S.text.trim() ? p : null; draw(); if (!got.length) return; toast(fresh.length ? $t`${fresh.length} antrenman yüklendi.` : $t`Bu yedekteki antrenmanlar zaten kayıtlı.`, null); } catch { toast($t`Bu dosya bir Optraining yedeği değil.`, null); } } e.target.value = '';
  });
  const point = i => { const all = historyOf(L.list, V.open).slice(-40), el = $('trend'); if (!el || !all[i]) return; el.querySelectorAll('i').forEach((x, j) => x.classList.toggle('on', j === i)); $('tread').innerHTML = read(all[i]); };
  const near = e => { const el = e.target.closest?.('#trend'); if (!el) return; const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, d = [...el.querySelectorAll('i')].map(i => Math.abs(parseFloat(i.style.left) - x)); point(d.indexOf(Math.min(...d))); };
  box.addEventListener('pointermove', near); box.addEventListener('pointerdown', near);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { awake(); beat(); } });
  if (L.now) { awake(); beat(); }
  return { draw, recovery: () => recoveryOf(L.list), active: () => !!L.now, count: () => L.list.length };
}
