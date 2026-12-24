// Where the reports put the two ships when they were hit. Marks only, never joined: no report gives a track.
// [name, degrees N, minutes, degrees W, minutes, label dx, label dy, text-anchor]
{
  const W = 860, H = 440, west = -6.21, north = 36.2, k = 1070, cx = Math.cos(36 * RAD), X = l => (l - west) * k * cx, Y = l => (north - l) * k, name = v => `${Math.floor(v / 60)}°${String(v % 60).padStart(2, '0')}′`, half = document.querySelector('#chart');
  let s = COASTS.map(c => `<path class="land" d="M${c.map(([e, n]) => `${X(e).toFixed(1)} ${Y(n).toFixed(1)}`).join('L')}Z"/>`).join('');
  for (let v = Math.ceil(west * 6) * 10; X(v / 60) < W; v += 10) { const x = X(v / 60).toFixed(1); s += `<path d="M${x} 0V${H}" class="g"/><text x="${+x + 5}" y="${H - 8}" class="s">${name(-v)} W</text>`; }
  for (let v = Math.ceil((north - H / k) * 6) * 10; v / 60 < north; v += 10) { const y = Y(v / 60).toFixed(1); s += `<path d="M0 ${y}H${W}" class="g"/><text x="6" y="${y - 6}" class="s">${name(v)} N</text>`; }
  const put = (a, mark, c) => a.map(([n, d, f, e, g, dx, dy, an]) => `<g class="${c}" transform="translate(${X(-e - g / 60).toFixed(1)} ${Y(d + f / 60).toFixed(1)})">${mark}<text x="${dx}" y="${dy}" text-anchor="${an}">${n}</text></g>`).join('');
  s += [['Spain', -5.72, 36.13], ['Morocco', -5.6, 35.815], ['Tarifa', -5.6, 36.035], ['Tangier', -5.83, 35.755], ['Gibraltar', -5.4, 36.155]].map(([n, e, l]) => `<text class="s" x="${X(e)}" y="${Y(l)}" text-anchor="middle">${n}</text>`).join('');
  s += put([['REGENT LION, 1055', 35, 56.5, 5, 46.5, 13, -3, 'start'], ['MICHAEL J. STONE, 1058', 35, 56, 5, 46.5, 13, 16, 'start']], '<circle r="5" style="fill:var(--fire);stroke:none"/>', 'l');
  s += put([['SOLAR’s for both', 35, 57, 5, 50, -12, -4, 'end'], ['Survivors’, MICHAEL J. STONE', 35, 55, 5, 51, -12, 12, 'end']], '<circle r="5"/>', 'o');
  s += put([['KEARNY, noon', 35, 58.5, 5, 27, 0, 24, 'middle']], '<path d="M0 -9L8 6H-8Z"/>', 'b');
  const nm = k / 60, bx = W - 40 - 5 * nm; s += `<g class="sc"><path d="M${bx} ${H - 40}h${5 * nm}M${bx} ${H - 46}v12M${bx + 5 * nm} ${H - 46}v12M${W - 40} 66V24M${W - 47} 36l7-14 7 14"/><text x="${W - 14}" text-anchor="end" y="${H - 54}">5 nautical miles</text><text x="${W - 40}" y="86" text-anchor="middle">N</text></g>`;
  half.innerHTML = s;
}
