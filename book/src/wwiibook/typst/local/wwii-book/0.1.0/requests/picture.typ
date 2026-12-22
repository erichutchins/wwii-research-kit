// Part of the wwii-book package (lib.typ imports it).
// A request function: `init` makes it with the book's asset lookup (get) and file loader (load).
#import "../core.typ": *
#import "../components/mark-key.typ": mark-key
#import "../components/unit-key.typ": unit-key

#let make-picture(get, load) = {
  // A picture already in the scan cache (a photograph, a crop), by its path under the cache: placed as given,
  // or cropped to fill a box (`height` with fit "cover").
  let picture(path, width: 100%, height: auto, fit: "cover") = {
    _request("picture", "picture:" + path, (path: path))
    let a = get("picture:" + path)
    if a == none { _pending(path, height: if height == auto { 2in } else { height }) }
    else {
      // one photo treatment across the book: a photograph or a scan (JPEG) in a hairline frame, so a pale sky or a
      // page's margin keeps its edge on white paper; a drawing or a badge (PNG, SVG) unframed
      let photo = lower(a.path).ends-with(".jpg") or lower(a.path).ends-with(".jpeg")
      let frame(img) = if photo { box(stroke: 0.3pt + tokens.ink, img) } else { img }
      // on the baseline grid (core.typ) a photograph set at its natural height is cropped to a whole number of
      // lines (the nearest: at most half a line, 6.5 pt, off its height); a drawing, or a strip under an inch tall
      // (a headline, where the crop would cut its words), is given the white to the next line under it instead, so the
      // text after it keeps the grid; one given its height is the author's, and set as asked
      context if not _on-grid.get() or height != auto { frame(image(load(a.path), width: width, height: height, fit: fit)) } else {
        block(above: grid-lead, below: grid-lead, layout(size => {
          let w = measure(image(load(a.path), width: width, fit: fit), width: size.width)
          let lines = calc.max(1, calc.round((w.height + grid-lead) / grid-step))
          if photo and w.height >= 1in {
            frame(image(load(a.path), width: w.width, height: lines * grid-step - grid-lead, fit: "cover"))
          } else {
            block(height: grid-height(w.height), frame(image(load(a.path), width: w.width, fit: fit)))
          }
        }))
      }
    }
  }
  picture
}
