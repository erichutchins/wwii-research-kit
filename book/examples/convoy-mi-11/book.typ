// A sea action from both sides' records, in four pages (two spreads): the convoy's voyage joined to the engagement's
// map, a page of the war patrol report beside every torpedo it records, the convoy's ships at one scale, and the
// Japanese records as written with our translations. PARCHE's night attack on convoy MI-11, 31 July 1944
// (records/engagements/mi-11-1944-07-31).
//   uv run wwii-book build examples/convoy-mi-11/book.typ --input first-page=6
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book.with(preset: "blurb-magazine")
#show: on-grid.with(notes: "end", sources: (
  jacar: (title: [JACAR], id: true),
  janac: [JANAC, _Japanese Naval and Merchant Shipping Losses During World War II by All Causes_ (1947)],
))

#let e = "mi-11-1944-07-31"
#let pr(p) = "rg38-74828617/p" + str(p)      // PARCHE's second war patrol report
#let sum = "jacar:C16120659800/p9"           // the Imperial Navy's summary for July 1944
#let loss = "jacar:C08030141100/p27"         // the 1st Surface Escort Division's loss list for July

// The two boats' torpedoes on one clock, zone I: minutes past 0300, each torpedo in firing order, 1 for a hit, 0 for a miss and
// 2 for a probable hit as the boat's attack sheets have it. PARCHE's last sheet covers 0429 and 0433, the narrative's times (attacks.csv, both boats).
#let salvos = (
  STEELHEAD: ((32, (0, 0, 0, 1, 1, 1)), (36, (0, 0, 0, 0)), (109, (1, 1, 0, 0)), (136, (0, 1, 0, 1))),
  PARCHE: ((59, (0, 0)), (62, (2,)), (67, (1, 1, 1, 1)), (70, (0, 1, 1)), (76, (1, 1)), (81, (1, 1, 1)),
    (89, (0, 1, 1)), (93, (1,))),
)
#let clock-chart(row: 64pt) = {
  let red = rgb("#c8323c")
  let label(size: 8pt, weight: "regular", fill: tokens.ink, body) = text(font: tokens.display, size: size,
    weight: weight, fill: fill, number-type: "lining", top-edge: "cap-height", bottom-edge: "baseline", body)
  let dot(hit) = circle(radius: 3.6pt, fill: if hit == 1 { red } else { tokens.paper },
    stroke: 0.8pt + if hit == 0 { tokens.ink } else { red })
  let key(hit, words) = { box(baseline: 1pt, dot(hit)); h(4pt); label(words) }
  let (start, wide) = (66pt, 420pt)
  let x(m) = start + (m - 25) / 120 * wide
  block(width: 7.25in, fill: tokens.paper, inset: (x: 14pt, y: 12pt), {
    set par(first-line-indent: 0pt, justify: false, leading: 0pt, spacing: 0pt)
    set block(spacing: 0pt)
    grid(columns: (1fr, auto), align: (left, right), label(size: 9pt, weight: "bold")[Every torpedo fired at the convoy, 31 July 1944],
      { key(1)[a hit, by the boat's sheets]; h(14pt); key(2)[a probable hit]; h(14pt); key(0)[a miss] })
    v(8pt)
    box(width: 100%, height: 2 * row + 14pt, {
      for m in range(30, 141, step: 10) {
        place(line(start: (x(m), 0pt), end: (x(m), 2 * row), stroke: 0.4pt + tokens.rule))
        let t = "0" + str(3 + calc.quo(m, 60)) + if calc.rem(m, 60) == 0 { "00" } else { str(calc.rem(m, 60)) }
        place(dx: x(m) - 20pt, dy: 2 * row + 7pt, box(width: 40pt, align(center, label(fill: tokens.muted, t))))
      }
      for (i, (boat, shots)) in salvos.pairs().enumerate() {
        let foot = (i + 1) * row
        place(line(start: (0pt, foot), end: (x(145), foot), stroke: 0.6pt + tokens.ink))
        place(dy: foot - 22pt, label(weight: "semibold", boat))
        place(dy: foot - 11pt, label(size: 7.4pt, fill: tokens.muted)[#shots.map(s => s.at(1).len()).sum() torpedoes])
        for (m, hits) in shots {
          for (k, hit) in hits.enumerate() { place(dx: x(m) - 3.6pt, dy: foot - 10pt - k * 8.8pt, dot(hit)) }
        }
      }
    })
  })
}

#part-title[Luzon Strait, 1944]

#running-text(
  eyebrow: [Luzon Strait · 31 July 1944],
  title: [Nineteen torpedoes],
  recto: false,
  ship: ship-line((wwii.silhouette)("balao", height: 13pt), [USS PARCHE · Balao class · ONI 222-US]),
  standfirst: [One submarine spent thirty-four minutes on the surface inside a convoy, in the dark, firing in every
    direction. Both sides wrote the night down.],
)[
#preset-band((wwii.convoy-route)(e, width: 7.25in, key: false), size: 27, fit: "contain",
  caption: [Left, the convoy's way from Takao to Manila along the lanes of the time. Right, the box enlarged: PARCHE's
    track in blue, STEELHEAD's in green and HAMMERHEAD's in purple, each from her own navigator's fixes. The numbers
    are the engagement's marks in order of time.],
  credit: [Drawn from the boats' war patrol reports; coastline, Natural Earth])

Convoy MI-11 left Takao, on Formosa, at five in the morning on 29 July 1944, bound for Manila.#note(cite:
"jacar:C08030141100/p17") It was sixteen ships and six escorts, carrying Army units and other transport.#note(cite: sum)
Three American submarines were waiting across its road.

HAMMERHEAD found it first, before dawn on the 30th, and attacked twice.#note(cite: "rg38-74822943/p31") She claimed one
ship sunk and two damaged; the Japanese summary has no loss that day.#note(cite: sum) STEELHEAD followed it south all
that day, and fired first on the 31st, at 0332.#note(cite: "rg38-74851415/p34") Then PARCHE, which carried the
group's commander, came in on the surface.

== Into the columns

Her first two torpedoes went out at 0359, at a freighter that was already turning. They were going to miss, so she
checked fire, and found that the freighter now stood between her and an escort that had followed her
in.#note(cite: pr(15)) A stern shot at 0402 was a probable hit. A minute later two ships appeared to starboard that looked at first like aircraft carriers. They
were large tankers. PARCHE turned toward them at full speed.

#preset-record(size: 33,
  (wwii.facsimile)(pr(15), crop: (0.055, 0.035, 0.9, 0.925), bare: true),
  align(center + horizon, (wwii.torpedo-salvos)("boats/ss-384-parche/patrol-2/attacks.csv", width: 3.3in)),
  caption: [Left, PARCHE's report for 0359 to 0425. Right, every torpedo of her eight attacks, by tube, as her attack
    sheets type them: the forward tubes point right and the after tubes left. The last sheet's "0420-1433" covers the
    shots the narrative times at 0429 and 0433.],
  credit: [National Archives, NAID 74828617, p. 15 · torpedoes drawn from pp. 23 to 34])

At 0407 she fired four from the bow at the leading tanker, and all four hit; the tanker "sank almost
immediately".#note(cite: pr(15)) Three minutes later she had swung to bring the stern tubes to bear on the second.
One missed and two hit, slowing it but not stopping it.#note(cite: pr(15))

The escorts were firing by now, at PARCHE and at each other. At 0412 the forward room reported two tubes reloaded, and at
0416 both went into a transport, which "broke in two and sank within a couple of minutes".#note(cite: pr(15))

She went back for the damaged tanker, crossing two hundred yards behind it. It "opened up with everything he had". Down by
the bow, it could not lower its heavy gun far enough to reach her, but the light guns were "too hot to handle", and the captain sent the lookouts below. Three more
from the stern tubes finished it.#note(cite: pr(15))

She was turning for "the prize of the evening", the largest transport, when a small fast ship came in on the starboard
bow, "apparently intent on ramming us". The bridge called for every drop of oil the engines could burn. At 0425, half way across
its bow, PARCHE put her rudder over to swing her stern clear, and the two passed with less than fifty feet between them.
"Mutual cheers and jeers were exchanged".#note(cite: pr(15))

#record-quote(source: [PARCHE, second war patrol report, 0426 I, 31 July 1944], cite: pr(16))[
  We now found ourselves boxed in on both sides by several small craft and the big transport dead ahead with a zero
  angle. This left no alternative but to fire down the throat.]

At 0429 she did. The first torpedo ran wide; the next two were "right in the groove", and a last one from the stern hit
amidships four minutes later.#note(cite: pr(16)) At 0442 the transport went down by the bow, and at 0447, with dawn beginning to break,
PARCHE set a course away from "this hornets nest".#note(cite: pr(16))

STEELHEAD was not finished. Her first ten torpedoes, at 0332 and 0336, had brought her three hits on a tanker and a
freighter. At 0449 she fired four at a liner of over ten thousand tons, "similar to TEIKYO MARU", and saw two of them
hit.#note(cite: "rg38-74851415/p37") At 0516 she fired the last four at a medium freighter, and two hit.#note(cite:
"rg38-74851415/p38") She claimed both ships sunk.

#across(at: top)[
  #(wwii.convoy-ships)(e, parts: ("silhouettes",), width: 7.25in, boat: false)
  #photo-caption(ours: [The ships of convoy MI-11 that the Japanese records name, all at one scale. A red cross is a ship they
    have sunk and a red ring one they have damaged. The rest of the sixteen are not named in the records found so far.],)
]

#info-box(kind: "unit", [Coordinated Attack Group 17.15])[
  PARCHE (Cdr L. P. Ramage), STEELHEAD (Cdr D. L. Whelchel) and HAMMERHEAD
  (LCdr J. C. Martin). Cdr L. S. Parks directed the group from PARCHE.#note(cite: "rg38-74851415/p11")]

== What the convoy lost

The Imperial Navy's summary for the day gives four ships sunk, Yoshino, Manko, Fuso and Koei Maru, and two torpedoed and
damaged.#note(cite: sum) The convoy sheltered for a time in Pangui Bay, at the north-west tip of Luzon. The escort
division's list for the month agrees, and puts the four at some 31,000 tons, Koei Maru the largest.#note(cite: loss)[The third figure of one ship's tonnage is not
certain on the page]

PARCHE's sheets claim four ships sunk and one damaged, and STEELHEAD fired eighteen torpedoes into the same convoy before
and after her. The Japanese records give no time or place for any one ship, so which boat sank which is still open.

Nor do the boats agree on where it happened. PARCHE's navigator put her attacks at 19°10′ N, 120°58′ E, and STEELHEAD's put
hers, in the same hour, some fifteen miles to the south-west.#note[PARCHE's attack sheets, NAID 74828617, pp. 23 to 33;
STEELHEAD's, NAID 74851415, pp. 34 to 38] At least one of them was well off.

#block(breakable: false, other-side((
  (record: "The Navy's summary", local: "31 July 1944", original: [沈没 吉野丸 萬光丸 扶桑丸 光栄丸 / 被雷損傷 第一小倉丸 「ダカア」丸],
    translation: [Sunk: Yoshino Maru, Manko Maru, Fuso Maru, Koei Maru. Torpedoed and damaged: No. 1 Ogura Maru, Dakar Maru.],
    cite: "jacar:C16120644000 p33", href: "https://www.jacar.archives.go.jp/das/image/C16120644000"),
  (record: "Minesweeper 39", local: "2 August 1944", original: [一三二〇 だかあ丸漂流位置ニ到着],
    translation: [1320, arrived at Dakar Maru's drifting position.],
    cite: "jacar:C08030211100 p3", href: "https://www.jacar.archives.go.jp/das/image/C08030211100"),
)))

== Counting the night

#preset-band(clock-chart(), size: 20, fit: "contain",
  caption: [The two boats' torpedoes in the order they left the tubes, bottom to top, against Tokyo time, which both boats
    kept. PARCHE fired nineteen in thirty-four minutes, between STEELHEAD's second attack and her third.],
  credit: [Drawn from the attack sheets of PARCHE (NAID 74828617) and STEELHEAD (NAID 74851415)])

After the war an American committee judged such claims. It put three of the ships at PARCHE's position and two at STEELHEAD's.
Those are the positions the boats had typed themselves, so the list repeats their reports and settles nothing.

The committee also counted Dakar Maru as sunk.#note(cite: "janac:4/p64") She was not. On 2 August a
minesweeper found her adrift and brought her in to Calayan Island.#note(cite: "jacar:C08030211100/p3") The other damaged
ship, No. 1 Ogura Maru, was escorted into Santa Cruz and on to Corregidor by Kazan Maru, one of the convoy's escorts. The destroyer Harukaze
joined for the last leg, and the escorts were at Manila from about 3 August.#note(cite: "jacar:C08030141400/p19")

PARCHE's report ends the night with
five ships hit, STEELHEAD's with four. Nine claims, six ships: some must be one ship counted by both boats, and no
record found so far says which.

One fit can be offered. STEELHEAD's last target, the medium freighter, was left with her bow "almost awash", and twenty
minutes later could no longer be seen.#note(cite: "rg38-74851415/p38") A ship in that state might have floated on, and Dakar Maru was found adrift two
days later. It is an inference, no more.

#see-it-move[Three boats and a convoy on one clock.]
#(wwii.punch-card)("https://erichutchins.github.io/wwii-research-kit/site/engagement.html?e=mi-11-1944-07-31",
  fields: ("U.S.S. PARCHE\n(SS-384)", "MI-11", "301859Z\nJUL 44"), heads: ("VESSEL", "CONVOY", "DATE-TIME GROUP"), width: 2.7in)

#colbreak()
]
