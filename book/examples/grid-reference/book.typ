// An explainer in one spread: a page of text that sets out the idea, and a full-page plate that works it through. A
// battery's typed grid reference (62nd CA (AA), Lake Bizerte, July 1943) read down to a hundred metres on the War
// Office sheet it names (gridref.py, book/grids/cases.yml).
//   uv run wwii-book build examples/grid-reference/book.typ --input first-page=10
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book.with(preset: "blurb-magazine")
#show: on-grid.with(notes: "end", sources: (:))

#let mr = "rg64-427182819/p0610"      // Battery D, 62nd CA (AA): 1 July 1943
#let it = "rg64-478085645/p0011"      // Battery C, 894th AAA AW Battalion: 27 June 1944

#part-title[Reading the records]

#running-text(
  eyebrow: [Reading the records],
  title: [J 759898],
  recto: false,
  standfirst: [One letter and six figures put a battery on the ground to within a hundred metres, for anyone with the
    right map.],
)[
#preset-band((wwii.facsimile)(mr, crop: (0.1, 0.022, 0.84, 0.13), bare: true, width: 7.25in), size: 16, fit: "contain",
  caption: [The heading of Battery D's morning report for 1 July 1943. The station is not a town but a grid reference, and
    the clerk names the map to read it on.],
  credit: [National Archives, NAID 427182819, p. 610])

On 1 July 1943 the clerk of Battery D, 62nd Coast Artillery (Antiaircraft), typed his battery's station at the head
of the morning report: "J 759898 Sheet 6, 1:50,000 Br NWA Grid".#note(cite: mr) The guns were in open country south of Lake Bizerte, in Tunisia, with no
town to name.

== Square by square

The Allies' maps were printed with a military grid: straight lines a kilometre apart, drawn on the map's own
projection, so that every square is square. The lines are numbered from a point far to the south-west, and the numbers grow to the east and to the north.

The numbers repeat every hundred kilometres, so each hundred-kilometre square carries a letter, A to Z without I, five to a row from the
north-west. That is the J. The six figures after it are two threes: 759 is how far east of the square's edge,
and 898 how far north, in tenths of a kilometre. Read right, then up.

The first figure of each half finds a square ten kilometres wide. The second finds one of a single kilometre, whose
lines are printed on the sheet. The third is not printed anywhere. The reader judged it by eye.

== When a figure is wrong

A wrong letter puts a unit a hundred kilometres away, and is easy to catch. A wrong figure is harder. In Italy a year
later a battery of the 894th AAA Automatic Weapons Battalion typed "Castelnouvo, QE 09", and the next day "Castelnuovo, QE
99".#note(cite: it)[The second form is p. 13] One figure had moved it ninety kilometres, and only the town's name shows it.

The letters also repeat, every five hundred kilometres. A reference is read in the block nearest to a place the same unit's reports name: here Bizerte, on the coast to the north.

#see-it-move[Type a reference and see its square.]
#(wwii.punch-card)("https://erichutchins.github.io/wwii-research-kit/site/grids.html",
  fields: ("J 759898", "SHEET 6", "BR NWA GRID"), heads: ("REFERENCE", "MAP", "GRID"), width: 2.7in)

#endnotes()

#preset-plate((wwii.grid-figure)(view: "ladder", case: "lake-bizerte", width: 6.85in),
  caption: [Battery D's reference read down in four steps. The first two panels draw the coast on the grid's own
    projection. The last two are the War Office sheet the clerk named, with the grid computed for this figure laid over the
    purple one the sheet prints.],
  credit: [G.S.G.S. 4225, sheet 6 (1942), University of Texas Libraries · coastline, Natural Earth])
]
