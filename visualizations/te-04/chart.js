// The chart of the night: triangles where each boat says she fired, crosses from the ships' logs, circles where TINOSA put her targets.
positionsChart(document.querySelector('#chart'), {
  west: 117.86, north: 21.02,
  boats: [['BANG, 0232', 20, 58, 117, 59, -10, -12, 'end'], ['PARCHE, 0106', 20, 48, 118, 3, 14, 6, 'start'], ['PARCHE, 0127', 20, 48, 118, 2, -13, 6, 'end'], ['TINOSA, 0349', 20, 54.8, 118, 14.9, 14, -4, 'start']],
  logs: [['Toyohi Maru, 0008', 20, 51, 118, 3, 13, 5, 'start'], ['Kinrei Maru, 0109', 20, 42, 118, 1, 13, 5, 'start'], ['Taiyoku Maru, 0237', 20, 56, 118, 4, -13, 5, 'end'], ['Shoryu Maru, 0353', 20, 54, 118, 8, 13, 18, 'start']],
  seen: [['TINOSA’s tanker', 20, 51, 118, 2, -13, 5, 'end'], ['TINOSA’s last target', 20, 55, 118, 12, -4, -13, 'middle']],
});
