// Part of the wwii-book package (lib.typ imports it).
// A boxed aside beside the running text: one style for every kind, so a reader learns it once.
//   kind "wider"   the wider war: what the official histories say was happening around the unit
//   kind "machine" a gun, vehicle, aircraft or ship: its figures as the period's manual printed them
//   kind "unit"    what a company, battalion or battery was
//   kind "other"   a person or unit of the other side, in the other side's colours
// `label` overrides the kind's label ("The weapon", "The ship"). `height` sets the box to a stated height, as when it
// stands level beside a card or photo of that height.
#import "../core.typ": *

#let _info-labels = (wider: [The wider war], machine: [The machine], unit: [The unit], other: [The other side])

#let info-box(title, kind: "wider", label: auto, height: auto, body) = {
  let other = kind == "other"
  // on the grid the box takes a whole number of lines with a blank line round it, so the text after it stays level
  snap(lines-above: 1, lines-below: 1, block(width: 100%, height: height, breakable: false, above: 12pt, below: 12pt, inset: (x: 9pt, y: 8pt),
    fill: if other { tokens.other.lighten(40%) } else { tokens.paper },
    stroke: (left: 1.6pt + if other { tokens.other-ink } else { tokens.rule }), {
    set text(size: 8.4pt, top-edge: 0.78em, bottom-edge: -0.22em)   // the box's own tighter line inside it
    set par(first-line-indent: 0pt, justify: false, leading: 2.8pt, spacing: 5pt)
    let head = if label == auto { _info-labels.at(kind) } else { label }
    if head != none { eyebrow(head) }
    block(above: 3pt, below: 5pt, sticky: true, text(font: tokens.display, weight: "bold", size: 10pt, title))
    body
  }))
}

// Figures as a manual printed them: a two-column table of (label, value) pairs, the value in the record's words.
#let info-figures(..pairs) = block(above: 5pt, below: 5pt, grid(columns: (auto, 1fr), column-gutter: 8pt,
  row-gutter: 3.5pt, ..pairs.pos().map(p => (text(style: "italic", fill: tokens.muted, p.at(0)), p.at(1))).flatten()))
