// A morning-report page by its citation: the page is fetched from the National Archives (or the kit's scan cache),
// cropped to its heading, and set at its own size with its credit line. Battery G, 67th Coast Artillery (AA), at sea
// between Bizerte and Naples (records/army/stations.csv).
//   uv run wwii-book build examples/morning-report/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book

#eyebrow[13 October 1943 · the Tyrrhenian Sea]
= Aboard an LST

The battery's morning report for 13 October gives no place on land. Its station is a ship, a tank landing ship
named by her number, and the report has nothing to change: "N/C", no change, where the names would be. Three days
later the station is Bagnoli, on the bay west of Naples.

#(wwii.facsimile)("rg64-454453373/p0503", crop: (0, 0, 1, 0.12),
  caption: [Morning report, Battery G, 67th Coast Artillery (AA), 13 October 1943: "USS LST \#6"])

#(wwii.facsimile)("rg64-454453373/p0509", crop: (0, 0, 1, 0.12),
  caption: [The same battery's report for 16 October 1943: "Bagnoli, Italy"])
