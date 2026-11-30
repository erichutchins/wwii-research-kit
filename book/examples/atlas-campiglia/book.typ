// The Val d'Orcia in June 1944 (book/atlas/campiglia-dorcia): one block of country looking north, and the panorama.
//   uv run wwii-book build examples/atlas-campiglia/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book
#set page(width: 8.5in, height: 11in, margin: (x: 0.75in, top: 0.6in, bottom: 0.6in))

= Campiglia d'Orcia
#eyebrow[22 June 1944 · Tuscany]

#(wwii.atlas-view)("campiglia-dorcia", view: "block", width: 7in,
  caption: [The ground under Monte Amiata as one block of country about 23 km by 18, looking north, the way the
  Fifth Army went up the Orcia valley. The blue pins are where Battery D of the 894th AAA Automatic Weapons Battalion
  and the battalion's Medical Detachment place themselves in their morning reports: on 22 June Battery D's first
  platoon and command post moved "with FA 1½ mi NE of Campiglia d'Oria", and at 1430 its No. 8 gun section was
  shelled by enemy artillery. No front is drawn: the army group's daily maps don't reach Italy. The roads are
  today's where the Istituto Geografico Militare's 1:25,000 shows them (as Italy's national geoportal serves it; its
  editions aren't dated there): no wartime sheet of this ground was to hand. Copernicus GLO-30, heights drawn two and
  a half times; the compass lies on the ground.])

#pagebreak()

#(wwii.atlas-view)("campiglia-dorcia", view: "panorama", width: 6.4in, highlight: "67ca-h",
  caption: [Batteries B, C and D of the 894th AAA Automatic Weapons Battalion, from their own reports, 20–29 June
  1944. Roads as on the block.])

#pagebreak()

#set page(width: 11in, height: 8.5in, margin: (x: 0.7in, top: 0.55in, bottom: 0.5in))
#(wwii.atlas-view)("campiglia-dorcia", view: "oblique", width: 9.6in, highlight: "67ca-h",
  caption: [The same ground in perspective, looking north-north-west from above Radicofani: Monte Amiata at the
  left. Heights exaggerated twice; the scale bar holds only across the middle distance.])
