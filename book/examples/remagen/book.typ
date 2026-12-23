// A chapter from an army's records, in four pages (two spreads): a photograph that carries the opening, the army
// group's own situation map of the day, a chart drawn from a report's daily totals, a box beside the text, notes at
// the chapter's end and a punched card to the kit's page. The Ludendorff bridge at Remagen, 7-17 March 1945, from
// III Corps' after action report (records/engagements/remagen-1945-03-07) and National Archives photographs.
//   uv run wwii-book build examples/remagen/book.typ --input first-page=2
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book.with(preset: "blurb-magazine")
#show: on-grid.with(notes: "end", sources: (
  iiicorps-aar-1945-03: [Headquarters III Corps, After Action Report, March 1945],
  etoob-9AD: [_Order of Battle of the US Army, WWII: ETO_, 9th Armored Division],
))

#let aar(p) = "iiicorps-aar-1945-03/p" + str(p)
#let photo(cite, crop) = (wwii.facsimile)(cite, crop: crop, bare: true)

#part-title[The Rhineland, 1945]

// The antiaircraft units' day at the bridge, 8-15 March, as the Corps' narrative gives it: the aircraft that came and
// the aircraft claimed (records/engagements/remagen-1945-03-07/claims.yml, each day's page there).
#let raids = ((8, 10, 8), (9, 17, 12), (10, 28, 9), (11, 13, 5), (12, 91, 26), (13, 99, 26), (14, 98, 8), (15, 12, 2))
#let raid-chart(height: 104pt) = {
  let red = rgb("#c8323c")
  let blue = tokens.other-ink.lighten(35%)
  let label(size: 8pt, weight: "regular", fill: tokens.ink, body) = text(font: tokens.display, size: size,
    weight: weight, fill: fill, number-type: "lining", top-edge: "cap-height", bottom-edge: "baseline", body)
  let bar(n, fill) = box(width: 22pt, height: height + 12pt, {
    let tall = n / 100 * height
    place(bottom, rect(width: 22pt, height: tall, fill: fill, stroke: none))
    place(bottom + center, dy: -tall - 4pt, label(weight: "semibold", str(n)))
  })
  let key(fill, words) = { box(width: 7pt, height: 7pt, fill: fill); h(4pt); label(words) }
  block(width: 7.25in, fill: tokens.paper, inset: (x: 14pt, y: 12pt), {
    set par(first-line-indent: 0pt, justify: false, leading: 0pt, spacing: 0pt)
    set block(spacing: 0pt)
    grid(columns: (1fr, auto), align: (left, right), label(size: 9pt, weight: "bold")[Aircraft at the bridge, 8 to 15 March 1945],
      { key(blue)[aircraft that came]; h(14pt); key(red)[claimed shot down] })
    v(10pt)
    grid(columns: (1fr,) * 8, align: center + bottom,
      ..raids.map(((_, came, claimed)) => { bar(came, blue); h(2pt); bar(claimed, red) }))
    line(length: 100%, stroke: 0.6pt + tokens.ink)
    v(12pt)
    grid(columns: (1fr,) * 8, align: center, ..raids.map(((d, _, _)) => label(fill: tokens.muted)[#d March]))
  })
}

#running-text(
  eyebrow: [III Corps · 7 to 17 March 1945],
  title: [The bridge at Remagen],
  recto: false,
  standfirst: [A railway bridge over the Rhine was taken with ten minutes to spare, and stood for ten days more.],
)[
#preset-band(photo("rg111-531252/p2", (0.018, 0.02, 0.964, 0.955)), size: 28, focus: (50%, 62%),
  caption: [First Army men and equipment on the railway at the bridge's east end, 11 March 1945. The camera is inside
    the tunnel that the line entered as it left the river; the bridge's two eastern towers stand over its mouth.],
  credit: [US Army Signal Corps, 111-SC-201973 · National Archives, NAID 531252])

On the morning of 7 March 1945 the 9th Armored Division moved out for the Rhine with two combat commands abreast, A on
the right and B on the left. Combat Command B was to take Remagen and Kripp, on the river, and seize crossings over the
Ahr, which joins it there. A bridge over the Rhine was a possibility and not
an objective: the commander of the 14th Tank Battalion had instructions to seize one "should the opportunity present
itself".#note(cite: aar(21))

Combat Command B met "practically none" of the resistance that Combat Command A found on the Ahr, and by late afternoon it
had Remagen.#note(cite: aar(21)) Beyond the town the Ludendorff railway bridge was still standing.

== Ten minutes

The Corps' intelligence section gives the time: the bridge "was captured intact at 1550A by alert troops of the 9th
US Armored Division".#note(cite: aar(72)) Prisoners said that it was to have been blown at 1600. It was "thoroughly
wired and mined", and as the Americans came up the charges were fired, but "only two small charges (or perhaps two
detonators)" went off.#note(cite: aar(21))[The first quotation is the G-2 report's, p. 72] The deck was damaged and
the structure stood, fit for one-way traffic.

One company crossed first. By midnight the whole of the 27th Armored Infantry Battalion was over, with
tanks. The news had reached the Corps' command post by telephone at about 1630, and the answer was
to exploit the bridgehead as far as possible.#note(cite: aar(21))

#preset-band((wwii.situation-map)("1945-03-07", (6.55, 50.43, 7.45, 50.71), unit: "9ad", width: 7.25in), size: "half",
  fit: "contain",
  caption: [The ground between the Erft and the Rhine on HQ Twelfth Army Group's situation map for noon on 7 March, with the
    9th Armored Division ringed. The heavy line is the front: its point is still some 8 km short of the river. The
    bridge was taken less than four hours later.],
  credit: [Library of Congress, Geography and Map Division · ring added])

== The bridgehead

That evening First Army attached the 7th Armored Division to the Corps and promised a battalion of 90 mm guns, a
treadway bridge company and a company of amphibious trucks.#note(cite: aar(22)) At nine the 47th Infantry, already
in lorries, was put under Combat Command B.#note(cite: aar(22)) At about three in the morning the 482nd AAA
Automatic Weapons Battalion was told to defend the bridge "with all available armament".#note(cite: aar(23))

Across the river there was, at first, little to meet them. "No divisional units were in position on the east bank",
the intelligence section wrote of the first thirty-six hours, only engineer, antiaircraft and replacement units. The
11th Panzer Division arrived on the 9th.#note(cite: aar(77))

#preset-side(photo("rg111-280955954/p1", (0.062, 0.085, 0.876, 0.84)), at: bottom, size: 18, focus: (60%, 45%),
  caption: [The sign on the bridge's tower, 11 March 1945: "Cross the Rhine with dry feet, courtesy of 9th
    Armd Div."],
  credit: [US Army Signal Corps, 111-SC-203736 · NAID 280955954])

The engineers began at once on bridges that would not need the old one. On the 11th the heavy pontoon bridge
was ready at five in the afternoon, was struck by a landing craft "which had gotten out of control", and opened at
midnight.#note(cite: aar(38))

#preset-band(raid-chart(), size: 18, fit: "contain",
  caption: [Each day's raids on the bridge as III Corps' narrative totals them, for all its antiaircraft units together.
    From the 11th a day runs from 0600 to 0600. The claims have not been checked against German losses.],
  credit: [Drawn from the report, pp. 27 to 46])

#preset-band(photo("rg111-315834137/p1", (0.03, 0.03, 0.94, 0.94)), size: 24, focus: (50%, 55%),
  caption: [Engineers of the 291st Engineer Combat Battalion on the first pontoon bridge, under shellfire, 9 March 1945.],
  credit: [US Army Signal Corps, 111-SCA-1676-336971 · National Archives, NAID 315834137])

== Ten days of raids

The Luftwaffe came on the first full day. Ten aircraft made ten raids, eight of them Stukas, and eight were shot
down.#note(cite: aar(27)) For three days the numbers stayed small. Then, in the twenty-four hours from six in the
morning on 12 March, "the enemy greatly stepped up his efforts": ninety-one aircraft in fifty-eight
raids.#note(cite: aar(40)) The next day there were ninety-nine.#note(cite: aar(43))

By then sixteen batteries of 90 mm guns stood on the
west bank, and twenty-five batteries of automatic weapons on the two banks together.#note(cite: aar(40)) They claimed
twenty-six aircraft on each of those two days.

On the 14th ninety-eight aircraft came, and the claims fell to eight. Most of the attackers were identified as
Me 262s, "jet propelled, and consequently only eight were destroyed".#note(cite: aar(45)) A day later the
effort was spent: twelve aircraft, seven raids.#note(cite: aar(46)) The intelligence section counted 372 aircraft
in 223 raids over nine days.#note(cite: aar(73)) None of them dropped the bridge.

The ground was contested as well. On the 13th the Corps identified the 62nd Volksgrenadier and 9th Panzer Divisions near
Honnef, at the north of the bridgehead.#note(cite: aar(74)) The next day a battalion of the 9th Armored Division
attacked there, and learned from its prisoners of "a group of miscellaneous units organized under a unit of the
3.Fallschirmjäger-Division".#note[60th Armored Infantry Battalion, After Action Report, March 1945, entry for 14 March,
as transcribed at eucmh.com]

#info-box(kind: "unit", [9th Armored Division])[
  In March 1945 the division was with III Corps, First US Army.#note(cite: "etoob-9AD/p499") An armoured division had no
  regiments. It fought as three combat commands, A, B and R, headquarters that were given tanks, armoured infantry and
  engineers for the task in hand. At Remagen, Combat Command B had the infantry that crossed first, the 27th Armored
  Infantry Battalion, and the tanks that followed it, the 14th Tank Battalion.]

== The seventeenth of March

The railway bridge had been closed for repairs for several days, and the pontoon bridges carried the traffic. On the morning
of the 17th the engineers' journal has a new weapon: "enemy firing V-2's in attempt to destroy the bridge". At 1155
one officer and four men were killed and thirty-three wounded.#note(cite: aar(122))

At three in the afternoon the bridge fell. The intelligence section put it down to "demolitions, artillery fire, near misses
of bombs, and ... heavy traffic".#note(cite: aar(75)) The engineers, who had two companies working on it at that
moment and about ninety casualties, wrote: "Cause undetermined ... there was no enemy action in the area."#note(cite: aar(122))

#preset-band(photo("rg111-639193539/p1", (0.03, 0.035, 0.94, 0.925)), size: "half", focus: (50%, 58%),
  caption: [The fallen bridge from the west bank. The hill behind it is the Erpeler Ley, and the tunnel runs into its
    foot.],
  credit: [US Army Signal Corps · Eisenhower Library, NAID 639193539])

It had served its purpose, the report says, and the other bridges carried the traffic.#note(cite: aar(75))

#see-it-move[The ten days on one map, hour by hour.]
#(wwii.punch-card)("https://erichutchins.github.io/wwii-research-kit/site/engagement.html?e=remagen-1945-03-07",
  fields: ("LUDENDORFF\nBRIDGE", "III CORPS", "071550A\nMAR 45"), heads: ("PLACE", "COMMAND", "DATE-TIME GROUP"), width: 2.7in)
]
