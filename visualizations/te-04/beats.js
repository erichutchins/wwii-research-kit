// What each stretch shows, how fast its clock runs, and the words under it with their sources.
// Times are Tokyo time (zone I), the convoy's own. BANG's clocks read an hour later and TINOSA's an hour earlier.
const DOC = {
  b10: ['BANG’s patrol report, scan p. 10', NA(74802746, 10)], b11: ['BANG’s patrol report, scan p. 11', NA(74802746, 11)], b25: ['BANG’s attack sheet, scan p. 25', NA(74802746, 25)], b26: ['BANG’s attack sheet, scan p. 26', NA(74802746, 26)],
  p10: ['PARCHE’s patrol report, scan p. 10', NA(74828582, 10)], p11: ['PARCHE’s patrol report, scan p. 11', NA(74828582, 11)], p20: ['PARCHE’s attack sheet, scan p. 20', NA(74828582, 20)], p22: ['PARCHE’s attack sheet, scan p. 22', NA(74828582, 22)],
  t13: ['TINOSA’s patrol report, scan pp. 13–14', NA(74856363, 13)], t14: ['TINOSA’s patrol report, scan p. 14', NA(74856363, 14)], t15: ['TINOSA’s patrol report, scan p. 15', NA(74856363, 15)], t16: ['TINOSA’s patrol report, scan p. 16', NA(74856363, 16)], t17: ['TINOSA’s patrol report, scan p. 17', NA(74856363, 17)],
  wdr: ['Bureau of Ships, War Damage Report 58, section XV', 'https://www.ibiblio.org/hyperwar/USN/rep/WDR/WDR58/WDR58-15.html'],
  loss: ['1st Surface Escort Division’s loss table, May 1944, p. 26', JA('C08030140700')], toyohi: ['Toyohi Maru’s own log, p. 53', JA('C08050105600')], kinrei: ['Kinrei Maru’s own log, p. 30', JA('C08050104500')], taiyoku: ['Taiyoku Maru’s own log, pp. 10–11', JA('C08050105400')], shoryu: ['Shoryu Maru’s own log, p. 4', JA('C08050104900')],
};
// The keys of a beat are in visualizations/README.md.
const BEATS = [
  { card: 'tinosa2', dur: 6, time: '0009', who: 'TINOSA', words: 'TINOSA sighted the convoy at dawn on 3 May, called PARCHE and BANG in, and trailed it. That night PARCHE sent BANG to the port flank, and TINOSA eased over to starboard to leave her room.', src: 't13' },
  { a: 'tinosa2', t: [-70, -34], r: 4.5, cam: 'convoy', say: 'Convoy TE-04: six ships, bound for Japan with iron ore, and their escorts. The moon is high and bright.', src: 'loss', more: 'How the ships stood is worked out from TINOSA’s firing; the rest is assumed.', tags: [['toyohi', 'Toyohi Maru']] },
  { a: 'tinosa2', t: [-32, -19], r: 1.7, cam: 'scope', say: '<q>Picked out tanker leading starboard column for first target. Target was silhouetted perfectly with moonlight.</q> She was Toyohi Maru, with 11,350 tons of ore.', src: 't15', scope: 1 },
  { a: 'tinosa2', t: [-3, 13], r: 1.6, cam: 'under', say: '0009 and 16 seconds. TINOSA, at periscope depth, fires three torpedoes from 1,600 yards.', src: 't15' },
  { a: 'tinosa2', t: [25, 60], r: 6.5, cam: 'chase', say: 'About a minute to run, some ten feet down, at 44 knots.', src: 't15', more: 'The speed is worked out from the range and the time of the hit.' },
  { a: 'tinosa2', t: [63, 86], r: 1.6, cam: 'hitA', say: '<q>Observed first hit in Tanker under her bridge followed by a second hit under her bow.</q>', src: 't15' },
  { a: 'tinosa2', t: [94, 107], r: 1.5, cam: 'scopeB', say: '0010 and 53 seconds. A hit in the ship astern of her.', src: 't15', scope: 1 },
  { a: 'tinosa2', t: [150, 176], r: 3, cam: 'far', say: 'A torpedo that had missed runs on and hits a ship in the far column, which <q>stopped and was afire amidships</q>. Toyohi Maru is going down. Her own log gives 0008.', src: 'toyohi', tags: [['toyohi', 'Toyohi Maru'], ['far', 'Hit in the far column']] },
  { a: 'tinosa2', t: [650, 650.25], r: .04, cam: 'deep', shake: 1, say: 'TINOSA goes deep. <q>Received a total of 55 depth charges.</q> One charge, slowed 25 times: a flash, then a wave of pressure at 4,900 feet a second.', src: 't16', more: 'She judged them one to two thousand yards off. This one is drawn far nearer, so that it can be seen.' },
  { a: 'tinosa2', t: [650.25, 651.45], r: .2, cam: 'bubble', shake: 1, say: 'The gas swells into a bubble some 26 feet across, falls in, swells again and breaks up. Each time it falls in, it sends out another, weaker pulse.', src: 'wdr', more: 'The sizes are from this 1949 Navy study; the timing is worked out.' },
  { a: 'tinosa2', t: [651.45, 662.45], r: 1, cam: 'deep', shake: 1, say: '<q>Some of these charges were very loud, though escorts were not too close.</q> They <q>shook the boat</q>. She will be down until 0234.', src: 't16', more: 'Her depth isn’t given; 300 feet is assumed.' },

  { card: 'parche2', dur: 5, time: '0106', who: 'PARCHE', words: 'The sky has clouded over. At 0052 the convoy turned right through 90 degrees and fell into column, and PARCHE, running in on the surface, crossed ahead of it to the starboard bow.', src: 'p11' },
  { a: 'parche2', t: [-190, -30], r: 24, cam: 'cross', say: 'PARCHE crosses the head of the column at 15 knots and swings in for a shot at right angles.', src: 'p11', tags: [['boat', 'PARCHE'], ['first', 'Leading ship'], ['second', 'Second ship'], ['third', 'Third ship']] },
  { a: 'parche2', t: [-3, 27], r: 3, cam: 'bow', say: '0106. Four torpedoes at the leading ship, eight seconds apart, 1,850 yards.', src: 'p20' },
  { a: 'parche2', t: [70, 97], r: 1.7, cam: 'break', say: 'Three hits. She <q>appeared to blow up, break in two and sink almost immediately</q>. By the times she was Kinrei Maru, whose own log has her sunk at 0109.', src: 'kinrei', more: 'Kinrei Maru carried 8,200 tons of iron ore and 39 passengers.' },
  { a: 'parche2', t: [98, 116], r: 2.6, cam: 'bridgeP', say: '0108. Two more torpedoes, at the second ship.', src: 'p11', tags: [['second', 'Second ship']] },
  { a: 'parche2', t: [180, 200], r: 2, cam: 'hitB', say: 'Two hits just abaft her stack. She settled by the stern and sank in ten minutes. She may have been Daibu Maru.', src: 'p20', more: 'Only a later, secondary account times Daibu Maru, at 0113.' },
  { a: 'parche2', t: [330, 640], r: 48, cam: 'random', say: '0120. <q>Second target sank and other ships were firing deck guns at random.</q>', src: 'p11' },
  { a: 'parche3', t: [-8, 26], r: 4, cam: 'port', say: '0127. PARCHE has worked round to the third and largest ship’s port side. Four torpedoes, 1,675 yards.', src: 'p22', tags: [['third', 'Third ship']] },
  { a: 'parche3', t: [74, 104], r: 2.4, cam: 'tracer', say: 'Two hits. The ship <q>opened up with 20mm down torpedo tracks with fire coming close aboard over our stern</q>.', src: 'p11' },
  { a: 'parche3', t: [200, 620], r: 60, cam: 'list', say: 'Last seen <q>listing heavily to port with deck awash</q>. PARCHE counted her sunk. No Japanese record found gives a loss at this time.', src: 'p11' },

  { card: 'bang5', dur: 6, time: '0232', who: 'BANG', words: 'The convoy is scattered. BANG has worked ahead of one target after another, hiding in rain squalls, and once was left <q>silhouetted against a clear moonlit horizon</q>. Now she stops and lets four ships come to her.', src: 'b11' },
  { a: 'bang5', t: [-120, -60], r: 8, cam: 'wait', say: 'BANG lies stopped on the surface, stern to the target, <q>waiting for her to close</q>.', src: 'b11' },
  { a: 'bang5', t: [-46, -10], r: 5.2, cam: 'line', say: '<q>The four ships were directly in line; Maru at 3400, destroyer at 4200, destroyer at 5500, and Maru at 6200 yards.</q>', src: 'b11', tags: [['taiyoku', 'Maru, 3,400 yards'], ['d1', 'Escort, 4,200'], ['d2', 'Escort, 5,500'], ['m2', 'Maru, 6,200']] },
  { a: 'bang5', t: [-3, 29], r: 2.4, cam: 'stern', say: '0232. Four torpedoes from the stern tubes, a degree apart.', src: 'b26' },
  { a: 'bang5', t: [30, 121], r: 11, cam: 'away', say: 'BANG turns left and runs at flank speed for the nearest rain squall while the torpedoes cross two miles of water.', src: 'b11', tags: [['boat', 'BANG'], ['taiyoku', 'Taiyoku Maru']] },
  { a: 'bang5', t: [129, 150], r: 1.4, cam: 'hitT', say: 'Two minutes 15 seconds, then two minutes 21: two hits. BANG <q>saw her explode in flame</q>. By the times she was Taiyoku Maru, with 8,000 tons loaded and six passengers.', src: 'b25' },
  { a: 'bang5', t: [156, 184], r: 3, cam: 'squall', tracks: 0, say: 'Entering the rain, BANG <q>could see Maru only by fire with which she burned</q>. At two minutes 45 she heard a hit in the near escort and claimed her sunk. The Japanese loss table lists no escort.', src: 'loss', vis: 13000 },
  { a: 'bang5', t: [186, 345], r: 15, cam: 'burn', say: 'Taiyoku Maru’s own log has her torpedoed and sunk at 0237, five minutes after BANG fired.', src: 'taiyoku', more: 'The Navy’s postwar tally credited PARCHE, which had last fired an hour earlier.', tags: [['taiyoku', 'Taiyoku Maru']] },

  { card: 'tinosa3', dur: 5, time: '0349', who: 'TINOSA', words: 'TINOSA surfaced at 0234 and ran for the convoy’s starboard bow, where the horizon behind her was black. The moon is about twenty minutes from setting.', src: 't17' },
  { a: 'tinosa3', t: [-60, -14], r: 6.5, cam: 'moonset', say: 'She stops, stern to the target, and waits. The low moon is behind the ship she is aiming at.', src: 't17', more: 'The moon’s place is worked out; the gap in the cloud is assumed.', tags: [['shoryu', 'Shoryu Maru']] },
  { a: 'tinosa3', t: [-2, 38], r: 4, cam: 'sternT', say: '0349 and 31 seconds. Four torpedoes from the stern. The ship <q>started firing at us with about four 20mm’s just after we fired</q>.', src: 't17' },
  { a: 'tinosa3', t: [142, 172], r: 1.7, cam: 'gone', say: 'Three hits: aft of the bridge, under it, and in the bow, and <q>with the third hit she merely disintegrated</q>.', src: 't17' },
  { a: 'tinosa3', t: [173, 222], r: 7, cam: 'goneFar', say: '<q>Target completely gone.</q> Shoryu Maru’s own log gives 0353. She was loaded with 9,930 tons and carried 29 passengers.', src: 'shoryu' },
  { a: 'tinosa3', t: [225, 330], r: 11, cam: 'end', say: 'Five of the six ships were sunk. The Japanese chart draws what was left into Keelung. The records used here do not say how many of their people died.', src: 'loss' },
];
