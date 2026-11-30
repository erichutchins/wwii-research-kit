// Part of the wwii-book package (lib.typ imports it).
// A serviceman's insignia, as a book's part opener sets them: his unit's shoulder patch, his rank's insignia and his
// ribbon bar, each with its basis in the line under the row, and the service flag a family hung in its window.
// Ribbons are drawn from their stripes (insignia/ribbons.yml, after the 1943 handbook's colour plates); the Army's
// rank insignia are drawn to the shapes of the handbook's plates (Bunkley 1943: plate 10, the chevrons), in the colours
// worn, khaki on dark blue; the Navy's rating badges are traced and drawn from the 1941 uniform regulations' Plate 65
// (kit/book/insignia/badges.py writes them into insignia/), red on blue.
#import "../core.typ": *

#let ribbons = yaml("insignia/ribbons.yml")
#let rib = ribbons
#let _c(name) = rgb(rib.colours.at(name))

// ---------------------------------------------------------------- ribbons
// one ribbon, `w` wide at the regulation's 1 3/8 by 3/8 in, its stars (bronze or silver) centred on it
#let ribbon(id, w: 0.6in, stars: ()) = {
  let r = rib.ribbons.at(id)
  let h = w * 3 / 11
  let total = r.stripes.map(s => s.at(1)).sum()
  box(width: w, height: h, clip: true, {
    let x = 0pt
    for (c, n) in r.stripes {
      let sw = w * n / total
      place(dx: x, rect(width: sw + 0.15pt, height: h, fill: _c(c), stroke: none))
      x += sw
    }
    // a hairline round the ribbon, as a bar's ribbons are sewn
    place(rect(width: w, height: h, stroke: 0.25pt + luma(40%), fill: none))
    if stars.len() > 0 {
      let s = h * 0.62
      let gap = s * 0.2
      let row = stars.len() * s + (stars.len() - 1) * gap
      for (i, st) in stars.enumerate() {
        let fill = if st == "silver" { rgb("#d9dadc") } else { rgb("#b07a2a") }
        place(dx: (w - row) / 2 + i * (s + gap), dy: (h - s) / 2,
          box(width: s, height: s, align(center + horizon,
            text(size: s * 1.25, fill: fill, stroke: 0.15pt + luma(25%), top-edge: "cap-height", "★"))))
      }
    }
  })
}

// his ribbons as a bar: three to a row, the top row centred over the full rows beneath (the wearer's right, the
// highest, first)
#let ribbon-bar(list, w: 0.6in) = {
  let n = list.len()
  let first = calc.rem(n, 3)
  let rows = ()
  if first > 0 { rows.push(list.slice(0, first)) }
  let i = first
  while i < n { rows.push(list.slice(i, i + 3)); i += 3 }
  let full = calc.min(n, 3) * w + (calc.min(n, 3) - 1) * 0.6pt
  stack(dir: ttb, spacing: 0.6pt, ..rows.map(r => box(width: full, align(center,
    stack(dir: ltr, spacing: 0.6pt, ..r.map(x => ribbon(x.id, w: w, stars: x.at("stars", default: ()))))))))
}

// ---------------------------------------------------------------- rank
#let _khaki = rgb("#c7b98a")
#let _blue = rgb("#1b2240")
#let _gold = rgb("#c9a13b")

// an Army chevron (point up), its arms `t` thick, `w` wide, falling `d` from the point
#let _chevron-up(x, y, w, d, t, fill) = place(polygon(fill: fill, stroke: none,
  (x, y + d), (x + w / 2, y), (x + w, y + d), (x + w, y + d + t), (x + w / 2, y + t), (x, y + d + t)))
// an arc (the rocker under a staff grade's chevrons, or a chief's over his), as a band between two circles' arcs
#let _arc(cx, cy, r, t, from, to, fill) = {
  let n = 18
  let pts = range(n + 1).map(i => { let a = from + (to - from) * i / n; (cx + r * calc.cos(a), cy + r * calc.sin(a)) })
  let inner = range(n + 1).rev().map(i => { let a = from + (to - from) * i / n; (cx + (r - t) * calc.cos(a), cy + (r - t) * calc.sin(a)) })
  place(polygon(fill: fill, stroke: none, ..pts, ..inner))
}

// his rank's insignia, `h` high
#let rank-insignia(grade, h: 0.72in) = {
  let w = h * 0.78
  if grade in ("sgt", "t3", "ssgt", "tsgt") {
    box(width: w, height: h, {
      let t = h * 0.085
      let d = w * 0.42
      if grade in ("t3", "ssgt", "tsgt") {
        // the shield the plate draws: chevrons over a rounded foot
        let foot = range(13).map(i => { let a = 0deg + 180deg * i / 12; (w / 2 + w / 2 * calc.cos(a), h * 0.72 + h * 0.28 * calc.sin(a)) })
        place(polygon(fill: _blue, stroke: none, (0pt, d), (w / 2, 0pt), (w, d), ..foot, (0pt, d)))
      } else {
        place(polygon(fill: _blue, stroke: none, (0pt, d), (w / 2, 0pt), (w, d), (w, d + 3.6 * t), (w / 2, 3.6 * t), (0pt, d + 3.6 * t)))
      }
      for i in range(3) { _chevron-up(t * 0.4, t * 0.5 + i * 1.12 * t, w - t * 0.8, d - t * 0.1, t * 0.82, _khaki) }
      // a staff sergeant's rocker under the chevrons; a technical sergeant's two
      if grade in ("ssgt", "tsgt") { _arc(w / 2, h * 0.42, w / 2 - t * 0.4, t * 0.82, 15deg, 165deg, _khaki) }
      if grade == "tsgt" { _arc(w / 2, h * 0.42 + 1.3 * t, w / 2 - t * 0.4, t * 0.82, 15deg, 165deg, _khaki) }
      if grade == "t3" {
        _arc(w / 2, h * 0.5, w / 2 - t * 0.4, t * 0.82, 15deg, 165deg, _khaki)
        place(dx: 0pt, dy: h * 0.6, box(width: w, align(center, text(font: tokens.display, weight: "bold",
          size: h * 0.22, fill: _khaki, "T"))))
      }
    })
  } else if grade == "pvt" {
    box(width: w, height: h, align(center + horizon, text(size: 7pt, style: "italic", fill: tokens.muted,
      [a private wore no chevrons])))
  } else if grade == "wojg" {
    box(width: w, height: h, align(center + horizon,
      rect(width: w * 0.86, height: w * 0.32, radius: w * 0.16, fill: _gold, inset: w * 0.07,
        rect(width: 100%, height: 100%, radius: w * 0.1, fill: rgb("#6b3a1e")))))
  } else if grade == "s1c" {
    // a seaman first class: three white stripes round the cuff of his dress jumper (kit/book/insignia/badges.py)
    image("insignia/s1c.svg", height: h * 0.6)
  } else if grade in ("momm1c", "mm1c", "cmomm") {
    // a rating badge traced and drawn from the 1941 uniform regulations (kit/book/insignia/badges.py): the eagle, the
    // propeller of the machinist's and motor machinist's mates, three chevrons, and a chief's arch
    image(if grade == "cmomm" { "insignia/cmomm.svg" } else { "insignia/mm1c.svg" }, height: h)
  } else { none }
}

// ---------------------------------------------------------------- the row
#let _basis(b) = if b == "reported" { "by the records" } else if b == "family" { "from the family" } else if b == "photograph" { "by the family's photographs" } else { "inferred" }

// patch, rank, ribbons side by side, `h` high, and under them, in small type, what each is and on what it rests
#let insignia-row(m, h: 0.72in, picture: none, words: true, rw: 0.58in, wrap: false) = {
  let ins = m.at("insignia", default: none)
  if ins == none { return none }
  let items = ()
  let patch = ins.at("patch", default: none)
  if patch != none and picture != none { items.push(box(height: h, align(horizon, picture(patch.file, width: auto, height: h)))) }
  // his regiment's own crest, where he wore it (a distinctive unit insignia), a little smaller than the patch
  let crest = ins.at("crest", default: none)
  if crest != none and picture != none { items.push(box(height: h, align(horizon, picture(crest.file, width: auto, height: h * 0.8)))) }
  let rank = ins.at("rank", default: none)
  // the rank's official artwork where we have it (rank.file), else the drawing here
  if rank != none and rank.at("file", default: none) != none and picture != none {
    items.push(box(height: h, align(horizon, picture(rank.file, width: auto, height: h))))
  } else if rank != none and rank.grade != "pvt" { items.push(box(height: h, align(horizon, rank-insignia(rank.grade, h: h)))) }
  let rs = ins.at("ribbons", default: ())
  if rs.len() > 0 { items.push(box(height: h, align(horizon, ribbon-bar(rs, w: rw)))) }
  // in a narrow column (a part of several men) what doesn't fit on the line goes under it, never into the next column
  if wrap { block(below: 6pt, { set par(leading: 6pt, justify: false); items.join(std.h(12pt)) }) }
  else { block(below: 6pt, stack(dir: ltr, spacing: 14pt, ..items)) }
  if words {
    set text(size: 7pt, fill: tokens.muted)
    set par(leading: 0.45em)
    let parts = ()
    if patch != none { parts.push([_Patch:_ #patch.words (#_basis(patch.basis))]) }
    if crest != none { parts.push([_Crest:_ #crest.words (#_basis(crest.basis))]) }
    if rank != none { parts.push([_Rank:_ #rank.words (#_basis(rank.basis))]) }
    if rs.len() > 0 {
      parts.push([_Ribbons, left to right:_ #rs.map(r => [#rib.ribbons.at(r.id).name, #_basis(r.basis)#if r.why != "" [: #r.why]]).join("; ")])
    }
    block(width: 100%, parts.join[. ] + [.])
  }
}

// ---------------------------------------------------------------- the service flag
// the flag a family hung in its window, one blue star for each member in the forces (a gold one for one who died):
// a white field in a red border, hung upright, the stars in a column
#let service-flag(blue: 1, gold: 0, h: 1.5in) = {
  let w = h * 0.66
  let b = w * 0.16
  let n = blue + gold
  let s = calc.min((h - 2 * b) / (n + 0.6), w - 2 * b) * 0.95
  box(width: w + 3pt, height: h + 3pt, {
    place(dx: 3pt, dy: 3pt, rect(width: w, height: h, fill: luma(85%)))    // its shadow on the window
    place(rect(width: w, height: h, fill: rgb("#b3262e"), stroke: 0.3pt + luma(30%)))
    place(dx: b, dy: b, rect(width: w - 2 * b, height: h - 2 * b, fill: rgb("#f7f4ec")))
    let top = b + (h - 2 * b - n * s) / 2
    for i in range(n) {
      let c = if i < blue { rgb("#1d2b5c") } else { rgb("#c9a13b") }
      place(dx: 0pt, dy: top + i * s, box(width: w, height: s, align(center + horizon,
        text(size: s * 1.15, fill: c, top-edge: "cap-height", "★"))))
    }
  })
}
