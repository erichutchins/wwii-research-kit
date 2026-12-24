// The page round the scene: the clock, the words with their sources, the plan, the chapters and the controls.
window.onTick = () => {};
function UI(api) {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], total = BEATS.total, pct = f => f / total * 100;
  const cards = BEATS.filter(b => b.card), hhmmss = v => { const s = (v + 86400) % 86400; return [Math.floor(s / 3600), Math.floor(s / 60) % 60, Math.floor(s) % 60].map(v => String(v).padStart(2, '0')); };

  // chapters on the scrubber and as buttons
  $('#segs').innerHTML = cards.map((c, i) => `<i style="left:${pct(c.f0)}%;width:${pct((cards[i + 1] || { f0: total }).f0 - c.f0)}%"></i>`).join('');
  $('#chapters').innerHTML = cards.map((c, i) => `<button type="button" id="ch${i}" data-f="${c.f0}"><b>${c.time}</b> ${c.who}</button>`).join('');

  // names over the ships, placed each frame
  const tags = $('#tags'), pool = Array.from({ length: 10 }, () => { const d = document.createElement('div'); d.hidden = true; tags.append(d); return d; }), skyPool = Array.from({ length: 18 }, () => { const d = document.createElement('div'); d.className = 'star'; d.hidden = true; tags.append(d); return d; }), v = new THREE.Vector3();

  // the plan: north up, the ships and the torpedoes' tracks, one view for each attack
  const svg = $('#plan svg'), W = 170, views = {};
  for (const [k, A] of Object.entries(ACTS)) {
    const pts = [], bs = BEATS.filter(b => b.a === k), aimed = A.ships.filter(s => s.hits), hit = aimed.length ? aimed : A.ships.filter(s => KINDS[s.kind].merchant); for (const b of bs) for (const q of [0, .5, 1]) { const t = mix(b.t[0], b.t[1], q); if (A.show.from === undefined ? t > 420 : t < A.show.from) continue; for (const s of [A.sub, ...hit]) { if (!shown(A, s, t)) continue; const p = s.at(t); pts.push([p.x, p.z]); } }
    const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), a = [Math.min(...xs), Math.min(...zs)], c = [Math.max(...xs), Math.max(...zs)], span = Math.max(c[0] - a[0], c[1] - a[1], 5400) * 1.22; views[k] = { x: (a[0] + c[0]) / 2, z: (a[1] + c[1]) / 2, k: W / span };
  }
  let planAct = null;
  function plan(s) {
    const A = s.A, v = views[A.key], lead = A.show.away && A.ships.find(o => o.id === A.show.main(s.t)).at(s.t), w = lead && Math.max(Math.abs(lead.x - v.x), Math.abs(lead.z - v.z)) * v.k > W / 2 - 14 ? { x: lead.x, z: lead.z, k: v.k } : v, X = x => ((x - w.x) * w.k + W / 2).toFixed(1), Y = z => ((z - w.z) * w.k + W / 2).toFixed(1), t = s.t;
    if (planAct !== A.key) { planAct = A.key; const far = 1000 * YD * w.k < 14, bar = (far ? 12152 : 1000 * YD) * w.k, bx = SHOW.barRight ? W - 9 - Math.max(bar, 46) : 8; svg.innerHTML = `<g id="pt"></g><g id="ps"></g><g stroke="#b9c1bd" fill="none"><path d="M${bx} ${W - 9}h${bar.toFixed(1)}M${bx} ${W - 12}v6M${(bx + bar).toFixed(1)} ${W - 12}v6"/><path d="M12 25V9M9 13l3-5 3 5"/></g><g fill="#dfe0d6" font-size="11.5"><text x="${bx}" y="${W - 15}">${far ? '2 miles' : '1,000 yards'}</text><text x="18" y="18">N</text></g>`; }
    svg.querySelector('#pt').innerHTML = A.torps.filter(k => t >= k.tf && t < k.end + 25).map(k => { const e = torpAt(k, t); return `<path d="M${X(k.S[0])} ${Y(k.S[1])}L${X(e[0])} ${Y(e[1])}" stroke="#ff8a66" stroke-width="1.1"/>`; }).join('');
    svg.querySelector('#ps').innerHTML = A.all.filter(o => shown(A, o, t) && !o.rides && !KINDS[o.kind].land).map(o => { const p = o.at(t), me = o.kind === 'boat'; if (o.floats) return `<circle cx="${X(p.x)}" cy="${Y(p.z)}" r="2.6" fill="#ffb84a"/>`; const h = o.hits && t >= o.hits[0][0]; return `<path transform="translate(${X(p.x)} ${Y(p.z)}) rotate(${p.h.toFixed(1)})" d="${me ? 'M0 -8L2.4 0L2 6H-2L-2.4 0Z' : KINDS[o.kind].merchant ? 'M0 -6.5L2 -2.5V5.5H-2V-2.5Z' : 'M0 -4.5L1.4 -1V4H-1.4V-1Z'}" fill="${me ? '#f2ecd9' : h ? '#ff7a52' : '#8ea3a6'}"/>`; }).join('');
  }

  // the view from overhead: every ship named, and a key with north and the scale
  function chartNames(s) {
    const px = api.ftPx(), A = s.A, half = k => KINDS[k].half * KINDS[k].big;
    return A.all.filter(o => shown(A, o, s.t) && !o.rides && !KINDS[o.kind].land).map(o => { const p = o.at(s.t), told = BEATS.flatMap(k => k.a === A.key && k.tags || []).filter(k => k[0] === o.id).pop(), me = o.kind === 'boat', n = me ? A.show.boat + (A.show.depth && A.show.depth(s.t) < -20 ? ', submerged' : '') : SHOW.names[o.id] || o.hits && told && told[1] || KINDS[o.kind].name; const fate = !o.hits || s.t < o.hits[0][0] ? '' : !api.posOf(o.id) ? ', sunk' : o.fate === 'unknown' ? ', perhaps hit' : ', hit'; return [o.id, n + fate, me ? 'me' : o.hits ? 'aim' : 'min', half(o.kind) * Math.abs(Math.cos(p.h * RAD)) / px + 2, half(o.kind) * Math.abs(Math.sin(p.h * RAD)) / px + 4, p]; }).filter(k => k[1]).sort((a, b) => (a[2] === 'min') - (b[2] === 'min'));
  }
  const key = $('#key'); let keyed = '';
  function chartKey(s) {
    const on = api.chart && begun && !s.b.card; key.hidden = !on; svg.style.display = on ? 'none' : ''; $('#time').classList.toggle('bare', on); if (!on) return;
    const w = (1000 * YD / api.ftPx()).toFixed(0), k = w + s.A.key; if (k === keyed) return; keyed = k; key.innerHTML = `<svg width="${Math.max(+w + 34, 110)}" height="34" aria-hidden="true"><path d="M8 32V4M3 11l5-8 5 8M28 26h${w}M28 21v10M${28 + +w} 21v10" fill="none" stroke="currentColor" stroke-width="1.6"/><text x="16" y="13" fill="currentColor">N</text><text x="28" y="16" fill="currentColor">1,000 yards</text></svg>${SHOW.key || `<p>Merchant ships are drawn three times life size,<br>submarines and escorts five times.</p><p><i></i>Torpedo tracks <i class="w"></i>Wakes${!s.A.show.gunfire ? '' : ' <i class="d"></i>Gunfire'}</p>`}`;
  }

  if (!Object.values(ACTS).some(A => !A.day)) for (const id of ['#cam5', '#tdark']) $(id).hidden = true;      // no stars to see, and nothing brightened
  let cur = null, begun = false, wasMode = ''; const cap = $('#caption'), clock = $('#clock'), rate = $('#rate'), scrub = $('#scrub'), play = $('#play'), startB = $('#start'), card = $('#card'), scope = $('#scope'), theatre = $('.theatre');
  function words(b) { const d = DOC[b.src]; return `<a href="${d[1]}" target="_blank" rel="noopener">${d[0]}</a>${b.more ? '. ' + b.more : ''}`; }
  function tick(s, cam) {
    const b = s.b, f = api.F, on = api.playing, c = hhmmss(SHOW.acts[s.n.a].clock + s.t);
    if (b !== cur) { cur = b; if (begun || on) { if (b.card) cap.innerHTML = ''; else cap.innerHTML = `<p class="say">${b.say}</p><p class="src">${words(b)}</p>`; } $$('#chapters button').forEach((e, i) => e.setAttribute('aria-pressed', begun && f >= cards[i].f0 - .01 && f < (cards[i + 1] || { f0: 1e9 }).f0 - .01)); if (b.card) card.innerHTML = `<div><h2><b>${b.time}</b> ${b.who}</h2><p>${b.words}</p><p class="src">${words(b)}</p></div>`; }
    const o = b.card && begun ? Math.min(1, (f - b.f0) / .5 + (b === BEATS[0] ? 1 : 0), (b.f1 - f) / .9) : 0; card.style.opacity = o; card.style.visibility = o > .01 ? 'visible' : 'hidden';
    clock.innerHTML = `${c[0]}${c[1]}<small>:${c[2]}</small>`; const r = b.a ? b.r * api.rate : 1; rate.textContent = !b.a ? '' : Math.abs(r - 1) < .08 ? 'real time' : `${r < 10 ? +r.toFixed(1) : Math.round(r)}× real time`; if (b.a && r < .92) rate.textContent = Math.abs(r - .5) < .03 ? 'half real time' : r < .3 ? `1/${Math.round(1 / r)} real time` : `${r.toFixed(1)}× real time`;
    if (document.activeElement !== scrub || on) scrub.value = Math.round(f / total * 2000); scrub.setAttribute('aria-valuetext', `${c[0]}${c[1]} ${SHOW.time}, ${s.n.a ? cards.filter(k => k.f0 <= f + .01).pop().who : ''}`);
    play.textContent = on ? 'Pause' : f >= total - .05 ? 'Again' : 'Play'; theatre.classList.toggle('running', begun); startB.hidden = begun; scope.hidden = !(s.n.scope && begun && !b.card && api.mode === 'directed' && !api.isFree);
    const m = api.isFree ? '' : api.mode; if (m !== wasMode) { wasMode = m; $$('[data-cam]').forEach(e => e.setAttribute('aria-pressed', e.dataset.cam === m)); }
    // tags
    const list = b.a && begun && (api.mode !== 'sky' || api.isFree) && $('#tnames').getAttribute('aria-pressed') === 'true' ? (api.chart ? chartNames(s) : b.tags || []) : [], pl = $('#plan'), px = pl.offsetLeft, py = pl.offsetTop + pl.offsetHeight; const w = tags.clientWidth, h = tags.clientHeight, used = [];
    chartKey(s);
    pool.forEach((e, i) => { const g = list[i]; const p = g && (g[5] || api.posOf(g[0])); if (!p) { e.hidden = true; return; } const o = s.A.all.find(q => q.id === g[0]), up = KINDS[o.kind].tag, y = api.chart ? 0 : up ? p.y + up : g[0] === 'boat' ? 62 : 112; e.className = g[2] || ''; v.set(p.x, y, p.z).project(cam); if (v.z > 1 || Math.abs(v.x) > .96 || Math.abs(v.y) > .95) { e.hidden = true; return; } if (e.textContent !== g[1]) e.textContent = g[1]; e.hidden = false; const ew = e.offsetWidth; let x = (v.x + 1) / 2 * w, yy = (1 - v.y) / 2 * h - 30 - (g[3] || 0); const hits = (a, b) => used.some(u => Math.abs(u[0] - a) < (u[2] + ew) / 2 + 6 && Math.abs(u[1] - b) < 27); if (api.chart) { const cy = (1 - v.y) / 2 * h, free = [[x, yy], [x, cy + g[3] + 5], [x + g[4] + ew / 2, cy - 13], [x - g[4] - ew / 2, cy - 13], [x + ew / 2, yy], [x - ew / 2, cy + g[3] + 5]].find(k => !hits(...k) && k[0] - ew / 2 > 2 && k[0] + ew / 2 < w - 2); if (free) [x, yy] = free; else if (g[2] === 'min') { e.hidden = true; return; } } else for (const u of used) if (Math.abs(u[0] - x) < (u[2] + ew) / 2 + 6 && Math.abs(u[1] - yy) < 28) yy = u[1] - 29; if (x + ew / 2 > px && yy < py) { e.hidden = true; return; } used.push([x, yy, ew]); e.style.transform = `translate(${clamp(x - ew / 2, 4, w - ew - 4).toFixed(1)}px,${Math.max(yy, 4).toFixed(1)}px)`; });
    // the stars' names, in the view that looks up
    const up = !s.A.day && api.mode === 'sky' && !api.isFree && begun && !b.card && $('#tnames').getAttribute('aria-pressed') === 'true', N = NIGHT[s.n.a], all = up ? [...NAMED.map(k => [k[0], ...starDir(k[1], k[2], N)]), ...N.planets.map(k => { const d = moonDir([k[1], k[2]]); return [k[0], d.x, d.y, d.z]; })] : [];
    skyPool.forEach((e, i) => { const g = all[i]; e.hidden = true; if (!g || g[2] < .03) return; v.set(g[1], g[2], g[3]).multiplyScalar(5e4).add(cam.position).project(cam); if (v.z > 1 || Math.abs(v.x) > .95 || Math.abs(v.y) > .95) return; const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h; if (x + 110 > px && y < py + 10 || y > h * .78 && x < w * .6) return; if (e.textContent !== g[0]) e.textContent = g[0]; e.hidden = false; e.style.transform = `translate(${(x + 9).toFixed(1)}px,${(y - 11).toFixed(1)}px)`; });
    plan(s);
  }
  window.onTick = tick;
  const begin = () => { begun = true; cur = null; };
  const go = f => { begin(); api.F = f; api.playing = true; };
  startB.onclick = () => { go(0); play.focus({ preventScroll: true }); };
  play.onclick = () => { if (!begun || api.F >= total - .05) return go(0); api.playing = !api.playing; };
  scrub.oninput = () => { begin(); api.playing = false; api.F = scrub.value / 2000 * total; };
  $$('#chapters button').forEach(b => b.onclick = () => go(+b.dataset.f + .01));
  $$('[data-cam]').forEach(b => b.onclick = () => { begin(); api.mode = b.dataset.cam; });
  $$('[data-rate]').forEach(b => b.onclick = () => { api.rate = +b.dataset.rate; $$('[data-rate]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
  const tog = (s, f) => { const b = $(s); if (b) b.onclick = () => { const v = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', v); f(v); }; };
  tog('#tmarks', v => { api.marks = v; }); tog('#tnames', () => api.redraw()); tog('#tdark', v => { api.dark = v; });
  const c = $('#c'); let drag = null, pts = new Map(), span = 0;
  c.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (span) api.look(0, 0, Math.log(span / d)); span = d; return; } const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.abs(dx) + Math.abs(dy) < 1) return; drag = [e.clientX, e.clientY]; begin(); api.look(dx, dy, 0); });
  const up = e => { pts.delete(e.pointerId); span = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  c.addEventListener('wheel', e => { if (!api.isFree) return; e.preventDefault(); api.look(0, 0, clamp(e.deltaY, -80, 80) * .002); }, { passive: false });
  c.addEventListener('keydown', e => { const k = { ArrowLeft: [14, 0, 0], ArrowRight: [-14, 0, 0], ArrowUp: [0, 12, 0], ArrowDown: [0, -12, 0], '+': [0, 0, -.12], '=': [0, 0, -.12], '-': [0, 0, .12] }[e.key]; if (k) { e.preventDefault(); begin(); api.look(...k); } else if (e.key === ' ') { e.preventDefault(); play.click(); } });
  api.begin = begin;
}
