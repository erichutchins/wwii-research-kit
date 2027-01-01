// The chart: a triangle where BANG says she fired, crosses where the two Japanese diaries put the ship that was torpedoed.
positionsChart(document.querySelector('#chart'), {
  west: 122.1, north: 25.01, scale: 2400,
  boats: [['BANG fired, 0815', 24, 56, 122, 14.5, 14, 6, 'start']],
  logs: [['No. 2 Tosei Maru torpedoed, in the escort division’s diary', 24, 54, 122, 23, -14, -8, 'end'], ['Tosei Maru torpedoed, 0820, in Minesweeper No. 15’s diary', 24, 52, 122, 23, -14, 18, 'end']],
});
