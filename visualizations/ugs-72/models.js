// The ships of this page and the ground. Lengths and profiles of the American ships are the plates' in records/silhouettes/silhouettes.yml:
//   Liberty: ONI 208 (April 1942), p. 44-A, 438 ft. Destroyer escort: ONI 222-US, p. 117, BUCKLEY class, 305 ft 11 in by 36 ft 10 in.
//   Destroyer: BENSON and LIVERMORE classes, FM 30-50 (1943), 348 ft. Tankers: ONI 208-J (Revised), p. 287, 447 ft by 57 ft, a Japanese
//   ship of the same arrangement and about the size. The tug is drawn by eye. Breadths above the deck and all below the water are ours.
const BLUE = { hull: '#76828a', house: '#7d8990', floor: '#4a5359' }, GREY = { hull: '#6d7274', house: '#7b8081', floor: '#5a4b42' };
const buildLiberty = () => plateShip({ ...GREY,
  L: 438, B: 57, draft: 27, deck: [[0, 24.7], [47, 24.7], [47, 20], [159, 18.8], [240, 17.5], [300, 17], [340, 18], [398, 21], [398, 24], [438, 26.6]], bul: [[47, 159], [240, 398]],
  parts: [['box', 28, 40, 31, 24, 11], ['box', 6, 20, 27.5, 24.4, 7, '#4c5052'], ['gun', 13, 27.5, -1, 17],
    ['hatch', 62, 97, 10], ['hatch', 124, 153, 10], ['mast', 111, 75.4, 18, 1.7], ['box', 108.5, 113.5, 31, 29, 13], ['box', 107, 116, 26, 18.5, 5],
    ['box', 159.2, 240, 26.4, 15, 27], ['box', 169.5, 238.5, 33.3, 26.4, 20], ['box', 199, 238.5, 40.3, 33.3, 17], ['box', 222, 238, 47, 40.3, 13], ['box', 229, 241.4, 41, 40.3, 27, '#5a4b42'], ['box', 238.3, 238.7, 45.6, 42.8, 12, '#0a0c0d'], ['stack', 208.5, 220, 57.6, 40, 5.2], ['boat', 173, 196, 42, 23.5],
    ['mast', 178.7, 43, 26, .5, 21], ['mast', 188.4, 43, 26, .5, 21], ['hatch', 245, 268, 10], ['mast', 275, 77.8, 17, 1.7], ['box', 272.5, 277.5, 31, 29, 13], ['hatch', 288, 334, 10], ['mast', 347, 84, 17.5, 1.7], ['box', 344.5, 349.5, 31, 29, 13], ['hatch', 358, 392, 9], ['box', 401.4, 408, 28.6, 23.8, 5],
    ['rod', 109, 30, 9, 66, 43, 10, .5], ['rod', 109, 30, -9, 66, 43, -10, .5], ['rod', 113, 30, 9, 152, 42, 10, .5], ['rod', 113, 30, -9, 152, 42, -10, .5], ['rod', 273, 30, 9, 246, 44, 10, .5], ['rod', 273, 30, -9, 246, 44, -10, .5], ['rod', 277, 30, 9, 330, 42, 10, .5], ['rod', 277, 30, -9, 330, 42, -10, .5], ['rod', 349, 30, 9, 390, 43, 9, .5], ['rod', 349, 30, -9, 390, 43, -9, .5]] });
const tanker = c => plateShip({ ...c,
  L: 447, B: 57, draft: 28.5, deck: [[0, 25.5], [118, 25], [119, 16], [270, 16], [270, 25], [283, 25], [283, 16.5], [395, 18], [400, 24], [447, 30.5]], bul: [[405, 445]],
  parts: [['box', 38, 120, 32.5, 24.5, 24], ['box', 56, 96, 40, 32.5, 15], ['stack', 64, 76, 60, 38, 5.6], ['mast', 46, 41, 31, 1.4, 12], ['mast', 107.5, 41, 25, 1.6, 12], ['boat', 88, 112, 42, 21], ['hatch', 135, 250, 5], ['box', 119, 270, 25.6, 24.8, 2.4, '#5a4b42'], ['box', 262, 290, 33, 16.5, 25], ['box', 266, 289, 45, 33, 17], ['box', 270, 288, 52, 45, 12], ['box', 287.8, 288.2, 50.4, 47.6, 11, '#0a0c0d'], ['mast', 268, 76, 45, 1], ['box', 283, 398, 25.6, 24.8, 2.4, '#5a4b42'], ['hatch', 300, 385, 5],
    ['mast', 195, 76, 16, 1.5], ['mast', 352, 80, 17, 1.5], ['mast', 420, 40, 25, 1.4, 6], ['box', 6, 20, 28, 25, 7, '#4c5052'], ['gun', 13, 28, -1, 17], ...[140, 165, 225, 250, 310, 335, 375].map(x => ['mast', x, 25, 16, .7])] });
const buildBuckley = () => plateShip({ ...BLUE,
  L: 306, B: 36.8, draft: 10, plan: WARSHIP_PLAN, deck: [[0, 10.6], [76, 11.2], [150, 12.4], [232, 16.5], [306, 21.3]],
  parts: [['box', 1.5, 21, 15.6, 10.8, 6, '#4a5257'], ['box', 24, 35, 14.5, 11, 14], ['box', 40, 47, 14.8, 11, 14], ['box', 49.8, 71.8, 20.6, 11, 7], ['gun', 61, 20.6, -1, 13], ['box', 76, 232, 20.1, 11, 10.5], ['box', 82, 92, 25.5, 20, 5], ['box', 99.2, 118.4, 24.3, 20, 5], ['box', 101.6, 104.5, 30, 24.3, 2], ['mast', 108.5, 53.6, 24.2, .5], ['box', 123.7, 140, 24.3, 20, 6], ['box', 147, 182.6, 24.9, 20, 7], ['stack', 157.5, 171.5, 46.6, 24.5, 4.6],
    ['box', 190.2, 232.4, 30, 20, 9], ['box', 200.2, 225.6, 38, 30, 7], ['box', 211.3, 222.5, 42.8, 38, 4.5], ['box', 225.4, 225.8, 36.6, 34, 6, '#0a0c0d'], ['box', 197.4, 206.5, 43.6, 38, 3], ['mast', 192.4, 85.5, 30, .75], ['rod', 192, 75, -8, 192, 75, 8, .25], ['box', 189, 195, 71, 69.6, 1.6], ['box', 232.4, 253.1, 24.9, 16, 7], ['gun', 239, 24.9, 1, 13], ['box', 254, 259, 23.7, 17, 6], ['gun', 268, 18.4, 1, 13], ['boat', 140, 158, 27, 13]] });
const buildBenson = () => plateShip({ ...BLUE,
  L: 348, B: 36, draft: 12, plan: WARSHIP_PLAN, deck: [[0, 10.4], [150, 10.6], [168, 11], [168, 18.4], [290, 18.8], [348, 23]],
  parts: [['box', 2, 20, 15.7, 10.4, 6, '#4a5257'], ['box', 27, 42.5, 20, 10.4, 6], ['rod', 28, 16, 0, 10, 17, 0, .4], ['box', 46, 112, 20, 10.4, 7.5], ['box', 60, 80, 28.4, 20, 5.5], ['rod', 61, 25, 0, 46, 26, 0, .4], ['box', 85, 104, 24, 20, 5], ['mast', 105.5, 39, 20, .7], ['box', 114, 146, 20.6, 10.4, 9], ['stack', 143.8, 156, 46, 20, 5], ['box', 157, 190, 24, 11, 8], ['stack', 190, 201.6, 48, 18, 5], ['boat', 168, 188, 27, 14],
    ['box', 204, 253, 27.5, 18, 10], ['box', 214, 250, 37, 27.5, 8], ['box', 219, 243, 47.4, 37, 6], ['box', 243, 243.4, 45.6, 43, 5, '#0a0c0d'], ['box', 223, 231, 62, 47.4, 4], ['mast', 209.5, 92, 27, .85], ['rod', 209, 78, -9, 209, 78, 9, .28], ['box', 252, 276, 27.4, 18, 7], ['box', 255, 272, 36.8, 27.4, 5.5], ['rod', 270, 33, 0, 290, 34, 0, .4], ['box', 290, 308, 27.5, 18.8, 5.5], ['rod', 306, 24.4, 0, 326, 25.4, 0, .4]] });
const buildTug = () => plateShip({ ...GREY, hull: '#5f676b', house: '#7d8386',
  L: 200, B: 38, draft: 15, deck: [[0, 9], [92, 9.4], [92, 17], [200, 23]], bul: [[120, 199]],
  parts: [['box', 74, 160, 17.5, 9, 12], ['box', 88, 150, 25.5, 17.5, 10], ['box', 126, 149, 34, 25.5, 8], ['box', 148.8, 149.2, 32, 29.4, 7, '#0a0c0d'], ['stack', 100, 113, 47, 25, 5.2], ['mast', 122, 74, 25, .9], ['boat', 92, 112, 33, 14], ['mast', 64, 16, 9, 1.4, 3], ['rod', 64, 14, 0, -72, 27, 2, .35], ['rod', 64, 14, 0, -72, 27, -2, .35]] });
// ---- the ground: a grid of real heights, smoothed over, drawn from a place in the middle. The coarse one leaves out what the fine one covers
function buildGround(D, lat, lon, hole) {
  const o = [lat, lon], n = D.nx, H = (i, j) => { const c = D.h.charCodeAt(clamp(j, 0, D.ny - 1) * n + clamp(i, 0, n - 1)); return (c === 126 ? 57 : c - 35) * D.step * 3.2808; }, W = i => D.w + (D.e - D.w) * i / (n - 1), Y = j => D.n - (D.n - D.s) * j / (D.ny - 1), a = AT(D.n, D.w, o), b = AT(D.s, D.e, o), dx = (b[0] - a[0]) / (n - 1), dz = (b[1] - a[1]) / (D.ny - 1);
  const pos = [], nor = [], col = [], ix = [], c = new THREE.Color(), fine = D.step < 10;
  for (let j = 0; j < D.ny; j++) for (let i = 0; i < n; i++) {
    const h = H(i, j), gx = (H(i + 1, j) - H(i - 1, j)) / (2 * dx), gz = (H(i, j + 1) - H(i, j - 1)) / (2 * dz), l = Math.hypot(gx, 1, gz), s = Math.hypot(gx, gz), k = ((i * 73 + j * 151) % 17) / 17;
    pos.push(a[0] + dx * i, h || -25, a[1] + dz * j); nor.push(-gx / l, 1 / l, -gz / l);
    c.set(fine ? s > .95 ? '#a39d8e' : s > .6 ? '#8b8a74' : h > 200 ? '#66704f' : '#8c8672' : s > .42 ? '#5e6249' : h > 1400 ? '#666c50' : h > 260 ? '#5f6d45' : '#77794f').multiplyScalar(.88 + .24 * k).convertSRGBToLinear(); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < D.ny - 1; j++) for (let i = 0; i < n - 1; i++) { const q = j * n + i; if (!(H(i, j) || H(i + 1, j) || H(i, j + 1) || H(i + 1, j + 1))) continue; if (hole && W(i) > hole.w && W(i + 1) < hole.e && Y(j) < hole.n && Y(j + 1) > hole.s) continue; ix.push(q, q + n, q + n + 1, q, q + n + 1, q + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); return g;
}
