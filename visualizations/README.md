# Visualize the attack

Submarine attacks on convoys, rebuilt in three dimensions from both sides' records. Each attack is one page with a clock the
reader can play, stop and drag, and below it a plain account of what is recorded, worked out and assumed.
`te-04/` is the finished example: read it beside this file. `tama-17/` is the second, one boat's four attacks.
`haynsworth/`, the attack on a destroyer on 6 April 1945, was built before the shared engine and doesn't use it: it has its own sea, sky,
ship, clock and controls in its folder, and `tools/check.js`, `shots.py` and `bundle.py` don't read it. Don't copy it for a new page.

These were attacks in which people died. Call a page a **visualization**, and its button "Visualize the attack". Never call
it a film or a movie, on the page or in a file name.

## Who edits what

One builder, one attack, one folder. That is what lets several be built at once.

| Folder | What it is | Who changes it |
|---|---|---|
| `<name>/` | one attack or convoy: `tama-17/`, `taka-206/` | its builder, and nobody else |
| `engine/` | the sea, sky, ships, water, fire, depth charges, cameras, clock and controls | a separate change, for every page's good (below) |
| `_starter/` | the folder to copy | with the engine |
| `tools/` | the checks | with the engine |

Work on your own branch, started from the one these files are on, and bring it back there. The deploy
copies this folder, but an engagement's page links to a visualization only once `index.json` names it ("On the site", below):
that is its owner's decision, as a change of its own.

**If the engine lacks something**, first try to do it in your own folder: your own ships go in `SHOW.kinds`, your own fire,
guns and water in `effects`, your own cameras in `cameras`. If it truly belongs to every page, change `engine/` in a commit of
its own, keep every existing key working, run the checks on `te-04` as well as your page, and say so when you hand over. Two
builders changing the same engine file at once is the one way this arrangement breaks.

## Attacks to build

The light is worked out from the attack sheets' times and positions (Tokyo time, zone I). The engine draws day when the sun was
above the horizon and night when it wasn't. It has no twilight: an attack with the sun 0 to 12 degrees down is drawn as night,
and `tools/check.js` says so. Records: `records/engagements/<id>/`.

| Attack | Record | Light | What it needs |
|---|---|---|---|
| **TAMA-17**, 29–30 April 1944: BANG at 2156, 0253, 0256 and 0418 | `tama-17-1944-04-29` | half moon for the first, then none | **Done**: `tama-17/` |
| **TAKA-206**, 22–23 November 1944: SHAD, BANG and REDFISH, 2238 to 0612 | `taka-206-1944-11-22` | a low half moon, gone by midnight | Ready. BANG's seven attacks and a minesweeper's log of the same night. Choose which attacks to show |
| **MI-11**, 31 July 1944: STEELHEAD and PARCHE, 0332 to 0516 | `mi-11-1944-07-31` | no moon | Ready. PARCHE alone fired seven times in 22 minutes, inside the convoy: the most ships and the hardest to follow |
| **Off Formosa**, 20 September 1944: BANG at 2315 | `bang-east-of-formosa-1944-09-20` | no moon | Ready, and short. No Japanese record of the attack has been found: the page must say so |
| **Convoy No. 91**, 4 July 1944: SEAHORSE at 0054, BANG at 0506, SEAHORSE at 1338 | `no-91-1944-07-04` | nearly full moon; none; high noon | **Done**: `no-91/` |
| **Counter-attack**, 19 September 1944: about 80 depth charges on BANG | `bang-counterattack-1944-09-19`, `taka-909-1944-09-19` | morning sun | **Done**: `taka-909/` |
| **Corzine’s rescue**, 21–22 April 1945: a pilot in a raft, and BANG at 0737 | `bang-corzine-1945-04-21` | evening sun, a high moon, none, morning sun | **Done**: `corzine/` |
| **UGS-72**, 17 February 1945: two ships hit in the Strait of Gibraltar, 1055 to 1545 | `ugs-72-1945-02-17` | full daylight | **Done**: `ugs-72/` |
| **HI-67**, 29 June 1944, and **No. 3905**, 9 September 1944 | `hi-67-1944-06-29`, `no-3905-1944-09-09` | afternoon sun | Ready |

## Build one

```bash
git submodule update --init --recursive             # the records
cp -r visualizations/_starter visualizations/tama-17
```

1. **Read** the engagement, then each boat's `records/boats/<boat>/patrol-<n>/`: `attacks.csv` (a row for each torpedo:
   courses, ranges, gyro angles, hits), `attack_sheets.yml` (the sheet's words), `japanese.yml` and `claims.yml` (the other
   side), and `records/convoys/<convoy>/`. `records/SCHEMA.md` explains the columns. Look at the scanned pages for
   anything you quote or anything that decides the picture. In a cloud session, `uv run tools/cache_sync.py pull <folder>`
   brings scans from the backup, and `tools/nara.py` and `tools/jacar.py` fetch from the archives.
2. **`night.yml`**: where and when each attack began. Run `tools/night.py`, and read what it prints against what the report says
   of the light. If they disagree, a clock's zone is probably wrong.
3. **`positions.js`**: what the sheets give in `REC`, then where every ship was, worked out from it. `placeTarget` finds the
   one place that is both at the recorded range at firing and under the torpedo at the hit. Run `tools/check.js`: the gyro
   angles should come out within a degree or two of the recorded ones and the speeds near the torpedo's rated speed (about 46
   knots for the Mark 14 and 23 at high power, 29 for the electric Mark 18; `torpMiss` assumes 46). Say on the page where they don't.
4. **`show.js`**: the sky, fires, guns, depth charges and cameras.
5. **`beats.js`**: what each stretch shows and its words. Five minutes is long enough.
6. **`index.html`** and **`chart.js`**: the title, the finding, the tables, the chart, and the three lists: recorded, worked out, assumed.
7. **Check** (below), look at every picture yourself, and hand over.

### positions.js

World: feet, x east, y up, z south; each attack has its own origin, the firing boat at her first torpedo, and its own clock, `t`
seconds from that torpedo. A ship's own frame: x forward, y up, z to starboard, from amidships at the waterline.

`ACTS.<key> = { boat, ships, torps }`; `line`, a bearing, or anything else your cameras want can go in too.

- `track(p0, t0, [[t, course, knots], ...])` makes a ship's path: straight legs, each turn eased from its `t`. A leg's fourth
  entry set to 1 turns the long way round; the fifth is the seconds the turn takes. The first leg starts at -400.
- a ship: `{ id, kind, at: track, hits: [[t, feet forward of amidships], ...], fate }`. `kind` is `maru`, `coaster`,
  `tanker`, `escort`, `destroyer` or one of yours. `fate` is how she goes after the first hit: `fast`, `hurt`, `fire`, `break`, `stern`, `list`, `blaze`, `gone`, or
  `unknown`, which leaves her afloat (`fate()` in `engine/main.js`).
  It can be a function of the page's own instead: `d => [[y, p, r], [y, p, r]]`, d seconds after the first hit, for the after and
  fore parts: feet up, degrees bow up, degrees of list to starboard.
- aircraft, rafts and people, as `corzine/` has them: `air(t)` gives `[feet up, degrees nose up, degrees of bank to starboard, 1 on the
  water or 0]`; `floats: true` rides the waves; `rides: 'boat'` is drawn in the submarine's own frame, on her deck; `seen(t)` says when it
  is there at all; `parts(t, F)` turns a kind's parts, such as a propeller.
- `through([[t, x, z], ...])` makes a smooth path through places, for an escort whose bearings a report gives but not her course.
- a torpedo: `torpHit(boat, BOW or STERN, fired, hit, ship track, feet forward, side 1 or -1, half breadth)` or
  `torpMiss(boat, BOW or STERN, fired, course)`.

### show.js

`SHOW = { seed, time, names, kinds, acts, cameras }`. `time` is the clock's name ("Tokyo time"); `names` labels ships on the
overhead chart that no beat names.

`acts.<key>`:

| Key | Meaning |
|---|---|
| `boat`, `clock` | the submarine's name; seconds after midnight at t = 0 |
| `stars` | the faintest star drawn: 5 under a bright moon, 5.7 without one. Not used by day |
| `sky` | `cover` and `veil` of cloud 0–1, `seed`, `squalls` `[[bearing, half width, darkness, height in degrees], ...]`. A night also needs `k`, the moon's strength (1 clear, **0 if it has set**), `expo`, the exposure, and `amb`, the light of the sky; by day these three come from the sun's height, and are given only to change them |
| `depth(t)` | for a submerged boat, feet, about -47.6 at periscope depth. Leave it out on the surface |
| `main(t)` | the id of the ship the reader's cameras look at. Left out: the first one hit |
| `gunfire` | true adds gunfire to the overhead key |
| `hold` | second at which the overhead chart starts to draw back (250) |
| `effects(A, fx)` | what burns, fires and explodes. Water and flash at each hit are drawn already |
| `away` | true for a part with no submarine in it. Its `boat` in `positions.js` then stands for the place everything is measured from, and `main` must be given |
| `from` | the first second that counts when the plan and the overhead chart choose what ground to cover |

A convoy can have any number of ships (`ugs-72/` has 86). The sea carries 24 wakes: beyond that the nearest ships to the camera have them, and on
the chart the escorts and the ships that were hit. A kind of ship with `name: ''` gets no label on the chart.

`SHOW` can also have `waves`, degrees to turn the sea by, so that it runs with the recorded wind; `key`, the overhead key's words where
the usual ones don't fit; and `barRight`, which puts the plan's scale at its right.

`fx` has `burn(id, x, from, to, power, every)`, `ball(id, x, t, n, size)`, `bursts(id, [[x, z], ...], from, to, {w, spread, flash})` for
guns firing at the submarine, `shot(...)`, `column(p, t, height)`, `torpedoBubbles(torpedo, every)`, `chargeNear(t, p)`, a second or
more apart, `chargeFar(t, p)`, `on(id, t, x, y, z)` for a place in a ship's frame, `P` and `T` to add your own puffs and tracers, and
`r()` for chance. **Use `r()`, never `Math.random()`**: the clock runs both ways, so everything must come out the same each time.

`cameras({ L, on, top, behind })` returns `{ name: (A, t, q) => L(place, look at, degrees) }`, where q runs 0 to 1 through the beat.
`boat`, `over`, `target` and `sky` exist already and can be used in a beat. `boat` looks from the bridge or
through the periscope, and from outside the hull when she is below periscope depth.

`kinds.<name> = { half, wide, heave, column, big, merchant, name, build }` adds a ship (`tag`, how high above it its name stands; `land: true` for ground, which gets no name or mark): see `KINDS` at the end of
`engine/ships.js`, and `buildMaru` above it for how one is made from a measured plate. Cite the plate on the page.
`plateShip({...})` there builds one from a profile already measured in `records/silhouettes/silhouettes.yml`: give it the deck
line, the beam and the parts, as `coaster`, `tanker` and `destroyer` do, or `bigtanker` in `tama-17/show.js`.

### beats.js

`DOC.<key> = [words, link]`; `NA(item, page)` and `JA(reference)` make the links. Every beat has a `src`.

- a card: `{ card: act, dur, time, who, words, src }`
- a beat: `{ a: act, t: [from, to], r, cam, say, src }`, where `r` is how many times faster than life. Also `more` (a second
  sentence: what is assumed), `tags` `[[ship id, name], ...]`, `scope: 1` (through the periscope), `vis` (how far one can see,
  feet), `tracks: 0` (hide the marked torpedo tracks), `shake: 1` (depth charges move the camera)

## The rules for what a page says

- Every recorded value links to its page. Quotes are the report's own words, in `<q>`.
- Say what is recorded, what is worked out and what is assumed. Everything drawn that no record gives goes in the assumed list:
  other ships' places, the escorts' movements, turns after a hit, how a ship went down, the shape of fire and cloud.
- What an American report claims and what a Japanese record says are two things. Give both; "probably" and "open" are answers.
  Search JACAR before using a secondary account, and label one if you use it. Name ships and people as the records do.
- The rules for the kit's pages hold here too (`CLAUDE.md`): the records are the units', and nobody is followed by name.
- Conclusions in words, not scores. How many died, if a record says; if none does, say that.
- No line joins dated positions on the chart. Every chart has north and a scale.
- Times: say whose clock it is. The boats kept different zones on the same night.
- British spelling, plain sentences.

## Check it

```bash
uv run visualizations/tools/night.py tama-17        # the sky, from night.yml
node visualizations/tools/check.js tama-17          # the fit against the attack sheet, and the wiring. Must say ok
uv run visualizations/tools/shots.py tama-17        # pictures of every beat, and any error. Must say no errors
uv run visualizations/tools/shots.py tama-17 --view over      # and boat, target, sky: the reader can choose them at any moment
uv run visualizations/tools/shots.py tama-17 --phone          # 390 and 360 wide
uv run visualizations/tools/bundle.py tama-17       # one folder that opens anywhere, in visualizations/dist/
python3 tools/serve.py                          # or see it: http://localhost:8385/visualizations/tama-17/index.html
```

By day the water is drawn as clear open ocean, its light falling to a third every 140 feet, and the hull is shown at depths
where it would hardly be seen: that belongs in a page's assumed list, as the brightened night does.

`shots.py` works in a cloud session, which has no graphics card: a picture takes some seconds. It can't tell you how smoothly the
page runs, so leave that to `--speed` on a Mac and say it hasn't been measured. TE-04, by night, and the same engine by day hold 60 frames a second there.

A page is ready when the four checks pass, the numbers from `check.js` have been read against the attack sheet, somebody has
looked at every picture, and no TODO is left.

## On the site

`index.json` says which engagement (`records/engagements/<id>/`) has a visualization: its folder, the words on its button
("Visualize the attack", or "the rescue"), the beat its picture is taken from (for `haynsworth/`, the second and the view), and the picture in words for a reader who
can't see it. Two engagements may name one folder. Then `uv run visualizations/tools/poster.py <name>` takes the picture
(`<name>/poster.jpg`); choose a beat that shows the ships, not an explosion. The engagement's page shows the picture and the
button above the outcome, and on a phone above everything, since that is what the book's QR cards open. Nothing else of the
visualization loads until the button is pressed. The page's own `<nav class="back">` leads back to the records;
`bundle.py` leaves it out of a copy that stands alone. `uv run tools/smoke.py --only visualizations` opens each one.

## Credits

three.js r128 (MIT, `engine/vendor/LICENSE`). Stars: Yale Bright Star Catalogue, 5th edition. The submarine: `records/models/ss-balao.glb`,
CC BY 4.0, which `tools/bundle.py` copies into a bundled page. The ships: the plates named in `engine/ships.js`. The depth charge: Bureau
of Ships War Damage Report 58, section XV.
