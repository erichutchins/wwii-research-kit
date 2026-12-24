// The running order: when each beat of the page's BEATS begins and ends, and links to the two archives cited most.
const NA = (id, p) => `https://catalog.archives.gov/id/${id}?objectPage=${p}`, JA = c => `https://www.jacar.archives.go.jp/aj/meta/image_${c}`;
function runningOrder() {
  let f = 0, next = null; for (const b of BEATS) { b.f0 = f; b.dur = b.dur || (b.t[1] - b.t[0]) / b.r; f += b.dur; b.f1 = f; } BEATS.total = f;
  for (const b of BEATS.slice().reverse()) if (b.a) next = b; else b.next = next;
}
const beatAt = f => { for (const b of BEATS) if (f < b.f1) return b; return BEATS[BEATS.length - 1]; };
