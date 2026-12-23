// Part of the wwii-book package (lib.typ imports it).
#import "../core.typ": *
#import "../components/photo-caption.typ": photo-caption

// ---------------------------------------------------------------- page presets
// A modular grid over the text area: a figure takes a third, a half or two thirds of the page (17, 26 or 34 of its
// 13 pt lines, clearance included), or the whole page, across both columns or in one. Each preset crops its figure
// to fill its frame (the caption measured first, the picture taking what is left), so a page is one of a few known
// shapes rather than whatever a figure's own proportions make it. A figure passed in is set at the frame's width
// (`image(..., width: 100%)`); `focus: (x, y)` says which part of an over-tall or over-wide picture to keep.
//
//   preset-band(img, caption: [...], size: "third", at: top)     across both columns, top or foot
//   preset-hero(img, caption: [...])                              two thirds of the page, across
//   preset-plate(img, caption: [...])                             a page of its own (the text resumes after it)
//   preset-side(img, caption: [...], size: "third")               in one column, the text beside it
//   preset-pair((img, [caption]), (img, [caption]), across: true) two frames of one height (split: (3fr, 1fr))
//   preset-card(card)                                             a card one column wide, the same for every card
//   preset-record(facsimile, side, caption: [...])                a record and its reading, tops level
//   preset-gallery(((img, [caption]), ...), columns: 2)           a grid of photographs

#let preset-sizes = (third: 17, half: 26, two-thirds: 34)
#let preset-plate-height = 658pt         // the whole text area as a float takes it (a stated height: see below)
#let _clear = 18pt

#let _lines(size) = (if type(size) == int { size } else { preset-sizes.at(size) }) * grid-step

// `body` cropped to fill `w` × `h`: scaled up when too short, then the part at `focus` kept
#let _cover(body, h, focus) = layout(size => {
  let w = size.width
  let nat = measure(block(width: w, body)).height
  if nat == 0pt { return block(width: w, height: h, body) }
  let s = calc.max(1.0, h / nat)
  let w2 = w * s
  let h2 = measure(block(width: w2, body)).height
  box(width: w, height: h, clip: true, place(top + left, dx: -(w2 - w) * (focus.at(0) / 100%),
    dy: -(h2 - h) * (focus.at(1) / 100%), block(width: w2, height: h2, body)))   // its own height: an image
    // in a region shorter than itself is cut to that region before it is moved
})

// `body` scaled down to fit `h`, whole, centred (a record or a chart is never cropped)
#let _contain(body, h, top: false) = layout(size => {
  let w = size.width
  let nat = measure(block(width: w, body)).height
  let w2 = if nat > h { w * (h / nat) } else { w }
  block(width: w, height: h, align(if top { center + std.top } else { center + horizon }, block(width: w2, body)))
})

#let _caption(caption, credit) = if caption == none and credit == none { none } else {
  photo-caption(ours: caption, credit: credit)
}

// a picture and its caption in exactly `h`: the caption measured, the picture fitted to the rest
#let _framed(fig, caption, credit, h, focus: (50%, 50%), fit: "cover", top: false) = layout(size => {
  let cap = _caption(caption, credit)
  let ch = if cap == none { 0pt } else { measure(block(width: size.width, cap)).height }
  block(width: 100%, height: h, spacing: 0pt, {
    if fit == "cover" { _cover(fig, h - ch, focus) } else { _contain(fig, h - ch, top: top) }
    if cap != none { cap }
  })
})

// a float across both columns, `lines` tall with its clearance, so the text beside it keeps the grid
#let _across-frame(at, lines, body) = place(at, float: true, scope: "parent", clearance: _clear,
  block(width: 100%, height: lines - _clear, spacing: 0pt, body))

#let preset-band(fig, caption: none, credit: none, size: "third", at: top, focus: (50%, 50%), fit: "cover") = {
  _across-frame(at, _lines(size), _framed(fig, caption, credit, _lines(size) - _clear, focus: focus, fit: fit))
}

#let preset-hero(fig, caption: none, credit: none, at: top, focus: (50%, 50%)) = {
  preset-band(fig, caption: caption, credit: credit, size: "two-thirds", at: at, focus: focus)
}

// A page of its own: a float of a stated height (a block of `height: 100%` claims no height on the grid and the
// text runs under it), so it goes to the next page whole when this one is part full, and the text runs on round it.
#let preset-plate(fig, caption: none, credit: none) = place(top, float: true, scope: "parent", clearance: 0pt,
  block(width: 100%, height: preset-plate-height, _framed(fig, caption, credit, preset-plate-height, fit: "contain")))

// In one column, `size` tall: in the flow where it is called (`at: none`), or floated to the column's top or foot.
#let preset-side(fig, caption: none, credit: none, size: "third", at: none, focus: (50%, 50%), fit: "cover") = {
  let h = _lines(size) - grid-lead
  let clear = if at == bottom { 7pt } else { 0pt }       // at a column's foot, air between the text and the picture
  let body = { v(clear, weak: false); _framed(fig, caption, credit, h - clear, focus: focus, fit: fit) }
  if at == none { block(width: 100%, height: h, above: grid-lead, below: grid-lead, breakable: false, body) }
  else { place(at, float: true, scope: "column", clearance: grid-step, block(width: 100%, height: h - grid-step + grid-lead, body)) }
}

// Two frames of one height: side by side across both columns (`across: true`), or stacked in one column. `split`
// sets their widths (3:1 for a map and its locator: `split: (3fr, 1fr)`); maps and charts take `fit: "contain"`,
// scaled whole and set level at the top, never cropped.
#let preset-pair(a, b, size: "third", across: true, at: top, split: (1fr, 1fr), fit: "cover", focus: (50%, 50%)) = {
  if across {
    let h = _lines(size) - _clear
    _across-frame(at, _lines(size), grid(columns: split, column-gutter: 14pt,
      _framed(a.at(0), a.at(1, default: none), none, h, focus: focus, fit: fit, top: true),
      _framed(b.at(0), b.at(1, default: none), none, h, focus: focus, fit: fit, top: true)))
  } else {
    preset-side(a.at(0), caption: a.at(1, default: none), size: size, focus: focus, fit: fit)
    preset-side(b.at(0), caption: b.at(1, default: none), size: size, focus: focus, fit: fit)
  }
}

// A card one column wide (an aircraft card, a punch card, a ship's box): every card the same width, so they read as
// one set. Draw the card at `preset-card-width` (`(wwii.aircraft-card)("tbf", width: preset-card-width)`); it sits in
// the flow where it is called, or floated to its column's top or foot (`at:`), and takes whole lines.
#let preset-card-width = 252pt          // one text column of the end-notes grid: (522 pt - 18 pt) / 2
#let preset-card(body, at: none) = {
  let card = block(width: 100%, breakable: false, align(center, body))
  if at == none { snap(card) } else { place(at, float: true, scope: "column", clearance: grid-step, card) }
}

// A record and what it says, across both columns with their tops level: the facsimile whole on the left, `side` (a
// transcription, the story's own reading, a key) on the right, the caption under both.
#let preset-record(facsimile, side, caption: none, credit: none, size: "two-thirds", at: top) = {
  let h = _lines(size) - _clear
  _across-frame(at, _lines(size), layout(sz => {
    let cap = _caption(caption, credit)
    let ch = if cap == none { 0pt } else { measure(block(width: sz.width, cap)).height }
    grid(columns: (1fr, 1fr), column-gutter: 14pt, _contain(facsimile, h - ch),
      block(height: h - ch, clip: true, side))
    if cap != none { cap }
  }))
}

// Photographs in a grid across both columns, each cropped to its cell, each with a short caption.
#let preset-gallery(items, columns: 2, size: "half", at: top, focus: (50%, 50%)) = {
  let rows = calc.ceil(items.len() / columns)
  let h = _lines(size) - _clear
  let gap = grid-step
  let cell = (h - gap * (rows - 1)) / rows
  _across-frame(at, _lines(size), grid(columns: (1fr,) * columns, column-gutter: 14pt, row-gutter: gap,
    ..items.map(it => _framed(it.at(0), it.at(1, default: none), none, cell, focus: focus))))
}
