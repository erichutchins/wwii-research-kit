// Running text on the magazine grid: two text columns and an outer note column, running heads and folios that
// alternate by side, numbered side notes made from the citations the components carry, a record quote, facsimiles
// with caption and credit, and a ledger table. Filled from Battery C, 894th AAA AW Battalion's June 1944 (the former
// Battery G, 67th CA (AA)) in the kit's records (army/stations.csv, army/actions.csv) and the battery's morning
// reports.
//   uv run wwii-book build tests/fixtures/running-text/book.typ
//   uv run wwii-book build tests/fixtures/running-text/book.typ --input notes=end    # the notes at the chapter's end
#import "@local/wwii-book:0.1.0": *
#let wwii = init(assets: json("build/assets.json"), load: p => read(p, encoding: none))
#show: book.with(preset: "blurb-magazine")
#show: on-grid

#let jn = "rg64-478084644"   // the battery's morning reports, June 1944
#let jl = "rg64-478085645"   // late June
#let ju = "rg64-481436282"   // and July

#part-title[The Italian campaign, 1944]

#running-text(
  eyebrow: [Battery C, 894th AAA AW Battalion · 2 June to 5 July 1944],
  title: [North from Rome],
  standfirst: [An antiaircraft battery's month behind the advance, from the Alban Hills to the walls of Siena, as its
    morning reports give it day by day: where it was, whom it was guarding, and the night the war came to it.],
)[
The battery had been Battery G of the 67th Coast Artillery (Antiaircraft) until March, when Fifth Army's general
order made it Battery C of the 894th AAA Automatic Weapons Battalion.#note(cite: "rg64-466430104/p0094")[General
Orders No. 42, Headquarters Fifth Army, 14 March 1944, effective 20 March] Its guns were 40 mm and .50 calibre,#note(cite: "rg64-461580516/p0276")[As Battery G it
reported its rounds by both, 12 January 1944, at Filignano] and its work in these weeks was to keep aircraft off two field artillery battalions, the 933rd and the 17th. Each night its
clerk typed a morning report: who had joined and who had left, the strength, and, at the head of the form, where the
battery was. That heading is the station, and it is the spine of this chapter.

On 2 June the station was Carpineto, in the hills south-east of Rome, and the report had nothing else to say: "N/C",
no change, where the names would be.#note(cite: jn + "/p0961") The strength stood at 165 enlisted men, 163 of them
present for duty, under one captain, four first lieutenants and a second lieutenant.#note(cite: jn + "/p0961")[As read
from the scan; the strength is the report's own count]

== The road past Rome

The reports for the next days read as a march. On the 3rd the station was Gavignano, typed with a vowel the scan
does not settle;#note(cite: jn + "/p0963")[Typed "Gevign?no": the vowel after the g is unclear] on the 4th
Colleferro, on the 5th the Tenuta di Lunghezza, on the Via Collatina east of the city.#note(cite: jn + "/p0967") Two
days later it was at Marino in the Alban Hills, and on the 10th at Viterbo, some forty miles north of Rome.#note(cite: jn + "/p0977")

#record-quote(source: [Morning report, Btry C, 894th AAA (AW) Bn, 14 June 1944, station], cite: jn + "/p0985")[
  Vicinity of Bolsena, Italy.]

"Vicinity of" gives no distance and no bearing, and the kit draws the battery at the town, saying so. Montefiascone
on the 12th, Bolsena on the 14th and Proceno on the 16th put it on the road up the east side of the lake. On the
17th the record of events has two men wounded in action, "result of enemy tank shelling";#note(cite: jn + "/p0992")[The
record names the men; the kit's records do not] they are the first casualties in this month's reports.

== The first grid reference

#across(at: bottom)[
  #grid(columns: (1fr, 1fr), column-gutter: 12pt,
    (wwii.facsimile)(jn + "/p0997", crop: (0.08, 0.015, 0.88, 0.105), bare: true),
    (wwii.facsimile)(jl + "/p0003", crop: (0.08, 0.015, 0.88, 0.105), bare: true))
  #photo-caption(
    ours: [The headings of the battery's reports for 20 June (left), "Celle sul Rigo, RA 27, APO 464", the first to
      carry a grid square, and 23 June (right), "1½ mi E Campiglia, RA 18". The names below the headings are left
      out of the crop.],
    credit: [Facsimile], cite: jn + "/p0997")
]

From 19 June the station was Celle sul Rigo, and on the 20th the heading changes. The clerk now gives a grid square
after the town and an Army post office number after that: "Celle sul Rigo, RA 27, APO 464".#note(cite: jn + "/p0997") Two letters and two figures name a square ten kilometres on a side, on the Italian grid the battery's
maps carried. The same report relieves one man from his detail "for rations with 933rd F.A." and sends a new one to
eat "with 17th F.A.": the battery's platoons lived with the guns they were guarding.

The next station was three miles north-east of Radicofani, in RA 28,#note(cite: jn + "/p0999") and on the 23rd it
was a mile and a half east of Campiglia d'Orcia, in RA 18.#note(cite: jl + "/p0003")[Typed "1½ mi E Campiglia";
the OCR reads 12, 13, 15 and 16 miles on the forms of 24 to 26 June, which on the scan read 1½] The day before, near
the same village, a gun section of the battalion's Battery D had been shelled, with three men killed and three
wounded.#note(cite: jl + "/p0063")[Battery D, 894th AAA, the former Battery H, 67th CA; its record of events for 22
June] A distance and a bearing from a town are the clerk's, and the kit places the battery by them; the grid square
says only which ten kilometres.

== Who came and went

Below the heading, the form is a ledger of men. On 20 June it has two entries. A private went sick to the 401st
Collecting Company and was relieved of his detail for rations with the 933rd; a corporal joined from the 2nd
Replacement Depot, by the battalion's special order of the same day, and went to eat with the 17th.#note(cite: jn + "/p0997")[The record names both men; the kit's records do not] On the 23rd the only entry is an officer's: one of the
first lieutenants went on temporary duty to the Fifth Army rest centre at the Excelsior Hotel in
Rome.#note(cite: jl + "/p0003")

The strength section counts what the entries change. On the 20th the battery had 166 enlisted men assigned, 159 of
them present for duty, 2 present but not for duty and 5 absent; its officers were a captain, four first lieutenants
and a second lieutenant. On the 23rd the enlisted count is the same, and one first lieutenant is
absent.#note(cite: jl + "/p0003")[As read from the scans; the counts are the reports' own] At the foot of each form
the ration return gives the men fed: 161 on both days, all of them with other units.#note(cite: jn + "/p0997")

A morning report is kept for the Army's books, not for the historian, and it says least about what the reader most
wants to know. But it was made every day, by a clerk who had the battery in front of him, and it was signed by the
battery's commander. What it does say, the place and the men, is about as near the day as a record gets.

== Montalcino to Siena

On the 27th the station was "Castelnouvo, QE 09",#note(cite: jl + "/p0011") and on the 28th "Castelnuovo, QE
99".#note(cite: jl + "/p0013")[The kit keeps both as typed and places the battery at Castelnuovo dell'Abate] One of
the two squares is wrong: a figure moves the square ninety kilometres, and only the town beside it says which. On
the 29th the battery was two miles north-west of Montalcino, in WV 98,#note(cite: jl + "/p0015") and from 1 July,
two and a half miles north-east of Murlo, the grid's letters are WQ.#note(cite: ju + "/p0202")

On the 3rd it was three miles south of Siena, and on the 5th three miles south-east of Monteriggioni, the walled
village on the road north of the city.#note(cite: ju + "/p0211") It stayed there for a week, the 1st Platoon with the
933rd Field Artillery and the 2nd with the 17th.#note(cite: ju + "/p0216")

== A night at Monteriggioni

The record of events on one form from these days has the only aircraft in these weeks' reports:

#record-quote(source: [Morning report, Btry C, 894th AAA (AW) Bn, record of events (probably 9 July 1944)], cite: ju + "/p0220")[
  2 enemy planes over area 0230. One bomb approximately 250 lbs, some anti-personnel bombs dropped 50 yds from CP.
  No damage. No casualties. No action.]

"No action" is the battery's own word for its guns: it did not fire. The form's date is not on the page that holds
the entry, and the kit dates it from the pages around it, saying so.#note(cite: ju + "/p0220")[Date inferred from
the neighbouring pages] A morning report is a ledger: an entry is made on the day the clerk writes it, and the day it
gives may not be the day it happened.

== What the records hold

For these five weeks the battery's own record is a run of stations, a strength each day, the men who came and went,
and three lines of events. Where the records place the battery, the place is a town, a distance and bearing from a
town, or a ten-kilometre square, and the precision is the record's. The advance the battery followed is the army's
history's; its reports say nothing of it beyond the next town.

The figures and the facsimiles in this chapter are the records'; the arrangement is drawn for this research. Every
note resolves to the page it was read from, and every page can be opened in the National Archives' catalogue at the
page the note gives.

#pagebreak()
#across(at: top)[
  #set par(justify: false, first-line-indent: 0pt)
  #set text(size: 7.8pt, top-edge: 6.1pt, bottom-edge: -1.7pt)
  #let st(date, typed-station, placed, how, prec, cite, n: none) = (date, typed(typed-station), placed, basis(how),
    precision(prec), if n == none { note(cite: cite) } else { note(cite: cite, n) })
  #block(below: 8pt, eyebrow[The battery's stations as typed, 2 June to 5 July 1944])
  #table(columns: (38pt, 1fr, 92pt, auto, auto, 10pt), stroke: none, inset: (x: 3pt, y: 4.2pt),
    align: (left, left, left, left, left, left),
    table.hline(stroke: 0.6pt + tokens.ink),
    table.header(..([Date], [Station, as typed], [Placed at], [How we know], [How precisely], []).map(h =>
      text(font: tokens.display, size: 7pt, weight: "semibold", tracking: 0.08em, fill: tokens.muted, upper(h)))),
    table.hline(stroke: 0.4pt + tokens.rule),
    ..st([2 June], [Carpineto, Italy.], [Carpineto Romano], "reported", "town", jn + "/p0961"),
    ..st([3 June], [Gevign?no, Italy.], [Gavignano], "reported", "town", jn + "/p0963",
      n: [One vowel unclear on the scan]),
    ..st([5 June], [Ten?ta di Lunghez,a, Italy], [Lunghezza], "reported", "town", jn + "/p0967"),
    ..st([10 June], [Viterbo, Italy.], [Viterbo], "reported", "town", jn + "/p0977"),
    ..st([14 June], [Vicinity of Bolsena, Italy.], [Bolsena], "reported", "town", jn + "/p0985",
      n: [No distance given: drawn at the town]),
    ..st([20 June], [Celle sul Rigo, RA 27, APO 464], [Celle sul Rigo], "reported", "town", jn + "/p0997"),
    ..st([21 June], [3 mi. NE Radicofani, RA 28, APO 464], [Radicofani, 3 mi NE], "derived", "offset", jn + "/p0999"),
    ..st([23 June], [1½ mi E Campiglia, RA 18, APO 464], [Campiglia d'Orcia, 1½ mi E], "derived", "offset",
      jl + "/p0003"),
    ..st([27 June], [Castelnouvo, QE 09, APO 464], [Castelnuovo dell'Abate], "inferred", "town", jl + "/p0011",
      n: [The next day's form types QE 99]),
    ..st([29 June], [2 mi NW Montalcino, WV 98, APO 464], [Montalcino, 2 mi NW], "derived", "offset", jl + "/p0015"),
    ..st([1 July], [2½ mi NE Murlo, WQ 80, APO 464], [Murlo, 2½ mi NE], "derived", "offset", ju + "/p0202"),
    ..st([5 July], [3 mi SE Monteriggioni, WQ 72, APO 464], [Monteriggioni, 3 mi SE], "derived", "offset",
      ju + "/p0211", n: [The same on every form to 12 July]),
    table.hline(stroke: 0.6pt + tokens.ink),
  )
  #block(above: 6pt, text(size: 7pt, fill: tokens.muted)[Table drawn for this research from the kit's records
    (army/stations.csv), each row read from the morning report its note names. _Reported_: as the record gives it;
    _derived_: worked out from the record's own figures (a distance and bearing from a town); _inferred_: a step
    beyond them (one of two typings chosen by the town beside it). A station is placed only on the days the battery
    reported it; nothing is drawn between them.])
]

== The ledger of stations

The table above sets the battery's stations side by side as the clerk typed them, with where the kit places each and
on what footing. Read down, it is the chapter in brief: towns on the march past Rome, then from 20 June a grid
square after each town, and from the 21st a distance and bearing before it.

Its notes continue the chapter's numbering, and its last column is the record's page. A station is not a track: the
battery was somewhere between one report's station and the next, and the records do not say where, so nothing joins
them here or on a map.

#section-sources(titles: ("478084644": "Morning Reports for June 1944: Roll 547 (3 of 5)", "478085645": "Morning Reports for June 1944: Roll 547 (4 of 5)", "481436282": "Morning Reports for July 1944: Roll 751 (1 of 5)", "466430104": "Morning Reports for March 1944: Roll 537 (5 of 5)", "461580516": "Morning Reports for January 1944: Roll 481 (4 of 4)"))
]
