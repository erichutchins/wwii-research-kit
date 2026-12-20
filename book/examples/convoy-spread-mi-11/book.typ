// A convoy that a coordinated attack group met, as a spread on the magazine grid: convoy MI-11, Takao for Manila,
// and PARCHE, STEELHEAD and HAMMERHEAD off north-west Luzon, 30-31 July 1944 (the kit's
// engagements/mi-11-1944-07-31): the convoy's whole route with the engagement's box joined to its map, the convoy's
// ships at one scale, and each attack's claim beside JANAC's credit and the Japanese records.
//   uv run wwii-book build examples/convoy-spread-mi-11/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book.with(preset: "blurb-magazine")
#show: on-grid.with(sources: (jacar: (title: [JACAR], id: true)))

#let e = "mi-11-1944-07-31"

#part-title[Luzon Strait, 1944]

#running-text(
  eyebrow: [30–31 July 1944 · off north-west Luzon · zone I (−9)],
  title: [Sixteen ships for Manila],
  standfirst: [Convoy MI-11 on the last leg south from Formosa, the night three boats of one group met it in turn,
    and what each side wrote down of it.],
)[
MI-11 sailed from Takao at 0500 on 29 July 1944 with sixteen ships and six escorts,#note(cite:
"jacar:C08030141100/p17") carrying, in the Imperial Navy's words, Army units and other
transport.#note(cite: "jacar:C16120659800/p9") Its route is not traced from the escorts' charts: the overview
draws it on the lanes of the time.

#across(at: top, (wwii.convoy-route)(e, width: 5.5in, key: false,
  caption: [Convoy MI-11's voyage and the engagement. Above, its lane from Takao to Manila; the open rings are ports,
  the solid dot its recorded sailing; the box is the map below. There, each boat's track in its own colour, from its
  own navigator's fixes; the marks are numbered in time order and keyed at the end of the section.]))

== One group, one clock

PARCHE, STEELHEAD and HAMMERHEAD were Coordinated Attack Group 17.15, directed from PARCHE.#note(cite:
"rg38-74851415/p11") HAMMERHEAD found the convoy first and attacked it at 0531 and 0537 on the
30th.#note(cite: "rg38-74822943/p31") STEELHEAD fired first on the 31st, at 0332;#note(cite: "rg38-74851415/p34")
PARCHE made seven attacks between 0359 and 0421 and an eighth that her sheet types as
"0420-1433".#note(cite: "rg38-74828617/p23")#note(cite: "rg38-74828617/p33") All three boats kept zone I, the
convoy's own Tokyo time, so the table's times can be read straight down it.

== Who sank which

The Imperial Navy's July summary has four ships sunk on the 31st, Yoshino, Manko, Fuso and Koei Maru, and two
torpedoed and damaged.#note(cite: "jacar:C16120659800/p9") The escort division's loss list gives the four with their
tonnage, and classes the two damaged ships, No. 1 Ogura Maru and Dakar Maru, as slightly
damaged.#note(cite: "jacar:C08030141100/p27") Neither gives an hour or a place for any one ship, so which attack sank
which is open. JANAC, the Navy's postwar committee, has Dakar Maru sunk; a minesweeper of the escorts reached her
adrift on 2 August and saw her in to Calayan Island.#note(cite: "jacar:C08030211100/p3") The table sets the claims,
the credits and the records side by side; it does not settle them.
]

// The ships, the tally and the map's key run across the page and break from page to page: pages of one column.
#set page(columns: 1)
#heading(level: 2)[The convoy's ships]
#(wwii.convoy-ships)(e, parts: ("silhouettes",),
  caption: [Convoy MI-11's ships as the Japanese records name them, escorts then merchant ships, at one scale; each
  ship's silhouette is her class's plate, or a type standing for her, as labelled. A red cross is a ship the Japanese
  records have sunk.])

#heading(level: 2)[Claimed, credited, recorded]
#(wwii.convoy-ships)(e, parts: ("tally",))

#heading(level: 2)[The map's marks]
#(wwii.convoy-route)(e, width: 5.5in, key: "only")
