// A unit's chain of command, from the kit's records/army/relations.csv: a battalion and a division over the
// campaign, a ladder on one day, and the chain in patches for a chapter's opening.
//   uv run wwii-book build examples/unit-chain/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book
#set page(width: 11in, height: 8.5in, margin: (x: 0.7in, top: 0.55in, bottom: 0.5in))

= Who answered to whom
#eyebrow[Chains of command, August 1944 – May 1945]

#(wwii.unit-chain)("60aib", start: "1944-08-15", end: "1945-05-08", width: 9.6in,
  title: "60th Armored Infantry Battalion",
  marks: ((date: "1944-12-16", words: "Ardennes"), (date: "1945-03-07", words: "Remagen")),
  caption: [The 60th Armored Infantry Battalion's division, and the corps, armies and army groups the 9th Armored
  Division was assigned or attached to, as the division's order-of-battle tables date them. From 26 December, on the
  southern side of the Bulge, the battalion was under Combat Command A, as its own after action report for December
  says.])

#pagebreak()

#(wwii.unit-chain)("45id-hq", start: "1944-07-01", end: "1945-05-08", width: 9.6in,
  title: "45th Infantry Division",
  caption: [The 45th Infantry Division's corps, armies and army groups from the landing in southern France to the end
  of the war: attached to Seventh Army under AFHQ until mid-September 1944, then under Seventh Army and the 6th Army
  Group, with its corps changing between VI and XV, interval by interval as the division's table gives them.])

#pagebreak()

#grid(columns: (6.3in, 3in), column-gutter: 0.3in,
  (wwii.unit-chain)("9ad", start: "1944-07-15", end: "1945-05-08", width: 6.3in, title: "9th Armored Division",
    marks: ((date: "1944-12-16", words: "Ardennes"),),
    caption: [The 9th Armored Division's corps, armies and army group.]),
  (wwii.unit-chain)("60aib", view: "ladder", on: "1945-03-07", width: 3in,
    caption: [The battalion's chain on 7 March 1945, the day the division's leading troops reached the Rhine at
    Remagen.]),
)

#pagebreak()

= On the day
#eyebrow[A chapter's opening: the chain in patches]

#(wwii.unit-chain)("60aib", view: "strip", on: "1944-12-28", width: 9.6in)
#v(0.3in)
#(wwii.unit-chain)("45id-hq", view: "strip", on: "1945-01-15", width: 9.6in)
#v(0.3in)
#(wwii.unit-chain)("60aib", view: "strip", on: "1945-03-07", width: 9.6in)

#v(1fr)
#text(size: 7.5pt)[Shoulder sleeve insignia: US Army designs, in renderings from Wikimedia Commons, public domain except
the 12th Army Group's (Beringar, CC BY-SA 3.0), the 6th Army Group's (EclecticArkie, CC BY-SA 4.0), NATOUSA's
(Meghdhanu, CC BY-SA 4.0) and the First Army's before 1950 (Military editor, CC BY-SA 4.0).]
