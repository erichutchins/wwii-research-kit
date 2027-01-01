// The chart of the night: triangles where BANG says she fired, crosses from Nittatsu Maru's log.
positionsChart(document.querySelector('#chart'), {
  west: 118.62, north: 19.55, scale: 950,
  boats: [['BANG, 2156', 19, 26, 118, 45, 14, 2, 'start'], ['BANG, 0253 and 0256', 19, 22, 119, 0, 14, 2, 'start'], ['BANG, 0418', 19, 11, 119, 10, -13, -4, 'end']],
  logs: [['Takegawa Maru hit, 2201', 19, 20, 118, 50, 13, 18, 'start'], ['Nittatsu Maru hit, 0419', 19, 6, 119, 10, -13, 5, 'end']],
});
