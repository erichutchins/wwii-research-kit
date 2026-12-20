// Every torpedo of one night's attacks as a silhouette, from the kit's records alone (torpedoes.py): SPADEFISH's
// three attacks on convoy HI-81 and its escort carrier, 17-18 November 1944, forward tubes and after tubes, hits in
// red as her sheets record them.
//   uv run wwii-book build examples/torpedo-salvos/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book

#eyebrow[17–18 November 1944 · the Yellow Sea]
= Fourteen torpedoes at HI-81

#(wwii.torpedo-salvos)("boats/ss-411-spadefish/patrol-2/attacks.csv", attacks: ("Attack 2A", "Attack 2B", "Attack 3"),
  key: true, caption: [SPADEFISH's three attacks on convoy HI-81, each torpedo as her attack sheets type it: six from
  the bow tubes at the escort carrier, four from the stern at a tanker a minute later, and four more from the stern
  at an escort an hour after that; the forward tubes pointing forward, the after tubes aft, in the order fired; red
  where the sheet records a hit])
