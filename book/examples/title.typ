// The examples' title page: compiled by `wwii-book specimen`, which passes the rows (each example's title, line, page
// and pictures of its first two pages) as rows.json beside it.
#import "@local/wwii-book:0.1.0": *
#set page(width: 612pt, height: 792pt, margin: (x: 54pt, top: 60pt, bottom: 48pt))
#set text(font: tokens.body, size: 11pt, fill: tokens.ink)
#set par(leading: 0.6em, spacing: 0pt)
#set block(spacing: 0pt)
#let sans(size, weight: "regular", fill: tokens.ink, body) = text(font: tokens.display, stretch: 75%, size: size,
  weight: weight, fill: fill, top-edge: "cap-height", bottom-edge: "baseline", body)
#let rows = json("rows.json")

#sans(9pt, fill: tokens.muted, text(tracking: 1.2pt)[WWII RESEARCH KIT])
#v(10pt)
#sans(38pt, weight: "bold")[Three examples]
#v(14pt)
#text(size: 14pt, style: "italic")[A chapter, an action at sea and an explainer, set with the kit's book templates from \
  the public records.]
#v(12pt)
#line(length: 100%, stroke: 0.6pt + tokens.rule)
#v(1fr)
#for r in rows {
  grid(columns: (262pt, 1fr), column-gutter: 24pt, align: (left, left + horizon),
    grid(columns: (1fr, 1fr), ..r.pictures.map(p => box(stroke: 0.5pt + tokens.rule, image(p, width: 100%)))), {
      sans(9pt, fill: tokens.muted)[Page #r.page]
      v(9pt)
      sans(17pt, weight: "bold", r.title)
      v(9pt)
      par(justify: false, text(size: 10pt, r.line))
    })
  v(1fr)
}
#sans(8.5pt, fill: tokens.muted)[Built from book/examples/ with `wwii-book specimen`. Every fact, picture and map is cited
  on its page.]
