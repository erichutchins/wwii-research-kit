// An attack on the Navy's maneuvering board, on the magazine grid: SPADEFISH's attacks 2A and 2B on convoy HI-81,
// 17 November 1944, from her attack data sheets (the kit's engagements/shinyo-1944-11-17/engagement.json), solved by
// the kit's site/engage.js; what SPADEFISH recorded of the hits, and the Japanese records' own account of the same
// minutes (the other side's record, originals beside our translations); a punched-card QR code to the engagement's
// page on the kit's site.
//   uv run wwii-book build examples/maneuvering-board/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book.with(preset: "blurb-magazine")
#show: on-grid.with(sources: (
  jacar: (title: [JACAR], id: true),   // a JACAR reference code names the item, so it is kept
))

#let pr = "rg38-74850233"   // SPADEFISH's second war patrol report

#part-title[The Yellow Sea, 1944]

#running-text(
  eyebrow: [17 November 1944 · the Yellow Sea · zone I (−9)],
  title: [Bow and stern in a minute],
  standfirst: [Two salvos at two ships of convoy HI-81, plotted as a fire-control party would have plotted them,
    and set beside what the convoy's escort division wrote down.],
)[
SPADEFISH made both attacks on the surface at night, "using TBT bearings and radar ranges".#note(cite: pr + "/p29")
At 2303 she fired her six bow tubes at "One large escort carrier"; at 2304 she fired four from the stern at the
convoy's "Large tanker", the target zigging after her second torpedo.#note(cite: pr + "/p31")

Plotted from the sheets' numbers, the two targets lay apart: the carrier at 4,110 yards, the tanker at 2,980. She
turned between the salvos, and her own course and speed at the second, 075° at 7 knots, are not those of the first,
175° at 14.#note(cite: pr + "/p29")#note(cite: pr + "/p31")

== What each side wrote down

The first sheet has "four hits" and the carrier "sinking by the stern"; the second claims the tanker damaged, from an
explosion "which timed correctly for torpedo from No. 10 tube".#note(cite: pr + "/p29")#note(cite: pr + "/p31") The
narrative is plainer about the second: "No explosion was seen. Every one was watching the CVE burn
up".#note(cite: pr + "/p12")

The convoy's escort division kept the same clock, zone I. Its table of warships lost has the escort carrier Shinyō
sunk at 2307 on the 17th,#note(cite: "jacar:C08030141700/p49") four minutes after the first salvo and two after the
first hit SPADEFISH saw. Its convoy chart gives the same, beside HI-81's track,#note(cite: "jacar:C08030141700/p52")
and it lists no HI-81 ship damaged that night. The tanker of the second attack has no match in the Japanese tables;
the board draws the claim and leaves it unmatched.

#across(at: top, (wwii.maneuvering-board)("shinyo-1944-11-17", ("Attack 2A", "Attack 2B"), boat: "spadefish",
  width: 4.6in, parts: ("figure", "key"),
  caption: [SPADEFISH's attacks 2A and 2B on one board, own ship at the centre at 2303 I. In pencil, each target where
  the sheet's range and the solution put it at firing (A, the carrier; B, the tanker) and its course while the
  torpedoes ran, assumed steady. In SPADEFISH's blue, each torpedo on own course plus its typed gyro angle, drawn from
  the first ring out, as far as its run; a dashed ring is what SPADEFISH recorded of that salvo. In red, the Japanese
  records' ships sunk, placed by their own positions: off the board, so on its rim at their bearing and distance.]))

#(wwii.maneuvering-board)("shinyo-1944-11-17", ("Attack 2A", "Attack 2B"), boat: "spadefish", width: 4.6in,
  parts: ("japanese",), japanese-intro: [The Japanese records of 17 November that the kit holds for convoy HI-81, as
    written, with our translations. J01 and J02 are the same headquarters' summaries of each loss, so they count
    once. Mayasan Maru, at 1812, is PICUDA's hour, not SPADEFISH's.])

#see-it-move[The kit's page for this engagement plays the same records on one clock: SPADEFISH's and PICUDA's
tracks, the attacks, and the escort division's record of the two ships lost.]

#(wwii.punch-card)("https://erichutchins.github.io/wwii-research-kit/site/engagement.html?e=shinyo-1944-11-17",
  fields: ("U.S.S. SPADEFISH\n(SS-411)", "HI-81", "171403Z\nNOV 44"), heads: ("VESSEL", "CONVOY", "DATE-TIME GROUP"))

#section-sources(titles: ("74850233": "USS Spadefish, October 1944 - December 1944"))
]
