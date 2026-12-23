// Starts the scene, or says plainly that this browser can't draw it and leaves the record below it to stand.
(function () {
  const note = document.getElementById('note'), start_ = document.getElementById('start'), fail = why => { start_.hidden = true; note.hidden = false; note.textContent = 'The visualization needs a browser with WebGL 2, and this one could not draw it. The record below is complete without it.'; console.warn(why); };
  start_.hidden = true;
  if (!window.THREE || !THREE.GLTFLoader) return fail('three.js did not load');
  note.textContent = 'Drawing the sea and sky';
  // the records' own model of the submarine; tools/bundle.py writes it into a page that has to work alone, as BALAO
  const glb = typeof BALAO === 'string' ? Promise.resolve(Uint8Array.from(atob(BALAO), c => c.charCodeAt(0)).buffer) : fetch('../../records/models/ss-balao.glb').then(r => { if (!r.ok) throw new Error('the submarine model: ' + r.status); return r.arrayBuffer(); });
  glb.then(b => setTimeout(() => new THREE.GLTFLoader().parse(b, '', g => { try { start(g.scene); start_.hidden = false; note.remove(); } catch (e) { fail(e); } }, fail), 30), fail);
})();
