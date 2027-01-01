// What each stretch shows, how fast its clock runs, and the words under it with their sources.
// Times are Tokyo time (zone I), which the Japanese records kept. BANG's clocks, zone K, read an hour later.
const DOC = {
  p6: ['BANG’s patrol report, scan p. 6', NA(74802831, 6)], p7: ['BANG’s patrol report, scan p. 7', NA(74802831, 7)], p17: ['BANG’s attack sheet, scan p. 17', NA(74802831, 17)], p25: ['BANG’s patrol report, scan p. 25', NA(74802831, 25)], p19: ['BANG’s attack sheet, scan p. 19', NA(74802831, 19)],
  w53: ['Minesweeper No. 15’s war diary, September 1944, p. 53', JA('C08030607800')],
  w49: ['Minesweeper No. 15’s war diary, September 1944, p. 49', JA('C08030607800')],
  s24: ['US Naval Technical Mission to Japan, report S-24, pp. 11–15', 'https://www.fischer-tropsch.org/primary_documents/gvt_reports/USNAVY/USNTMJ%20Reports/USNTMJ-200I-0244-0309%20Report%20S-24.pdf'],
};
// The keys of a beat are in visualizations/README.md.
const BEATS = [
  { card: 'under', dur: 8, time: '0755', who: 'Under the escorts', words: 'BANG found the convoy by radar before sunrise, fifteen miles off, and dived ahead of it. She counted eight merchant ships and five escorts, and chose the big tanker.', src: 'p6' },
  { a: 'under', t: [-56, -8], r: 7, cam: 'convoy', say: 'The tanker is the second ship in the southern column. The convoy is making seven knots.', src: 'p6', tags: [['ao', 'Tanker']] },
  { a: 'under', t: [-6, 12], r: 2.6, cam: 'scope', scope: 1, say: 'At 3,000 yards the nearest escort is 2,000 yards off and coming almost straight at her, <q>alternately pinging and listening</q>.', src: 'p6' },
  { a: 'under', t: [14, 100], r: 10, cam: 'down', say: 'BANG goes quiet and drops to 140 feet, just below the depth where the water starts to turn colder, which can bend an escort’s sound away. From here she tracks the ships by ear.', src: 'p6' },
  { a: 'under', t: [300, 348], r: 6, cam: 'pass1', say: '<q>Escort passed directly overhead.</q>', src: 'p6' },
  { a: 'under', t: [380, 640], r: 26, cam: 'over', say: 'She starts up, and hears another escort to port. It passes about 600 yards behind her, with the tanker close after it.', src: 'p7', more: 'The report gives no times for this. They are worked out from the ships’ speeds.', tags: [['ao', 'Tanker'], ['boat', 'BANG'], ['e2', 'Second escort'], ['e1', 'First escort']] },
  { a: 'under', t: [664, 722], r: 7, cam: 'pass2', say: 'Then the tanker herself goes over. BANG can’t fire at a ship on top of her.', src: 'p7' },

  { card: 'fire', dur: 8, time: '0815', who: 'Bow and stern', words: 'BANG comes up inside the convoy after twenty minutes without a look. The tanker has her stern to her now, and the angle is no good.', src: 'p7' },
  { a: 'fire', t: [-70, -26], r: 7, cam: 'inside', say: 'But there is a freighter just off her port bow, and another on her port quarter. She can fire both ways at once.', src: 'p7', tags: [['a', 'Bow target'], ['boat', 'BANG']] },
  { a: 'fire', t: [-20, -3], r: 3.4, cam: 'scope2', scope: 1, say: 'The first is 1,400 yards away. BANG took her for a cargo ship of the Aden Maru type, about 400 feet long.', src: 'p17' },
  { a: 'fire', t: [-2, 30], r: 4, cam: 'bows', say: '0815. Four torpedoes from the bow tubes, eight seconds apart.', src: 'p17' },
  { a: 'fire', t: [32, 50], r: 3.2, cam: 'scope3', scope: 1, say: 'Swinging the periscope round to the other ship, the captain sees one more escort, about 2,000 yards away and pointed straight at him.', src: 'p7' },
  { a: 'fire', t: [53, 78], r: 5, cam: 'stern', say: 'He fires the stern tubes all the same: four more, at 1,200 yards.', src: 'p19' },
  { a: 'fire', t: [56, 80], r: 3, cam: 'hit1', say: 'BANG heard two hits on the first ship, at the right times for her torpedoes.', src: 'p17', more: 'The Japanese records don’t mention a second ship hit.' },
  { a: 'fire', t: [82, 104], r: 4.4, cam: 'over', say: 'The second four are still running south.', src: 'p19', tags: [['a', 'Bow target'], ['b', 'Stern target'], ['boat', 'BANG'], ['cd', 'Escort']] },
  { a: 'fire', t: [104.5, 138], r: 3.6, cam: 'hit2', say: 'Two hits on the second ship, and <q>prolonged breaking up noises</q>.', src: 'p19' },
  { a: 'fire', t: [140, 262], r: 17, cam: 'close', say: 'One ship is known to have been sunk: No. 2 Tosei Maru, torpedoed at 0820. She was a tanker of 507 tons, far smaller than either ship BANG describes.', src: 'w53', more: 'Which of the two she was isn’t known. How many died isn’t in the records used here.', tags: [['b', 'Stern target']] },
  { a: 'fire', t: [150, 232], r: 13, cam: 'dive', say: 'BANG <q>went immediately to 400 feet</q>.', src: 'p7' },
  { a: 'fire', t: [240, 240.24], r: .05, cam: 'deep1', shake: 1, say: '0819. <q>Very deliberate depth charging began 4 minutes after firing.</q> The first is slowed 20 times.', src: 'p7' },
  { a: 'fire', t: [240.24, 250], r: 1.5, cam: 'deep1', shake: 1, say: 'Three escorts have stayed to hunt her. The rest of the convoy turns back to Keelung.', src: 'w53' },

  { card: 'hunt', dur: 8, time: '0819', who: 'Boxed in', words: '<q>They boxed us in and let us have about 80 charges, in patterns of 3, 6, or 9</q>, over four and a half hours. What follows is one of those runs. The report doesn’t describe any single one, so the hour and the paths are ours.', src: 'p7' },
  { a: 'hunt', t: [-60, 60], r: 13, cam: 'over', say: '<q>Two escorts would ping while the other made the run.</q>', src: 'p7', tags: [['p1', 'Listening'], ['p2', 'Listening'], ['run', 'Making the run'], ['boat', 'BANG']] },
  { a: 'hunt', t: [66, 120], r: 8, cam: 'run', say: 'Japanese officers later described the method: in at 12 knots, up to 16 for the last half mile, and drop.', src: 's24', tags: [['run', 'Making the run'], ['p2', 'Listening']] },
  { a: 'hunt', t: [122, 146], r: 5, cam: 'drop', say: 'BANG is at 450 feet, with her screws barely turning. She turns as each run begins, and between runs creeps away from where she fired.', src: 'p25', more: 'The half minute the charges take to sink is ours.' },
  { a: 'hunt', t: [150, 150.24], r: .05, cam: 'deep2', shake: 1, say: '<q>Most of the depth charges sounded directly above us.</q>', src: 'p7' },
  { a: 'hunt', t: [150.24, 164], r: 1.35, cam: 'deep2', shake: 1, say: 'A pattern of six. <q>I doubt if any were set deeper than 300 feet.</q>', src: 'p7' },
  { a: 'hunt', t: [164, 200], r: 5, cam: 'below', say: 'The same officers said the deepest setting usually carried was 120 metres, 394 feet, and that they had no way to measure a submarine’s depth. BANG was below it.', src: 's24', more: 'Ten days earlier, after another attack, she judged that many had been set as deep as 450.' },
  { a: 'hunt', t: [220, 420], r: 25, cam: 'over', say: 'Then the next one takes a turn. <q>It was very disconcerting to find that they could stay on us under these conditions.</q>', src: 'p7', tags: [['boat', 'BANG'], ['run', 'Turning back']] },

  { card: 'end', dur: 7, time: '1630', who: '“Certainly sunk”', words: 'BANG pulled out from between them in the afternoon, and heard their screws behind her for another hour and a half.', src: 'p7' },
  { a: 'end', t: [-60, 20], r: 10, cam: 'pair', say: 'Minesweeper No. 15, back from Keelung, joined the escort CD-30 at 1625. At 1630 she was told that CD-30, working with aircraft, had certainly sunk the submarine.', src: 'w53', tags: [['cd', 'CD-30'], ['w15', 'Minesweeper No. 15']] },
  { a: 'end', t: [-24, 0], r: 6, cam: 'rise', say: 'By BANG’s clock that is the minute she came back up to periscope depth.', src: 'p7' },
  { a: 'end', t: [2, 34], r: 3.6, cam: 'look', scope: 1, say: '<q>Nothing in sight.</q>', src: 'p7' },
  { a: 'end', t: [40, 110], r: 9, cam: 'last', say: 'She surfaced at 1950. The convoy sailed again from Keelung the next morning, without No. 2 Tosei Maru.', src: 'w49' },
];
