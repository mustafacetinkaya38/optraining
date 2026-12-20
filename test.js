// Çalıştır: node --test test.js
const test = require('node:test'), assert = require('node:assert');
const D = require('./data.js'), E = require('./engine.js');
const SAMPLES = [...D.PRESETS, ...D.SYSTEMS.map(s => ({ id: 'sys-' + s.id, text: D.systemText(s) }))], textOf = id => SAMPLES.find(p => p.id === id).text;
const score = t => E.analyze(E.parse(t)).total;
const part = (list, k, n) => list.filter((_, i) => i % n === k); // uzun testler parçalara bölünür ki aynı anda koşabilsin
const one = l => { const s = E.parse(l).sessions[0]; const i = s.items[0]; return [i.ex, i.sets, i.reps, i.rir, i.rest]; };

test('her hareket adı ve takma ad kendisine eşleşir', () => {
  for (const e of D.EXERCISES) for (const a of [e.name, ...e.aliases]) assert.equal(E.matchExercise(a), e.id, a);
  for (const e of D.EXERCISES) if (e.alt) assert.ok(D.EX[e.alt], e.alt);
});

test('farklı yazım biçimleri', () => {
  assert.deepEqual(one('Bench press 3x8-12'), ['bench', 3, [8, 12], null, null]);
  assert.deepEqual(one('1. İncline DB press: 3 set 8 tekrar'), ['incdb', 3, [8, 8], null, null]);
  assert.deepEqual(one('2x Lateral Raise'), ['dblateral', 2, null, null, null]);
  assert.deepEqual(one('- Lat Pulldown 4 × 10 (RIR 1-2) 90 sn'), ['pulldown', 4, [10, 10], 1.5, 90]);
  assert.deepEqual(one('Squat 100kg 5x5 RPE 8 3dk dinlenme'), ['squat', 5, [5, 5], 2, 180]);
  assert.deepEqual(one('Leg curl 3x10,8,6 tükeniş'), ['slcurl', 3, [6, 10], 0, null]);
  assert.deepEqual(one('Barfiks 3 set'), ['pullup', 3, null, null, null]);
  assert.deepEqual(one('Plank 3x60sn'), ['plank', 3, null, null, null]);
  assert.equal(one('Triceps pusdown 3x10')[0], 'pushdown');
  assert.equal(one('Incline dumble press 3x10')[0], 'incdb');
  for (const [l, id] of [['Benç pres 4x8', 'bench'], ['Skuat 3x5', 'squat'], ['Makine göğüs press 3x8', 'mpress'], ['Dambıl kürek 3x10', 'dbrow'], ['Lat pulldown geniş tutuş 3x8', 'pulldown'],
    ['Tek kol kablo lateral raise 2x8', 'clateral'], ['Bacak press 3x10', 'legpress'], ['Leg curl makinesi 3x10', 'slcurl'], ['Smith machine squat 3x8', 'smithsq'], ['Incline smith press 2x6', 'smithinc'],
    ['Leg press 3x10', 'legpress'], ['Seated calf raise 3x12', 'secalf'], ['Reverse pec deck 2x8', 'revpec'], ['Bent-over row 3x8', 'bbrow'], ['Ters barfiks 3x8', 'chinup']]) assert.equal(one(l)[0], id, l);
});

test('gün düzenleri', () => {
  const days = t => E.parse(t).sessions.map(s => s.days);
  assert.deepEqual(days('Pazartesi & Perşembe: Push\nbench 3x8\nSalı\nrow 3x8'), [[0, 3], [1]]);
  assert.deepEqual(days('Pzt: bench 3x8, squat 3x5\nÇar: off\nCum: deadlift 1x5'), [[0], [4]]);
  assert.deepEqual(days('Full body x3\nbench 2x6'), [[0, 2, 4]]);
  assert.deepEqual(days('PPL x2\nPush\nbench 3x8\nPull\nrow 3x8\nLegs\nsquat 3x8'), [[0, 3], [1, 4], [2, 5]]);
  assert.deepEqual(days('Gün 1\nbench 3x8\nGün 2\ndinlenme\nGün 3\nsquat 3x8'), [[0], [2]]);
  assert.equal(E.parse('Pzt: bench 3x8, squat 3x5').sessions[0].items.length, 2);
});

test('incelemede bulunan hatalar geri gelmesin', () => {
  const days = t => E.parse(t).sessions.map(s => s.days);
  assert.deepEqual(days('Push Pull Legs x2\nPush\nbench 3x8\nPull\nrow 3x8\nLegs\nsquat 3x8'), [[0, 3], [1, 4], [2, 5]]);
  assert.deepEqual(days('Upper / Lower x2\nUpper\nbench 3x8\nLower\nsquat 3x8'), [[0, 3], [1, 4]]);
  assert.equal(days('Torso\nbench 3x8\nLimbs\nsquat 3x8').length, 2);
  assert.equal(E.parse('Pazartesi: Full body 2x\nbench 3x8').sessions[0].items.length, 1);
  assert.equal(E.parse('bench 2x6\nDinlenme 2,5-3 dk').def.rest, 165);
  assert.equal(one('bench 2x6 RIR 1.5')[3], 1.5); assert.equal(one('bench 2x6 RIR 0,5')[3], .5);
  assert.equal(one('Bench dips 3x10')[0], 'benchdip'); assert.equal(one('Rope crunch 3x12')[0], 'crunch'); assert.equal(one('Reverse curl 3x12')[0], 'revcurl');
  for (const [l, id] of [['Incline bench curl 3x10', 'inccurl'], ['Bench supported row 3x10', 'csrow'], ['Nordic curl 3x8', 'nordic'], ['Leg press calf raise 3x10', 'scalf'], ['Dumbbell bench press 3x8', 'dbbench']]) assert.equal(one(l)[0], id, l);
  assert.deepEqual(one('Pull up 3xMax').slice(0, 4), ['pullup', 3, null, 0]); assert.deepEqual(one('Dips 3xF').slice(0, 4), ['dips', 3, null, 0]);
  assert.deepEqual(days('Upper (Kuvvet)\nbench 3x5\nLower (Hipertrofi)\nsquat 3x8'), [[0], [3]]);
  assert.deepEqual(days('Push A (Ağır)\nbench 3x5\nPull\nrow 3x8'), [[0], [3]]);
  assert.deepEqual(days('Haftada 6 gün PPL\nPush\nbench 3x8\nPull\nrow 3x8\nLegs\nsquat 3x8'), [[0, 3], [1, 4], [2, 5]]);
  assert.deepEqual(days('Haftada 4 gün Upper Lower\nUpper\nbench 3x8\nLower\nsquat 3x8'), [[0, 3], [1, 4]]);
  assert.deepEqual(days('Full body (Pzt, Çar, Cum)\nbench 2x6'), [[0, 2, 4]]);
  assert.equal(E.parse('Isınma 10 dk\nbench 3x8\nAntrenman 45 dk').def.rest, undefined);
  const fb = D.PRESETS[0].text, at = r => score(fb.replace('RIR 1', 'RIR ' + r));
  console.log('full body RIR 0/1/3/4/5/7:', [0, 1, 3, 4, 5, 7].map(at));
  assert.ok(at(5) < 62 && at(7) < 40 && at(3) < at(1) && at(0) >= 86); // uzak set az geliştirir ama sıfır değil
});

test('haftaya bağlı olmayan döngüler', () => {
  const sh = t => { const p = E.parse(t); return [p.cycle, p.sessions.map(s => s.days)]; };
  assert.deepEqual(sh('FBEOD\nbench 2x6\nsquat 2x6'), [2, [[0]]]);
  assert.deepEqual(sh('Gün aşırı: Full body\nbench 2x6'), [2, [[0]]]);
  assert.deepEqual(sh('2 günde bir\nbench 2x6'), [2, [[0]]]);
  assert.deepEqual(sh('3 günde bir full body\nbench 2x6'), [3, [[0]]]);
  assert.deepEqual(sh('Full body every other day\nFull body A\nbench 2x6\nFull body B\nrow 2x6'), [4, [[0], [2]]]);
  assert.deepEqual(sh('Gün 1: Push\nbench 3x8\nGün 2: Pull\nrow 3x8\nGün 3: Legs\nsquat 3x8\nGün 4: Dinlenme'), [4, [[0], [1], [2]]]);
  assert.deepEqual(sh('Gün 1\nbench 3x8\nGün 8\nsquat 3x8'), [8, [[0], [7]]]);
  assert.deepEqual(sh('Döngü: 8 gün\nGün 1, Gün 5: Upper\nbench 3x8\nGün 2, Gün 6: Lower\nsquat 3x8'), [8, [[0, 4], [1, 5]]]);
  const m = E.analyze(E.parse('FBEOD\nleg extension 2x6')).mus.quads;
  assert.deepEqual(m.cover, [true, true]); assert.equal(m.freq, 3.5); assert.equal(m.weekly, 7); assert.equal(m.tired.length, 0);
  // aynı düzen hem haftalık hem 14 günlük yazılınca aynı puan
  const A = 'leg extension 2x6\nbench 2x6', a = E.analyze(E.parse('Pazartesi, Perşembe: A\n' + A)), b = E.analyze(E.parse('Döngü: 14 gün\nGün 1, Gün 4, Gün 8, Gün 11: A\n' + A));
  assert.ok(Math.abs(a.raw - b.raw) < 1e-9);
});

test('toparlanma kasa ve kişiye göre değişir', () => {
  const day = 'Pazartesi, Çarşamba, Cuma: A\n', tired = (x, k, recovery = 1) => E.analyze(E.parse(day + x), { recovery }).mus[k].tired.length > 0;
  assert.equal(tired('leg extension 3x6', 'quads'), false); // 3 set ön bacak toparlanır, göğüs toparlanmaz
  assert.equal(tired('pec deck fly 3x6', 'chest'), true);
  assert.equal(tired('pec deck fly 2x6', 'chest'), false);
  assert.equal(tired('pec deck fly 3x6', 'chest', .8), false); // hızlı toparlanan 3 setle de toparlanır
  assert.equal(tired('pec deck fly 2x6', 'chest', 1.5), true); // yavaş toparlanan 2 setle bile toparlanamaz
  const two = (x, k, n, recovery) => E.analyze(E.parse(`Pazartesi, Perşembe: A\n${x} ${n}x6`), { recovery }).mus[k].tired.length > 0;
  assert.deepEqual([two('pec deck fly', 'chest', 3, 1), two('pec deck fly', 'chest', 3, 1.5), two('pec deck fly', 'chest', 2, 1.5), two('seated leg curl', 'hams', 3, 1.5)], [false, true, false, false]);
  const ul = E.bestOfSystem(E.parse(D.systemText(D.SYSTEMS.find(s => s.id === 'ul2')))), slow = { recovery: 1.5 }, was = E.analyze(ul), now = E.analyze(ul, slow), fix = E.suggest(ul, slow)[0];
  assert.ok(now.total < was.total && fix && E.analyze(fix.program, slow).keys.every(k => !E.analyze(fix.program, slow).mus[k].tired.length), 'yavaş toparlanana puan düşer, öneri setleri ona göre ayarlar');
});

test('koruma ve öncelikli kaslar', () => {
  const full = 'Pazartesi, Çarşamba, Cuma: A\npec deck fly 2x6\nseated leg curl 2x6\nPazartesi: B\nstanding calf raise 3x6', p = E.parse(full);
  const a = E.analyze(p), b = E.analyze(p, { keep: ['calves'] });
  assert.ok(b.mus.calves.held, 'haftada 3 set korumaya yeter');
  const lats = { keep: ['lats'] }, many = n => E.parse(full + (n ? `\nkeenan flap ${n}x6` : '')), raw = n => E.analyze(many(n), lats).raw;
  assert.ok(raw(0) > a.raw && [1, 3, 9].every(n => Math.abs(raw(n) - raw(0)) < 1e-9), 'korumadaki kas 0 sette de çok sette de puanı değiştirmez');
  for (const x of E.suggest(p, lats)) assert.ok(!/kanat/.test(x.title) && !E.analyze(x.program, lats).mus.lats.freq, 'korumadaki kası programa sokmaz: ' + x.title);
  assert.equal(E.analyze(p, { focus: ['chest'] }).raw, a.raw, 'öncelik puanı değiştirmez');
  const bad = E.parse('Pazartesi, Çarşamba, Cuma: A\nsquat 3x6\ncurl 3x6'), c = E.focusCheck(bad, { focus: ['biceps'] }, 'biceps');
  assert.deepEqual(c.map(x => x.ok), [true, false, false, false]);
  assert.equal(E.analyze(c[1].program).mus.biceps.tired.length, 0);
  assert.equal(c[3].program.sessions[0].items[0].ex, 'dbcurl');
  const side = E.focusCheck(E.parse('Pazartesi, Çarşamba, Cuma: A\ncable lateral raise 2x8'), {}, 'sdelt'), less = side.find(x => x.btn === '1 set azalt'), more = side.find(x => x.btn === '1 set ekle');
  assert.match(less.text, /artmıyorsa/); assert.equal(less.program.sessions[0].items[0].sets, 1);
  assert.match(more.text, /düzenli artıyor/); assert.equal(more.program.sessions[0].items[0].sets, 3);
  const none = E.focusCheck(E.parse('Pazartesi, Perşembe: A\nsquat 3x6'), {}, 'calves');
  assert.equal(none.length, 1); assert.ok(E.analyze(none[0].program).mus.calves.freq === 2);
});

test('Gemini incelemesinde bulunan hatalar', () => {
  const sh = t => { const p = E.parse(t); return [p.cycle, p.sessions.map(s => s.days)]; };
  assert.deepEqual(sh('Gün 1, Gün 4: Upper\nbench 3x8\nGün 2, Gün 5: Lower\nsquat 3x8'), [7, [[0, 3], [1, 4]]]);
  assert.deepEqual(sh('Gün 1 ve 4: Upper\nbench 3x8'), [7, [[0, 3]]]);
  assert.deepEqual(sh('Döngü: 4 gün\nGün 1 Bench press 3x8'), [4, [[0]]]);
  assert.deepEqual(sh('4 günlük döngü\nGün 1: Upper\nbench 2x6'), [4, [[0]]]);
  assert.equal(E.parse('Gün aşırı: Upper\nbench 2x6\nLower\nsquat 2x6').sessions[0].name, 'Upper');
  const a = E.analyze(E.parse('Pazartesi, Perşembe: A\nLat pulldown 1x6')), b = E.analyze(E.parse('Döngü: 14 gün\nGün 1, Gün 4, Gün 8, Gün 11: A\nLat pulldown 1x6'));
  assert.ok(Math.abs(a.raw - b.raw) < 1e-9, 'yardımcı kas döngü uzunluğundan etkilenmez');
  assert.equal(E.analyze(E.parse('Pazartesi, Çarşamba, Cuma: A\nCable chop 2x10')).mus.abs.freq, 0);
  const slow = { recovery: 1.5 }, fb = E.fillSystem(D.SYSTEMS.find(s => s.id === 'fb3'), E.parse('Pazartesi: A\nbench 3x8'), slow), r = E.analyze(fb, slow);
  assert.deepEqual(r.keys.filter(k => r.mus[k].tired.length), [], 'yavaş toparlanana önerilen program toparlanabilir');
  const c = E.focusCheck(E.parse('Pazartesi, Çarşamba, Cuma: A\npec deck fly 1x6\nmachine chest press 1x6'), slow, 'chest').find(x => x.btn === 'Setleri azalt');
  assert.equal(E.analyze(c.program, slow).mus.chest.tired.length, 0);
});

test('antrenman günlüğü: kilo x tekrar, x2, serbest notlar', () => {
  const log = `Incline Dumbbell Press  27.5x6  ayni 25x5 rir1

27.5x6 rir1 ayni gibi
Wide Grip Lat Pulldown 66yla 11 son tekrar yarimsi
Chest Supported wide grip row + kelso x2 66x8 ilk 3 falan degdi goguse
Cable Lateral Raise x2 10x10 10x7ye dustu 10x11 bench tarafindaki cable  10x9a dustu
10x7
Overhead extension 7.5x11 10x10 ilk hareket bunu yap
Leg Extension x2 80x9 ayni
Leg Curl 50x10
Dumbell RDL
Calf Raises x2
Preacher Curl 12.5x6`;
  const p = E.parse(log), got = p.sessions[0].items.map(i => [i.ex, i.sets, i.reps && i.reps.join('-'), i.rir]);
  assert.deepEqual(got, [['incdb', 1, '5-6', 1], ['pulldown', 1, '11-11', null], ['csrow', 2, '8-8', null], ['clateral', 2, '7-11', null], ['ohext', 1, '10-11', null],
    ['legext', 2, '9-9', null], ['slcurl', 1, '10-10', null], ['rdl', 1, null, null], ['scalf', 2, null, null], ['preacher', 1, '6-6', null]]);
  assert.equal(p.ask, true); assert.deepEqual(p.sessions[0].days, [0, 2, 4]);
  assert.deepEqual(E.parse('Pazartesi, Perşembe: Antrenman\n' + log).sessions.map(s => [s.name, s.days, s.items.length]), [['Antrenman', [0, 3], 10]]);
  const thrice = E.parse(['Pazartesi', 'Çarşamba', 'Cuma'].map(d => d + '\n' + log).join('\n\n'));
  assert.equal(thrice.sessions.length, 3); assert.ok(Math.abs(E.analyze(thrice).raw - E.analyze(p).raw) < 1e-9);
  assert.deepEqual(E.parse('Bench press 60x10 70x8 80x6\nSquat 100x5, 100x5').sessions[0].items.map(i => i.sets), [3, 2]);
  assert.deepEqual(E.parse('Bench press 3x8 80kg\nLateral raise 12x3\nPlank 3x60sn').sessions[0].items.map(i => i.sets), [3, 3, 3]);
});

test('genel ayar satırları ve anlaşılmayan hareket', () => {
  const p = E.parse('Full body x3\nbench 2x6\nzıpzıp hareketi 3x10\nRIR 2\nDinlenme 3 dk');
  assert.equal(p.def.rir, 2); assert.equal(p.def.rest, 180);
  assert.equal(p.sessions[0].items[1].ex, null);
});

test('metne çevirip geri okumak puanı değiştirmez', () => {
  for (const x of SAMPLES) { const p = E.parse(x.text); assert.deepEqual(p.notes, [], x.id);
    assert.equal(score(E.serialize(p)), score(x.text), x.id); }
});

test('model kaynaklardaki çapa noktalarını tutturur', () => {
  assert.ok(Math.abs(E.stimulus(6) - 2) < 1e-9); // 6 set = 1 setin 2 katı
  const net = t => E.analyze(E.parse(t)).mus.quads.net;
  assert.ok(Math.abs(net('Pazartesi\nleg extension 3x6')) < .01);         // 3 set x1 = koruma
  assert.ok(net('Pazartesi, Perşembe: A\nleg extension 1x6') > .5);       // 1 set x2 = gelişim
});

test('frekans sırası: 1-2 arası en büyük sıçrama, 3x ve gün aşırı (3.5x) en üstte', () => {
  const f = d => E.analyze(E.parse(d + ': A\nleg extension 3x6')).mus.quads.freqScore;
  const [a, b, c] = ['Pazartesi', 'Pazartesi, Perşembe', 'Pazartesi, Çarşamba, Cuma'].map(f);
  const eod = E.analyze(E.parse('Döngü: 2 gün\nGün 1: A\nleg extension 3x6')).mus.quads.freqScore;
  assert.ok((b - a) / (c - b) >= 3 && eod > c && c > b && b > a);
});

test('temel ilkeler: biceps, triceps, 4-8 tekrar, RIR', () => {
  assert.ok(D.EX.escurl.fit > D.EX.bayesian.fit && D.EX.bayesian.fit > D.EX.preacher.fit);
  assert.ok(D.EX.pushdown.fit > D.EX.ohext.fit && D.EX.hipext.fit >= 9.5 && D.MUSCLES.sdelt.rec < 1);
  assert.equal(D.EX.hammer.mus.forearm, 1); assert.equal(D.EX.hammer.mus.biceps, .5);
  const fb = D.PRESETS[0].text;
  assert.ok(score(fb.replaceAll('5-8', '4')) >= score(fb) - 1);
  assert.ok(score(fb.replace('RIR 1', 'RIR 2')) >= score(fb.replace('RIR 1', 'RIR 0')));
  const rir = n => score(fb.replace('RIR 1', `RIR ${n}`)); // tükenişten uzaklaştıkça puan azalır ama birden kesilmez (Robinson ve ark. 2024)
  assert.ok(rir(2) > rir(3) && rir(3) > rir(4) && rir(4) > rir(5) && rir(5) > rir(8) && rir(5) > 35 && rir(5) < 60 && rir(3) >= rir(2) - 8, [2, 3, 4, 5, 8].map(rir).join());
});

test('puan sıralaması felsefeye uyar', () => {
  const s = Object.fromEntries(SAMPLES.map(p => [p.id, score(p.text)]));
  console.log(s);
  assert.ok(s.fb3lo >= 90 && s.ulfb >= 90);
  assert.ok(s.fb3lo > s['sys-ul2'] && Math.abs(E.analyze(E.parse(textOf('sys-ul2'))).raw - E.analyze(E.parse(textOf('sys-ppl'))).raw) < 1.25 && s['sys-ppl'] > s.pplhi && s['sys-ppl'] > s['sys-bro']); // aynı set, aynı frekans: aynı puan
  const week = id => Object.values(E.analyze(E.parse(textOf(id))).mus).map(m => +m.weekly.toFixed(6));
  for (const x of D.SYSTEMS) if (x.cycle === 7) assert.deepEqual(week('sys-' + x.id), week('sys-ul2'), x.id); // kıyas adil: haftalık set hepsinde aynı
  assert.ok(score('Full body x3\nlateral raise 1x6') < 25);
  assert.equal(score(''), 0);
  const base = D.PRESETS[0].text;
  assert.ok(score(base.replace('RIR 1', 'RIR 5')) < score(base) - 15);
});

const gainPart = k => {
  for (const x of part(SAMPLES, k, 3)) { const p = E.parse(x.text), b = E.analyze(p).total;
    const l = E.suggest(p); console.log(x.id, b, l.map(i => `${i.title} +${i.gain}`));
    for (const i of l) assert.ok(score(E.serialize(i.program)) === i.to && i.to >= b, i.title); }
};
test('öneriler puanı gerçekten artırır (1/3)', () => gainPart(0));
test('öneriler puanı gerçekten artırır (2/3)', () => gainPart(1));
test('öneriler puanı gerçekten artırır (3/3)', () => gainPart(2));
test('upper lower ×2 için ilk öneri sistemi korur', () => {
  const top = E.suggest(E.parse(textOf('sys-ul2')))[0]; assert.ok(top.keeps && top.to >= 88 && E.systemOf(top.program).id === 'ul2');
});

test('seçerek girilen antrenman adı metne yazılıp okununca gün ve hareket kaybolmuyor', () => {
  const items = [{ ex: 'bench', raw: '', sets: 3, reps: null, rir: null, rest: null }, { ex: 'squat', raw: '', sets: 2, reps: [5, 8], rir: null, rest: null }];
  const names = ['Göğüs 3x10', 'Salı ekibi', 'FBEOD', 'Upper: ağır', '5x5', 'Off', '', 'Push 2', 'Antrenman 1', 'Bench günü', 'Gün aşırı', 'RIR 1', '4 set', ...Object.values(D.PART_NAME)];
  for (const cycle of [7, 4]) for (const name of names) {
    const p = E.parse(E.serialize({ cycle, def: {}, sessions: [{ name, days: [0, 2], items }, { name: 'Legs', days: [1], items }] }));
    assert.deepEqual([p.cycle, p.sessions.map(s => [s.days, s.items.map(i => [i.ex, i.sets])])], [cycle, [[[0, 2], [['bench', 3], ['squat', 2]]], [[1], [['bench', 3], ['squat', 2]]]]], `${name} / ${cycle}`);
  }
});

const askedPart = gear => {
  const seen = {};
  for (const n of [1, 2, 3, 4, 5, 6, 7]) for (const time of [45, 60, 90]) {
    const days = E.DAYS_FOR[n], p = E.buildPlan({ days, gear, time }), r = E.analyze(p), tag = `${gear} ${n} gün ${time} dk`;
    assert.deepEqual([p.cycle, [...new Set(p.sessions.flatMap(s => s.days))].sort()], n === 7 ? [2, [0, 1]] : [7, days], tag); // her gün antrenman: bir gün üst, bir gün alt
    for (const s of p.sessions) assert.ok(s.items.reduce((a, i) => a + i.sets, 0) <= E.TIME_SETS[time], tag);
    for (const k of Object.keys(D.MUSCLES)) if (D.MUSCLES[k].w && k !== 'fdelt' && !(k === 'adds' && time === 45)) assert.ok(r.mus[k].freq > 0, `${tag}: ${k}`);
    if (n >= 3) { assert.ok(r.total >= (time === 45 ? (gear === 'home' ? 72 : 75) : gear === 'home' ? 84 : 87), `${tag}: ${r.total}`); assert.equal(r.keys.filter(k => r.mus[k].tired.length).length, 0, tag); }
    assert.equal(E.analyze(E.parse(E.serialize(p))).total, r.total, tag);
    seen[`${gear}${n}`] = r.total;
  }
  console.log(JSON.stringify(seen));
};
test('sorulara göre kurulan program günlere ve süreye uyuyor, her kası doğrudan çalıştırıyor (gym)', () => askedPart('gym'));
test('sorulara göre kurulan program günlere ve süreye uyuyor, her kası doğrudan çalıştırıyor (basic)', () => askedPart('basic'));
test('sorulara göre kurulan program günlere ve süreye uyuyor, her kası doğrudan çalıştırıyor (home)', () => askedPart('home'));
test('ekipmana göre ilk tercihler o yerde yapılabiliyor, öncelikli kas başa geliyor', () => {
  for (const g in E.GEAR_PICKS) for (const id of Object.values(E.GEAR_PICKS[g]).flat()) assert.ok(D.EX[id] && E.canDo(id, g), `${g}: ${id}`);
  const f = E.buildPlan({ focus: ['sdelt', 'biceps'] }).sessions[0].items; assert.equal(f[0].ex, 'mlateral');
  assert.equal(E.buildPlan({ days: [0], cycle: 2 }).cycle, 2);
});

const fillPart = k => {
  const out = {};
  for (const s of part(D.SYSTEMS, k, 2)) {
    const p = E.parse(D.systemText(s)), days = x => x.sessions.flatMap(y => y.days).sort((a, b) => a - b);
    assert.equal(p.cycle, s.cycle, s.id); assert.deepEqual(days(p), s.plan.map(x => x[0]), s.id);
    for (const gear of ['gym', 'home']) {
      const ss = D.systemSessions(s), b = E.buildPlan({ sessions: ss, cycle: s.cycle, time: 60, gear }), r = E.analyze(b);
      const same = a => a.flatMap(x => x.days.map(d => [d, x.name.replace(/ [AB]$/, '')])).sort((m, n) => m[0] - n[0]); assert.deepEqual(same(b.sessions), same(ss), s.id); // full body A / B'ye bölünebilir
      assert.ok(b.sessions.every(x => x.items.length && x.items.reduce((a, i) => a + i.sets, 0) <= 17), s.id);
      assert.equal(E.analyze(E.parse(E.serialize(b))).total, r.total, s.id);
      if (gear === 'gym') out[s.id] = [E.analyze(p).total, r.total, r.keys.filter(k => r.mus[k].tired.length).join()];
    }
  }
  console.log('sistem: [aynı set, doldurulmuş, toparlanamayan]', out);
};
test('sistemler: günler metinden aynı okunuyor, her sistem doldurulabiliyor (1/2)', () => fillPart(0));
test('sistemler: günler metinden aynı okunuyor, her sistem doldurulabiliyor (2/2)', () => fillPart(1));
test('sistemler: adlar tekrarsız, günsüz yazılan sistem adı da okunuyor', () => {
  assert.equal(new Set(D.SYSTEMS.map(s => s.id)).size, D.SYSTEMS.length);
  const days = t => E.parse(t).sessions.map(s => s.days);
  assert.deepEqual(days('ULPPL\nUpper\nbench 3x8\nLower\nsquat 3x8\nPush\nbench 3x8\nPull\nrow 3x8\nLegs\nsquat 3x8'), [[0], [1], [2], [4], [5]]);
});

test('önerilen program sistemin en iyi hâli: örnekten az set, en az onun kadar puan', () => {
  const weekly = p => p.sessions.reduce((a, s) => a + s.days.length * s.items.reduce((b, i) => b + i.sets, 0), 0) * 7 / p.cycle, log = {};
  for (const s of D.SYSTEMS) {
    const p = E.parse(D.systemText(s)), b = E.bestOfSystem(p), r = E.analyze(b);
    assert.equal(E.systemOf(p)?.id, s.id === 'bro3' ? 'bro3' : s.id); assert.equal(E.systemOf(b)?.id, s.id);
    log[s.id] = [E.analyze(p).total, r.total, Math.round(weekly(p)), Math.round(weekly(b))];
    const size = Math.max(...p.sessions.map(x => x.items.reduce((a, i) => a + i.sets, 0))); // haftada 2 full body örneği 34 set, 75 dakikaya sığmaz
    assert.ok((size > 24 || r.total >= E.analyze(p).total - 2) && r.keys.every(k => !r.mus[k].tired.length), s.id);
    assert.ok(b.sessions.every(x => x.items.every(i => i.sets <= (['calves', 'abs', 'adds', 'glutes', 'rdelt', 'fdelt'].some(k => D.EX[i.ex].mus[k] === 1) ? 4 : 3))), s.id); // tek iyi hareketi olan kasta 4
  }
  console.log('sistem: [örnek puan, en iyi puan, örnek set, en iyi set]', log);
  assert.ok(log.ppl[3] >= 70 && log.ppl[3] <= 92 && log.ul2[3] <= 84); // kaslar sınırına kadar çalışıyor: itiş ve çekiş yaklaşık 13, bacak 20 set
});

test('dengeli değiştirme hareketin çalıştırdığı kasları ayrı ayrı karşılar', () => {
  const iso = (t, ex, gear) => { const p = E.parse('Pazartesi: A\n' + t), s = p.sessions[0], x = E.isoParts(s, ex, gear); if (x) E.applyIso(s, ex, x.parts); return x && s.items.map(i => [i.ex, i.sets]); };
  assert.deepEqual(iso('squat 2x6', 'squat'), [['legext', 2], ['hipthrust', 1], ['adductor', 1]]);
  assert.deepEqual(iso('squat 2x6\nleg extension 2x6', 'squat'), [['hipthrust', 1], ['adductor', 1], ['legext', 4]]);
  assert.deepEqual(iso('bench press 3x6', 'bench'), [['pecdeck', 3], ['pushdown', 1]]);
  assert.equal(iso('leg extension 3x6', 'legext'), null);
  for (const gear of ['gym', 'basic', 'home']) for (const e of D.EXERCISES) { const s = { items: [{ ex: e.id, sets: 2 }] }, x = E.isoParts(s, e.id, gear);
    if (x) for (const q of x.parts) assert.ok(E.canDo(q.ex, gear) && D.EX[q.ex].mus[q.k] === 1, e.id); }
  assert.equal(E.systemOf(E.parse('Pazartesi: Push\nbench 3x8\nSalı: Pull\nrow 3x8')), null);
});

test('gün sürükleme: PPLPP tek hareketle PPL, dinlenme, PP olur', () => {
  const go = (days, from, to, L = 7) => { const m = E.shiftDays(days, L, from, to); return days.map(d => m[d] ?? d); };
  assert.deepEqual(go([0, 1, 2, 3, 4], 3, 4), [0, 1, 2, 4, 5]); // ikinci Push sağa, Pull da kayar
  assert.deepEqual(go([0, 2, 4], 2, 3), [0, 3, 4]);             // boş güne taşıma kimseyi oynatmaz
  assert.deepEqual(go([0, 1, 2], 0, 1, 3), [1, 0, 2]);          // boş gün yoksa yer değiştirir
  assert.deepEqual(go([0, 1, 4], 4, 1), [0, 2, 1]);             // solda yer yoksa sağa kayar
  for (let mask = 1; mask < 128; mask++) { const days = [0, 1, 2, 3, 4, 5, 6].filter(d => mask >> d & 1);
    for (const f of days) for (let x = 0; x < 7; x++) { const r = go(days, f, x); assert.equal(new Set(r).size, days.length); assert.ok(r.every(v => v >= 0 && v < 7) && r[days.indexOf(f)] === x); } }
});

const fasterPart = k => {
  const log = {};
  for (const s of part(D.SYSTEMS, k, 5)) { const p = E.parse(D.systemText(s)), best = E.bestOfSystem(p), { now, list } = E.fasterSystems(best), base = E.analyze(best);
    log[s.id] = [+now.avg.toFixed(1), ...list.map(x => x.sys.id)].join(' ');
    assert.ok(!list.some(x => x.sys.id === s.id), s.id);
    for (const x of list) { const q = E.fillSystem(x.sys, best), r = E.analyze(q); assert.equal(E.systemOf(q).id, x.sys.id); assert.ok(E.oftenOf(r).avg > now.avg && r.total >= base.total - 3, `${s.id} > ${x.sys.id}: ${base.total} > ${r.total}`); } }
  console.log(log); if ('bro' in log) assert.ok(log.bro.includes('ul2')); if ('fb3' in log) assert.equal(log.fb3, '3');
};
test('frekansı artır: yalnızca daha sık çalıştıran sistemler, en iyi hâliyle de puanı belirgin düşürmez (1/5)', () => fasterPart(0));
test('frekansı artır: yalnızca daha sık çalıştıran sistemler, en iyi hâliyle de puanı belirgin düşürmez (2/5)', () => fasterPart(1));
test('frekansı artır: yalnızca daha sık çalıştıran sistemler, en iyi hâliyle de puanı belirgin düşürmez (3/5)', () => fasterPart(2));
test('frekansı artır: yalnızca daha sık çalıştıran sistemler, en iyi hâliyle de puanı belirgin düşürmez (4/5)', () => fasterPart(3));
test('frekansı artır: yalnızca daha sık çalıştıran sistemler, en iyi hâliyle de puanı belirgin düşürmez (5/5)', () => fasterPart(4));
test('frekansı artır: haftada 2 çalışana önerilen full body 3 güne çıkarır', () => {
  assert.ok(D.SYSTEMS.some(s => s.id === 'bro') && D.SYSTEMS.some(s => s.id === 'fb3')); assert.ok(Math.abs(E.fasterSystems(E.parse(D.systemText(D.SYSTEMS.find(s => s.id === 'ul2')))).list.find(x => x.sys.id === 'fb3').avg - 3) < .01);
  assert.ok(E.suggest(E.parse(D.systemText(D.SYSTEMS[0]))).every(x => !/tüm vücut/i.test(x.title)));
});

test('kurulan programda haftada 2 ve daha sık çalışan hiçbir kas yetersiz kalmıyor, iç bacak ve ön omuz dahil', () => {
  for (const id of ['ul2', 'ppl', 'ulppl', 'pplul', 'ap2', 'tl2', 'arnold', 'fb3', 'ul3', 'fbeod', 'ulr']) { const b = E.bestOfSystem(E.parse(D.systemText(D.SYSTEMS.find(s => s.id === id)))), r = E.analyze(b);
    assert.deepEqual(r.keys.filter(k => r.mus[k].state !== 'good'), [], id); assert.ok(!E.suggest(b).some(x => /Yetersiz/.test(x.title)), id); }
  const old = E.parse('RIR 1\nDinlenme 3 dk\nPazartesi, Perşembe: Upper\npec deck fly 2x6\nincline machine press 1x6\nLat pulldown 3x6\nchest supported row 3x6\nmachine lateral raise 3x6\nreverse pec deck 3x6\npreacher curl 3x6\npushdown 3x6\nSalı, Cuma: Lower\nleg extension 2x6\nleg press 2x6\nseated leg curl 3x6\nhip thrust 3x6\nstanding calf raise 3x6\ncable crunch 3x6');
  const { program, done } = E.topUp(old), r = E.analyze(program); assert.ok(done.includes('adds')); assert.ok(r.mus.adds.state === 'good' && r.total >= E.analyze(old).total); const full = E.analyze(E.bestOfSystem(old)); assert.deepEqual(full.keys.filter(k => full.mus[k].state !== 'good'), []); // ön omuza 24 set sınırında yer kalmıyor, en iyi hâlinde setler kaydırılarak açılıyor
  console.log(E.analyze(old).total, E.suggest(old).map(x => x.title + ' ' + x.to));
});

test('toparlanamayan kas varken set azaltma önerisi puan farkı küçük diye gizlenmiyor', () => {
  const p = E.parse('RIR 1\nDinlenme 3 dk\nPazartesi, Perşembe: Upper\npec deck fly 3x6\nLat pulldown 3x6\nchest supported row 3x6\npreacher curl 5x6\nSalı, Cuma: Lower\nleg extension 3x6');
  assert.ok(E.analyze(p).mus.biceps.tired.length); assert.ok(E.suggest(p).some(x => x.title === 'Seans başına seti azalt'));
});

test('büyük kaslar sınırın çok altında kalmıyor, kanat iki row ile geçiştirilmiyor, fazla gelişmiş kas az setle korunuyor', () => {
  const eod = { days: [0], cycle: 2, time: 75 }, big = r => r.keys.filter(k => D.MUSCLES[k].w === 1 && r.mus[k].weekly < 5), has = (p, id) => p.sessions.some(s => s.items.some(i => i.ex === id));
  for (const o of [eod, { days: [0, 2, 4], time: 75 }, { days: [0, 1, 2, 3, 4, 5], time: 60 }]) { const p = E.buildPlan(o); assert.deepEqual(big(E.analyze(p)), []); assert.ok(!E.suggest(p, { time: o.time }).some(x => /5 set/.test(x.title))); }
  const own = E.buildPlan({ ...eod, own: ['sarow'] }); assert.deepEqual(E.analyze(own).mus.lats.planes.sort(), ['frontal', 'sagittal']);
  for (const o of [eod, { days: [0, 2, 4], time: 75 }, { days: [0, 1, 3, 5], time: 75 }]) { const keep = ['chest', 'uchest', 'quads'], pa = E.buildPlan(o), pb = E.buildPlan({ ...o, keep }), a = E.analyze(pa), b = E.analyze(pb, { keep });
    for (const k of keep) assert.ok(b.mus[k].held && b.mus[k].weekly >= 3, k + ' ' + b.mus[k].weekly); assert.ok(b.mus.quads.weekly < a.mus.quads.weekly);
    const own = p => p.sessions.map(s => s.items.filter(i => ['chest', 'uchest'].some(k => D.EXERCISES.find(e => e.id === i.ex).mus[k] === 1)).reduce((x, i) => x + i.sets, 0) * s.days.length), sum = p => own(p).reduce((x, y) => x + y, 0);
    assert.ok(sum(pb) <= sum(pa) && pb.sessions.every((s, i) => own(pb)[i] <= 2 * s.days.length), own(pa) + ' > ' + own(pb)); } // iki başa birer set zaten en azı
});

test('set sınırı: arada geçen güne, kasa ve kişiye göre değişir; kurulan program sınırı aşmadan ona yaklaşır', () => {
  const max = (days, ex, k, recovery = 1) => E.analyze(E.parse(`RIR 1\n${days}: A\n${ex} 1x6`), { recovery }).mus[k].max;
  const eod = t => E.analyze(E.parse('RIR 1\nDöngü: 2 gün\nGün 1: A\n' + t)).mus;
  assert.deepEqual([eod('pec deck fly 1x6').chest.max, eod('lat pulldown 1x6').lats.max, eod('leg extension 1x6').quads.max], [2, 3, 3.5]);
  assert.ok(max('Pazartesi, Perşembe', 'lat pulldown', 'lats') > max('Pazartesi, Çarşamba, Cuma', 'lat pulldown', 'lats'));
  assert.ok(max('Pazartesi, Çarşamba, Cuma', 'lat pulldown', 'lats', 1.5) < max('Pazartesi, Çarşamba, Cuma', 'lat pulldown', 'lats'));
  assert.ok(eod('lat pulldown 4x6').lats.tight && !eod('lat pulldown 3x6').lats.tight);
  const vol = n => eod(`lat pulldown ${n}x6`).lats.volScore; assert.ok(vol(1) < vol(2) && vol(2) < vol(3) && vol(3) === 1 && vol(5) < vol(3)); // az da çok da puan kaybettirir
  for (const time of [60, 75, 90]) for (const o of [{ days: [0], cycle: 2 }, { days: [0, 2, 4] }, { days: [0, 1, 3, 5] }, { days: [0, 1, 2, 3, 4, 5] }]) { const r = E.analyze(E.buildPlan({ ...o, time }));
    for (const k of r.keys) assert.ok(!r.mus[k].tight && (r.mus[k].state === 'good' || (time < 90 && D.MUSCLES[k].w < 1)), // 60-75 dakikada küçük bir kas geride kalabilir
      `${JSON.stringify(o)} ${time} ${k}: ${r.mus[k].perSession}/${r.mus[k].max}`); }
  for (const [time, lats] of [[75, 1.5], [90, 2]]) { const big = E.analyze(E.buildPlan({ days: [0], cycle: 2, time })); assert.ok(big.mus.lats.perSession >= lats && big.mus.lats.weekly >= 5 && big.mus.chest.perSession >= 1.5); } // 75 dakikaya 17 set sığıyor
});

test('row adları tutuşu söylüyor, eski adlar da okunuyor', () => {
  for (const e of D.EXERCISES) if (/ row\b/i.test(e.name) && !/dumbbell|upright|kroc/i.test(e.name)) { assert.match(e.name, /\((geniş|dar) tutuş\)/); assert.equal(e.mus[/geniş/.test(e.name) ? 'uback' : 'lats'], 1, e.name); }
  const id = t => E.parse('Pazartesi: A\n' + t + ' 3x8').sessions[0].items[0].ex;
  for (const [t, x] of [['Chest supported row', 'csrow'], ['Chest supported row dar tutuş', 'csrown'], ['close grip row', 'csrown'], ['Seated cable row', 'cablerow'], ['Seated cable row geniş tutuş', 'cablewrow'], ['T-bar row', 'tbar'], ['Barbell row', 'bbrow'], ['Single arm machine row', 'sarow'], ['row', 'cablerow']]) assert.equal(id(t), x, t);
  for (const e of D.EXERCISES) assert.equal(id(e.name), e.id, e.name);
});

test('aynı kası her gün çalıştırmak: ertesi gün uyarının bir kısmı boşa gider, toparlanmayan gün frekans kazandırmaz, ilk öneri araya gün koymak', () => {
  const body = ['pec deck fly', 'incline machine press', 'single arm machine row', 'chest supported row', 'leg extension', 'seated leg curl', 'hip thrust', 'hip adductor', 'machine lateral raise', 'reverse pec deck', 'pushdown', 'preacher curl', 'standing calf raise', 'cable crunch', 'machine shoulder press'].map(x => x + ' 1x6').join('\n');
  const p = days => E.parse(`RIR 1\nDinlenme 3 dk\nDöngü: 2 gün\n${days}: Full body\n${body}`), daily = E.analyze(p('Gün 1, Gün 2')), eod = E.analyze(p('Gün 1'));
  assert.ok(daily.total <= 82 && eod.total >= 86, daily.total + ' ' + eod.total); assert.ok(daily.mus.quads.net < 2 * eod.mus.quads.net);
  const [a] = E.suggest(p('Gün 1, Gün 2')); assert.equal(a.title, 'Araya bir gün koy'); assert.deepEqual(a.program.sessions[0].days, [0]); assert.equal(a.to, eod.total);
  assert.ok(!E.suggest(p('Gün 1')).some(x => /Araya/.test(x.title))); assert.equal(E.verdict(84), 'Optimale yakın'); assert.match(E.verdict(84, 6), /toparlanamayan/);
  const ul = E.analyze(E.buildPlan({ days: E.DAYS_FOR[7] })); assert.ok(ul.total >= 95 && ul.keys.every(k => ul.mus[k].freq === 3.5)); // her gün salona gitmek sorun değil, aynı kası çalıştırmak sorun
});

test('az set: aynı günlerde sınıra yaklaşan program belirgin yüksek alır, her şeye 1 set yazmak optimal sayılmaz', () => {
  const body = ['pec deck fly', 'frontal flap', 'kelso shrug', 'leg extension', 'seated leg curl', 'hip thrust', 'hip adductor', 'machine lateral raise', 'reverse pec deck', 'triceps pushdown', 'preacher curl', 'standing calf raise', 'cable crunch', 'cable front raise'];
  const r = n => E.analyze(E.parse('RIR 1\nDinlenme 3 dk\nDöngü: 2 gün\nGün 1: Full body\n' + body.map(x => `${x} ${n}x6`).join('\n'))), [a, b, c] = [1, 2, 3].map(r);
  assert.ok(a.total <= 90 && b.total >= a.total + 7 && c.total < b.total, [a, b, c].map(x => x.total).join()); assert.notEqual(E.verdict(a.total), 'Optimal'); assert.equal(a.mus.lats.state, 'low');
});

test('inceleme bulguları: süre sınırı, tekrar eden hareket, boş öneri, ekipman ve dar tutuş row', () => {
  const size = s => s.items.reduce((a, i) => a + i.sets, 0), ok = (p, cap, tag) => { for (const s of p.sessions) { assert.ok(size(s) <= cap, `${tag} ${size(s)} > ${cap}`); assert.equal(new Set(s.items.map(i => i.ex)).size, s.items.length, tag + ' aynı hareket iki kez'); } };
  for (const x of E.suggest(E.parse('Pazar: Üst\nBulgarian split squat 2x7\nCable fly 4x10'), { time: 60 })) ok(x.program, E.TIME_SETS[60], x.title);
  ok(E.buildPlan({ days: [2, 3, 5, 8, 9, 10], cycle: 11, time: 60, focus: ['chest'] }), E.TIME_SETS[60], 'öncelikli kas');
  const legs = E.parse('Çarşamba: Alt\nNordic curl 1x8\nTibialis raise 2x12\nHanging leg raise 5x5\nCable crunch 1x9'); for (const x of E.suggest(legs)) { ok(x.program, 99, x.title); assert.notEqual(E.serialize(x.program), E.serialize(legs), x.title); }
  const home = E.buildPlan({ gear: 'home', own: ['sarow', 'hack'] }); assert.ok(home.sessions.every(s => !('mus' in s) && s.items.every(i => E.canDo(i.ex, 'home'))));
  assert.deepEqual(['Barbell row dar tutuş', 'T-bar row dar tutuş', 'Dumbbell row dar tutuş', 'Barbell row'].map(E.matchExercise), ['bbrown', 'tbarn', 'dbrow', 'bbrow']);
});

test('ikinci inceleme: yarım set, gün altındaki ad, 0 tekrar, row adları, süre sınırı, ön omuz önceliği', () => {
  for (const t of ['Pazartesi, Perşembe: Upper\nBench press 2-3 set 8-10 tekrar\nLat pulldown 2-3 set 8-10 tekrar', 'Pazartesi: Upper\nBench press 2-3 set\nSquat 1,5x8\nLat pulldown 3x8', 'Pazartesi: A\nBench press 0.5 set\nSquat 3x8']) {
    const a = E.parse(t), b = E.parse(E.serialize(a)), sets = p => p.sessions.map(s => s.items.map(i => [i.ex, i.sets, i.reps])); assert.ok(a.sessions[0].items.some(i => i.sets % 1), t); assert.deepEqual(sets(b), sets(a)); }
  assert.deepEqual(E.parse('Pazartesi: Üst\nLateral raise 5.5kg x 12, 5.5kg x 10\nBench press 60x8 60x7').sessions[0].items.map(i => i.sets), [2, 2]);
  assert.deepEqual(E.parse('Pazartesi, Perşembe: Antrenman\nUpper\nBench press 3x8').sessions.map(s => [s.name, s.days]), [['Upper', [0, 3]]]);
  const eod = E.parse('Gün aşırı: Antrenman\nUpper\nBench press 3x8'); assert.equal(eod.cycle, 2); assert.ok(!eod.ask);
  assert.deepEqual(one('Bench press 0x0').slice(0, 3), ['bench', 3, null]);
  for (const [t, id] of [['Göğüs destekli row dar tutuş', 'csrown'], ['Cable row dar tutuş', 'cablerow'], ['Seated row geniş tutuş', 'cablewrow'], ['Wide grip barbell row', 'bbrow'], ['Wide grip t-bar row', 'tbar'], ['One arm cable row', 'sarow']]) assert.equal(E.matchExercise(t), id, t);
  const size = s => s.items.reduce((a, i) => a + i.sets, 0), full = E.parse('Pazartesi, Perşembe: Upper\nPec deck fly 1x6\nFrontal flap 1x6\nTriceps pushdown 3x6\nPreacher curl 3x6\nChest supported row 3x6\nMachine lateral raise 1x6');
  for (const x of E.suggest(full, { time: 45 })) assert.ok(x.program.sessions.every(s => size(s) <= 12), x.title);
  for (const time of [45, 60, 90]) { const m = E.analyze(E.buildPlan({ days: [0, 2, 4], time, focus: ['fdelt'] })).mus.fdelt; assert.ok(m.freq >= 2 && (time === 45 || m.state === 'good'), `ön omuz ${time} dk`); }
});

test('sonuçlar mantıklı sıralanıyor: tekrar, dinlenme, tükeniş, kapsam, hacim', () => {
  const ex = ['Pec deck fly', 'Frontal flap', 'Chest supported row', 'Leg extension', 'Seated leg curl', 'Hip thrust', 'Hip adductor', 'Machine lateral raise', 'Reverse pec deck', 'Triceps pushdown', 'Preacher curl', 'Standing calf raise', 'Cable crunch'];
  const fb = (days, sets, reps = 6, tail = 'RIR 1\nDinlenme 3 dk') => score(`${days}: Full body\n${ex.map(x => `${x} ${sets}x${reps}`).join('\n')}\n${tail}`), three = 'Pazartesi, Çarşamba, Cuma', every = 'Pazartesi, Salı, Çarşamba, Perşembe, Cuma, Cumartesi, Pazar', best = fb(three, 2);
  assert.ok(best >= 89 && fb(three, 2, 1) < 65 && fb(three, 2, 30) < best - 8 && fb(three, 2, 30) > 70, 'tek tekrar optimal olamaz, 30 tekrar yüksek kalsiyum yorgunluğuyla geride');
  assert.ok(fb(three, 2, 6, 'RIR 1\nDinlenme 30 sn') < best - 5); assert.ok(fb(three, 2, 6, 'RIR 5\nDinlenme 3 dk') < 65);
  assert.ok(best > fb(three, 3) && fb(three, 3) > fb(three, 5) && fb(three, 5) > 25 && fb(three, 5) < 55 && fb('Pazartesi', 3) < 60, 'seansta 65 set de haftada 1 antrenman da optimalden uzak'); assert.ok(fb(every, 3) < 45 && fb(every, 1) < fb('Pazartesi, Perşembe', 2), 'hiçbir kasın toparlanmadığı program sağlam programı geçemez');
  const upper = score('Pazartesi, Perşembe: Push\nBench press 4x8\nShoulder press 3x8\nLateral raise 3x12\nTriceps pushdown 3x10\nSalı, Cuma: Pull\nLat pulldown 4x8\nSeated cable row 3x8\nReverse pec deck 3x12\nPreacher curl 3x10'); assert.ok(upper < 57, 'bacaksız program ' + upper);
  for (const t of [70, 80, 93]) assert.match(E.verdict(t, 4), /^İyi, ama/); assert.equal(one('Bodyweight squat 3x30')[0], 'bwsquat');
});

test('hakem bulguları: en iyi hâli hiçbir öneriden kötü değil, günler yayılıyor, boş öneri yok, adlar doğru okunuyor', () => {
  const body = ['Pec deck fly', 'Frontal flap', 'Chest supported row', 'Leg extension', 'Seated leg curl', 'Hip thrust', 'Hip adductor', 'Machine lateral raise', 'Reverse pec deck', 'Triceps pushdown', 'Preacher curl', 'Standing calf raise', 'Cable crunch'], fb = (d, n) => `${d}: Full body\n${body.map(x => `${x} ${n}x6`).join('\n')}\nRIR 1\nDinlenme 3 dk`;
  for (const t of ['Pazartesi: A\nBench press 3x8', 'Pazartesi, Çarşamba, Cuma: Kol\nBarbell curl 3x10\nTriceps pushdown 3x10', 'Pazartesi, Perşembe: Push\nBench press 4x8\nSalı, Cuma: Pull\nLat pulldown 4x8', fb('Pazartesi', 3), fb('Pazartesi, Çarşamba, Cuma', 5), ...['ul2', 'ppl', 'bro'].map(id => textOf('sys-' + id))]) {
    const p = E.parse(t), base = E.analyze(p), all = E.suggest(p), own = all.find(x => x.keeps), same = all.filter(x => !x.keeps && !x.split && !/Araya/.test(x.title)); // aynı günlerde başka bölünme ayrı bir seçenek, kendi programının en iyi hâliyle yarışmaz
    if (own) assert.ok(same.every(x => x.to <= own.to), t.slice(0, 30) + all.map(x => x.title + x.to)); for (const x of all) { assert.ok(x.to >= base.total && x.gain >= 0); if (/azalt/.test(x.title)) assert.ok(x.gain > 0 || E.analyze(x.program).raw > base.raw + .7); }
  }
  const [first] = E.suggest(E.parse(fb('Pazartesi, Salı, Çarşamba', 2))); assert.equal(first.title, 'Araya bir gün koy'); assert.equal(first.program.sessions[0].days.length, 3); assert.ok(first.to >= 89);
  assert.ok(!E.suggest(E.parse(fb('Pazartesi, Salı, Perşembe, Cuma', 1))).some(x => /seti azalt/.test(x.title)), '1 setlik programda set azaltılamaz');
  for (const [t, id] of [['Öne çekiş', 'pulldown'], ['Yüze çekiş', 'facepull'], ['Çekiç curl', 'hammer'], ['Arka omuz açış', 'crear'], ['Ham curl', 'slcurl'], ['Bacak uzatma', 'legext'], ['Eğimli bench press', 'incbench'], ['Halter kürek', 'bbrow'], ['Biceps kıvırma', 'dbcurl'], ['Kalça itiş', 'hipthrust'], ['Yana açma', 'dblateral'], ['Inverted row', 'invrow'], ['Burpee', 'cardio']]) assert.equal(E.matchExercise(t), id, t);
});

test('gün kısaltmaları, aralıklar ve tek satırlık programlar okunuyor', () => {
  const days = h => E.parse(h + '\nSquat 3x8\nBench press 3x8').sessions.map(s => s.days.join('')).join('|');
  for (const [h, d] of [['Pt Çar Cu: FB', '024'], ['Pt, Ça, Cu', '024'], ['Pt-Ça-Cu Full body', '024'], ['Pe Pz: Üst', '36'], ['Sa: Pull', '1'], ['Her gün: FB', '0123456'], ['Hafta içi her gün', '01234'], ['Hafta sonu: FB', '56'], ['Pazartesi - Cuma arası her gün', '01234'], ['Pazar hariç her gün: FB', '012345'], ['Pazartesi-Perşembe: Üst', '03'], ['Pzt/Per: Üst', '03']]) assert.equal(days(h), d, h);
  const items = t => E.parse(t).sessions.map(s => s.items.map(i => i.ex + i.sets + (i.reps ? 'x' + i.reps[0] : '')).join());
  assert.deepEqual(items('Her gün 100 şınav'), ['pushup5x20']); assert.deepEqual(items('Pazartesi: Bench, Row, Squat\nPerşembe: Deadlift'), ['bench3,cablerow3,squat3', 'deadlift3']);
  assert.deepEqual(items('Pazartesi: Göğüs, Triceps\nBench press 3x8'), ['bench3x8']); assert.deepEqual(items('Salı: A\nSquat 12/10/8\nBench press 3 sets of 12'), ['squat3x8,bench3x12']);
  for (const [t, id] of [['Ters mekik', 'situp'], ['Karın tekerleği', 'abwheel'], ['Stiff deadlift', 'rdl'], ['Yan kaldırış', 'dblateral'], ['Bacak kıvırma', 'slcurl'], ['45 degree hyper', 'hipext']]) assert.equal(E.matchExercise(t), id, t);
});

test('üst üste gün kası yetersiz yapmaz, kısa dinlenme ilk seti cezalandırmaz, uzun antrenman kaybettirir', () => {
  const body = ['Pec deck fly', 'Frontal flap', 'Chest supported row', 'Leg extension', 'Seated leg curl', 'Hip thrust', 'Hip adductor', 'Machine lateral raise', 'Reverse pec deck', 'Triceps pushdown', 'Preacher curl', 'Standing calf raise', 'Cable crunch'], run = (d, n, rest = 180) => E.analyze(E.parse(`${d}: Full body\n${body.map(x => `${x} ${n}x6`).join('\n')}\nRIR 1\nDinlenme ${rest} sn`)), three = 'Pazartesi, Çarşamba, Cuma', every = 'Her gün';
  for (const n of [1, 3]) assert.ok(run(every, n).scored.every(k => run(every, n).mus[k].state !== 'low'), 'her gün çalışan kas az çalışıyor denmez');
  assert.ok(run(three, 5).scored.every(k => run(three, 5).mus[k].state !== 'low')); for (const k of ['chest', 'quads', 'calves']) assert.ok(run(three, 1, 30).mus[k].volScore >= run(three, 1).mus[k].volScore - 1e-9, k); // tek seti olan kas. Biceps burada row'dan da yarım set alır, o yarım set kesinti görür
  assert.ok(run(three, 1).total > run('Pazartesi, Salı, Çarşamba', 1).total); assert.ok(run(three, 2, 30).total >= run(three, 1).total - 3, '30 saniye dinlenmeyle 26 set, dinç 13 setten belirgin kötü de iyi de değil'); assert.ok(run(three, 5).total < 55 && run(three, 5).total < run(three, 2).total - 30, 'antrenman başına 65 set optimalden uzak');
});

test('frekansı artır listesi kişinin kendi sistemini ve aynı sıklıktakileri göstermez', () => {
  const p = E.parse('Pazartesi, Perşembe: Full body\nSquat 3x6\nBench press 3x6\nLat pulldown 3x8\nRomanian deadlift 2x8\nOverhead press 2x8\nBarbell curl 2x8\nTriceps pushdown 2x8'), ids = E.fasterSystems(p, {}).list.map(x => x.sys.id);
  assert.ok(ids.includes('fb3') && !ids.includes('fb2') && !ids.includes('ul2') && !ids.includes('tl2'), ids.join()); assert.equal(E.matchExercise('Triceps dips'), 'dips');
});

test('tükeniş ötesi yöntemler okunuyor ve tükenişten de yorucu sayılıyor', () => {
  for (const x of ['drop set', '+ negatif', 'zorlama tekrar', 'rest pause', 'tükeniş ötesi', '+ 2 forced reps', 'RIR -1']) { const i = E.parse('Pazartesi: A\nBench press 3x8 ' + x).sessions[0].items[0]; assert.deepEqual([i.ex, i.sets, i.reps, i.rir], ['bench', 3, [8, 8], -1], x); }
  const r = t => E.analyze(E.parse('Pazartesi, Perşembe: A\nPec deck fly 3x8\nFrontal flap 3x8\nLeg extension 3x8\n' + t)), [a, b, c] = ['RIR 1', 'RIR 0', 'tükeniş ötesi'].map(r);
  assert.ok(a.total >= b.total && b.total > c.total && c.mus.chest.max < b.mus.chest.max); const p = E.parse('Pazartesi: A\nBench press 3x8 drop set'); assert.equal(E.parse(E.serialize(p)).sessions[0].items[0].rir, -1);
});

test('önerilen program gerçekten en iyisi: hiçbir tek set oynatması onu iyileştirmiyor, her kas doğrudan çalışıyor', () => {
  for (const id of ['ppl', 'ul2', 'fb3', 'ulppl', 'tl2', 'pplr']) { const p = E.fillSystem(D.SYSTEMS.find(s => s.id === id), { sessions: [] }, {}), ab = { ab: p.sessions.some(s => / A$/.test(s.name)) }, now = E.worthOf(p, ab), size = s => s.items.reduce((a, i) => a + i.sets, 0);
    p.sessions.forEach(s => { const old = s.items, tryIt = items => { if (!items.length || items.reduce((a, i) => a + i.sets, 0) > E.TIME_SETS[75]) return; s.items = items; const v = E.worthOf(p, ab); s.items = old; assert.ok(v <= now + .35, `${id} ${s.name}: ${now} > ${v}`); };
      old.forEach((x, i) => { const less = old.map((y, j) => j === i ? { ...y, sets: y.sets - 1 } : y).filter(y => y.sets); tryIt(less); old.forEach((z, j) => { if (j !== i && z.sets < 3) tryIt(less.map(y => y.ex === z.ex ? { ...y, sets: y.sets + 1 } : y)); }); if (x.sets < 3) tryIt(old.map((y, j) => j === i ? { ...y, sets: y.sets + 1 } : y)); }); });
    const r = E.analyze(p); for (const k of r.keys) if (k !== 'fdelt') assert.ok(r.mus[k].direct, id + ' ' + k);
    const pull = p.sessions.filter(s => /Pull|Upper|Full/.test(s.name)); if (pull.length) assert.ok(pull.some(s => s.items.some(i => D.EX[i.ex].mus.lats === 1 && !/row/i.test(D.EX[i.ex].name))), id + ' yalnız row'); } // A / B'de bir gün row, öbür gün pulldown olabilir
});

test('uzun full body: sona kalan setler az sayılır, A / B kurulur, omuz presi girmez, presler triceps\'ten önce', () => {
  const size = s => s.items.reduce((a, i) => a + i.sets, 0), pos = (s, id) => s.items.findIndex(i => i.ex === id);
  for (const time of [45, 60, 75, 90]) { const p = E.buildPlan({ days: [0, 2, 4], time }), r = E.analyze(p);
    assert.ok(p.sessions.every(s => size(s) <= E.TIME_SETS[time] && E.minutesOf(s) <= time + 5), time + ' dk aşılmasın');
    assert.ok(p.sessions.every(s => !s.items.some(i => D.EX[i.ex].mus.fdelt === 1)), 'ön omuz presten payını alır'); assert.ok(r.keys.every(k => !r.mus[k].tired.length));
    if (time >= 60) assert.ok(p.sessions.every(s => ['chest', 'lats', 'quads', 'triceps', 'biceps'].every(k => s.items.some(i => D.EX[i.ex].mus[k] === 1))), 'kol ve büyük kaslar her antrenmanda'); }
  const ab = E.buildPlan({ days: [0, 2, 4], time: 75 }); assert.deepEqual(ab.sessions.map(s => s.name), ['Full body A', 'Full body B']); assert.equal(E.systemOf(ab)?.id, 'fb3');
  const front = E.buildPlan({ days: [0, 2, 4], time: 75, focus: ['fdelt'] }); for (const s of front.sessions) { const press = s.items.findIndex(i => D.EX[i.ex].mus.fdelt === 1), tri = s.items.findIndex(i => D.EX[i.ex].mus.triceps === 1); assert.ok(press >= 0 && (tri < 0 || press < tri)); }
  const shot = 'Pazartesi, Çarşamba, Cuma: Full body\n' + ['Pec deck fly 1x5-8', 'Incline machine press 1x5-8', 'Frontal flap 1x5-8', 'Machine high row 1x5-8', 'Kelso shrug 1x5-8', 'Chest supported row 1x5-8', 'Leg extension 2x5-8', 'Leg press 1x5-8', 'Seated leg curl 1x5-8', '45 hip extension 1x5-8', 'Hip thrust 1x5-8', 'Hip adductor 2x5-8', 'Machine lateral raise 2x5-8', 'Reverse pec deck 2x5-8', 'Triceps pushdown 1x5-8', 'Preacher curl 1x5-8', 'Machine shoulder press 1x5-8'].join('\n') + '\n\nRIR 1\n\nDinlenme 3 dk';
  const was = E.analyze(E.parse(shot)), best = E.suggest(E.parse(shot), { time: 75 }).find(x => x.keeps); assert.ok(was.total >= 80 && was.total <= 88, String(was.total)); assert.ok(best.to >= 93 && best.program.sessions.every(s => size(s) <= 17)); assert.match(best.why, /A ve B/);
});

test('tarayıcı dosyaları sözdizimi hatası içermiyor', () => {
  const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
  for (const f of ['en.js', 'dil.js', 'data.js', 'engine.js', 'hesap.js', 'figure.js', 'log.js', 'kayit.js', 'app.js', 'sw.js']) assert.doesNotThrow(() => new vm.Script(fs.readFileSync(path.join(__dirname, f), 'utf8')), f);
  const page = [...fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(x => x[1]); assert.ok(page.length > 5);
  assert.doesNotThrow(() => new vm.Script(page.map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n;')), 'aynı ad iki dosyada birden tanımlı'); // sayfada hepsi aynı alanı paylaşır
});

test('aynı setle daha seyrek çalışan kas daha yorgun görünmez, ağır yorgunluk "yetersiz" diye yazılmaz', () => {
  const body = 'Full body\npec deck 1x6\nfrontal flap 1x6\nchest supported row 1x6\nleg extension 1x6\nseated leg curl 1x6\npreacher curl 1x6\ntriceps pushdown 1x6\nRIR 1\nDinlenme 3 dk';
  const daily = E.analyze(E.parse('Pazartesi, Salı, Çarşamba, Perşembe, Cuma, Cumartesi, Pazar: ' + body)), four = E.analyze(E.parse('Pazartesi, Salı, Perşembe, Cuma: ' + body));
  for (const k of daily.scored) assert.ok(!four.mus[k].worn || daily.mus[k].worn, k);
  assert.ok(four.total > daily.total);
  const fs = E.analyze(E.parse('Salı, Cuma: Bacak\nfront squat 4x8'));
  assert.ok(fs.mus.adds.freq >= 2);
});

test('üst üste 3 gün her gün çalışmaktan iyi, sıklık listesi eksik kasa aldanmaz, yorgun kas varken optimal denmez', () => {
  const body = n => ['pec deck', 'frontal flap', 'chest supported row', 'leg extension', 'seated leg curl', 'hip thrust', 'hip adductor', 'machine lateral raise', 'reverse pec deck', 'triceps pushdown', 'preacher curl', 'standing calf raise', 'cable crunch'].map(x => `${x} ${n}x6`).join('\n') + '\nRIR 1\nDinlenme 3 dk';
  const run = (days, n) => E.analyze(E.parse(`${days}: Full body\n${body(n)}`));
  const row = run('Pazartesi, Salı, Çarşamba', 2), daily = run('Pazartesi, Salı, Çarşamba, Perşembe, Cuma, Cumartesi, Pazar', 1), apart = run('Pazartesi, Çarşamba, Cuma', 2);
  assert.ok(row.total > daily.total && row.total <= apart.total - 10, [row, daily, apart].map(x => x.total).join());
  const ids = E.fasterSystems(E.parse('Pazartesi, Perşembe: Full body\n' + body(2))).list.map(x => x.sys.id);
  assert.ok(!ids.includes('arnold') && ids.includes('fb3'), ids.join());
  assert.equal(E.verdict(94, 0), 'Optimal'); assert.equal(E.verdict(94, 1), 'Optimale yakın');
});

test('antrenman kaydı: hedef, ilerleme, sıradaki antrenman, rekor ve bozuk yedek', () => {
  const K = require('./log.js'), DAY = 864e5, t0 = new Date(2026, 8, 7, 18).getTime(), w = (d, ex, sets, name = 'A') => ({ id: t0 + d * DAY, end: t0 + d * DAY + 36e5, name, items: [{ ex, sets: sets.map(([w, r]) => ({ w, r })) }] });
  const up = K.goalOf([w(0, 'pecdeck', [[50, 8], [50, 8]])], 'pecdeck', [5, 8], 2); assert.ok(up.up); assert.deepEqual(up.sets[0], { w: 52.5, r: 5 });
  const stay = K.goalOf([w(0, 'pecdeck', [[50, 8], [50, 7]])], 'pecdeck', [5, 8], 3); assert.ok(!stay.up); assert.deepEqual(stay.sets[2], { w: 50, r: 7 });
  assert.equal(K.goalOf([], 'pecdeck', [5, 8], 2).last, null); assert.ok(!K.goalOf([w(0, 'pullup', [[0, 8]])], 'pullup', [5, 8], 1).up);
  const run = f => Array.from({ length: 12 }, (_, i) => w(i * 3, 'pecdeck', [f(i)]));
  assert.equal(K.progressOf(run(i => [50 + i, 8]), 'pecdeck').status, 'up'); assert.equal(K.progressOf(run(() => [50, 8]), 'pecdeck').status, 'stall'); assert.equal(K.progressOf(run(i => [60 - i * 2, 8]), 'pecdeck').status, 'down');
  assert.equal(K.progressOf(run(i => [50, 8]).slice(0, 4), 'pecdeck').status, 'new'); assert.ok(K.progressOf([w(0, 'pullup', [[0, 10]]), w(3, 'pullup', [[10, 8]])], 'pullup').gain > 0, 'ek ağırlık ilerleme sayılır');
  const p = E.parse('Pazartesi, Çarşamba, Cuma: Full body\nPec deck fly 2x5-8\nLeg extension 2x5-8'); assert.deepEqual(K.stuckMuscles(run(() => [50, 8]), p).map(x => x.k), ['chest']); assert.deepEqual(K.stuckMuscles(run(i => [50 + i, 8]), p), []);
  const n = (list, day) => K.nextUp(list, p, t0 + day * DAY); assert.ok(n([], 0).today); assert.deepEqual([n([], 1).d, n([], 1).today], [2, false]); assert.equal(n([w(0, 'pecdeck', [[50, 8]])], 0).d, 2); assert.equal(n([], 5).d, 0);
  assert.equal(n([w(3, 'pecdeck', [[50, 8]], p.sessions[0].name)], 3).d, 4, 'kaçan çarşamba perşembe yapıldı, sırada cuma');
  const ab = E.parse('Pazartesi, Cuma: Full body A\nbench 2x8\nÇarşamba: Full body B\nsquat 2x8'), a = ab.sessions[0].name; assert.equal(K.nextUp([w(3, 'bench', [[50, 8]], a)], ab, t0 + 3 * DAY).d, 0, 'cumanınki perşembe yapıldı, sırada pazartesi');
  assert.equal(K.nextUp([w(0, 'bench', [[50, 8]], a)], ab, t0 + 4 * DAY).d, 4);
  const ring = E.parse('Döngü: 3 gün\nGün 1: Upper\nbench 2x8\nGün 2: Lower\nsquat 2x8'); assert.equal(K.nextUp([w(0, 'bench', [[60, 8]], ring.sessions[0].name)], ring).i, 1); assert.equal(K.nextUp([w(0, 'squat', [[60, 8]], ring.sessions[1].name)], ring).i, 0);
  const same = E.parse('Döngü: 4 gün\nGün 1:\nbench 2x8\nGün 2:\nsquat 2x8\nGün 3:\nbarbell row 2x8'), done = day => ({ ...w(0, 'bench', [[60, 8]], 'x'), key: same.sessions[day].name, day });
  assert.deepEqual([0, 1, 2].map(d => K.nextUp([done(d)], same).i), [1, 2, 0], 'adsız döngü günleri sırayla gelir'); assert.deepEqual(K.cleanLog([done(1)])[0], done(1));
  const help = r => K.goalOf([w(0, 'apullup', [[30, r], [30, r]])], 'apullup', [5, 8], 2); assert.equal(help(8).sets[0].w, 27.5, 'destek azalır'); assert.ok(!help(6).up);
  const less = [w(0, 'apullup', [[30, 8]]), w(2, 'apullup', [[20, 8]])]; assert.deepEqual(K.summaryOf(less, less[1]).records, ['apullup']);
  const two = [w(0, 'pecdeck', [[50, 8]]), w(2, 'pecdeck', [[50, 9], [50, 7]])]; assert.deepEqual(K.summaryOf(two, two[1]), { sets: 2, minutes: 60, records: ['pecdeck'] }); assert.deepEqual(K.summaryOf(two, two[0]).records, []);
  assert.deepEqual(K.cleanLog([null, 5, { id: 'x' }, { id: 1, items: [{ ex: 'yok', sets: [{ w: 1, r: 1 }] }] }, { id: 2, items: [{ ex: 'bench', sets: [{ w: '50', r: 5 }, { w: 50, r: 5, kod: '<b>' }, { w: -1, r: 5 }] }] }, { id: 2, items: [] }]), [{ id: 2, end: 2, name: 'Antrenman', items: [{ ex: 'bench', sets: [{ w: 50, r: 5 }] }] }]); assert.deepEqual(K.cleanLog('x'), []);
  assert.deepEqual(['82,5', '82.5', ' 80 ', '', 'abc', '-5', null].map(K.readNum), [82.5, 82.5, 80, null, null, null, null]);
});

test('öneri bir hareketi 3 setin üstüne yığmaz, benzer adlı hareketler karışmaz', () => {
  const p = E.parse('Pazartesi: Göğüs triceps\nBench press 4x12\nIncline dumbbell press 4x12\nPec deck 3x15\nTriceps pushdown 4x12\nÇarşamba: Sırt biceps\nLat pulldown 4x12\nSeated row 4x12\nBarbell curl 4x12\nCuma: Bacak omuz\nLeg press 4x12\nLeg curl 3x15\nShoulder press 4x12\nLateral raise 4x15'), f = { reps: [8, 12], rir: 1, rest: 120, recovery: 1, focus: [], keep: [], gear: 'gym', time: 75 };
  const best = E.suggest(p, f)[0], r = E.analyze(best.program, f); assert.ok(best.to >= 56, best.to); for (const k of r.keys) assert.ok(r.mus[k].perSession <= 6, k);
  for (const [t, id] of [['Bulgar squat', 'bss'], ['Yüzüstü leg curl', 'llcurl'], ['Bacak itme', 'legpress'], ['Assisted pull up', 'apullup'], ['Pek dek', 'pecdeck'], ['Şnav', 'pushup']]) assert.equal(E.matchExercise(t), id, t);
});

test('İngilizce: her metnin çevirisi var, program İngilizce yazılıp aynen geri okunuyor', () => {
  const run = require('child_process').spawnSync(process.execPath, ['-e', `
    const D = require('./data.js'), E = require('./engine.js'), K = require('./log.js'), { $t: T } = require('./dil.js'), TR = /[çğıöşüÇĞİÖŞÜ]/, bad = [];
    const bare = p => JSON.stringify([p.cycle, p.def, p.sessions.map(s => [s.days, s.items.map(i => [i.ex, i.sets, i.reps, i.rir, i.rest])])]);
    const same = (n, t) => { const p = E.parse(t), s = E.serialize(p), q = E.parse(s); if (bare(p) !== bare(q) || E.systemOf(p)?.id !== E.systemOf(q)?.id) bad.push('okunmadı: ' + n); if (TR.test(s)) bad.push('Türkçe kaldı: ' + n); };
    for (const s of D.SYSTEMS) same(s.id, D.systemText(s)); for (const p of D.PRESETS) same(p.id, E.toLang(p.text));
    for (const e of D.EXERCISES) for (const n of [e.name, e.tr]) if (E.matchExercise(n) !== e.id) bad.push('ad: ' + n);
    same('ayar', 'Monday, Friday: Chest and back\\nBench press 3x5-8 RIR 2 rest 3 min\\nWednesday: Leg day\\nSquat 3x5 rest 90 sec\\nReps 5-8\\nRIR 1\\nRest 2 min'); same('döngü', E.toLang('Döngü: 4 gün\\nGün 1: Göğüs ve sırt A\\nbench 2x8 tükeniş ötesi\\nGün 3: Antrenman\\nsquat 2x8'));
    const fb = { reps: [8, 12], rir: 1, rest: 120, recovery: 1, focus: [], keep: [], gear: 'gym', time: 75 };
    for (const p of D.PRESETS) { const q = E.parse(p.text); for (const s of E.suggest(q, fb)) if (TR.test(s.title + s.why)) bad.push(s.title); for (const k of ['chest', 'lats', 'quads']) for (const t of E.focusCheck(q, fb, k)) if (TR.test(t.text + t.btn)) bad.push(t.text); }
    const up = K.goalOf([{ id: 1, items: [{ ex: 'bench', sets: [{ w: 135 / 2.20462, r: 8 }, { w: 135 / 2.20462, r: 8 }] }] }], 'bench', [5, 8], 2, undefined, true); if (Math.abs(up.sets[0].w * 2.20462 - 140) > .01) bad.push('lb adımı');
    console.log(JSON.stringify([...bad, ...T.miss]));`], { cwd: __dirname, env: { ...process.env, OPT_LANG: 'en' }, encoding: 'utf8' });
  assert.equal(run.stderr, ''); assert.deepEqual(JSON.parse(run.stdout), []);
  /* arayüz: $t etiketli her metin sözlükte olmalı, etiketsiz Türkçe metin kalmamalı */
  const { EN } = require('./en.js'), { $t } = require('./dil.js'), fs = require('fs'), seen = $t.phrase.seen = new Set();
  for (const f of ['app.js', 'kayit.js', 'engine.js']) for (const [, s] of fs.readFileSync(`${__dirname}/${f}`, 'utf8').matchAll(/\$t`((?:[^`\\$]|\\.|\$(?!\{))*)`/g)) $t([s.replace(/\\(.)/g, '$1')]);
  $t([fs.readFileSync(`${__dirname}/index.html`, 'utf8').replace(/<script[\s\S]*?<\/script>|<svg[\s\S]*?<\/svg>/g, '')]); $t.phrase.seen = null;
  assert.ok(seen.size > 250, seen.size); assert.deepEqual([...seen].filter(k => !(k in EN)), []);
  for (const [k, v] of Object.entries(EN)) assert.deepEqual([...new Set(v.match(/\{\d+/g))].sort(), [...new Set(k.match(/\{\d+/g))].sort(), k);
  for (const f of ['app.js', 'kayit.js']) for (const m of fs.readFileSync(`${__dirname}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').matchAll(/(.{2})'([^'\n]*[çğıöşüÇĞİÖŞÜ][^'\n]*)'/g)) assert.ok(/["\w>]$/.test(m[1]) || /[`<$]/.test(m[2]), `${f}: etiketsiz metin ${m[2].slice(0, 60)}`);
});

test('ölçülen bulgular: leg extension ve leg curl kendi bölümünü çalıştırır, kasların çoğu haftada 1 kezse aynı günlerde daha iyi bölünme önerilir, evdekine makine önerilmez', () => {
  const fb = (q, h) => `Pazartesi, Çarşamba, Cuma: Full body\nIncline machine press 1x5-8\nMachine pulldown 1x5-8\nChest supported row 1x5-8\nMachine lateral raise 1x5-8\nReverse pec deck 1x5-8\nTriceps pushdown 1x5-8\nDirsek destekli curl 1x5-8\n${q}\n${h}\nHip thrust 1x5-8\nHip adductor 1x5-8\nStanding calf raise 1x5-8\nCable crunch 1x5-8\nRIR 1\nDinlenme 3 dk`, rf = 'Romanian deadlift 1x5-8\nSeated leg curl 1x5-8';
  assert.ok(score(fb('Leg press 2x5-8', rf)) < score(fb('Leg extension 1x5-8\nLeg press 1x5-8', rf)), 'yalnızca press, extension eklenmiş hâlinden düşük');
  assert.ok(score(fb('Leg extension 1x5-8\nLeg press 1x5-8', 'Romanian deadlift 2x5-8')) < score(fb('Leg extension 1x5-8\nLeg press 1x5-8', rf)), 'yalnızca kalça hareketi, leg curl eklenmiş hâlinden düşük');
  const bro = E.parse('Pazartesi: Göğüs triceps\nBench press 4x8\nPec deck fly 3x12\nTriceps pushdown 3x12\nÇarşamba: Sırt biceps\nLat pulldown 4x10\nBarbell row 4x8\nBarbell curl 3x10\nCuma: Bacak omuz\nSquat 4x8\nLeg curl 3x12\nLateral raise 3x15'), [top] = E.suggest(bro, { gear: 'gym', time: 75 });
  assert.ok(top.split && top.to >= 90 && [0, 2, 4].every(d => top.program.sessions.some(s => s.days.includes(d))), top.title + top.to);
  const home = E.parse('Pazartesi, Perşembe: Full body\nDumbbell bench press 3x10\nOne arm dumbbell row 3x10\nGoblet squat 3x12\nDumbbell curl 3x12\nPush up 3x20');
  for (const x of E.suggest(home, { gear: 'home' })) for (const s of x.program.sessions) for (const i of s.items) assert.ok(!D.EX[i.ex] || E.canDo(i.ex, 'home'), `${x.title}: ${i.ex}`);
});

test('row arka omza set yazar ama arka omuz hareketi sayılmaz: sırt gününde kalır, omuz gününe girmez', () => {
  const back = { name: 'Sırt', mus: ['lats', 'uback'] }, rows = D.EXERCISES.filter(e => / row\b/i.test(e.name) && e.mus.rdelt);
  for (const e of rows) assert.ok(e.mus.rdelt === 1 && !D.aimsAt(e, 'rdelt') && (D.aimsAt(e, 'lats') || D.aimsAt(e, 'uback')), e.id);
  for (const gear of ['gym', 'basic', 'home']) for (const k of ['lats', 'uback']) assert.ok(E.choices(back, k, { gear }).some(id => /row/i.test(D.EX[id].name)), gear + ' ' + k);
  assert.ok(!E.choices({ name: 'Omuz', mus: ['sdelt', 'rdelt'] }, 'rdelt').some(id => /row/i.test(D.EX[id].name)));
  for (const id of ['arnold', 'bro3', 'bro']) for (const s of E.bestOfSystem(E.parse(D.systemText(D.SYSTEMS.find(x => x.id === id)))).sessions) if (/omuz/i.test(s.name)) assert.ok(!s.items.some(i => /row/i.test(D.EX[i.ex].name)), id + ' ' + s.name);
  const own = E.buildPlan({ days: [0, 2, 4], time: 75, focus: ['rdelt'], own: ['cablerow', 'sarow'] }); assert.ok(own.sessions.every(s => s.items.some(i => D.aimsAt(D.EX[i.ex], 'rdelt'))), 'öncelikli arka omuz kendi hareketini alır');
  const c = E.focusCheck(E.parse('Pazartesi, Çarşamba, Cuma: A\nmachine high row 2x6'), { focus: ['rdelt'] }, 'rdelt'); assert.equal(c.length, 1); assert.ok(!c[0].ok && c[0].btn);
});

test('dengeli değiştirmede kendi hareketi olan kasın yarım seti tam sete yuvarlanmaz', () => {
  const parts = t => E.isoParts(E.parse('Pazartesi: A\n' + t).sessions[0], 'legpress')?.parts.map(x => [x.ex, x.sets]);
  assert.deepEqual(parts('leg press 1x6'), [['legext', 1], ['hipthrust', 1], ['adductor', 1]]);
  assert.deepEqual(parts('leg press 1x6\nhip thrust 2x6'), [['legext', 1], ['adductor', 1]]);
  assert.deepEqual(parts('leg press 2x6\nhip thrust 2x6'), [['legext', 2], ['hipthrust', 1], ['adductor', 1]]);
});

test('leg press bölününce iç bacağın yarım seti kaybolmaz, ayak yukarıda leg press kalça hareketidir (v5.23)', () => {
  const iso = (t, ex = 'legpress') => { const s = E.parse('Pazartesi: A\n' + t).sessions[0], x = E.isoParts(s, ex), n = () => s.items.reduce((a, i) => a + i.sets * (D.EX[i.ex].mus.adds || 0), 0), was = n(); E.applyIso(s, ex, x.parts); return { x, items: s.items.map(i => [i.ex, i.sets]), was, now: n() }; };
  const a = iso('leg press 1x6\nhip adductor 1x6'); assert.deepEqual(a.items, [['legext', 1], ['hipthrust', 1], ['adductor', 2]]); assert.ok(!a.x.lost.includes('adds'));
  assert.deepEqual(iso('leg press 1x6\nhip thrust 1x6\nhip adductor 1x6').items, [['legext', 1], ['hipthrust', 1], ['adductor', 2]]);
  for (const e of D.EXERCISES.filter(e => e.mus.adds && e.mus.adds < 1)) for (const n of [1, 2, 3]) for (const had of [0, 1, 2]) { const s = { items: [{ ex: e.id, sets: n }, ...(had ? [{ ex: 'adductor', sets: had }] : [])] }, x = E.isoParts(s, e.id); if (!x) continue;
    const sum = () => s.items.reduce((q, i) => q + i.sets * (D.EX[i.ex].mus.adds || 0), 0), was = sum(); E.applyIso(s, e.id, x.parts); assert.ok(sum() >= was - .5 && (n > 1 || sum() >= was), `${e.id} ${n}+${had}: ${was} > ${sum()}`); }
  for (const [t, id] of [['High foot leg press', 'hlegpress'], ['Leg press ayak yukarıda', 'hlegpress'], ['Leg press (ayak yukarıda)', 'hlegpress'], ['Leg press ayak aşağıda', 'legpress'], ['Leg press', 'legpress'], ['45 leg press', 'legpress']]) assert.equal(E.matchExercise(t), id, t);
  assert.deepEqual(D.EX.hlegpress.mus, { glutes: 1, quads: .5, adds: .5 }); assert.ok(D.EX.hlegpress.wide && D.EX.hlegpress.big && !E.canDo('hlegpress', 'home') && !E.canDo('hlegpress', 'basic'));
});

test('kas haritası: erkek ve kadın çizimlerinde aynı kaslar boyanır (v5.24)', () => {
  const src = require('fs').readFileSync(__dirname + '/figure.js', 'utf8'), DRAWN = new Function(src.slice(src.indexOf('const DRAWN'), src.indexOf('const figure =')) + 'return DRAWN')(), ks = n => Object.keys(DRAWN[n]).sort();
  for (const side of ['on', 'arka']) assert.deepEqual(ks('kadin-' + side), ks('erkek-' + side), side);
  for (const n in DRAWN) for (const k in DRAWN[n]) assert.ok(/^M[\d.,MLQZ -]+Z$/.test(DRAWN[n][k]), n + ' ' + k);
});

test('dil menüsünde her dilin bayrağı var', () => {
  const src = require('fs').readFileSync(__dirname + '/app.js', 'utf8'), flags = /const FLAGS = \{([\s\S]*?)\n\};/.exec(src)[1];
  assert.deepEqual([...flags.matchAll(/^\s+(\w+): '<path/gm)].map(m => m[1]).sort(), Object.keys(require('./dil.js').LANGS).sort());
});

test('sagittal kanat hareketleri arka omza pay yazar, sagittal flap arka omuz hareketi sayılmaz', () => {
  const share = id => D.EX[id].mus.rdelt || 0;
  assert.deepEqual(['flaps', 'cgpulldown', 'sapulldown', 'chinup', 'pullover', 'spullover', 'pulldown', 'mpulldown', 'flapf'].map(share), [1, .5, .5, .5, .5, .5, 0, 0, 0]);
  assert.ok(D.aimsAt(D.EX.flaps, 'lats') && !D.aimsAt(D.EX.flaps, 'rdelt'));
  for (const gear of ['gym', 'basic', 'home']) assert.ok(!E.choices({ name: 'Omuz', mus: ['sdelt', 'rdelt'] }, 'rdelt', { gear }).includes('flaps'), gear);
  assert.ok(E.choices({ name: 'Sırt', mus: ['lats', 'uback'] }, 'lats').includes('csrown'), 'arka omuz payı dar tutuş row\'u sırt gününden düşürmez');
  const r = E.analyze(E.parse('Pazartesi: A\nsagittal flap 2x6\nsingle arm pulldown 2x6')); assert.equal(r.mus.rdelt.weekly, 3);
  for (const e of D.EXERCISES) if (e.mus.lats === 1) assert.ok(D.LAT_PLANE[e.id], e.id + ' düzlemsiz');
});

test('evde bar ve istasyon isteyen hareketler önerilmez, ama yazılınca aynen puanlanır', () => {
  assert.deepEqual([...E.BAR].sort(), ['abwheel', 'ballcrunch', 'chinup', 'deccrunch', 'dips', 'hobraise', 'invrow', 'legraise', 'lsit', 'nordic', 'npullup', 'ohext', 'pullup']);
  for (const id of E.BAR) { assert.ok(!E.canDo(id, 'home') && E.canDo(id, 'basic') && E.canDo(id, 'gym'), id); for (const k in E.GEAR_PICKS.home) assert.ok(!E.GEAR_PICKS.home[k].includes(id)); }
  const none = (p, t) => { for (const s of p.sessions) for (const i of s.items) assert.ok(!E.BAR.includes(i.ex), `${t}: ${i.ex}`); };
  for (const days of [[0, 3], [0, 2, 4], [0, 1, 3, 5]]) none(E.buildPlan({ gear: 'home', days, own: E.BAR }), days.length + ' gün');
  const text = 'Pazartesi, Perşembe: Full body\nDumbbell bench press 3x10\nGoblet squat 3x12\nDumbbell curl 3x12';
  for (const x of E.suggest(E.parse(text), { gear: 'home' })) none(x.program, x.title);
  const own = E.parse(text + '\nPull up 3x8\nDips 3x8\nInverted row 3x8\nNordic curl 3x6'), a = E.analyze(own, { gear: 'home' }), b = E.analyze(own);
  assert.equal(a.total, b.total); assert.ok(a.mus.lats.freq === 2 && a.mus.lats.planes.join() === 'frontal' && a.mus.hams.freq === 2 && a.mus.uback.freq === 2);
  assert.deepEqual(E.parse(E.serialize(own)).sessions[0].items.map(i => i.ex), own.sessions[0].items.map(i => i.ex));
});

test('row bölünürken arka omuz seti şişmez: kalan hareketler yetiyorsa eklenmez, yetmiyorsa eksiği eklenir', () => {
  const rear = (t, ex) => { const p = E.parse('Pazartesi: A\n' + t), x = E.isoParts(p.sessions[0], ex); return [x.parts.filter(q => q.k === 'rdelt').map(q => [q.ex, q.sets, q.add]), x.lost.includes('rdelt')]; };
  assert.deepEqual(rear('chest supported row 2x6', 'csrow'), [[['revpec', 2, false]], false]);
  for (const ex of ['csrow', 'highrow']) { const name = D.EX[ex].name, less = true;
    assert.deepEqual(rear(`${name} 2x6\nreverse pec deck 2x6`, ex), [[], less], ex + ' kendi hareketi var');
    assert.deepEqual(rear(`${name} 2x6\nseated cable row 2x6`, ex), [[], less], ex + ' başka row var');
    assert.deepEqual(rear(`${name} 2x6\nsagittal flap 2x6`, ex), [[], ex === 'csrow'], ex + ' sagittal flap var'); }
  assert.deepEqual(rear('chest supported row 3x6\nreverse pec deck 2x6', 'csrow'), [[['revpec', 1, true]], false]);
  assert.deepEqual(rear('chest supported row 3x6\nseated pullover 2x6', 'csrow'), [[['revpec', 2, false]], false]);
  assert.deepEqual(rear('face pull 2x6\nseated cable row 2x6\nkelso shrug 2x6', 'cablerow')[0], []);
  for (const e of D.EXERCISES.filter(e => e.mus.rdelt && !D.aimsAt(e, 'rdelt'))) for (const n of [1, 2, 3]) for (const had of [0, 1, 2, 3]) { // bölündükten sonra arka omuz ne artar ne row'un verdiğinin altına iner
    const s = { items: [{ ex: e.id, sets: n }, ...(had ? [{ ex: 'revpec', sets: had }] : [])] }, sum = () => s.items.reduce((a, i) => a + i.sets * (D.EX[i.ex].mus.rdelt || 0), 0), give = n * e.mus.rdelt, before = sum(), x = E.isoParts(s, e.id); if (!x) continue;
    E.applyIso(s, e.id, x.parts); const flap = s.items.some(i => i.ex === 'flaps'); if (flap) assert.ok(!x.parts.some(q => q.k === 'rdelt'), e.id + ' hem sagittal flap hem arka omuz hareketi'); else assert.ok(sum() <= Math.ceil(before), `${e.id} ${n}+${had}`); assert.ok(sum() >= Math.min(give, before) - .5, `${e.id} ${n}+${had}: ${before} > ${sum()}`); }
});

test('kanadın iki düzlemi: yalnızca gösterim, eksik düzlem sarı, kaybolan düzlem bulunuyor', () => {
  const body = t => E.parse('RIR 1\nDinlenme 3 dk\nPazartesi, Çarşamba, Cuma: A\n' + t), lat = t => E.analyze(body(t)).mus.lats;
  const both = lat('frontal flap 1x6\nclose grip lat pulldown 1x6\nchest supported row 2x6'), up = lat('seated cable row 2x6'), low = lat('lat pulldown 2x6'), wide = lat('chest supported row 2x6'), none = lat('bench press 2x6');
  assert.deepEqual(E.latSets(both), { frontal: 3, sagittal: 3, rest: 3 }); assert.equal(Object.values(E.latSets(both)).reduce((a, b) => a + b), both.weekly);
  assert.deepEqual([both, up, low, wide, none].map(E.latMissing), [null, 'frontal', 'sagittal', null, null]);
  assert.deepEqual(['frontal', 'sagittal'].map(x => E.partState(both, x)), [both.state, both.state]);
  const good = { ...up, state: 'good' }; assert.deepEqual(['frontal', 'sagittal', undefined].map(x => E.partState(good, x)), ['low', 'good', 'good']);
  assert.deepEqual(['frontal', 'sagittal'].map(x => E.partState({ ...low, state: 'over' }, x)), ['over', 'low']); assert.deepEqual(['frontal', 'sagittal'].map(x => E.partState(none, x)), ['none', 'none']);
  const lost = (a, b) => E.planesLost(body(a), body(b));
  assert.deepEqual(lost('lat pulldown 2x6', 'seated cable row 2x6'), ['frontal']); assert.deepEqual(lost('seated cable row 2x6', 'frontal flap 2x6'), ['sagittal']);
  assert.deepEqual(lost('lat pulldown 2x6', 'frontal flap 2x6'), []); assert.deepEqual(lost('lat pulldown 2x6\nfrontal flap 1x6', 'seated cable row 2x6\nfrontal flap 1x6'), []);
  const two = day => E.parse(`Pazartesi: A\nlat pulldown 2x6\n${day}: B\nfrontal flap 2x6`), q = two('Perşembe'); q.sessions[0].items[0].ex = 'cablerow'; assert.deepEqual(E.planesLost(two('Perşembe'), q), [], 'düzlem başka günde duruyor');
  assert.deepEqual(Object.keys(D.MUSCLES).filter(k => /lat/.test(k)), ['lats'], 'kanat tek kas');
  const fig = new Function(require('fs').readFileSync(`${__dirname}/figure.js`, 'utf8') + '; return { DRAWN, figure };')();
  for (const who of ['erkek', 'kadin']) {
    const front = fig.figure(`${who}-on`, 'x'), back = fig.figure(`${who}-arka`, 'x'), keys = s => [...s.matchAll(/data-m="([^"]+)"/g)].map(x => x[1]);
    for (const x of ['frontal', 'sagittal']) assert.equal(back.split(`data-m="lats" data-plane="${x}"`).length - 1, 1, who + ' ' + x); assert.equal(keys(back).filter(k => k === 'lats').length, 2, who);
    assert.deepEqual([...new Set([...keys(front), ...keys(back)])].sort(), Object.keys(D.MUSCLES).sort(), who + ': her kas çizimde var');
    for (const [svg, n] of [[front, 'on'], [back, 'arka']]) { const img = [...svg.matchAll(/<image href="([^"]+)"/g)].map(x => x[1]); assert.deepEqual(img, [`vucut/${who}-${n}.webp`]); assert.ok(require('fs').existsSync(`${__dirname}/${img[0]}`), img[0]);
      assert.ok(svg.indexOf('class="ring"') > svg.indexOf('<image'), 'seçim çizgisi resmin üstünde'); assert.ok(!/ d="(undefined)?"/.test(svg)); }
  }
});

test('dengeli değiştirme ana kası ve kanadın düzlemini kaybettirmez', () => {
  for (const gear of ['gym', 'basic', 'home']) for (const e of D.EXERCISES) for (const more of [[], [{ ex: 'flapf', sets: 1 }], [{ ex: 'flaps', sets: 1 }]]) { if (more.some(i => i.ex === e.id)) continue; const s = { items: [{ ex: e.id, sets: 2 }, ...more] }, x = E.isoParts(s, e.id, gear); if (!x) continue; const tag = gear + ' ' + e.id;
    for (const k in e.mus) if (D.MUSCLES[k].w && D.aimsAt(e, k)) assert.ok(x.parts.some(q => q.k === k && D.aimsAt(D.EX[q.ex], k)), tag + ' ' + k);
    const p = { sessions: [{ days: [0], items: [{ ex: e.id, sets: 2 }, ...more] }] }, q = { sessions: [{ days: [0], items: s.items }] }; E.applyIso(s, e.id, x.parts); assert.deepEqual(E.planesLost(p, q), [], tag); }
  const iso = (ex, gear) => E.isoParts({ items: [{ ex, sets: 2 }] }, ex, gear);
  for (const [ex, gear] of [['dbrow', 'home'], ['csrown', 'home'], ['rdl', 'home'], ['pulldown', 'basic'], ['flaps', 'gym'], ['spullover', 'gym']]) assert.equal(iso(ex, gear), null, gear + ' ' + ex);
  for (const sets of [1, 2, 3]) for (const more of [[], [{ ex: 'flapf', sets: 1 }], [{ ex: 'revpec', sets: 2 }], [{ ex: 'cablerow', sets: 2 }]]) assert.equal(E.isoParts({ items: [{ ex: 'flaps', sets }, ...more] }, 'flaps', 'gym'), null, 'sagittal flap bölünmez');
  assert.deepEqual(iso('highrow', 'gym').parts.map(x => [x.ex, x.sets]), [['spullover', 2], ['revpec', 1], ['escurl', 1]]); assert.equal(iso('pulldown', 'gym'), null, 'önerilecek frontal izole yok');
  assert.equal(E.isoParts({ items: [{ ex: 'mpulldown', sets: 2 }, { ex: 'flapf', sets: 1 }] }, 'mpulldown', 'gym').parts[0].ex, 'flapf', 'kişi zaten yapıyorsa set ona eklenir');
  for (const ex of ['cablerow', 'chinup']) assert.equal(iso(ex, 'basic').parts[0].ex, 'spullover', 'kabloda oturarak pullover yapılabilir');
});

test('kanadın kendi hareketi yoksa harita iki düzlemi de çalışıyor göstermez, düzlem önerisi eldeki alete göre', () => {
  const wide = E.analyze(E.parse('RIR 1\nDinlenme 3 dk\nPazartesi, Çarşamba, Cuma: A\nChest supported row 4x6')).mus.lats; assert.ok(wide.state === 'good' && E.latAided(wide));
  assert.deepEqual(['frontal', 'sagittal', undefined].map(x => E.partState(wide, x)), ['low', 'low', 'good']); assert.equal(E.partState({ ...wide, state: 'over' }, 'frontal'), 'over', 'sınırını aşan kas kırmızı kalır');
  assert.ok(!/pulldown|flap/.test(E.planeTip('frontal', 'home')) && ['basic', 'gym'].every(g => /geniş tutuş pulldown/.test(E.planeTip('frontal', g)) && !/flap/.test(E.planeTip('frontal', g) + E.planeTip('sagittal', g))) && /dambıl/.test(E.planeTip('sagittal', 'home')));
  const c = E.focusCheck(E.parse('Pazartesi, Perşembe: A\nDumbbell row 2x6'), { gear: 'home', focus: ['lats'] }, 'lats'); assert.ok(c.some(x => /frontal/.test(x.text)) && !c.some(x => /pulldown|flap/.test(x.text)), 'evde pulldown önerilmez');
  for (const gear of ['gym', 'basic', 'home']) for (const k in E.GEAR_PICKS[gear]) for (const id of E.GEAR_PICKS[gear][k]) { const name = D.EX[id].name, t = E.focusCheck(E.parse(`Pazartesi, Perşembe: A\n${name} 2x6`), { gear, focus: [k] }, k); assert.ok(!t.some(x => x.btn && x.btn.startsWith(name)), `${gear} ${k}: ${name} yanına kendisi önerildi`); }
  const both = E.analyze(E.buildPlan({ days: [0, 1, 3, 5], time: 75, quick: true })); assert.equal(both.mus.lats.planes.length, 2, 'hızlı öneride de iki düzlem');
});

test('yeni kaslar yalnızca gösterilir: puanı, seti ve seans uzunluğunu değiştirmez', () => {
  const side = Object.keys(D.MUSCLES).filter(k => D.MUSCLES[k].side); assert.deepEqual(side, ['obliques', 'cuff', 'neck', 'hipflex']);
  for (const k of side) { assert.equal(D.MUSCLES[k].w, 0); assert.ok(D.EXERCISES.filter(e => e.side?.[k] === 1).length >= 4, k); }
  for (const e of D.EXERCISES) assert.ok(Object.keys(e.mus).every(k => !D.MUSCLES[k].side) && Object.keys(e.side || {}).every(k => D.MUSCLES[k].side), e.id);
  const base = E.parse(D.PRESETS[0].text), more = JSON.parse(JSON.stringify(base)); for (const ex of ['erot', 'cerot', 'neck', 'neckext', 'chipflex']) more.sessions[0].items.push({ ex, raw: '', sets: 4, reps: null, rir: null, rest: null });
  const a = E.analyze(base), b = E.analyze(more); assert.deepEqual([b.raw, b.sets, b.longest], [a.raw, a.sets, a.longest]); for (const k of side) assert.ok(!(k in a.mus));
  const m = E.sideMuscles(E.parse('Pazartesi, Perşembe: A\nCable external rotation 3x12\nChest supported row 2x8\nRussian twist 2x12'), {}); assert.deepEqual([m.cuff.freq, m.cuff.weekly, m.obliques.weekly, m.neck.weekly], [2, 8, 4, 0]);
  const fig = require('fs').readFileSync(`${__dirname}/figure.js`, 'utf8'); for (const k of ['obliques', 'cuff', 'neck', 'hipflex']) assert.ok(fig.includes(`'${k}': 'M`), k);
});

test('geniş havuz seçilir ve puanlanır ama kendiliğinden önerilmez', () => {
  assert.ok(D.EXERCISES.length >= 240 && D.POOL.length < D.EXERCISES.length && D.POOL.every(e => !e.wide)); assert.equal(new Set(D.EXERCISES.map(e => e.id)).size, D.EXERCISES.length);
  for (const gear of ['gym', 'basic', 'home']) for (const s of E.buildPlan({ days: [0, 2, 4], time: 60, gear }).sessions) for (const i of s.items) assert.ok(!D.EX[i.ex].wide, i.ex);
  for (const [l, id] of [['High to low cable fly 2x10', 'hilofly'], ['Low to high cable fly 2x10', 'inccfly'], ['Reverse lunge 3x8', 'rlunge'], ['Ters tutuş lat pulldown 3x8', 'ugpulldown'], ['Barbell squat 3x5', 'squat'], ['Reverse squat 3x5', 'squat'], ['Boyun yana 2x15', 'neckside'], ['Tek bacak leg extension 2x10', 'slegext']]) assert.equal(one(l)[0], id, l);
  assert.ok(['preacher', 'prehammer', 'prevcurl'].every(x => !E.canDo(x, 'home') && E.canDo(x, 'gym')));
  const own = E.buildPlan({ days: [0, 2, 4], time: 75, own: ['bbcl'] }); assert.ok(own.sessions.some(s => s.items.some(i => i.ex === 'bbcl')), 'kişinin kendi hareketi yine korunur');
});

test('dinlenme: izole hareketin ayrı süresi olur, programda yazan süre ayardan önce gelir', () => {
  const p = E.parse('Pazartesi, Perşembe: A\nLeg press 3x8\nLeg extension 3x8\nBiceps curl 3x8'), f = (rest, restIso, q = p) => E.analyze(q, { rest, restIso }).raw;
  assert.ok(f(180) > f(120) && f(120) > f(60)); assert.equal(f(180, null), f(180)); assert.equal(f(180, 180), f(180)); assert.ok(f(180, 60) < f(180) && f(180, 60) > f(60), 'yalnızca izole kısa dinlenirse kayıp daha küçük');
  const said = E.parse('Pazartesi, Perşembe: A\nLeg press 3x8\nLeg extension 3x8\nDinlenme 3 dk'); assert.equal(f(60, 60, said), f(180, 45, said));
  assert.deepEqual([E.restOf({ ex: 'legext' }, {}, { rest: 180, restIso: 90 }), E.restOf({ ex: 'legpress' }, {}, { rest: 180, restIso: 90 }), E.restOf({ ex: 'legext', rest: 60 }, { rest: 120 }, { rest: 180 }), E.restOf({ ex: 'legext' }, {}, {})], [90, 180, 60, 150]);
  const iso = E.parse('Pazartesi, Perşembe: A\nLeg extension 3x8'), big = E.parse('Pazartesi, Perşembe: A\nLeg press 3x8'), lost = q => f(180, null, q) - f(90, null, q); assert.ok(lost(iso) < lost(big), 'aynı kısa dinlenme izole harekette daha az kaybettirir');
  for (const s of [45, 75, 90, 120, 150, 165, 180, 240]) { const q = E.parse('Pazartesi: A\nBench press 3x8'); q.def.rest = s; q.sessions[0].items[0].rest = s; const z = E.parse(E.serialize(q)); assert.deepEqual([z.def.rest, z.sessions[0].items[0].rest], [s, s]); }
});

test('göğsün iki başı ayrı puanlanır, birbirinin izole hareketini ve bölünmesini bozmaz', () => {
  const mus = id => [D.EX[id].mus.chest || 0, D.EX[id].mus.uchest || 0], body = t => E.analyze(E.parse('RIR 1\nDinlenme 3 dk\nPazartesi, Çarşamba, Cuma: A\n' + t)).mus;
  for (const id of ['pecdeck', 'bench', 'dpushup', 'svend']) assert.deepEqual(mus(id), [1, .5], id); for (const id of ['inccfly', 'incdb', 'incdbfly']) assert.deepEqual(mus(id), [.5, 1], id);
  for (const id of ['dips', 'decbench', 'mdecpress', 'hilofly']) assert.deepEqual(mus(id), [1, 0], id); assert.deepEqual([mus('landpress'), mus('cgbench'), mus('mdip')], [[0, .5], [.5, 0], [.5, 0]]);
  assert.deepEqual(['pecdeck', 'hilofly', 'inccfly', 'mpress', 'incmpress'].map(id => [E.isolates(id, 'chest'), E.isolates(id, 'uchest')]), [[true, false], [true, false], [false, true], [false, false], [false, false]]);
  const one = body('Pec deck fly 1x6\nIncline machine press 1x6'); assert.deepEqual([one.chest.perSession, one.uchest.perSession, one.chest.state, one.uchest.state], [1.5, 1.5, 'good', 'good']);
  const flat = body('Bench press 2x6'); assert.ok(flat.uchest.freq === 3 && !flat.uchest.direct && flat.uchest.state === 'low' && flat.chest.state === 'good', 'yalnız düz itiş üst göğse yetmez');
  assert.equal(body('Dips 2x6').uchest.freq, 0);
  const iso = (ex, sets, gear = 'gym', more = []) => { const x = E.isoParts({ items: [{ ex, sets }, ...more] }, ex, gear); return x && [x.parts.map(p => [p.ex, p.sets]), x.lost]; };
  for (const n of [1, 2, 3]) { assert.deepEqual(iso('mpress', n)[0], [['pecdeck', n], ['pushdown', 1]], 'üst göğüs için üçüncü hareket yok'); assert.ok(!iso('mpress', n)[1].includes('uchest')); assert.deepEqual(iso('incmpress', n)[0], [['inccfly', n], ['pushdown', 1]]); }
  assert.ok(iso('bench', 2, 'gym', [{ ex: 'hilofly', sets: 1 }])[1].includes('uchest'), 'üst göğüs payı kaybolursa söylenir');
  for (const gear of ['gym', 'basic', 'home']) for (const days of [[0, 2, 4], [0, 1, 3, 5]]) { const r = E.analyze(E.buildPlan({ days, time: 75, gear })); assert.ok(r.mus.chest.direct && r.mus.uchest.direct && r.mus.chest.state === 'good' && r.mus.uchest.state === 'good', gear + days); }
  const best = E.bestOfSystem(E.parse('Pazartesi, Perşembe: Göğüs günüm ve kol\nBench press 3x8\nCurl 3x8\nSalı, Cuma: Bacak\nSquat 3x8\nLeg curl 3x8\nPulldown 3x8\nRow 3x8')); assert.ok(E.analyze(best).mus.uchest.direct, 'göğüs çalışan antrenmana eğimli hareket de girebilir');
});

test('kayıttan toparlanma hızı ve ilerlemeyen hareket', () => {
  const K = require('./log.js'), DAY = 864e5, t0 = Date.UTC(2026, 8, 7, 17), now = t0 + 50 * DAY, ex = ['bench', 'legext', 'mlateral'];
  const log = (days, w, n = 2) => Array.from({ length: 7 }, (_, k) => days.map((d, j) => ({ id: t0 + (k * 7 + d) * DAY, items: ex.map(e => ({ ex: e, sets: Array.from({ length: n }, () => ({ w: w(k, j), r: 8 })) })) }))).flat();
  assert.equal(K.recoveryOf(log([0, 2, 4], (k, j) => (60 + k) * [1, .97, .95][j]), now), 1.5); assert.equal(K.recoveryOf(log([0, 2, 4], (k, j) => 60 + k * 3 + j), now), 1);
  assert.equal(K.recoveryOf(log([0, 1, 3, 4], (k, j) => 60 + k * 4 + j), now), .8); assert.equal(K.recoveryOf(log([0, 2, 4], (k, j) => 60 + k).slice(0, 5), now), null); assert.equal(K.recoveryOf([], now), null);
  assert.equal(K.recoveryOf(log([0, 2, 4], (k, j) => (60 + k) * [1, .97, .95][j]), now + 90 * DAY), null, 'eski kayıttan karar çıkmaz');
  assert.equal(K.recoveryOf(log([0, 3], (k, j) => 60 + k), now), null, 'kısa arayı hiç denemeyen için karar verilmez');
  for (const n of [1, 5]) { assert.equal(K.recoveryOf(log([0, 2, 4], (k, j) => (60 + k) * [1, .97, .95][j], n), now), null, n + ' setle karar çıkmaz'); assert.equal(K.recoveryOf(log([0, 1, 3, 4], (k, j) => 60 + k * 4 + j, n), now), null, n + ' set'); }
  const of = k => D.EXERCISES.filter(e => !e.neutral && e.mus[k] === 1 && Object.values(e.mus).filter(c => c === 1).length === 1).map(e => e.id), rot = n => Array.from({ length: 25 }, (_, i) => ({ id: t0 + i * 2 * DAY, items: ['chest', 'quads', 'biceps'].map(k => ({ ex: of(k)[i % n], sets: [{ w: 60 + i, r: 8 }, { w: 60 + i, r: 8 }] })) }));
  assert.equal(K.recoveryOf(rot(4), now), 1, '8 gün önceki kayıtla kıyaslanır'); assert.equal(K.recoveryOf(rot(8), now), null, '16 gün önceki kayıt toparlanmayı göstermez');
  const p = E.parse('Pazartesi, Perşembe: A\nPec deck fly 2x8\nFrontal flap 2x8\nLeg extension 2x8\nMachine chest press 2x8'), list = Array.from({ length: 12 }, (_, i) => ({ id: t0 + i * 3.5 * DAY, items: [['pecdeck', 50 + i], ['flapf', 40 + i], ['legext', 60 + i], ['mpress', 70]].map(([e, w]) => ({ ex: e, sets: [{ w, r: 8 }] })) }));
  assert.deepEqual(K.stuckMoves(list, p), [{ ex: 'mpress', si: 0, i: 3, down: false, late: 'same' }]); assert.deepEqual(K.stuckMuscles(list, p), []);
  const two = { sessions: [{ days: [0], items: ['pecdeck', 'mpress', 'flapf', 'legext', 'dbcurl', 'scalf'].map(ex => ({ ex, sets: 2 })) }] };
  assert.equal(K.stuckMoves(list, two)[0].late, 'same', 'ilk yarıda ama aynı kasın başka hareketinden sonra');
  const tail = { sessions: [{ days: [0], items: ['flapf', 'legext', 'mpress', 'pecdeck'].map(ex => ({ ex, sets: 2 })) }] }; assert.equal(K.stuckMoves(list, tail)[0].late, 'end', 'sonlarda ama önünde aynı kasın hareketi yok');
  const at = (ids, ex, f) => K.frontAt(ids.map(x => ({ ex: x })), ex, f); assert.deepEqual([at(['flapf', 'pecdeck', 'mpress'], 'mpress', ['lats']), at(['flapf', 'pecdeck', 'mpress'], 'mpress', []), at(['flapf', 'pecdeck', 'mpress'], 'mpress', ['chest']), at(['pecdeck', 'flapf', 'mpress'], 'mpress', ['lats'])], [1, 0, 0, 0], 'öncelikli kasın önüne geçmez');
  p.sessions[0].items.reverse(); assert.deepEqual(K.stuckMoves(list, p), [], 'başa yeni alındı, biraz bekle'); for (const w of list.slice(-5)) w.items.reverse(); assert.equal(K.stuckMoves(list, p)[0].late, false); p.sessions[0].items = p.sessions[0].items.filter(i => i.ex !== 'pecdeck'); assert.deepEqual(K.stuckMoves(list, p), [], 'kasın tek hareketi ise kas uyarısı çıkar');
});

test('set sınırı aşılınca boş gün yerine bu yazıyor', () => {
  const src = require('node:fs').readFileSync(`${__dirname}/app.js`, 'utf8'), at = src.indexOf('Setlerin toparlanma sınırının biraz üstünde'); assert.ok(at > 0 && at < src.indexOf('günü boş geçiyor'));
  const m = E.analyze(E.parse('RIR 0\nPazartesi, Çarşamba, Cuma: A\nLat pulldown 2x8\nChest supported row 1x8')).mus.lats; assert.ok(m.tight && !m.tired.length && m.cover.some(x => !x), m.perSession + '/' + m.max);
});

test('evde önerilen göğüs hareketi hemen ardından değiştirilmek istenmiyor', () => {
  const p = E.parse('RIR 1\nPazartesi, Çarşamba, Cuma: Full\nDumbbell row 2x8\nIncline dumbbell press 2x8\nBulgarian split squat 2x8\nDumbbell lateral raise 2x8');
  for (const [k, l] of Object.entries(E.GEAR_PICKS.home)) if (k.includes('chest')) assert.equal(E.betterOf(l[0], 'home'), null, l[0]);
  const s = E.suggest(p, { gear: 'home' }).find(x => x.program.sessions.some(s => s.items.some(i => i.ex === 'dbbench'))); assert.ok(s);
  assert.ok(!E.suggest(s.program, { gear: 'home' }).some(x => /Dumbbell (fly|bench)/.test(x.why + x.title) && /değiştir/.test(x.title)));
});

test('uygulama kendi kurduğu ev programındaki harekete zayıf demiyor', () => {
  const home = { gear: 'home' };
  const day = (days, t) => ({ name: 'Full body', days, items: t.split(' ').map(x => ({ ex: x.slice(0, -1), sets: +x.slice(-1), reps: [5, 8], rir: null, rest: null })) });
  const full = { cycle: 7, def: { rir: 1, rest: 180 }, notes: [], sessions: [day([0, 4], 'dbbench1 incdb2 csrown2 kelso2 bss1 rdl2 copen1 dblateral2 scalf2 deccrunch2'), day([2], 'dbfly1 dbrow2 kelso2 dblateral3 ohext2 inccurl1')] };
  assert.equal(E.betterOf('dbfly', 'home'), 'dbbench'); assert.ok(!E.weakOf(full, home).includes('dbfly'), 'bench gelirse triceps sınırını aşar'); assert.ok(E.weakOf(full, home).includes('dbrow'), 'sehpa destekli row yok, daha iyisi önerilir'); assert.deepEqual(E.weakOf(E.buildPlan({ ...home, days: [0, 2, 4], time: 75 }), home), []);
  for (const [days, time] of [[[0, 3], 60], [[0, 2, 4], 60], [[0, 1, 3, 5], 75]]) for (const quick of [true, false]) assert.deepEqual(E.weakOf(E.buildPlan({ ...home, days, time, quick }), home), [], days + ' ' + time + ' ' + quick);
  const p = E.parse('Pazartesi, Perşembe: A\nDumbbell fly 2x8\nDumbbell row 2x8'); assert.deepEqual(E.weakOf(p, home), ['dbfly', 'dbrow'], 'triceps boşsa bench, sehpa destekli row yoksa o önerilir'); assert.ok(E.weakOf(p, { gear: 'gym' }).includes('dbfly'), 'salonda hep daha iyisi var');
});

test('kısa antrenmanda günler arası takas daha iyi programı buluyor', () => {
  for (const [gear, days, least] of [['gym', [0, 2, 4], 81], ['basic', [0, 1, 3, 5], 85]]) { const p = E.buildPlan({ gear, days, time: 45 }), r = E.analyze(p, { gear }); assert.ok(r.raw >= least, gear + ' ' + r.raw);
    for (const s of p.sessions) assert.ok(s.items.reduce((a, i) => a + i.sets, 0) <= E.TIME_SETS[45] && s.items.every(i => i.sets <= 4), gear + ' ' + s.name); }
  const o = { gear: 'gym', focus: ['lats'], keep: ['chest'], cap: 12 }, p = E.parse('Pazartesi: Full body A\nFrontal flap 2x8\nPec deck fly 1x8\nLeg press 3x8\nPushdown 2x8\nPerşembe: Full body B\nLat pulldown 2x8\nMachine chest press 1x8\nSeated leg curl 3x8\nMachine lateral raise 3x8');
  const q = E.shake(p, o), at = (n, id) => q.sessions[n].items.find(i => i.ex === id)?.sets || 0; assert.ok(at(0, 'flapf') >= 2 && at(1, 'pulldown') >= 2, 'öncelikli kasın hareketi yerinde kalır, seti artabilir'); assert.ok(at(0, 'pecdeck') === 1 && at(1, 'mpress') === 1, 'korumadaki kasa dokunulmaz'); assert.ok(E.analyze(q, o).raw >= E.analyze(p, o).raw - .01);
});

test('yapıştırılan programda günün yanındaki ad okunuyor, süre dinlenme sanılmıyor', () => {
  const names = t => E.parse(t).sessions.map(s => s.name), it = l => E.parse('Pazartesi\nBench press 3x8\n' + l).sessions[0].items[1];
  for (const [h, n] of [['PAZARTESİ - GÖĞÜS/TRICEPS', 'GÖĞÜS/TRICEPS'], ['Pazartesi Push', 'Push'], ['Salı günü: Sırt', 'Sırt'], ['Pazartesi (Göğüs)', 'Göğüs'], ['Pazartesi ve Perşembe Üst vücut', 'Üst vücut'], ['Gün 1 - Push', 'Push'], ['1. Gün Bacak', 'Bacak'], ['Monday - Chest and back', 'Chest and back'], ['Pazartesi', 'Pazartesi'], ['Gün 1', 'Gün 1']]) assert.deepEqual(names(h + '\nBench press 3x8'), [n], h);
  assert.equal(E.kindOf(names('PAZARTESİ - GÖĞÜS/TRICEPS\nBench press 3x8')[0]), E.kindOf('Göğüs ve triceps'));
  const run = E.parse('Pazartesi\nBench press 3x8\nKoşu bandı 20 dk'); assert.deepEqual([run.sessions[0].items[1].sets, run.sessions[0].items[1].rest, run.notes], [1, null, []]);
  assert.equal(it('Plank 3 set 60 sn').rest, null); assert.equal(it('Plank 3x60sn').sets, 3); assert.equal(it('Plank 3 set dinlenme 60 sn').rest, 60); assert.equal(it('Squat 3x8 90 sn').rest, 90);
});

test('arka plan işçisi sayfadakiyle aynı sonucu veriyor', () => { // hesap.js tarayıcıda importScripts ile açılır, burada aynı dosyalar boş bir ortamda koşar
  const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), out = [], read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
  for (const lang of ['tr', 'en']) {
    const box = { URLSearchParams, location: { search: `?lang=${lang}` }, postMessage: x => out.push(JSON.parse(JSON.stringify(x))) }; vm.createContext(box);
    box.importScripts = (...fs) => fs.forEach(f => vm.runInContext(read(f), box)); vm.runInContext(read('hesap.js'), box);
    const p = E.parse(D.PRESETS[0].text), fb = { reps: [8, 12], rir: 1, rest: 120, restIso: null, recovery: 1, focus: [], keep: [] };
    box.onmessage({ data: [['fasterSystems', p, fb], ['suggest', p, { ...fb, gear: 'gym', time: 75 }]] }); const got = out.pop();
    assert.equal(got.err, undefined); assert.equal(got.out.length, 2); assert.deepEqual(got.out[1].map(x => x.to), E.suggest(p, { ...fb, gear: 'gym', time: 75 }).map(x => x.to));
    box.onmessage({ data: [['yok']] }); assert.ok(out.pop().err);
  }
});

test('az bulunan hareketler kendiliğinden önerilmiyor, aranınca bulunuyor', () => {
  const rare = ['flapf', 'flaps', 'pendulum'], has = p => p.sessions.flatMap(s => s.items).filter(i => rare.includes(i.ex)).map(i => i.ex);
  for (const id of rare) { assert.ok(D.EX[id].wide && D.EX[id].fit >= 9.5, id + ' puanı durur'); assert.equal(E.parse('Pazartesi: A\n' + D.EX[id].tr + ' 2x8').sessions[0].items[0].ex, id); }
  for (const e of D.EXERCISES) assert.ok(!rare.includes(e.alt), e.id + ' yerine ' + e.alt); for (const g of Object.values(E.GEAR_PICKS)) assert.ok(!Object.values(g).flat().some(id => rare.includes(id)));
  for (const s of SAMPLES) assert.deepEqual(has(E.parse(s.text)), [], s.id);
  for (const [days, time] of [[[0, 3], 60], [[0, 2, 4], 60], [[0, 1, 3, 4], 45]]) { const p = E.buildPlan({ days, time, gear: 'gym' }), l = E.analyze(p, {}).mus.lats; assert.deepEqual(has(p), []); assert.equal(l.planes.length, 2, days + ' iki düzlem');
    for (const s of E.suggest(p, { gear: 'gym' })) assert.deepEqual(has(s.program), [], s.title); }
  for (const s of SAMPLES.slice(0, 12)) for (const x of E.suggest(E.parse(s.text), { gear: 'gym' })) assert.deepEqual(has(x.program), [], s.id + ' ' + x.title);
});

test('ince ayardan önce başa baş kalan dağıtım da deneniyor: 2 gün 60 dakikada tüm vücut kazanıyor', () => {
  const p = E.buildPlan({ days: [0, 3], time: 60, gear: 'gym' }); assert.ok(E.analyze(p, {}).raw > 71.5, String(E.analyze(p, {}).raw)); assert.deepEqual(p.sessions.map(s => s.days.length), [2]);
});

test('yedek hatırlatması: 8 kayıttan önce susar, yedekten sonra 30 gün ya da 10 kayıt, ertelemede 14 gün ya da 8 kayıt bekler', () => {
  const K = require('./log.js'), day = 864e5, t = 1e12, due = (n, b) => K.backupDue(n, b, t);
  assert.deepEqual([due(7, {}), due(8, {}), due(8)], [false, true, true]);
  const at = (days, backedCount) => ({ backedAt: t - days * day, backedCount });
  assert.deepEqual([due(12, at(5, 10)), due(19, at(5, 10)), due(20, at(5, 10)), due(11, at(29, 10)), due(11, at(30, 10)), due(10, at(90, 10))], [false, false, true, false, true, false], 'yeni kayıt yoksa eski yedek yeter');
  const snooze = { snoozeUntil: t + day, snoozeCount: 9 }; assert.deepEqual([due(16, snooze), due(17, snooze), due(9, { ...snooze, snoozeUntil: t })], [false, true, true]);
});

test('düşük hacimli örnekler toparlanabiliyor ve kanadı iki düzlemde çalıştırıyor', () => {
  for (const id of ['fb3lo', 'ulfb', 'fbeodlo', 'ulrlo']) { const r = E.analyze(E.parse(textOf(id))); assert.deepEqual(r.keys.filter(k => r.mus[k].tired.length), [], id); assert.deepEqual([...r.mus.lats.planes].sort(), ['frontal', 'sagittal'], id); assert.ok(!r.mus.biceps.tight && !r.mus.triceps.tight, id); assert.equal(r.mus.uback.state, 'good', id + ' üst sırt'); }
});

test('arama: haftada 1 çalışıp geride kalan kas da ceza alıyor, yavaş toparlanan evde kas dışarıda kalmıyor', () => {
  const p = E.buildPlan({ days: [0, 2, 4], time: 45, gear: 'gym' }); assert.ok(E.analyze(p, {}).raw > 83.9, String(E.analyze(p, {}).raw));
  const fb = { recovery: 1.5, focus: [], keep: [] }, r = E.analyze(E.buildPlan({ days: [0], cycle: 2, time: 60, gear: 'home', ...fb }), fb); assert.deepEqual(r.keys.filter(k => !r.mus[k].freq), []);
  assert.ok(E.canDo('spullover', 'basic') && !E.canDo('spullover', 'home'));
});

test('dil: İngilizce açılan uygulama ikinci açılışta da İngilizce', () => {
  const vm = require('vm'), src = require('fs').readFileSync(`${__dirname}/dil.js`, 'utf8') + '\n;globalThis.out = LANG;';
  const lang = (saved, kept, nav = 'en-US', q = '') => { const store = { ...(saved && { optraining: saved }), ...(kept && { 'optraining-lang': kept }) }, c = { location: { search: q }, navigator: { language: nav }, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v; } }, URLSearchParams, EN: {} }; c.window = c; vm.createContext(c); vm.runInContext(src, c); return c.out; };
  assert.deepEqual([lang(), lang(null, null, 'tr-TR'), lang('{"lang":"en"}'), lang('{"lang":"tr"}'), lang('{"text":"x"}'), lang('{"lang":"tr"}', 'en'), lang('{"lang":"en"}', null, 'en-US', '?lang=tr'), lang('bozuk')], ['en', 'tr', 'en', 'tr', 'tr', 'en', 'tr', 'en']);
});

test('satır ortasındaki açıklama arkasındaki kodu yutmuyor', () => {
  for (const f of ['app.js', 'kayit.js', 'engine.js', 'log.js', 'data.js', 'dil.js', 'hesap.js']) require('fs').readFileSync(`${__dirname}/${f}`, 'utf8').split(/\r?\n/).forEach((l, i) => {
    const c = l.match(/(?:^|[\s;{}),])\/\/ (?![^`]*`[^`]*$)(.*)$/); if (c) assert.ok(!/(;|\{|; \})\s*$/.test(c[1]), `${f}:${i + 1} ${c[1].slice(0, 80)}`); });
});

test('evde ve temel ekipmanda yapılabilen kanat hareketleri öneriliyor, kemerli squat gibi az bulunanlar önerilmiyor', () => {
  for (const id of ['beltsq', 'cuffl', 'dcalf']) { assert.ok(D.EX[id].wide, id); assert.equal(E.parse('Pazartesi: A\n' + D.EX[id].tr + ' 2x8').sessions[0].items[0].ex, id); }
  assert.ok(E.choices({ name: 'Full body', mus: Object.keys(D.MUSCLES) }, 'quads', { gear: 'gym' }).slice(0, 4).includes('hack'));
  assert.ok(!D.EX.incdbrow.wide && E.canDo('incdbrow', 'home') && !E.canDo('csrown', 'basic') && !E.canDo('csrown', 'home') && E.canDo('csrow', 'home'));
  const ids = p => p.sessions.flatMap(s => s.items.map(i => i.ex)), home = E.buildPlan({ days: [0, 1, 3, 4], time: 60, gear: 'home' }); assert.ok(ids(home).includes('incdbrow') && !ids(home).includes('csrown'));
  for (const time of [60, 75]) assert.equal(E.analyze(E.buildPlan({ days: [0, 3], time, gear: 'basic' }), {}).mus.lats.planes.length, 2, 'temel ekipmanda iki düzlem');
});

test('kısa dinlenme: setleri ayrı satırlara ya da hareketlere bölmek cezadan kurtarmaz', () => {
  const raw = (body, rest) => E.analyze(E.parse(`Pazartesi, Çarşamba, Cuma: Full body\n${body}\nRIR 1\nDinlenme ${rest}`)).raw, near = (a, b, t) => assert.ok(Math.abs(a - b) < t, `${a} ${b}`);
  const one = 'Bench press 3x6', split = Array(3).fill('Bench press 1x6').join('\n'), mixed = 'Bench press 1x6\nMachine chest press 1x6\nSmith machine bench press 1x6';
  near(raw(one, '30 sn'), raw(split, '30 sn'), 1e-6); near(raw(one, '3 dk'), raw(split, '3 dk'), 1e-6);
  const lost = body => raw(body, '3 dk') - raw(body, '30 sn'); assert.ok(lost(one) > 2); near(lost(mixed), lost(one), .3); // farklı hareketler de aynı kası yorar, tek satırla aynı puanı kaybettirir
  const arm = body => E.analyze(E.parse(`Pazartesi, Çarşamba, Cuma: Full body\n${body}\nRIR 1\nDinlenme 30 sn`)).mus.biceps.net; assert.ok(arm('Chest supported row 3x6\nPreacher curl 1x6') > arm('Preacher curl 1x6'), 'önce row yapmak bisepsin uyarısını düşürmez');
  near(arm('Chest supported row 3x6\nPreacher curl 1x6'), arm('Preacher curl 1x6\nChest supported row 3x6'), .2); // sıra az fark eder: yalnızca hareketlerin uygunluğu kadar
  near(raw('Bench press 1x6\nLeg press 1x6\nLat pulldown 1x6', '30 sn') - raw('Bench press 1x6\nLeg press 1x6\nLat pulldown 1x6', '3 dk'), raw('Bench press 1x6', '30 sn') - raw('Bench press 1x6', '3 dk'), 1.5); // farklı kasların ilk seti dinç kalır
});

test('aynı güne iki antrenman: ikisi de sırayla önerilir, süreyi paylaşırlar', () => {
  const K = require('./log.js'), p = E.parse(textOf('ulfb')), at = (day, h) => new Date(2026, 11, 14 + day, h).getTime(), name = i => p.sessions[i].name; // 14 Aralık 2026 pazartesi
  const did = (day, h, i) => ({ id: at(day, h), name: name(i), key: name(i), day, items: [{ ex: 'bench', sets: [{ w: 50, r: 8 }] }] }), next = (list, day, h) => { const x = K.nextUp(list, p, at(day, h)); return [x.i, x.d, x.today]; };
  assert.deepEqual(next([did(3, 9, 0)], 3, 18), [1, 3, true]); assert.deepEqual(next([did(3, 9, 1)], 3, 18), [0, 3, true]);
  assert.deepEqual(next([did(3, 9, 0), did(3, 17, 1)], 3, 18), [0, 5, false], 'ikisi de bitince sıradaki gün'); assert.deepEqual(next([did(0, 9, 0)], 0, 18), [1, 1, false]);
  const ring = E.parse('Döngü: 3 gün\nGün 1: Upper\nbench 2x8\nGün 1: Lower\nsquat 2x8\nGün 2: Arms\ncurl 2x8'), r = i => ({ id: at(0, 9), name: ring.sessions[i].name, key: ring.sessions[i].name, day: ring.sessions[i].days[0], items: [] });
  assert.deepEqual([0, 1, 2].map(i => K.nextUp([r(i)], ring).i), [1, 2, 0], 'döngüde de ikinci antrenman takılmaz');
  for (const time of [45, 60, 75]) { const q = E.bestOfSystem(p, { time }); for (const s of q.sessions) assert.ok(E.dayLoad(q, s) <= E.TIME_SETS[time], `${time} dk, ${E.dayLoad(q, s)} set`); assert.ok(q.sessions.length === 2 && q.sessions.every(s => s.items.length > 2), 'iki antrenman da dolu'); }
});

test('antrenman günlüğü: "5x12 5x11" 5 set değil, 5 kiloyla iki set', () => {
  const items = t => E.parse(t).sessions[0].items.map(i => [i.sets, i.reps]);
  assert.deepEqual(items('Pazartesi, Perşembe: Upper\nBench press 60x8 60x7\nLat pulldown 55x10 55x9\nLateral raise 5x12 5x11\nRear delt fly 6x12 6x10'), [[2, [7, 8]], [2, [9, 10]], [2, [11, 12]], [2, [10, 12]]]);
  assert.deepEqual(items('Pazartesi: Upper\nBench press 60x8 60x7\nLat pulldown 55x10\nLateral raise 3x12')[2], [3, [12, 12]], 'tek çift set x tekrar kalır');
});

test('toparlanma hızı: saat değil gün sayılır, yardımcı çalışan kas da çalışmış sayılır', () => {
  const K = require('./log.js'), ex = ['pecdeck', 'pushdown', 'legext'], now = new Date(2026, 11, 19).getTime();
  const log = (hours, weight = w => 60 + w) => { const out = []; for (let w = 0; w < 5; w++) [0, 2, 4].forEach((d, j) => out.push({ id: new Date(2026, 10, 16 + 7 * w + d, hours[j]).getTime(), name: 'F', items: ex.map(ex => ({ ex, sets: Array(2).fill({ w: weight(w, j), r: 8 }) })) })); return out; };
  assert.equal(K.recoveryOf(log([18, 18, 18]), now), 1); assert.equal(K.recoveryOf(log([20, 9, 20]), now), 1, 'akşam, sabah, akşam'); assert.equal(K.recoveryOf(log([9, 21, 9]), now), 1);
  const slow = (w, j) => (60 + w) * [1, .97, .95][j]; assert.equal(K.recoveryOf(log([18, 18, 18], slow), now), 1.5);
  const arms = log([18, 18, 18], slow).map(x => ({ ...x, items: [['pushdown', 1], ['ohext', 1], ['ccurl', 2]].map(([ex, n]) => ({ ex, sets: x.items[0].sets.concat(x.items[0].sets).slice(0, n) })) })), heavy = ['bench', 'pulldown'].map(ex => ({ ex, sets: Array(2).fill({ w: 80, r: 8 }) }));
  assert.equal(K.recoveryOf(arms, now), 1.5); assert.equal(K.recoveryOf(arms.flatMap(x => [x, { id: x.id + 864e5, name: 'Y', items: heavy }]), now), null, 'araya kolu yardımcı çalıştıran gün girince 2 gün dinlenmiş sayılmaz');
});

test('önizleme, paylaşım ve yedek: kaydetmeden uygulanmaz, adres ve dil bozulmaz', () => {
  const src = f => require('fs').readFileSync(`${__dirname}/${f}`, 'utf8'), app = src('app.js');
  assert.match(app, /function touch\(\)[^\n]*\r?\n\s*if \(D\.preview\) return;/);
  const url = new Function('location', 'LANG', 'encodeShare', `return (${app.match(/const shareUrl = (async \(\) => .*);/)[1]})()`);
  return Promise.all([['https://a.b/optraining/index.html?x=1#puan', 'en', 'https://a.b/optraining/en/?p=K#puan'], ['https://a.b/optraining/', 'tr', 'https://a.b/optraining/?p=K#puan']].map(async ([href, lang, want]) => assert.equal(await url({ href }, lang, async () => 'K'), want)));
});

test('kas payları: kalça açan hareketler iç bacağa yazar, dumbbell pullover göğüs hareketidir', () => {
  for (const id of ['rdl', 'hipext', 'deadlift', 'gm']) assert.equal(D.EX[id].mus.adds, .5, id);
  assert.deepEqual(D.EX.dbpullover.mus, { chest: 1, lats: .5 }); assert.ok(!D.LAT_PLANE.dbpullover, 'yarım set kanadın düzlemini çalışmış saydırmaz');
  const m = E.analyze(E.parse('Pazartesi, Perşembe: A\nDumbbell pullover 2x8')).mus; assert.ok(m.chest.freq === 2 && !m.lats.planes.length); assert.equal(E.betterOf('dbpullover', 'gym'), 'pecdeck'); assert.equal(E.betterOf('dbpullover', 'home'), 'dbbench');
});

test('evde iki dambıllı destekli row aynı puanı alır, salonda makine row 9,5 kalır', () => {
  assert.equal(D.fitOf(D.EX.csrow, 'home'), D.EX.incdbrow.fit); for (const g of ['gym', 'basic', undefined]) assert.equal(D.fitOf(D.EX.csrow, g), 9.5);
  assert.ok(E.choices({ name: 'Sırt', mus: ['lats', 'uback'] }, 'uback', { gear: 'home' }).includes('csrow'), 'puanı düşse de evde önerilebilir');
  const p = E.parse('Pazartesi, Perşembe: A\nChest supported row 3x8'), at = gear => E.analyze(p, { gear }).raw; assert.ok(at('home') < at('gym')); assert.equal(at('gym'), E.analyze(p).raw);
});

test('program arama: her gün tüm vücut kaba puanda geride kalsa da deneniyor', () => {
  for (const [gear, time, least] of [['basic', 75, 93.5], ['basic', 60, 89.5], ['home', 75, 92], ['home', 60, 88]]) { const r = E.analyze(E.buildPlan({ gear, time, days: [0, 2, 4] }), { gear }); assert.ok(r.raw >= least, `${gear} ${time} ${r.raw}`); }
});

test('cevaplardan kurulan program: programı olan kişide "Kullan" beklenir, vazgeçince cevaplar da geri alınır', () => {
  const app = require('fs').readFileSync(`${__dirname}/app.js`, 'utf8');
  assert.match(app, /D\.preview = D\.asked = D\.had && !S\.demo; touch\(\)/); assert.match(app, /if \(preview\) unask\(before\)/);
});

test('v5.12 okuma: bir günlük döngü, 45° hareketler, günlükte set ve tekrar aralığı', () => {
  const items = t => E.parse(t).sessions.map(s => s.items.map(i => [i.ex, i.sets, i.reps])), body = '\nLeg extension 1x6\nPec deck fly 1x6\nRIR 1', daily = E.parse(`Her gün: Full body${body}`), ring = E.parse(`Döngü: 1 gün\nGün 1: Full body${body}`);
  assert.equal(E.analyze(ring).raw, E.analyze(daily).raw); assert.deepEqual([ring.cycle, ring.sessions[0].days], [7, [0, 1, 2, 3, 4, 5, 6]]); assert.deepEqual(ring.sessions[0].days, daily.sessions[0].days);
  assert.deepEqual(items('Pazartesi: 45 leg press, 45 hip extension'), [[['legpress', 3, null], ['hipext', 3, null]]]); assert.deepEqual(items('Pazartesi\n45 degree hyper\n100 şınav\n50 squat'), [[['hipext', 3, null], ['pushup', 5, [20, 20]], ['squat', 3, [20, 20]]]]);
  const deg = E.parse('Her gün: 45° hip extension 2x8'); assert.deepEqual([deg.sessions[0].days.length, deg.sessions[0].items[0].ex, deg.sessions[0].items[0].sets], [7, 'hipext', 2]);
  assert.deepEqual(items('Pazartesi: Upper\nBench press x2 60x8 60x7\nLat pulldown x2 55x10\nLateral raise x2 5x12\nOverhead extension 2 set 6x10')[0].map(i => i.slice(1)), [[2, [7, 8]], [2, [10, 10]], [2, [12, 12]], [2, [10, 10]]]);
  assert.deepEqual(items('Pazartesi\nBench press 60 x 8\nLat pulldown 55 x 10 55 x 9\nLateral raise 3 x 12')[0].map(i => i.slice(1)), [[1, [8, 8]], [2, [9, 10]], [3, [12, 12]]], 'boşluklu "60 x 8" 8 set değildir');
  assert.deepEqual(items('Pazartesi\nBench press 2x6-8, 1x10-12\nSquat 2x8-12, 1x8-12\nRow 3x5, 1x8')[0].map(i => i.slice(1)), [[3, [6, 12]], [3, [8, 12]], [4, [5, 8]]]);
});

test('v5.12 evde overhead extension dambılla sayılır, kablolusu önerilmez', () => {
  assert.equal(D.fitOf(D.EX.ohext, 'home'), D.EX.dbohext.fit); assert.equal(D.fitOf(D.EX.ohext, 'gym'), 8.5); assert.ok(!E.canDo('ohext', 'home') && E.canDo('ohext', 'basic') && E.BAR.includes('ohext'));
  for (const k in E.GEAR_PICKS.home) for (const id of E.GEAR_PICKS.home[k]) assert.ok(E.canDo(id, 'home'), id);
  const p = E.buildPlan({ gear: 'home', days: [0, 3], quick: true }); assert.ok(p.sessions.every(s => s.items.every(i => E.canDo(i.ex, 'home'))));
});

test('v5.12 uygulama: süre, yuvarlama, aynı güne iki antrenman, paylaşılan programın yeri', () => {
  const app = require('fs').readFileSync(`${__dirname}/app.js`, 'utf8'), line = re => { const m = app.match(re); assert.ok(m, String(re)); return m[0]; };
  const timeOf = (text, ans) => new Function('S', 'dayLoad', 'TIME_SETS', `${line(/const timed = .*/)}\n${line(/const timeOf = .*/)}; return timeOf();`)({ prog: E.parse(text), ans }, E.dayLoad, E.TIME_SETS);
  assert.deepEqual([timeOf(textOf('ulfb'), {}), timeOf('Pazartesi\nbench 3x8', {}), timeOf(textOf('ulfb'), { asked: true, time: 45 })], [90, 75, 45], 'uzun çalışanın programı kısaltılmaz');
  assert.equal(new Function('S', 'dayLoad', 'TIME_SETS', `${line(/const timed = .*/)}\n${line(/const timeOf = .*/)}; return timeOf();`)({ prog: E.parse(textOf('ulfb')), ans: { asked: true, time: 45 }, guest: {} }, E.dayLoad, E.TIME_SETS), 90, 'paylaşılan programa açan kişinin süresi karışmaz');
  const pts = [19.999999999999996, 15.6, 8, 14, 8, 6, 6], ids = ['vol', 'freq', 'net', 'rir', 'full', 'fit', 'rep'], max = [28, 20, 12, 15, 10, 8, 7], S = { res: { total: 78, scored: [], mus: {}, cats: ids.map((id, i) => ({ id, max: max[i], pts: pts[i] })) } };
  const got = new Function('S', `${line(/function shares\(\)[\s\S]*?\n\}/)}; return shares();`)(S); assert.deepEqual([got.vol, got.freq], [20, 16]);
  const own = new Function('D', 'title', 'clone', `const S = {}, touch = () => {}, toPick = () => {}, closeDialog = () => {}; ${line(/function openOwn[\s\S]*?(?=function dayOptions)/)} ${line(/function ownSessions\(\)[\s\S]*?\n\}/)} ${line(/function ownSave\(\)[\s\S]*?\n\}/)}; openOwn(D.p); ownSave(); return D.p;`);
  const save = t => { const p = E.parse(t); return [p, own({ p }, s => /^(pazartesi|salı)$/i.test(s.name) ? 'Antrenman' : s.name, x => JSON.parse(JSON.stringify(x)))].map(p => p.sessions.map(s => [s.days, s.items.map(i => i.ex + i.sets)])); };
  for (const t of [textOf('ulfb'), textOf('ulrlo'), 'Pazartesi\nbench 3x8\nSalı\nsquat 3x8']) { const [was, now] = save(t); assert.deepEqual(now, was, 'hiçbir şey değişmeden kaydedince program aynı kalır'); }
  const where = S => new Function('S', 'EX', 'canDo', 'BAR', `${line(/const placed = [\s\S]*?(?=const fb = )/)}; return place();`)({ prog: { sessions: [] }, ...S }, D.EX, E.canDo, E.BAR), home = { placed: true, gear: 'home' };
  assert.deepEqual([where({ ans: home }), where({ ans: home, guest: { gear: 'gym' } }), where({ ans: home, guest: {} })], ['home', 'gym', 'gym'], 'açan kişinin ayarı paylaşılan programa karışmaz');
  const habit = t => new Function('S', 'EX', 'HOLDS', 'bigEx', `${line(/function habit\(k\)[\s\S]*?\n\}/)}; return habit('reps');`)({ prog: E.parse(t) }, D.EX, E.HOLDS, () => true); assert.ok(habit('Pazartesi\nbench 3x5-8\nPlank 3x60sn\nKoşu bandı 20 dk').full && !habit('Pazartesi\nbench 3x5-8\nsquat 3 set').full);
});

test('v5.12 yedek: çalışma yeri ve süre saklanır, bozuk ayar alınmaz, paylaşılan program yedeğe girmez', () => {
  const src = require('fs').readFileSync(`${__dirname}/kayit.js`, 'utf8').match(/const SHAPE = [\s\S]*?(?=\n\s*\/\* Yedek başka)/)[0], run = S => new Function('S', 'GEAR_PICKS', 'TIME_SETS', 'LANGS', 'LANG', `${src}; return { mine: mine(), sane };`)(S, E.GEAR_PICKS, E.TIME_SETS, { tr: 1, en: 1 }, 'tr');
  const S = { text: 'bench 3x8', cyc: 7, rir: 1, rest: 120, restIso: null, recovery: 1, recSaid: false, reps: [8, 12], focus: [], keep: [], ans: { gear: 'home', time: 45, asked: true, days: [0] } }, { mine, sane } = run(S), back = sane(JSON.parse(JSON.stringify(mine)));
  assert.deepEqual(back.ans, { gear: 'home', time: 45, placed: false, asked: true }); assert.equal(back.text, S.text);
  for (const ans of [{ gear: 'toString', time: 60 }, { gear: 'gym', time: 61 }, { gear: 'gym', time: 60, days: 'x' }, null]) assert.ok(!('ans' in sane({ ...mine, ans })));
  assert.equal(run({ ...S, text: 'squat 5x5', guest: { mine: { ...S } } }).mine.text, 'bench 3x8'); assert.equal(sane(run({ ...S, guest: { mine: null } }).mine), null);
});

test('v5.13 deadlift ön bacağa yarım set yazar ama tek başına onu tam çalıştırmış saydırmaz', () => {
  assert.equal(D.EX.deadlift.mus.quads, .5); for (const id of ['rdl', 'gm', 'hipext']) assert.ok(!D.EX[id].mus.quads, id);
  const q = t => E.analyze(E.parse(`Pazartesi, Çarşamba, Cuma: Full body\n${t}\nRIR 1\nDinlenme 3 dk`)).mus.quads, only = q('Deadlift 2x5'); assert.equal(only.weekly, 3); assert.equal(only.state, 'low'); assert.ok(only.gap && !only.direct, 'leg extension ve doğrudan hareket hâlâ istenir');
  assert.ok(D.EX.deadlift.fit < 7, 'kendiliğinden önerilmez'); assert.equal(E.betterOf('deadlift'), 'rdl');
});

test('v5.14 antrenmanların çoğundan toparlanamayan kas iyi durumda görünmez', () => {
  const at = (t, k) => E.analyze(E.parse(`${t}\nRIR 1\nDinlenme 3 dk`)).mus[k];
  const chest = at('Pazartesi, Çarşamba, Cuma: Full body\nBarbell bench press 3x8-12', 'chest'); assert.equal(chest.state, 'over'); assert.ok(chest.worn);
  const daily = at('Her gün: Full body\nHip thrust 1x5-8\nRomanian deadlift 1x5-8', 'glutes'); assert.equal(daily.tired.length, 7); assert.equal(daily.state, 'over');
  assert.equal(at('Pazartesi, Çarşamba, Cuma: Full body\nPec deck fly 2x5-8', 'chest').worn, false, 'sınırında çalışan kas toparlanıyor');
  assert.equal(at('Pazartesi, Salı: Full body\nPec deck fly 2x5-8', 'chest').worn, false, 'ikinci antrenmandan sonra 6 gün var');
});

test('v5.14 hareketlerin sırası ve setleri satırlara bölmek puanı değiştirmez', () => {
  const pairs = [['Machine chest press', 'Pec deck fly'], ['Leg press', 'Leg extension'], ['Romanian deadlift', 'Seated leg curl'], ['Machine pulldown', 'Seated cable pullover']], opts = { rest: 180, restIso: 30 };
  const raw = f => E.analyze(E.parse(`Pazartesi, Çarşamba, Cuma: Full body\n${pairs.map(f).join('\n')}\nRIR 1`), opts).raw;
  const a = raw(([x, y]) => `${x} 2x5-8\n${y} 1x5-8`); assert.ok(Math.abs(a - raw(([x, y]) => `${y} 1x5-8\n${x} 2x5-8`)) < 1e-9); assert.ok(Math.abs(a - raw(([x, y]) => `${x} 1x5-8\n${y} 1x5-8\n${x} 1x5-8`)) < 1e-9);
  const one = r => E.analyze(E.parse('Pazartesi, Perşembe: Full body\nPec deck fly 1x5-8\nRIR 1'), { rest: r }).mus.chest.volScore; assert.equal(one(30), one(180), 'tek setin dinlenmesi etkisini düşürmez');
});

test('v5.14 öne çıkan kas çalıştığı güne en uzak güne eklenir', () => {
  const p = E.parse('Pazartesi: Göğüs\nBench press 2x6\nStanding calf raise 1x6\nSalı: Sırt\nLat pulldown 2x6\nÇarşamba: Omuz\nMachine lateral raise 2x6\nPerşembe: Kol\nTriceps pushdown 2x6\nCuma: Bacak\nLeg extension 2x6\nRIR 1\nDinlenme 3 dk');
  const x = E.focusCheck(p, { focus: ['calves'] }, 'calves').find(t => t.btn === 'Bir güne daha ekle'); assert.ok(x);
  assert.deepEqual(x.program.sessions.filter(s => s.items.some(i => i.ex === 'scalf')).flatMap(s => s.days), [0, 3]);
});

test('v5.14 eksik kas eklenirken korumadaki çalışmayan kas programa girmez', () => {
  const p = E.parse('Pazartesi, Perşembe: Upper\nMachine lateral raise 2x8\nPreacher curl 2x8\nLat pulldown 2x8'), add = E.suggest(p, { keep: ['triceps'], time: 90 }).find(s => /^Eksik kas/.test(s.title));
  assert.ok(add); const ids = add.program.sessions.flatMap(s => s.items.map(i => i.ex)); assert.ok(ids.includes('inccfly')); assert.ok(!ids.some(id => D.EX[id].mus.triceps));
});

test('v5.14 tarihli başlık, sayıyla başlayan hareket ve yaygın adlar', () => {
  for (const d of ['19/12/2026', '19.12.2026', '2026-12-19', '19/12/26']) { const p = E.parse(`Push ${d}\nBench press 3x8`); assert.equal(p.sessions.length, 1, d); assert.deepEqual(p.sessions[0].items.map(i => [i.ex, i.sets, i.reps]), [['bench', 3, [8, 8]]], d); }
  const line = t => E.parse(t).sessions[0].items.map(i => [i.ex, i.sets, i.reps]);
  assert.deepEqual(line('Pazartesi: Leg extension 3x8, 45° hip extension 3x8'), [['legext', 3, [8, 8]], ['hipext', 3, [8, 8]]]);
  assert.deepEqual(line('Pazartesi: 3x8 bench press, 2,5x8 squat'), [['bench', 3, [8, 8]], ['squat', 2.5, [8, 8]]]);
  assert.deepEqual(line('Pazartesi: bench press 3x10, 8, 6, squat 3x5, 1x8'), [['bench', 3, [6, 10]], ['squat', 4, [5, 8]]]);
  assert.deepEqual(line('Bench press 12/10/8'), [['bench', 3, [8, 12]]]);
  for (const [n, id] of [['Cable crunches', 'crunch'], ['Machine crunches', 'mcrunch'], ['Crunches', 'situp'], ['Dumbbell chest fly', 'dbfly'], ['Dumbbell flyes', 'dbfly'], ['Incline chest fly', 'inccfly'], ['Chest fly', 'cablefly'], ['Incline dumbbell flyes', 'incdbfly'], ['Bent over dumbbell row', 'dbrow'], ['Bent over row', 'bbrow']]) assert.equal(E.matchExercise(n), id, n);
});

test('v5.14 evde demir ya da eğik sehpa isteyen karın hareketi önerilmez', () => {
  for (const id of ['legraise', 'deccrunch']) { assert.ok(!E.canDo(id, 'home')); assert.ok(E.BAR.includes(id)); assert.ok(E.canDo(id, 'basic')); }
  const p = E.buildPlan({ days: [0, 2, 4], time: 60, gear: 'home' }); assert.ok(!p.sessions.some(s => s.items.some(i => ['legraise', 'deccrunch'].includes(i.ex)))); assert.ok(E.analyze(p, { gear: 'home' }).mus.abs.freq);
});

test('v5.14 tek set hiçbir kasta ertesi güne tam toparlanmış sayılmaz', () => {
  const m = E.analyze(E.parse('Her gün: Full body\nLeg extension 1x5-8\nMachine lateral raise 1x5-8\nRIR 1\nDinlenme 3 dk')).mus;
  for (const k of ['quads', 'sdelt']) { assert.equal(m[k].tight, 7, k); assert.equal(m[k].max, .5, k); }
  const two = E.analyze(E.parse('Pazartesi, Çarşamba, Cuma: Full body\nLeg extension 3x5-8\nRIR 1\nDinlenme 3 dk')).mus.quads; assert.equal(two.max, 3.5, 'gün aşırı sınır değişmez');
});

test('v5.14 günlerini kurarken A ve B antrenmanlarından C türer', () => {
  const app = require('fs').readFileSync(`${__dirname}/app.js`, 'utf8'), letters = new Function(`${app.match(/const letters = .*/)[0]}; return letters;`)();
  assert.deepEqual(['Full body A', 'Full body B', 'Full body', 'Push'].map(letters), ['Full body', 'Full body', 'Full body', 'Push']);
});

test('v5.15 tükenişe kaç tekrar kaldığı aralık olarak da okunur', () => {
  for (const [l, r] of [['Bench press 2x5-8 (tükenişe 1-2 tekrar kala)', 1.5], ['Bench press 2x5-8 1-2 tekrar kala', 1.5], ['Bench press 2x5-8 2 tekrar kala', 2], ['Bench press 2x5-8 tükenişe 1 tekrar kala', 1], ['Bench press 2x5-8 1-2 reps in reserve', 1.5], ['Bench press 2x5-8 tükeniş', 0]]) assert.deepEqual(one(l).slice(0, 4), ['bench', 2, [5, 8], r], l);
  const p = E.parse('Pazartesi: Full body\nBench press 2x5-8\n\nTükenişe 1-2 tekrar kala'); assert.deepEqual(p.def, { rir: 1.5 }, 'ayar satırı tekrar sayısını değiştirmez');
});

test('v5.15 parantezde yazılan günler okunur', () => {
  const days = t => E.parse(t).sessions.map(s => [s.name, s.days]);
  assert.deepEqual(days('Upper (Mon, Thu)\nBench press 3x8\nLower (Tue, Fri)\nSquat 3x8'), [['Upper', [0, 3]], ['Lower', [1, 4]]]);
  assert.deepEqual(days('Full body (Pt, Ça, Cu)\nBench press 3x8'), [['Full body', [0, 2, 4]]]);
  assert.deepEqual(days('Upper (Pzt, Per)\nBench press 3x8\nLower (Salı, Cuma):\nSquat 3x8'), [['Upper', [0, 3]], ['Lower', [1, 4]]]);
  assert.deepEqual(days('Pazartesi: Push\nBench press (paused) 3x8\nSalı (Sırt)\nBarbell row 3x8').map(x => x[1]), [[0], [1]]);
});

test('v5.15 günlükte 45 derece hareketler, tek satırda drop set', () => {
  const ex = t => E.parse(t).sessions[0].items.map(i => [i.ex, i.sets, i.reps, i.rir]);
  assert.deepEqual(ex('Leg extension 80x9 80x8\n45° hip extension 20x10 20x9\n45 leg press 100x10\nBench press 80x8'), [['legext', 2, [8, 9], null], ['hipext', 2, [9, 10], null], ['legpress', 1, [10, 10], null], ['bench', 1, [8, 8], null]]);
  for (const t of ['+ drop set', '+ 2 forced reps', '+ negatif', ', drop set']) assert.deepEqual(ex(`Pazartesi: Bench press 3x8 ${t}, Squat 3x5`), [['bench', 3, [8, 8], -1], ['squat', 3, [5, 5], null]], t);
  assert.deepEqual(ex('Pazartesi: Bench press 3x8 + Squat 3x5').map(x => x[0]), ['bench', 'squat']);
});

test('v5.16 günlükte açının yazılışı set sayısını değiştirmez', () => {
  for (const a of ['45°', '45 derece', '45 degrees', '45']) for (const [log, n] of [['20x10, 20x9, 20x8', 3], ['20x10 20x9', 2], ['20x10 a 20x9', 1]]) {
    const i = E.parse(`Pazartesi\nLeg extension 80x9 80x8\n${a} hip extension ${log}\nBench press 80x8`).sessions[0].items[1]; assert.deepEqual([i.ex, i.sets], ['hipext', n], `${a} ${log}`);
  }
});

test('v5.16 sağdan gelen plakalar sayfayı genişletmez', () => assert.match(require('fs').readFileSync(`${__dirname}/style.css`, 'utf8'), /^main\{overflow-x:clip;/m));

test('v5.16 program kurarken yalnızca seçilen gün sayısına uyan sistemler listelenir', () => {
  const app = require('fs').readFileSync(`${__dirname}/app.js`, 'utf8'), suits = new Function(`${app.match(/const perWeek = .*/)[0]}\n${app.match(/const suits = .*/)[0]}\nreturn suits;`)();
  const ids = a => D.SYSTEMS.filter(x => suits(x, a)).map(x => x.id);
  assert.deepEqual(ids({ days: [1, 3, 5] }), ['fb3', 'ulf', 'ppl1', 'bro3']); assert.deepEqual(ids({ days: [0, 1, 2, 3, 4, 5] }), ['ppl', 'arnold', 'ul3']);
  assert.deepEqual(ids({ days: [0], eod: true }), ['fbeod']); assert.deepEqual([ids({ days: [0] }), ids({ days: [0, 1, 2, 3, 4, 5, 6] })], [[], []]);
});

test('v5.21 sistemlerde üst sırt çalışır; v5.27 haftada 2 kez çalıştıran sistem 4,5 yıldız alamaz, 3 kez çalıştıranlar 4,5 ve üstü', () => {
  for (const s of D.SYSTEMS) { const m = E.analyze(E.parse(D.systemText(s))).mus; assert.ok(m.uback.freq > 0 && m.lats.freq > 0, s.id); }
  const src = require('fs').readFileSync(`${__dirname}/app.js`, 'utf8').match(/function stars\(s\) \{\s*(const all[^\n]*)/)[1], freq = s => E.oftenOf(E.analyze(E.parse(D.systemText(s)))).avg;
  for (const [reps, rest] of [[[8, 12], 120], [[5, 8], 180]]) for (const recovery of [.8, 1, 1.5]) {
    const score = s => E.analyze(E.parse(D.systemText(s)), { reps, rir: 1, rest, recovery }).total, star = new Function('SYSTEMS', 'sysScore', 'sysFreq', 's', `${src} return n;`), of = id => star(D.SYSTEMS, score, freq, D.SYSTEMS.find(s => s.id === id));
    for (const id of ['ppl', 'ul2', 'ulppl', 'pplul', 'fb2', 'ulr']) assert.ok(of(id) <= 4, `${id} ${rest} ${recovery}`);
    for (const id of ['fb3', 'ul3']) assert.ok(of(id) >= 4.5, `${id} ${rest} ${recovery}`); }
});

test('v5.19 sumo deadlift ayrı hareket, kendiliğinden önerilmez', () => {
  const e = D.EX.sumo; assert.deepEqual(e.mus, { glutes: 1, quads: .5, hams: .5, adds: .5, erector: .5 }); assert.ok(e.big && e.wide && !D.POOL.includes(e)); assert.deepEqual([e.fit, e.fat], [5, 1.7]);
  for (const [t, id] of [['Sumo deadlift', 'sumo'], ['Sumo', 'sumo'], ['Sumo squat', 'sumosq'], ['Deadlift', 'deadlift'], ['Conventional deadlift', 'deadlift']]) assert.equal(E.matchExercise(t), id, t);
  assert.ok(E.canDo('sumo', 'basic') && !E.canDo('sumo', 'home')); assert.equal(E.betterOf('sumo'), 'rdl');
  const p = E.parse('Pazartesi: Alt\nDeadlift 2x6\nSumo deadlift 3x6'); assert.deepEqual(E.parse(E.serialize(p)).sessions[0].items.map(i => [i.ex, i.sets]), [['deadlift', 2], ['sumo', 3]]);
});

test('v5.19 decline press ön omza dips gibi yarım set yazar', () => { for (const id of ['decbench', 'mdecpress', 'dips']) assert.equal(D.EX[id].mus.fdelt, .5, id); });

test('v5.19 yapılış ipuçları: gerçek harekete bağlı, 5-10 kelime, çevrili, nottan ayrı', () => {
  const { EN } = require('./en.js'), ids = Object.keys(D.CUE), fs = require('fs'), src = fs.readFileSync(`${__dirname}/data.js`, 'utf8').match(/const CUE = Object\.fromEntries\(`([\s\S]*?)`/)[1].trim().split(/\r?\n/);
  assert.ok(ids.length >= 20 && ids.length === src.flatMap(l => l.split('|')[0].split(' ')).length, 'aynı hareket iki kez yazılmaz');
  for (const id of ids) { const n = D.CUE[id].split(' ').length; assert.ok(D.EX[id], id); assert.ok(n >= 5 && n <= 10, `${id}: ${n} kelime`); assert.ok(EN[D.CUE[id]], id); assert.notEqual(D.EX[id].note, D.CUE[id], id); }
  for (const f of ['app.js', 'kayit.js']) assert.match(fs.readFileSync(`${__dirname}/${f}`, 'utf8'), /CUE\[/, f);
  for (const e of D.EXERCISES) if (e.mus.lats === 1 && !e.mus.uback && !/flap|pullover/.test(e.id) && e.mus.biceps) assert.match(D.CUE[e.id] || '', /kürek kemi(klerini|ğini) sıkma/, e.id); for (const id of ['csrow', 'larow']) assert.match(D.CUE[id], /kürek kemiklerini/, id); // üst sırt payı 1 olan sıkar, 0 olan sıkmaz
});

test('v5.22 bütün pulldown, barfiks ve row hareketleri bisepse yarım set yazar, doğrudan biceps hareketi sayılmaz', () => {
  for (const e of D.EXERCISES) if ((e.mus.lats || e.mus.uback) && e.mus.biceps) assert.equal(e.mus.biceps, .5, e.id);
  for (const id of ['ugpulldown', 'chinup', 'pulldown', 'cgpulldown', 'npullup', 'pullup']) assert.equal(D.EX[id].mus.biceps, .5, id);
  const bi = (ex, more = '') => E.analyze(E.parse(`Pazartesi, Perşembe: Pull\n${ex} 3x8${more}`)).mus.biceps;
  for (const ex of ['Chin up', 'Underhand lat pulldown']) { assert.equal(bi(ex).weekly, bi('Lat pulldown').weekly, ex); assert.ok(bi(ex, '\nPreacher curl 2x8').weekly > bi(ex).weekly, ex); }
});

test('v5.21 dikey çekişler ve dar tutuş row üst sırta yazmaz, geniş tutuş row ve kelso tam yazar', () => {
  for (const id of ['pulldown', 'mpulldown', 'cgpulldown', 'sapulldown', 'oarmkneel', 'ugpulldown', 'pullup', 'apullup', 'chinup', 'npullup', 'larow', 'sarow', 'dbrow', 'highrow', 'csrown', 'cablerow', 'tbarn', 'meadows', 'bbrown', 'incdbrow', 'kroc']) { assert.ok(!D.EX[id].mus.uback, id); assert.equal(D.EX[id].mus.lats, 1, id); }
  for (const id of ['csrow', 'cablewrow', 'tbar', 'bbrow', 'invrow', 'smithrow', 'kelso']) assert.equal(D.EX[id].mus.uback, 1, id);
  assert.equal(E.analyze(E.parse('Pazartesi, Perşembe: Pull\nLat pulldown 3x8\nPull up 3x8\nLat focused row 3x8')).mus.uback.weekly, 0);
});

test('v5.17 lat focused row kanat hareketidir, lat pulldown eski yazılışlarıyla da okunur', () => {
  for (const [t, id] of [['Lat focused row', 'larow'], ['Lat-focused cable row', 'larow'], ['Kanat odaklı row', 'larow'], ['Single arm lat row', 'larow'], ['Lat pulldown', 'pulldown'], ['Lat pulldown (geniş tutuş)', 'pulldown'], ['Lat pulldown (wide grip)', 'pulldown'], ['Wide grip lat pulldown', 'pulldown'],
    ['Dar tutuş lat pulldown', 'cgpulldown'], ['Tek kol lat pulldown', 'sapulldown'], ['Underhand lat pulldown', 'ugpulldown'], ['Machine pulldown', 'mpulldown'], ['Seated cable row', 'cablerow'], ['Single arm row', 'sarow'], ['Row', 'cablerow']]) assert.equal(E.matchExercise(t), id, t);
  const e = D.EX.larow; assert.ok(D.aimsAt(e, 'lats') && D.LAT_PLANE.larow === 'sagittal' && e.big && e.wide && !D.POOL.includes(e)); assert.ok(E.canDo('larow', 'basic') && !E.canDo('larow', 'home'));
  const p = E.parse('Pazartesi: Pull\nLat pulldown 3x8\nLat focused row 2x8'); assert.deepEqual(E.parse(E.serialize(p)).sessions[0].items.map(i => [i.ex, i.sets]), [['pulldown', 3], ['larow', 2]]);
});

test('v5.15 kardiyo ve plank 5-8 tekrara çevrilmez', () => {
  const list = E.suggest(E.parse('Pazartesi, Perşembe: Full body\nBench press 3x12\nSquat 3x12\nPlank 3x60sn\nKoşu bandı 20 dk'), { reps: [8, 12], rir: 1, rest: 120 }); assert.ok(list.length);
  for (const s of list) for (const i of s.program.sessions.flatMap(x => x.items)) if (['plank', 'cardio'].includes(i.ex)) assert.equal(i.reps, null, s.title);
});

test('v5.15 70 kilodan fazla destekle yapılan barfikste ilerleme görünür', () => {
  const K = require('./log.js'), w = (d, kg) => ({ id: Date.UTC(2026, 0, 1 + d, 12), items: [{ ex: 'apullup', sets: [{ w: kg, r: 8 }] }] }), l = [w(0, 75), w(7, 75), w(14, 72.5), w(24, 72.5), w(28, 70), w(32, 70)], h = K.historyOf(l, 'apullup').map(x => x.best);
  assert.ok(h[2] > h[0] && h[4] > h[2]); assert.equal(K.progressOf(l, 'apullup').status, 'up'); assert.deepEqual(K.summaryOf(l, l[4]).records, ['apullup']); assert.deepEqual(K.summaryOf(l, l[5]).records, []);
});

test('v5.15 evde ab wheel önerilmez, kalite kaybının asıl nedeni ayrılır', () => {
  for (const id of ['abwheel', 'ballcrunch']) assert.ok(!E.canDo(id, 'home') && E.canDo(id, 'basic') && E.BAR.includes(id), id);
  assert.ok(!E.canDo('hipext', 'basic') && E.canDo('hipext', 'gym') && !E.GEAR_PICKS.basic.hams.includes('hipext'), '45 derece sehpa kablo, dambıl ve barbell salonunda yoktur');
  const drag = t => E.analyze(E.parse(t)).drag, all = ['Pec deck fly', 'Lat pulldown', 'Chest supported row', 'Dumbbell lateral raise', 'Reverse pec deck', 'Cable curl', 'Triceps pushdown', 'Leg extension', 'Seated leg curl', 'Hip thrust', 'Standing calf raise', 'Cable crunch', 'Machine hip adduction'];
  assert.equal(drag('Pazartesi: Push\nBench press 3x8'), 'some'); assert.equal(drag('Her gün: Full body\n' + all.map(x => x + ' 2x6').join('\n')), 'rest');
});

test('v5.27 çalışmak istemediğin kaslar: önerilere ve kurulan programa hareketleri girmez, puana katılmaz', () => {
  const t = 'Pazartesi, Çarşamba, Cuma: Full body\nMachine chest press 2x8\nLat pulldown 2x8\nLeg press 2x8\nSeated leg curl 1x8\nMachine lateral raise 2x8\nTriceps pushdown 1x8\nCable curl 1x8', p = E.parse(t);
  const opts = { keep: ['abs'], off: ['abs', 'neck', 'forearm'] }, abs = q => q.sessions.some(s => s.items.some(i => D.EX[i.ex].mus.abs === 1));
  for (const x of E.suggest(p, { ...opts, time: 75 })) if (x.program) assert.ok(!abs(x.program), x.title);
  assert.ok(!abs(E.buildPlan({ days: [0, 2, 4], time: 90, keep: ['abs'], none: opts.off })), 'kurulan programda karın hareketi yok');
  assert.ok(!E.analyze(p, opts).scored.includes('abs'), 'karın puana katılmaz');
  const one = E.parse(t + '\nCable crunch 1x10'), r = E.topUp ? E.topUp(one, opts).program : one; assert.equal(r.sessions[0].items.find(i => i.ex === 'crunch').sets, 1, 'var olan karın seti artırılmaz');
});
