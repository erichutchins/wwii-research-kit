// Where each side's record puts it. [name, degrees N, minutes, degrees E, minutes, label dx, label dy, text-anchor]
// TODO: the edges (west, north in degrees; scale in pixels to a degree) and the places.
positionsChart(document.querySelector('#chart'), {
  west: 117.8, north: 20.2,
  boats: [['TODO', 20, 0, 118, 0, 14, 6, 'start']],
  logs: [['TODO', 20, 2, 118, 4, 13, 5, 'start']],
});
