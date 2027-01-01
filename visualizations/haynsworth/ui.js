// The page round the scene: the clock, the captions with their sources, the plan and the controls.
const DOC = { aa: ['AA action form, p. 20', 'https://catalog.archives.gov/id/140065945?objectPage=20'], sk: ['AA action form, sketch, p. 21', 'https://catalog.archives.gov/id/140065945?objectPage=21'], ar: ['Action report, p. 3', 'https://catalog.archives.gov/id/140065945?objectPage=3'], wd: ['War diary, p. 3', 'https://catalog.archives.gov/id/633422068?objectPage=3'], wd4: ['War diary, p. 4', 'https://catalog.archives.gov/id/633422068?objectPage=4'], taic: ['The Judy’s weight: TAIC Manual No. 1, 206C-2', 'https://archive.org/details/japanese-aircraft-performance-characteristics-taic-manual/page/n114/mode/1up'], cas: ['Action report, p. 22', 'https://catalog.archives.gov/id/140065945?objectPage=22'] };
const SAY = [
  [-99, 'A Judy <q>appeared out of the clouds in a very steep dive</q>, with a Corsair on each side.', 'ar', 'The timing of the dive is assumed.'],
  [-6.2, 'All three <q>pulled up sharply short of the water</q>. The Corsairs climbed back into the cloud.', 'ar'],
  [0, 'First shot: 1,500 yards, 040° relative, 150 feet up. The ship swings to port.', 'aa'],
  [4.95, 'The Judy turns right in a <q>Steep bank</q>. The ship checks her swing and comes back to starboard.', 'sk'],
  [10, 'Ten seconds. The 40 mm guns make the first hits.', 'aa'],
  [13, 'The Judy’s bomb falls <q>about 1000yds abeam</q>.', 'wd'],
  [15, 'The Judy comes in from 130° relative, on the ship’s starboard quarter, at 280 knots and 100 feet.', 'aa'],
  ['hit', '1250. The Judy strikes at mount 41, a twin 40 mm just abaft the bridge.', 'ar'],
  ['hit+1.2', 'Worked out: the blow would have rolled the ship about 2½° to port, and shoved her sideways about two inches a second.', 'taic', 'The ship’s record gives no figure.'],
  ['hit+7.5', 'Seven of the crew were killed outright, five of them in or beside the crew of mount 41.', 'cas'],
  ['hit+12', 'The fires were under control in about ten minutes and out in about fifty-five.', 'wd4'],
];
window.onTick = () => {};
function UI(api) {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], { T0, T1, HIT } = api, pct = t => (t - T0) / (T1 - T0) * 100;
  const say = SAY.map(([a, ...r]) => [typeof a === 'string' ? HIT + (+a.split('+')[1] || 0) : a, ...r]);
  const set = (s, a, b) => { const e = $(s); e.style.left = pct(a) + '%'; e.style.width = pct(b) - pct(a) + '%'; }; set('.track .dive', T0, 0); set('.track .fire', 0, HIT); set('.track .aft', HIT, T1);
  $('.ticks').innerHTML = [[T0, 'the dive', 'l'], [0, 'first shot', ''], [4.95, 'turns in', 'm'], [10, 'first hits', 'm'], [13, 'bomb', 'm'], [HIT, '1250', '']].map(([t, n, c]) => `<span class="${c}" style="left:${pct(t)}%"><b>${n}</b></span>`).join('');

  // the plan: north up, the two tracks and the line of bearing between them
  const svg = $('#plan svg'), K = 150 / 2150, X = x => (x + 330) * K, Y = y => (1080 - y) * K, line = (f, a, b) => { let d = ''; for (let t = a; t <= b; t += .25) { const p = f(t); d += (d ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); } return d; };
  const P = t => { const p = api.plane(t).p; return [p.x / 3, -p.z / 3]; }, S = t => { const s = api.ship(t); return [s.x, s.y]; };
  svg.innerHTML = `<path d="${line(P, -1.2, HIT)}" fill="none" stroke="#8fa3b0" stroke-width="1"/><path id="pp" fill="none" stroke="#ffdf9c" stroke-width="2"/><path d="${line(S, -8, HIT)}" fill="none" stroke="#f4f1e6" stroke-width="1.4"/><line id="lb" stroke="#f4f1e6" stroke-width=".8" stroke-dasharray="2 3"/><path id="sh" d="M0 -7L2.4 0L2 5H-2L-2.4 0Z" fill="#f4f1e6"/><path id="pn" d="M0 -5L1 -1L5.5 1V2.2L1 1.6V4L2 5H-2L-1 4V1.6L-5.5 2.2V1L-1 -1Z" fill="#ffdf9c"/>
   <g stroke="#b9c4cb" fill="none"><path d="M${8} 142H${8 + 500 * K}M8 139V145M${8 + 500 * K} 139V145"/><path d="M12 24V8M9 12L12 7L15 12"/></g><g fill="#dbe3e6" font-size="10" font-family="EB Garamond,Georgia,serif" font-style="italic"><text x="8" y="135">500 yards</text><text x="9" y="35">N</text></g>`;
  const pp = svg.querySelector('#pp'), lb = svg.querySelector('#lb'), sh = svg.querySelector('#sh'), pn = svg.querySelector('#pn'), read = $('#plan div');

  let cur = -1, touched = false; const cap = $('#caption'), clock = $('#clock'), scrub = $('#scrub'), play = $('#play'), startB = $('#start'), white = $('#white');
  function tick() {
    const t = api.t, on = api.playing; if (on) touched = true;
    clock.textContent = t < 0 ? 'before' : t <= HIT ? t.toFixed(1) + ' sec' : '1250'; if (document.activeElement !== scrub || on) scrub.value = Math.round((t - T0) / (T1 - T0) * 1000); scrub.setAttribute('aria-valuetext', t < 0 ? 'the dive, before the first shot' : t <= HIT ? t.toFixed(0) + ' seconds after the first shot' : 'after the hit at 1250');
    play.textContent = on ? 'Pause' : t >= T1 - .01 ? 'Restart' : touched ? 'Continue' : 'Start';
    white.style.opacity = touched && ['directed', 'wing'].includes(api.mode) && !api.isFree ? Math.max(0, 1 - (t - T0) / 1.6) ** 1.2 : 0;
    const p = P(Math.min(t, HIT)), s = S(t); pp.setAttribute('d', t > -1 ? line(P, -1.2, Math.min(t, HIT)) : 'M0 0'); lb.setAttribute('x1', X(s[0])); lb.setAttribute('y1', Y(s[1])); lb.setAttribute('x2', X(p[0])); lb.setAttribute('y2', Y(p[1])); const vis = t > -1.2 && t < HIT; lb.style.display = pn.style.display = vis ? '' : 'none';
    sh.setAttribute('transform', `translate(${X(s[0])} ${Y(s[1])}) rotate(${api.ship(t).h})`); pn.setAttribute('transform', `translate(${X(p[0])} ${Y(p[1])}) rotate(${api.plane(Math.min(t, HIT)).h})`);
    if (vis && t >= 0) { const dx = p[0] - s[0], dy = p[1] - s[1], b = ((Math.atan2(dx, dy) * 180 / Math.PI - api.ship(t).h) % 360 + 360) % 360, r = Math.hypot(dx, dy); read.innerHTML = r > 60 ? `${String(Math.round(b)).padStart(3, '0')}° relative<br>${(Math.round(r / 10) * 10).toLocaleString('en-GB')} yards` : ''; } else if (t > HIT) { const b = api.blow(t - HIT); read.innerHTML = `rolled ${Math.abs(b).toFixed(1)}°<br>to ${b >= 0 ? 'port' : 'starboard'}`; } else read.textContent = t < 0 ? 'the dive' : '';
    if (touched) { let i = 0; while (i < say.length - 1 && t >= say[i + 1][0]) i++; if (i !== cur) { cur = i; const [, w, d, x] = say[i]; cap.innerHTML = `<p class="say">${w}</p><p class="src"><a href="${DOC[d][1]}" target="_blank" rel="noopener">${DOC[d][0]}</a>${x ? '. ' + x : ''}</p>`; } }
    document.querySelector('.theatre').classList.toggle('running', on); startB.hidden = touched; startB.style.display = touched ? 'none' : '';
    $$('[data-cam]').forEach(b => b.setAttribute('aria-pressed', !api.isFree && b.dataset.cam === api.mode)); 
  }
  window.onTick = tick;
  const go = () => { touched = true; api.t = T0; api.playing = true; };
  startB.onclick = () => { go(); play.focus({ preventScroll: true }); };
  play.onclick = () => { if (!touched || api.t >= T1 - .01) return go(); api.playing = !api.playing; };
  scrub.oninput = () => { touched = true; api.playing = false; api.t = T0 + scrub.value / 1000 * (T1 - T0); };
  $$('[data-cam]').forEach(b => b.onclick = () => { api.mode = b.dataset.cam; });
  $$('[data-rate]').forEach(b => b.onclick = () => { api.rate = +b.dataset.rate; $$('[data-rate]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  const tog = (s, f) => { const b = $(s); b.onclick = () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); f(v); }; }; tog('#tpath', v => { api.path = v; }); tog('#tcloud', v => { api.clear = !v; });
  const c = $('#c'); let drag = null, pts = new Map(), span = 0;
  c.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (span) api.look(0, 0, Math.log(span / d)); span = d; return; } const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.abs(dx) + Math.abs(dy) < 1) return; drag = [e.clientX, e.clientY]; api.look(dx, dy, 0); });
  const up = e => { pts.delete(e.pointerId); span = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { if (!api.isFree) return; e.preventDefault(); api.look(0, 0, clamp(e.deltaY, -80, 80) * .002); }, { passive: false });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: [14, 0, 0], ArrowRight: [-14, 0, 0], ArrowUp: [0, 12, 0], ArrowDown: [0, -12, 0], '+': [0, 0, -.12], '=': [0, 0, -.12], '-': [0, 0, .12] }[e.key]; if (k) { e.preventDefault(); api.look(...k); } else if (e.key === ' ') { e.preventDefault(); play.click(); } });
}
