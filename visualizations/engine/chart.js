// A chart of positions as the records give them: dots only, never joined. Each place is
// [name, degrees N, minutes, degrees E, minutes, label dx, label dy, text-anchor].
function positionsChart(el, { W = 860, H = 560, west, north, scale = 1500, boats = [], logs = [], seen = [] }) {
  const k = scale, cx = Math.cos((north - H / k / 2) * RAD), X = l => (l - west) * k * cx, Y = l => (north - l) * k, m = (d, f) => d + f / 60, name = v => `${Math.floor(v / 60)}°${String(v % 60).padStart(2, '0')}′`;
  let s = '';
  for (let v = Math.ceil(west * 6) * 10; X(v / 60) < W; v += 10) { const x = X(v / 60); s += `<path d="M${x} 0V${H}" class="g"/><text x="${x + 5}" y="${H - 8}" class="s">${name(v)} E</text>`; }
  for (let v = Math.ceil((north - H / k) * 6) * 10; v / 60 < north; v += 10) { const y = Y(v / 60); s += `<path d="M0 ${y}H${W}" class="g"/><text x="6" y="${y - 6}" class="s">${name(v)} N</text>`; }
  const put = (a, mark, c) => a.map(([n, d, f, e, g, dx, dy, an]) => { const x = X(m(e, g)), y = Y(m(d, f)); return `<g class="${c}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${mark}<text x="${dx}" y="${dy}" text-anchor="${an}">${n}</text></g>`; }).join('');
  s += put(boats, '<path d="M0 -9L8 6H-8Z"/>', 'b') + put(logs, '<path d="M-7 -7L7 7M7 -7L-7 7"/>', 'l') + put(seen, '<circle r="6"/>', 'o');
  const nm = k / 60, bx = W - 40 - 5 * nm; s += `<g class="sc"><path d="M${bx} ${H - 40}h${5 * nm}M${bx} ${H - 46}v12M${bx + 5 * nm} ${H - 46}v12M${W - 40} 66V24M${W - 47} 36l7-14 7 14"/><text ${5 * nm < 90 ? `x="${W - 14}" text-anchor="end"` : `x="${bx}"`} y="${H - 54}">5 nautical miles</text><text x="${W - 40}" y="86" text-anchor="middle">N</text></g>`;
  el.innerHTML = s;
}
