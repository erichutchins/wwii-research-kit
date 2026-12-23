// Part of the wwii-book package (lib.typ imports it).
#import "../core.typ": *
#import "note.typ": source-line

// The other side's record, as written: each entry's original (in its own script and face) beside our translation,
// with the record's time as written and its page. `entries`: (record, local, ship, original, translation, cite, href),
// as an engagement's Japanese events carry them (maneuvering.py hands them on). The translation is ours; the
// original is the record's, so it is never abridged here.
#let _jacar = regex("^jacar:(\S+)\s+p(\d+)$")

#let other-side-source(cite, href) = {
  let m = if cite == none { none } else { cite.match(_jacar) }
  let words = if m != none [JACAR #m.captures.at(0), p. #str(int(m.captures.at(1)))] else if cite != none {
    source-line(cite)       // read against the book's sources, as a note's source line is
  }
  if href != none and words != none { link(href, words) } else { words }
}

#let other-side(entries, heading: [The other side's record], intro: none) = {
  // each part (the heading, then every record) carries the box's shading and rule itself, so a column break between
  // records never leaves an empty piece of box behind; the parts sit flush and read as one box
  // On the baseline grid (core.typ) every part takes whole lines, the last less the leading, so wherever the box
  // breaks between records the text beside and after it keeps the grid.
  let part(top: 4pt, bottom: 4pt, breakable: true, sticky: false, last: false, body) = context {
    // the lines are made up by white at the part's foot, never by a set height: a part of a set height that breaks
    // across columns loses the lines its second piece has no room for
    let box-of(slack) = block(width: 100%, breakable: breakable, sticky: sticky, above: 0pt, below: 0pt,
      inset: (x: 8pt, top: top, bottom: bottom), fill: tokens.other.lighten(40%),
      stroke: (left: 1.6pt + tokens.other-ink), { body; if slack > 0pt { v(slack) } })
    if not _on-grid.get() { box-of(0pt) } else {
      block(width: 100%, breakable: breakable, sticky: sticky, above: 0pt, below: 0pt, layout(size => {
        let h = measure(block(width: size.width, box-of(0pt))).height
        box-of((if last { grid-height(h) } else { calc.ceil(h / grid-step - 0.001) * grid-step }) - h)
      }))
    }
  }
  context block(above: if _on-grid.get() { grid-lead + grid-step } else { 10pt },
                below: if _on-grid.get() { grid-lead + grid-step } else { 10pt }, {
    // the heading and its introduction kept together, and with the first record
    part(top: 7pt, breakable: false, sticky: true, {
      text(font: tokens.display, weight: "bold", size: 8.5pt, heading)
      if intro != none { block(above: 3pt, below: 1pt, text(size: 7.6pt, fill: tokens.muted, intro)) }
    })
    for (k, e) in entries.enumerate() {
      // the record's number and time as written, the original, then our translation under it and its page
      part(top: 4pt, bottom: if k == entries.len() - 1 { 7pt } else { 4pt }, last: k == entries.len() - 1, {
        // the record's header kept with the lines under it, never alone at the foot of a column
        block(sticky: true, below: 0pt, text(font: tokens.display, weight: "semibold", size: 7.6pt)[#e.record#if e.local != none [ · #e.local]])
        if e.original != none {
          block(above: 3pt, below: 3pt, {
            set text(font: tokens.ja, size: 7.8pt, lang: "ja")
            set par(justify: false, leading: 0.62em)
            e.original
          })
        }
        set text(size: 7.6pt)
        set par(justify: false, leading: 0.5em)
        e.translation
        h(4pt)
        text(size: 6.8pt, fill: tokens.muted, other-side-source(e.cite, e.href))
      })
    }
  })
}
