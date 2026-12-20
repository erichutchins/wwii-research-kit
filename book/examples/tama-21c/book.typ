// An engagement from several records at once: three boats' war patrol reports and the Japanese escort division's own
// record, kept on three different clocks, drawn on one map and one GMT timeline from the kit's
// engagements/tama-21c-1944-07-16/engagement.json, with one key for both.
//   uv run wwii-book build examples/tama-21c/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book

#eyebrow[16–17 July 1944 · Luzon Strait]
= Convoy TAMA-21C

Three boats kept three clocks. PIRANHA kept zone G on station, seven hours ahead of Greenwich; THRESHER zone H, eight
hours ahead; GUARDFISH zone I, nine hours ahead, the same as the convoy's escorts. Set on one clock, they agree.
PIRANHA fired at 0744 G, which is 0044 GMT; the escort division's chart has the convoy attacked from 0945 I, 0045
GMT, a minute later, and Seattle Maru sunk. The same chart ends the night at 0345 I, 1845 GMT, after the last of
THRESHER's attacks at 0224 H.

#(wwii.engagement-figure)("tama-21c-1944-07-16", figure: "map", width: 5.5in, follow: "piranha",
  caption: [The day and night of 16–17 July, each boat's track in its own colour from its own navigator's fixes:
  PIRANHA's blue, GUARDFISH's green, THRESHER's purple. Small circles are the convoy where each boat reported it,
  squares the Japanese record's positions; dotted lines join an attack to the Japanese record of it.])

#(wwii.engagement-figure)("tama-21c-1944-07-16", figure: "timeline", width: 5.5in, follow: "piranha", key: true,
  caption: [The same records on one GMT clock. Each attack is joined to the Japanese record of it, with the minutes
  between the two.])
