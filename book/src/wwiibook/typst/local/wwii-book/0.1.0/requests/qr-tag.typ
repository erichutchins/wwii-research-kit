// Part of the wwii-book package (lib.typ imports it).
// A request function: `init` makes it with the book's asset lookup (get) and file loader (load).
#import "../core.typ": *
#import "../components/mark-key.typ": mark-key
#import "../components/unit-key.typ": unit-key

#let make-qr-tag(get, load) = {
  // The QR tag: a Navy date-time group, the position and the citation, typed over a square code.
  let qr-tag(url, dtg: none, position: none, cite: none, label: "Scan for the chart") = {
    _request("qr", "qr:" + url, (url: url))
    let a = get("qr:" + url)
    box(stroke: 0.6pt + tokens.ink, inset: 7pt, width: 1.9in, {
      set par(justify: false, leading: 0.45em)
      set text(font: tokens.typed, size: 7pt)
      if dtg != none [*#dtg* \ ]
      if position != none [#position \ ]
      if cite != none [#text(fill: tokens.muted, cite) \ ]
      v(4pt)
      if a == none { _pending(url, height: 0.9in) } else { image(load(a.path), width: 0.9in) }
      v(3pt)
      text(font: tokens.display, size: 7pt, weight: "semibold", tracking: 0.1em, upper(label))
    })
  }
  qr-tag
}

#let make-punch-card(get, load) = {
  // The QR code as a punched card (1940s tabulating stock) that still scans: its typed fields down the left (a ship,
  // a convoy, a date-time group; a field's lines split at "\n"), the code's modules punched through as holes, the
  // finder squares die-cut windows. Links only to the kit's public pages. `heads`, one for each field ("VESSEL",
  // "DATE-TIME GROUP"), prints a heading over each field and column numbers along the bottom edge, and centres the
  // code in the card's height. By default the card is 3 in wide at 1.85 to 1 (a tabulating card is 2.27), which puts
  // the code at about 1.27 in square and the fields at about 9 to 10 pt; it scans at that size (checked on the
  // rendered page). `ratio: none` gives the squarer card, as wide as its fields need (at 2.2 in, a code of about 1.1 in).
  let punch-card(url, fields: (), heads: (), ratio: 1.85, caption: "Scan to see it move", width: 3in) = {
    let key = "punch:" + url + ":" + fields.join("|") + ":" + heads.join("|") + ":" + repr(ratio) + ":" + caption
    _request("qr", key, (url: url, style: "punch", fields: fields, heads: heads, ratio: ratio, caption: caption))
    let a = get(key)
    // centred in its column, with a little air above and below (on the baseline grid, a whole number of lines), and
    // 6pt more above, so the call to action over it doesn't sit tight on the card
    v(6pt)
    snap(gap: 4pt, block(width: 100%, above: 10pt, below: 10pt, align(center,
      if a == none { _pending("punch card · " + url, height: width * 0.66) } else { image(load(a.path), width: width) })))
  }
  punch-card
}
