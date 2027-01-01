// The chart: triangles where each submarine says she fired, crosses from Kuri's and Hatsukari's reports in the Hong Kong fleet's table.
positionsChart(document.querySelector('#chart'), {
  west: 114.35, north: 20.55, scale: 400,
  boats: [['SEAHORSE, 0054', 19, 28, 115, 41, 14, -4, 'start'], ['BANG, 0506', 19, 32.3, 115, 28.5, -13, -6, 'end'], ['SEAHORSE, 1338', 20, 20, 114, 54, -10, -14, 'middle']],
  logs: [['Nitto Maru sunk, 0100', 19, 21, 115, 50, 14, 8, 'start'], ['Kuri attacked, 0515', 19, 22, 115, 43, -13, 16, 'end'], ['Hatsukari attacks a periscope, 1055', 19, 25, 115, 27, -13, 5, 'end'], ['Gyoyu Maru and No. 28 Kyodo Maru sunk, 1345', 20, 18, 115, 2, 14, 8, 'start']],
});
