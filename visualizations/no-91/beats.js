// What each stretch shows, how fast its clock runs, and the words under it with their sources.
// Times are Tokyo time (zone I), which BANG and the Japanese records kept. SEAHORSE's clocks, zone H, read an hour earlier.
const DOC = {
  s8: ['SEAHORSE’s patrol report, scan p. 8', NA(74845019, 8)], s9: ['SEAHORSE’s patrol report, scan p. 9', NA(74845019, 9)], s10: ['SEAHORSE’s patrol report, scan p. 10', NA(74845019, 10)], s13: ['SEAHORSE’s patrol report, scan p. 13', NA(74845019, 13)], s14: ['SEAHORSE’s patrol report, scan p. 14', NA(74845019, 14)], s15: ['SEAHORSE’s patrol report, scan p. 15', NA(74845019, 15)], s16: ['SEAHORSE’s patrol report, scan p. 16', NA(74845019, 16)],
  s29: ['SEAHORSE’s attack sheet, scan p. 29', NA(74845019, 29)], s31: ['SEAHORSE’s attack sheet, scan pp. 31–32', NA(74845019, 31)],
  b10: ['BANG’s patrol report, scan p. 10', NA(74802784, 10)], b32: ['BANG’s attack sheet, scan p. 32', NA(74802784, 32)],
  tab: ['2nd China Expeditionary Fleet’s table of submarine reports, July 1944, p. 28', JA('C08030032900')],
};
// The keys of a beat are in visualizations/README.md.
const BEATS = [
  { card: 'first', dur: 8, time: '0054', who: 'Between the columns', words: 'SEAHORSE sighted the smoke at dusk and followed it for hours in bright moonlight. She worked out the convoy’s zigzag, told BANG where it was, and dived ahead of it.', src: 's8' },
  { a: 'first', t: [-130, -70], r: 7, cam: 'convoy', say: 'SEAHORSE counts five freighters in <q>an unusual disposition</q>: two on each side and one in the middle, with two destroyers and other escorts moving about among them.', src: 's9', tags: [['t1', 'First target'], ['t2', 'Second target'], ['kuri', 'Kuri']] },
  { a: 'first', t: [-56, -8], r: 4.5, cam: 'scope1', scope: 1, say: 'SEAHORSE has worked out the convoy’s zigzag and expects the leading ship to turn at 0045. It turns four minutes later than that, and is now too close for her bow tubes. She swings round to bring the stern ones to bear.', src: 's9' },
  { a: 'first', t: [-2, 30], r: 3.6, cam: 'tail', say: '0054. Two electric torpedoes. <q>A miss with a torpedo run of 560 yards, on a 62° track was impossible.</q>', src: 's9' },
  { a: 'first', t: [35.7, 58], r: 1.9, cam: 'hit1', say: 'Thirty-six seconds: a hit behind the bridge, and another seven seconds later. <q>His stern was blown completely off.</q>', src: 's29' },
  { a: 'first', t: [62, 146], r: 7.5, cam: 'over', say: 'Three more, from the bow, at the leading ship on the other side. Nothing is heard for a minute, so she fires three again.', src: 's31', more: 'She couldn’t measure the range. It is worked out here from when the hits were heard.', tags: [['t1', 'First target'], ['t2', 'Second target'], ['boat', 'SEAHORSE']] },
  { a: 'first', t: [147.6, 158], r: 1.5, cam: 'hit2', say: 'One of the first three hits just after the sixth has gone.', src: 's10' },
  { a: 'first', t: [159, 183], r: 3, cam: 'eye', scope: 1, say: 'SEAHORSE turns her periscope to the first ship and <q>looked an escort right in the eye</q>. He is turning towards her, close by, and smoking heavily.', src: 's10' },
  { a: 'first', t: [184, 216], r: 3.6, cam: 'pass', say: 'She goes deep, hearing two more hits. The escort passes close by her stern and drops nothing. He hasn’t found her.', src: 's10', tags: [['esc', 'Escort'], ['boat', 'SEAHORSE']] },
  { a: 'first', t: [222, 300], r: 9, cam: 'after', say: 'SEAHORSE claimed two ships, of 7,500 and 4,000 tons. The Japanese table has one sunk, at 0100: Nitto Maru, which was 2,186 tons.', src: 'tab', more: 'It doesn’t say which of the two she was. What became of the other is an open question.', tags: [['t1', 'First target']] },

  { card: 'second', dur: 8, time: '0506', who: 'Bow to bow', words: 'BANG found one freighter with three escorts, in moonlight too bright to come near. She ran ahead, waited for the moon to set, and turned in to attack on the surface.', src: 'b10' },
  { a: 'second', t: [-165, -80], r: 9, cam: 'ahead', say: 'BANG means to slip in behind the escorts and fire at the freighter. Until then she keeps her bow pointed at the destroyer ahead of it, to show the least of herself.', src: 'b10', tags: [['kuri', 'Kuri'], ['ak', 'Freighter'], ['boat', 'BANG']] },
  { a: 'second', t: [-76, -8], r: 6.5, cam: 'facing', say: 'At 2,500 yards the destroyer turns straight at her and speeds up. <q>I did not see how I could possibly have been sighted &ndash; but now I could not turn to get out without being seen.</q>', src: 'b10', tags: [['boat', 'BANG']] },
  { a: 'second', t: [-2, 15], r: 2, cam: 'bow', say: '0506, at 1,300 yards. Three torpedoes, straight up the destroyer’s course. The attack sheet calls it a <q>down the throat shot</q>.', src: 'b32' },
  { a: 'second', t: [15, 47], r: 3, cam: 'turn', say: 'As BANG’s captain leaves the bridge he sees her turning left. All three miss.', src: 'b10', more: 'BANG believed they might have run under her. Here they pass clear of her side.', tags: [['kuri', 'Kuri']] },
  { a: 'second', t: [48, 96], r: 6, cam: 'dive', say: 'BANG dives. She waits for an explosion with her periscope up. At 50 seconds there has been none, and she goes down for 450 feet.', src: 'b10' },
  { a: 'second', t: [240, 240.24], r: .05, cam: 'deep2', shake: 1, say: '0510. <q>While passing 350 feet, first of series of about 20 depth charges.</q> The first is slowed 20 times.', src: 'b10' },
  { a: 'second', t: [240.24, 256], r: 1.5, cam: 'deep2', shake: 1, say: '<q>Many of these were quite close but resulted in no serious damage.</q>', src: 'b10', more: 'Where each went off isn’t given.' },
  { a: 'second', t: [262, 330], r: 9, cam: 'away', say: 'Kuri reported a torpedo attack at 0515, no damage done, and that she was holding the submarine down. The freighter got away.', src: 'tab', tags: [['ak', 'Freighter'], ['kuri', 'Kuri']] },

  { card: 'third', dur: 8, time: '1338', who: 'In daylight', words: 'SEAHORSE spent the morning running ahead on the surface, in sight of patrol planes that didn’t see her, and dived in front of three ships with one destroyer. The rest of the escort was away behind.', src: 's13' },
  { a: 'third', t: [-392, -330], r: 7, cam: 'column', say: 'She lets the first ship go by and chooses the two behind. She could see soldiers crowded on their decks and cargo under brown canvas. The soldiers aren’t drawn.', src: 's14', tags: [['m2', 'Second ship'], ['m3', 'Third ship']] },
  { a: 'third', t: [-292, -222], r: 7, cam: 'under', say: 'The second ship zigzags towards her until she is only about 500 yards off. SEAHORSE goes down to 75 feet. <q>Ship passed directly over the SEAHORSE.</q>', src: 's14' },
  { a: 'third', t: [-34, -4], r: 4.5, cam: 'scope3', scope: 1, say: '1337. <q>Up for a look at his stern.</q>', src: 's14' },
  { a: 'third', t: [-2, 34], r: 4, cam: 'bows', say: 'Three torpedoes after her, almost straight up her wake.', src: 's14' },
  { a: 'third', t: [44.8, 70], r: 2.1, cam: 'hit3', say: 'Three hits in 17 seconds, the last of them well forward.', src: 's15' },
  { a: 'third', t: [62, 122], r: 7, cam: 'over', say: 'As the third strikes, the first of three more leaves the stern tubes for the last ship in the line.', src: 's15', tags: [['m2', 'Second ship'], ['m3', 'Third ship'], ['m1', 'Leader'], ['boat', 'SEAHORSE']] },
  { a: 'third', t: [123.6, 152], r: 2.2, cam: 'hit4', say: 'Two hits heard. The one between them, aimed at the bow, missed. SEAHORSE is already on her way down.', src: 's15' },
  { a: 'third', t: [160, 262], r: 10, cam: 'sink', say: 'Kuri reported both sunk at 1345: Gyoyu Maru, 2,232 tons, and No. 28 Kyodo Maru, 1,506. How many people died, in these ships or in Nitto Maru, isn’t in the records used here.', src: 'tab', tags: [['m2', 'Second ship'], ['m3', 'Third ship']] },
  { a: 'third', t: [330, 410], r: 11, cam: 'back', say: 'The destroyer comes back, and isn’t misled by the decoys SEAHORSE has let go. <q>He used echo ranging exclusively and kept right on us at a depth of 470 feet.</q>', src: 's16', more: 'When she reached SEAHORSE isn’t recorded.', tags: [['kuri', 'Kuri']] },
  { a: 'third', t: [432, 432.24], r: .05, cam: 'deep3', shake: 1, say: 'By SEAHORSE’s depth charge indicator, three of the charges went off beneath her.', src: 's16' },
  { a: 'third', t: [432.24, 446], r: 1.5, cam: 'deep3', shake: 1, say: '<q>The first really good depth charging we have experienced in several months.</q>', src: 's16' },
  { a: 'third', t: [480, 580], r: 11, cam: 'leave', say: 'Nearly three hours later SEAHORSE put up her periscope. A second destroyer had joined, and the ship she had let pass was still there, picking up survivors.', src: 's16', tags: [['m1', 'Leader'], ['kuri', 'Kuri']] },
];
