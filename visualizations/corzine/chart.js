// Where the reports put him, BANG and the launch. Dots only, never joined: no report gives a track.
// [name, degrees N, minutes, degrees E, minutes, label dx, label dy, text-anchor]
{
  const W = 860, H = 330, west = 122.45, north = 25.13, k = 212, cx = Math.cos(24.4 * RAD), X = l => (l - west) * k * cx, Y = l => (north - l) * k, name = v => `${Math.floor(v / 60)}°${String(v % 60).padStart(2, '0')}′`, half = document.querySelector('#chart');
  let s = COASTS.map(c => `<path class="land" d="M${c.map(([e, n]) => `${X(e).toFixed(1)} ${Y(n).toFixed(1)}`).join('L')}Z"/>`).join('');
  for (let v = Math.ceil(west * 2) * 30; X(v / 60) < W; v += 30) { const x = X(v / 60).toFixed(1); s += `<path d="M${x} 0V${H}" class="g"/><text x="${+x + 5}" y="${H - 8}" class="s">${name(v)} E</text>`; }
  for (let v = Math.ceil((north - H / k) * 2) * 30; v / 60 < north; v += 30) { const y = Y(v / 60).toFixed(1); s += `<path d="M0 ${y}H${W}" class="g"/><text x="6" y="${y - 6}" class="s">${name(v)} N</text>`; }
  const put = (a, mark, c) => a.map(([n, d, f, e, g, dx, dy, an]) => `<g class="${c}" transform="translate(${X(e + g / 60).toFixed(1)} ${Y(d + f / 60).toFixed(1)})">${mark}<text x="${dx}" y="${dy}" text-anchor="${an}">${n}</text></g>`).join('');
  s += [['Iriomote', 123.82, 24.5], ['Ishigaki', 124.17, 24.66], ['Miyako', 125.33, 25.0], ['Yonaguni', 122.99, 24.51]].map(([n, e, l]) => `<text class="s" x="${X(e)}" y="${Y(l)}" text-anchor="middle">${n}</text>`).join('');
  s += put([['BANG, noon, 21 April', 24, 34, 122, 47, 12, -8, 'start'], ['BANG, noon, 22 April', 24, 3, 124, 16, 13, 6, 'start']], '<path d="M0 -9L8 6H-8Z"/>', 'b');
  s += put([['The raft, 1730', 24, 22, 124, 30, 13, 6, 'start']], '<circle r="6"/>', 'o') + put([['Four Hellcats launched, 1530', 24, 27, 126, 45, -13, 5, 'end']], '<path d="M-7 -7L7 7M7 -7L-7 7"/>', 'l');
  const nm = k / 60, bx = W - 40 - 20 * nm; s += `<g class="sc"><path d="M${bx} ${H - 40}h${20 * nm}M${bx} ${H - 46}v12M${bx + 20 * nm} ${H - 46}v12M${W - 40} 66V24M${W - 47} 36l7-14 7 14"/><text x="${W - 14}" text-anchor="end" y="${H - 54}">20 nautical miles</text><text x="${W - 40}" y="86" text-anchor="middle">N</text></g>`;
  half.innerHTML = s;
}
