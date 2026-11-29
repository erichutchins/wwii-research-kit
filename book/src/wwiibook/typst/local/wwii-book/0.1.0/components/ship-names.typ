// Ship names in a figure's labels, for a book that sets them in italics (Chicago; the Naval History and Heritage
// Command): the records' capitals (BANG) become the name in italics (Bang), in the SVG's text only, never in an
// attribute. The engine's figures keep the records' capitals, as the site does; a book that wants italics applies
// them when it loads a figure:
//
//   #let wwii = init(assets: ..., load: p => ship-asset(p, read(p, encoding: none)))   // the engine's figures
//   #image(ships-svg(read("figure.svg")), width: 100%)                                  // the book's own
//
// A punch card keeps its typed capitals. `names` maps the capitals to the name: by default the boats in the records
// and the two surface ships whose figures label them in capitals.
#let ship-names = (
  "THRESHER": "Thresher", "GROWLER": "Growler", "GUARDFISH": "Guardfish", "BARB": "Barb", "SHAD": "Shad",
  "JACK": "Jack", "POMPON": "Pompon", "SNOOK": "Snook", "STEELHEAD": "Steelhead", "TINOSA": "Tinosa",
  "SEAHORSE": "Seahorse", "TILEFISH": "Tilefish", "APOGON": "Apogon", "BURRFISH": "Burrfish",
  "HAMMERHEAD": "Hammerhead", "PICUDA": "Picuda", "PARCHE": "Parche", "BANG": "Bang", "PIRANHA": "Piranha",
  "PLAICE": "Plaice", "QUEENFISH": "Queenfish", "REDFISH": "Redfish", "SEGUNDO": "Segundo",
  "SEA DEVIL": "Sea Devil", "ATULE": "Atule", "SPADEFISH": "Spadefish", "HAYNSWORTH": "Haynsworth", "SOLAR": "Solar",
)

// the SVG's text with each name's capitals set in italics
#let italic-ships(svg, names: ship-names) = {
  let pat = regex("\b(" + names.keys().join("|") + ")\b")
  svg.replace(regex(">([^<]+)<"), m => ">" + m.captures.at(0).replace(pat,
    n => "<tspan font-style=\"italic\">" + names.at(n.text) + "</tspan>") + "<")
}

// an SVG's text (read by the book, so the path is the book's) as bytes for `image`, the names italic
#let ships-svg(text, names: ship-names) = bytes(italic-ships(text, names: names))

// the engine's loader: an SVG asset with the names italic; a punch card and anything else as it is
#let ship-asset(p, data, names: ship-names) = if p.ends-with(".svg") and not p.contains("punch-") {
  bytes(italic-ships(str(data), names: names))
} else { data }
