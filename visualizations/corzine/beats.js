// What each stretch shows, how fast its clock runs, and the words under it with their sources. Everybody here kept Tokyo time (zone I).
const DOC = {
  a248: ['The squadron’s action report No. 50, scan p. 248', NA(140031168, 248)], a246: ['The squadron’s action report No. 50, scan p. 246', NA(140031168, 246)],
  d20: ['Commander Carrier Division 22’s war diary, scan p. 20', NA(633449168, 20)],
  b12: ['BANG’s patrol report, scan p. 12', NA(74802934, 12)], b13: ['BANG’s patrol report, scan p. 13', NA(74802934, 13)],
};
// The keys of a beat are in visualizations/README.md.
const BEATS = [
  { card: 'down', dur: 9, time: '1725', who: 'Down at sea', words: 'Four Hellcats from the carrier CHENANGO bombed Ishigaki’s airfield on 21 April. Ensign Donald E. Corzine had just pulled out of his dive, at about 1,500 feet, when several anti-aircraft shells hit his plane.', src: 'a248' },
  { a: 'down', t: [-322, -286], r: 5, cam: 'island', say: 'He keeps control of her and flies east, away from the island. The other three stay with him.', src: 'a248', tags: [['c', 'Corzine']] },
  { a: 'down', t: [-70, -20], r: 6, cam: 'glide', say: 'About twenty miles out, he is forced to land in the sea.', src: 'a248', more: 'The report gives no time. 1725 is worked out from the message at 1730 that he was down.' },
  { a: 'down', t: [-9, 5], r: 1.7, cam: 'touch', say: 'The Hellcat was lost. Nobody was hurt.', src: 'a246', more: 'How she came down isn’t described. This is a guess.' },
  { a: 'down', t: [34, 86], r: 6, cam: 'leaving', say: 'He gets into his life raft.', src: 'a248' },
  { a: 'down', t: [140, 212], r: 7, cam: 'above', say: 'The others <q>circled him for some time and ascertained that he was in his life raft</q>.', src: 'a248', tags: [['raft', 'Raft']] },
  { a: 'down', t: [300, 368], r: 7, cam: 'circle', say: 'At 1730 his position goes out: 24°22′ north, 124°30′ east. A rescue plane is recalled before it can try. It is too late in the day.', src: 'd20' },
  { a: 'down', t: [1146, 1206], r: 8, cam: 'away', say: 'Then they have to go. The three land on CHENANGO at 1900.', src: 'a248', more: 'When they left isn’t recorded.' },

  { card: 'night', dur: 8, time: '2330', who: 'The night', words: 'BANG had been sent that afternoon to search southeast of Ishigaki, for other airmen who were down. She ran there on all four engines and arrived at 2330. Her report doesn’t mention him until morning.', src: 'b12' },
  { a: 'night', t: [-300, -170], r: 13, cam: 'alone', say: 'No report says what the night was like for him. The moon, nearly three-quarters full, was up until after three.', src: 'd20', more: 'The moon and stars are worked out for the place and the hour.' },
  { a: 'night', t: [-60, 90], r: 15, cam: 'looking', say: 'Some miles away, BANG begins her search.', src: 'b12', more: 'How far away isn’t recorded.', tags: [['boat', 'BANG']] },
  { a: 'night', t: [200, 330], r: 13, cam: 'under', say: 'Neither knows of the other.', src: 'b12', more: 'So far as the reports show.' },

  { card: 'early', dur: 6, time: '0500', who: 'Before dawn', words: 'BANG has searched for five and a half hours.', src: 'b12' },
  { a: 'early', t: [0, 54], r: 4.5, cam: 'bridge', say: 'She begins <q>feeling distant explosions and seeing occasional flashes</q>, and takes them for carrier planes striking Ishigaki and Miyako.', src: 'b12' },

  { card: 'rescue', dur: 9, time: '0737', who: 'The rescue', words: 'At 0630 BANG raises the carrier planes by radio and asks about airmen in the water. <q>After a brief flurry of communications</q> she learns that a Hellcat pilot in a rubber boat is within 20 miles of her.', src: 'b12' },
  { a: 'rescue', t: [258, 303], r: 4.5, cam: 'speed', say: '<q>Planes furnished cover and guided us in.</q>', src: 'b12', tags: [['boat', 'BANG']] },
  { a: 'rescue', t: [380, 420], r: 4.5, cam: 'escort', say: 'The report doesn’t say what planes they were, or how many. They are drawn as Hellcats.', src: 'b12' },
  { a: 'rescue', t: [560, 985], r: 40, cam: 'over', say: 'BANG closes on him.', src: 'b12', more: 'Her course and speed aren’t recorded. These are ours.', tags: [['boat', 'BANG'], ['raft', 'Corzine’s raft']] },
  { a: 'rescue', t: [1000, 1140], r: 14, cam: 'coming', say: 'He has been in the water fourteen hours.', src: 'b12' },
  { a: 'rescue', t: [1200, 1318], r: 13, cam: 'close', say: '0737. BANG takes him aboard, <q>in excellent condition and very glad to be aboard</q>.', src: 'b12' },
  { a: 'rescue', t: [1330, 1420], r: 9, cam: 'aboard', say: '<q>Replacement clothing was no problem except for his size thirteen shoes.</q>', src: 'b12', tags: [['aboard', 'Corzine']] },
  { a: 'rescue', t: [1490, 1600], r: 10, cam: 'last', say: 'At 0740 she goes on looking for the others. She learned later that a flying boat had picked them up.', src: 'b13' },
];
