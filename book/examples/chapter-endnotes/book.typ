// A chapter as a book opens it: a chapter opener, running text whose notes are gathered at the chapter's end
// (`on-grid.with(notes: "end")`), the army group's situation map of the day with the unit's division ringed, and a
// call to action to the kit's site. Filled from the 60th Armored Infantry Battalion's after action report for March
// 1945 (records/army/stations.csv) and HQ Twelfth Army Group's map of 7 March (records/fronts/).
//   uv run wwii-book build examples/chapter-endnotes/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book.with(preset: "blurb-magazine")
#show: on-grid.with(notes: "end", sources: (
  etoob-9AD: [_Order of Battle of the US Army, WWII: ETO_, 9th Armored Division],
  eucmh60aib: [60th Armored Infantry Battalion, after action report (EUCMH's transcription)],
  loc-sitmap: [HQ Twelfth Army Group, situation map (Library of Congress)],
))

#let aar = "eucmh60aib/1945-03"

#chapter-opener(number: 1, title: [To the Rhine], when: [4–13 March 1945], where: [the Eifel and the Rhine],
  intro: [Ten days of an armoured infantry battalion's March, from the Erft at Euskirchen to the high ground over the
    Rhine at Sinzig and across it at Kripp, as its own after action report gives them.])

#part-title[The Rhineland, 1945]

#running-text(
  eyebrow: [60th Armored Infantry Battalion · 4 to 13 March 1945],
  title: [The Erft to the Rhine],
  standfirst: [A battalion's report is written after the month it tells, and it gives places and hours rather than
    grid squares. Read day by day, it is still a station for nearly every night.],
)[
The 60th Armored Infantry Battalion was part of the 9th Armored Division,#note(cite: "etoob-9AD/p499") and in the
first days of March it fought as Task Force Collins, with tanks of the 19th Tank Battalion beside its companies. At
noon on 4 March the task force moved toward its line of departure, "with the mission of clearing the north edge of
Euskirchen and seizing a crossing on the Erft River in its zone of action".#note(cite: aar)

== Euskirchen to Lantershofen

On the 5th the task force "finished and occupied its portion of Euskirchen and maintained the bridgehead while
constructed a crossing over the Erft River".#note(cite: aar)[The words are the transcription's, its slips kept] The
next morning it moved to Odendorf, closing at 0755, with orders to pass through Rheinbach as soon as that town had
been cleared.#note(cite: aar) By the small hours of the 7th the balance of it had closed into Lantershofen, with two
companies on the high ground east of the town.#note(cite: aar)

That afternoon the division's leading troops took the railway bridge at Remagen, a few miles to the east. The
battalion's report is of its own companies, not the division's, and it was not at the bridge.

#across(at: top)[
  #(wwii.situation-map)("1945-03-07", (6.85, 50.45, 7.40, 50.70), unit: "9ad", width: 6.9in)
  #photo-caption(
    ours: [HQ Twelfth Army Group's situation map for 7 March 1945, cut to the ground between the Ahr and the Rhine,
      with the front and the divisions as the sheet draws them; the ring is the 9th Armored Division's symbol, the
      battalion's division, where the sheet puts it. The map shows the morning, before the bridge was taken.],
    credit: [Library of Congress, Geography and Map Division])
]

== Sinzig and the river

At 0645 on the 8th the task force moved into Sinzig, and by noon two companies held the high ground south of the
town, protecting the Remagen bridgehead from the west bank.#note(cite: aar) On the 12th the battalion was attached to
Combat Command B, marched from Sinzig at 2025, and crossed the Rhine on a pontoon bridge near Kripp, about 2,000
metres south-east of the Ludendorff bridge, closing in its assembly area near Unkel at 2315.#note(cite: aar)[The
report names the vicinity of Unkel, not the town; the kit places the battalion there and says so] On the 13th it was
ordered to Bad Honnef, to secure the town another unit had taken that day.#note(cite: aar)

== What the report holds

A monthly after action report is a narrative, not a ledger. Its hours are exact and its places are towns, a ridge
"just east of the town", the vicinity of a village. The kit places the battalion at each town and gives the
precision with every row; where the report names a company's move, not the battalion's, it is not a station.

#see-it-move[The kit's page for the Remagen engagement draws the 9th Armored Division's units, the front of the day and
this battalion's stations on one map.]

#section-sources(titles: (:))
]
