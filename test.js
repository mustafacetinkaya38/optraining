// Çalıştır: node --test test.js
const test = require('node:test'), assert = require('node:assert');
const D = require('./data.js'), E = require('./engine.js');
const score = t => E.analyze(E.parse(t)).total;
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
  assert.ok(at(5) < 45 && at(7) < 25 && at(0) >= 90);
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

test('genel ayar satırları ve anlaşılmayan hareket', () => {
  const p = E.parse('Full body x3\nbench 2x6\nzıpzıp hareketi 3x10\nRIR 2\nDinlenme 3 dk');
  assert.equal(p.def.rir, 2); assert.equal(p.def.rest, 180);
  assert.equal(p.sessions[0].items[1].ex, null);
});

test('metne çevirip geri okumak puanı değiştirmez', () => {
  for (const x of D.PRESETS) { const p = E.parse(x.text); assert.deepEqual(p.notes, [], x.id);
    assert.equal(score(E.serialize(p)), score(x.text), x.id); }
});

test('model kaynaklardaki çapa noktalarını tutturur', () => {
  assert.ok(Math.abs(E.stimulus(6) - 2) < 1e-9); // 6 set = 1 setin 2 katı
  const net = t => E.analyze(E.parse(t)).mus.quads.net;
  assert.ok(Math.abs(net('Pazartesi\nleg extension 3x6')) < .01);         // 3 set x1 = koruma
  assert.ok(net('Pazartesi, Perşembe: A\nleg extension 1x6') > .5);       // 1 set x2 = gelişim
});

test('frekans farkı: 1-2 arası, 2-3 arasının 3 katı', () => {
  const f = d => E.analyze(E.parse(d + ': A\nleg extension 3x6')).mus.quads.freqScore;
  const [a, b, c] = ['Pazartesi', 'Pazartesi, Perşembe', 'Pazartesi, Çarşamba, Cuma'].map(f);
  assert.ok(Math.abs((b - a) / (c - b) - 3) < .01);
});

test('puan sıralaması felsefeye uyar', () => {
  const s = Object.fromEntries(D.PRESETS.map(p => [p.id, score(p.text)]));
  console.log(s);
  assert.ok(s.fb3 >= 90 && s.ulfb >= 90);
  assert.ok(s.fb3 > s.ul2 && s.ul2 > s.ppl && s.ppl > s.bro);
  assert.ok(score('Full body x3\nlateral raise 1x6') < 25);
  assert.equal(score(''), 0);
  const base = D.PRESETS[0].text;
  assert.ok(score(base.replace('RIR 1', 'RIR 5')) < score(base) - 15);
});

test('öneriler puanı gerçekten artırır', () => {
  for (const x of D.PRESETS) { const p = E.parse(x.text), b = E.analyze(p).total;
    const l = E.suggest(p); console.log(x.id, b, l.map(i => `${i.title} +${i.gain}`));
    for (const i of l) assert.ok(score(E.serialize(i.program)) === i.to && i.to >= b, i.title); }
  assert.ok(E.suggest(E.parse(D.PRESETS[4].text))[0].to >= 88);
});
