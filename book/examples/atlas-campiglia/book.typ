// The Val d'Orcia in June 1944 (book/atlas/campiglia-dorcia): an illustrated atlas's coordinated pair, the panorama
// and the oblique view of one projected frame, with three batteries' own records on it.
//   uv run wwii-book build examples/atlas-campiglia/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book
#set page(width: 8.5in, height: 11in, margin: (x: 0.75in, top: 0.6in, bottom: 0.6in))

= Campiglia d'Orcia
#eyebrow[20–29 June 1944 · Tuscany]

#(wwii.atlas-view)("campiglia-dorcia", view: "panorama", width: 6.4in, highlight: "67ca-h",
  caption: [Batteries B, C and D of the 894th AAA Automatic Weapons Battalion, from their own reports, 20–29 June
  1944, with Battery D picked out: on 22 June its first platoon and command post moved "with FA 1½ mi NE of Campiglia
  d'Oria", and at 1430 its No. 8 gun section was shelled by enemy artillery. No front is drawn: the army group's
  daily maps don't reach Italy. The roads are today's where the Istituto Geografico Militare's 1:25,000 shows them
  (as Italy's national geoportal serves it; its editions aren't dated there): no wartime sheet of this ground was to
  hand.])

#pagebreak()

#set page(width: 11in, height: 8.5in, margin: (x: 0.7in, top: 0.55in, bottom: 0.5in))
#(wwii.atlas-view)("campiglia-dorcia", view: "oblique", width: 9.6in, highlight: "67ca-h",
  caption: [The same ground in perspective, looking north-north-west from above Radicofani: Monte Amiata at the
  left. Heights exaggerated twice; the scale bar holds only across the middle distance. Copernicus GLO-30.])
