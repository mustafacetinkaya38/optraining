/* Arka plan işçisi: program kurma ve öneriler telefonda 10 saniyeyi geçebiliyor, ekran donmasın diye burada hesaplanır. app.js'teki far() çağırır */
importScripts('en.js', 'dil.js', 'data.js', 'engine.js');
const JOBS = { buildPlan, suggest, fasterSystems, fillSystem };
onmessage = e => { try { postMessage({ out: e.data.map(([f, ...a]) => JOBS[f](...a)) }); } catch (err) { postMessage({ err: String(err) }); } };
