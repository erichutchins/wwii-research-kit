// What each stretch shows, how fast its clock runs, and the words under it with their sources. The escorts kept zone A, an hour ahead of GMT.
const DOC = {
  t19: ['Task Group 60.9’s war diary, scan p. 19', NA(139907458, 19)], k4: ['KEARNY’s war diary, scan p. 4', NA(139903752, 4)], k5: ['KNOXVILLE’s war diary, scan p. 5', NA(139903788, 5)],
  r6: ['FRANCIS M. ROBINSON’s war diary, scan p. 6', NA(633401031, 6)], f12: ['FOWLER’s war diary, scan p. 12', NA(139903409, 12)],
  s3: ['SOLAR’s war diary, scan p. 3', NA(139905513, 3)], sv: ['The Navy’s summary of her survivors’ statements', 'https://vesselhistory.marad.dot.gov/documents/MichaelJStone_3359_002.pdf'],
};
// The keys of a beat are in visualizations/README.md.
const BEATS = [
  { card: 'hit', dur: 9, time: '1055', who: 'The two ships', words: 'Convoy UGS-72 has crossed from Hampton Roads, about 86 merchant ships bound for the Mediterranean. At 0950 it began forming four columns to pass through the Strait of Gibraltar.', src: 't19' },
  { a: 'hit', t: [-330, -250], r: 9, cam: 'strait', say: 'The convoy steers a little north of east. Spain is on its left, Morocco on its right.', src: 't19' },
  { a: 'hit', t: [-200, -110], r: 9, cam: 'over', say: 'KEARNY is ahead. SOLAR and KNOXVILLE are on the right, FRANCIS M. ROBINSON is on the left, and FOWLER is astern.', src: 't19', more: 'Only their stations are recorded. The distances are ours.' },
  { a: 'hit', t: [-7, 11], r: 1.8, cam: 'first', say: '1055. The British tanker REGENT LION is hit, on the left of the convoy.', src: 'k5', tags: [['rl', 'REGENT LION']], more: 'Which side of her was hit isn’t recorded.' },
  { a: 'hit', t: [60, 132], r: 7, cam: 'astern', say: 'She <q>lost way, and began to settle by the stern</q>.', src: 'k5', tags: [['rl', 'REGENT LION']], more: 'How the ships behind her got by isn’t recorded.' },
  { a: 'hit', t: [172, 199], r: 3, cam: 'pattern', say: '1058. FRANCIS M. ROBINSON drops depth charges near the tanker, set shallow, as a <q>distracting barrage</q>.', src: 'r6', tags: [['rob', 'FRANCIS M. ROBINSON'], ['rl', 'REGENT LION']] },
  { a: 'hit', t: [233, 251], r: 1.8, cam: 'second', say: 'The American Liberty ship MICHAEL J. STONE is hit on her starboard side, between holds 4 and 5.', src: 'sv', tags: [['ms', 'MICHAEL J. STONE']], more: 'The reports put this at times from 1055 to 1105. It is drawn at 1059.' },
  { a: 'hit', t: [284, 312], r: 3, cam: 'counter', say: 'FOWLER sees two more explosions. They look to her like torpedoes or mines set off by the depth charges.', src: 'f12', more: 'Where they were isn’t recorded.', tags: [['rl', 'REGENT LION']] },
  { a: 'hit', t: [340, 400], r: 6, cam: 'going', say: 'MICHAEL J. STONE keeps going, at about four knots. Nobody aboard her saw a torpedo’s track or a submarine.', src: 'sv', tags: [['ms', 'MICHAEL J. STONE']] },

  { card: 'search', dur: 8, time: '1145', who: 'The search', words: 'KEARNY goes on with the convoy. The other four escorts turn back to search, under the commander in KNOXVILLE. FRANCIS M. ROBINSON had a sonar contact at 1110.', src: 'r6' },
  { a: 'search', t: [-130, -40], r: 9, cam: 'over', say: 'REGENT LION lies <q>dead in water</q>, and the four search round her.', src: 't19', more: 'Their paths aren’t recorded.' },
  { a: 'search', t: [-4, 24], r: 3, cam: 'shallow', say: '1145. FRANCIS M. ROBINSON drops another shallow pattern, on a possible contact. Her sonar stops working.', src: 'r6', tags: [['rob', 'FRANCIS M. ROBINSON']] },
  { a: 'search', t: [440, 520], r: 9, cam: 'dye', say: '1153. She goes back over the spot and leaves dye in the water, to show SOLAR where to search.', src: 'r6', tags: [['rob', 'FRANCIS M. ROBINSON'], ['sol', 'SOLAR']] },
  { a: 'search', t: [570, 660], r: 10, cam: 'nothing', say: 'British craft and aircraft join them. None of the escorts’ diaries reports a submarine found or damaged.', src: 'r6', tags: [['rl', 'REGENT LION']], more: 'The British craft and aircraft aren’t drawn.' },

  { card: 'tarifa', dur: 6, time: '1310', who: 'Off Tarifa', words: 'MICHAEL J. STONE has come about eight miles in two hours, <q>under reduced power</q>.', src: 'k4' },
  { a: 'tarifa', t: [-60, 40], r: 9, cam: 'tarifa', say: 'KEARNY, relieved of the convoy, stands by her while SOLAR screens. A British tug arrives at 1350, and SOLAR takes her on to Gibraltar.', src: 't19', tags: [['ms', 'MICHAEL J. STONE'], ['sol', 'SOLAR'], ['kea', 'KEARNY']] },

  { card: 'tanker', dur: 7, time: '1525', who: 'The tanker', words: 'REGENT LION is still afloat. FRANCIS M. ROBINSON put a fire and rescue party aboard her at 1307. The British tug ROLLICKER came alongside at 1501.', src: 'r6' },
  { a: 'tanker', t: [-60, 0], r: 6, cam: 'pumps', say: 'The tug is made fast to her bow. FRANCIS M. ROBINSON is alongside her starboard quarter, pumping out the after compartments.', src: 'r6', tags: [['rl', 'REGENT LION'], ['tug', 'ROLLICKER'], ['rob', 'FRANCIS M. ROBINSON']] },
  { a: 'tanker', t: [10, 70], r: 6, cam: 'quarter', say: 'At 1525 she takes twenty of the tanker’s British seamen aboard.', src: 'r6', tags: [['rob', 'FRANCIS M. ROBINSON']], more: 'Whether anyone died in REGENT LION isn’t in these diaries. A postwar account says seven did.' },

  { card: 'bay', dur: 6, time: '1545', who: 'Gibraltar', words: 'MICHAEL J. STONE reaches Gibraltar Bay nearly five hours after she was hit.', src: 's3' },
  { a: 'bay', t: [-120, 60], r: 13, cam: 'bay', say: 'SOLAR brings her in. All 73 people aboard survived.', src: 'sv', tags: [['ms', 'MICHAEL J. STONE'], ['sol', 'SOLAR']] },
];
