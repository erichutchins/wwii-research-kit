#!/usr/bin/env node
// Check a visualization's facts and wiring without drawing it:  node visualizations/tools/check.js te-04
// It prints, for each torpedo, the course, gyro angle, speed and run that the positions imply. Read them against the attack
// sheet: they are the test of whether the fit is right. It fails on a beat with no source, a camera or ship that isn't there,
// a kind of ship nobody built, or a word this project doesn't use.
const fs = require('fs'), path = require('path'), vm = require('vm'), name = process.argv[2], root = path.join(__dirname, '..');
if (!name || !fs.existsSync(path.join(root, name, 'positions.js'))) { console.error('usage: node visualizations/tools/check.js <folder>'); process.exit(2); }
const read = f => fs.readFileSync(path.join(root, f), 'utf8'), files = ['engine/maths.js', 'engine/beats.js', ...['positions', 'night', 'beats', 'show'].map(f => `${name}/${f}.js`)];
class Vector3 { constructor(x, y, z) { Object.assign(this, { x, y, z }); } }
const c = { console, V3: (x, y, z) => new Vector3(x, y, z) }; vm.createContext(c);
const { ACTS, BEATS, NIGHT, SHOW, DOC, m } = vm.runInContext(files.map(read).join('\n') + '\nrunningOrder(); ({ ACTS, BEATS, NIGHT, SHOW, DOC, m: { dist, brg, KN, YD } })', c), bad = [], warn = [], must = (ok, words) => ok || bad.push(words);

for (const [k, a] of Object.entries(ACTS)) {
  must(NIGHT[k], `${k}: no line in night.yml, or tools/night.py not run`); must(SHOW.acts[k], `${k}: not in SHOW.acts`); if (!SHOW.acts[k]) continue;
  for (const f of ['boat', 'clock', 'sky']) must(SHOW.acts[k][f] !== undefined, `${k}: SHOW.acts.${k}.${f} is missing`);
  if (NIGHT[k]) { const up = NIGHT[k].sun[0], sky = SHOW.acts[k].sky || {}; if (up > -12 && up <= 0) warn.push(`${k}: the sun was ${-up} degrees below the horizon. The engine has day and night but no twilight; it draws night`); if (up <= 0) for (const f of ['k', 'expo', 'amb']) must(sky[f] !== undefined, `${k}: a night sky needs ${f}`); for (const f of ['cover', 'veil', 'seed', 'squalls']) must(sky[f] !== undefined, `${k}: the sky needs ${f}`); }
  const ids = a.ships.map(s => s.id), kinds = [...read('engine/ships.js').matchAll(/^  (\w+): \{ half/gm)].map(q => q[1]).concat(Object.keys(SHOW.kinds || {})); must(new Set(ids).size === ids.length && !ids.includes('boat'), `${k}: two ships share an id, or one is called boat`);
  for (const s of a.ships) must(kinds.includes(s.kind), `${k}: ${s.id} is a "${s.kind}", which isn't built`);
  if (SHOW.acts[k].main) for (let t = -400; t < 900; t += 10) if (!ids.includes(SHOW.acts[k].main(t))) { bad.push(`${k}: main(${t}) names no ship`); break; }
  console.log(`\n${k}  (${SHOW.acts[k].boat})`);
  a.torps.forEach((q, i) => console.log(`  torpedo ${i + 1}: fired ${q.tf} s, ${q.th ? `hit ${q.th.toFixed(0)} s` : 'missed'}, course ${((q.c + 360) % 360).toFixed(1)}, gyro ${((q.c - a.boat(q.tf).h + 720) % 360).toFixed(1)}, ${(q.v / m.KN).toFixed(1)} knots${q.th ? `, run ${((q.th - q.tf) * q.v / m.YD).toFixed(0)} yards` : ''}`));
  for (const s of a.ships.filter(s => s.hits)) { const p = s.at(0), b = a.boat(0); console.log(`  ${s.id} at the first torpedo: ${(m.dist([b.x, b.z], [p.x, p.z]) / m.YD).toFixed(0)} yards, bearing ${m.brg([b.x, b.z], [p.x, p.z]).toFixed(0)}, hit at ${s.hits.map(h => h[0].toFixed(0)).join(', ')} s, then ${typeof s.fate === 'function' ? "the page's own end" : `"${s.fate}"`}`); }
  const span = BEATS.filter(b => b.a === k).flatMap(b => b.t); must(span.length, `${k}: no beat shows it`);
  for (let i = 0; i < a.ships.length; i++) for (let j = i + 1; j < a.ships.length; j++) { if ([a.ships[i], a.ships[j]].some(s => s.air || s.floats || s.rides)) continue; let near = 1e9, when = 0; for (let t = Math.min(...span); t < Math.max(...span); t += 5) { const p = a.ships[i].at(t), q = a.ships[j].at(t), d = m.dist([p.x, p.z], [q.x, q.z]); if (d < near) { near = d; when = t; } } if (near < 700) warn.push(`${k}: ${ids[i]} and ${ids[j]} come within ${(near / m.YD).toFixed(0)} yards at ${when} s`); }
}
const L = (p, q, f) => ({ p, q, f }), cams = Object.keys(SHOW.cameras({ L, on() {}, top() {}, behind() {} }));
BEATS.forEach((b, i) => {
  const at = `beat ${i} (${b.card ? 'card ' + b.card : b.cam})`; must(DOC[b.src], `${at}: its source "${b.src}" isn't in DOC`); if (b.card) return must(ACTS[b.card], `${at}: no such attack`);
  must(ACTS[b.a], `${at}: no attack "${b.a}"`); must([...cams, 'boat', 'over', 'target', 'sky'].includes(b.cam), `${at}: no such camera`); must(b.say, `${at}: no words`);
  for (const [id] of b.tags || []) must(id === 'boat' || ACTS[b.a] && ACTS[b.a].ships.some(s => s.id === id), `${at}: the name tag "${id}" is on no ship`);
});
for (const [k, d] of Object.entries(DOC)) { must(/^https?:/.test(d[1]), `DOC.${k} has no link`); if (!BEATS.some(b => b.src === k)) warn.push(`DOC.${k} is cited by no beat`); }
for (const f of ['index.html', 'beats.js', 'show.js', 'positions.js']) { const s = read(`${name}/${f}`), w = s.match(/\b(film|movie|cinematic|scene of|dramatic)\w*/i); must(!w, `${name}/${f} says "${w}": these are visualizations of attacks in which people died`); must(!/claude\.ai/.test(s), `${name}/${f} has a claude.ai link`); if (name[0] !== '_' && /\bTODO\b/.test(s)) bad.push(`${name}/${f} still has a TODO`); }
console.log(`\n${BEATS.length} beats, ${Math.floor(BEATS.total / 60)} min ${Math.round(BEATS.total % 60)} s`);
warn.forEach(w => console.log('look at:', w)); bad.forEach(w => console.log('WRONG:', w)); console.log(bad.length ? `${bad.length} wrong` : 'ok'); process.exit(bad.length ? 1 : 0);
