// A page of SPADEFISH's second war patrol, built from the kit's records alone: the attack data sheet as a
// facsimile, the Japanese record as written, every torpedo of the patrol, and a QR tag to the engagement's
// interactive page.
//   uv run wwii-book build examples/spadefish-patrol-2/book.typ
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book

#eyebrow[17 November 1944 · the Yellow Sea]
= The escort carrier Shinyō

#grid(columns: (1fr, auto), gutter: 14pt,
  [
    SPADEFISH fired her six bow tubes at 2303 on 17 November 1944 (zone I), at 33-02N 123-33E, at "One large escort
    carrier, escorting a convoy of five large ships". The convoy was HI-81, bound from Moji for Singapore, and its
    escort division's war diary has the carrier sunk four minutes later.

    #record-quote(cite: "jacar:C08030141700/p52", source: [1st Surface Escort Division, war diary, November 1944,
      convoy escort chart; translated])[
      17th 2307, N 32°59′ E 123°38′: Shinyo (sunk)
    ]
  ],
  (wwii.qr-tag)("https://erichutchins.github.io/wwii-research-kit/site/engagement.html?e=shinyo-1944-11-17",
    dtg: "172303I NOV 44", position: "33-02N 123-33E", cite: "rg38-74850233/p29"),
)

#(wwii.facsimile)("rg38-74850233/p29", crop: (0.05, 0.13, 0.9, 0.52),
  caption: [SPADEFISH's attack data sheet for her Attack 2A, 17 November 1944: the target as her officers saw it,
  "OTAKA class best identification"])

== Every torpedo of the patrol
#(wwii.records)("boats/ss-411-spadefish/patrol-2/attacks.csv", torpedo-ledger)
