# The Japanese Navy's position codes (地点符号), 1942–45

The Imperial Navy's aircraft reported positions as a code of four characters, sometimes with a fifth. This guide sets
out how the code works, where the kit's key comes from and how it is tested, how accurate a decoded position is, and
what is still open. The key is one sequence of 45 kana, read off a redrawing of the Navy's position chart, and one
placement of it fits the Formosa and Philippine searches of October 1944 and the Kyushu-Okinawa searches of April 1945.
The decoder is `tools/jgrid.py`; the key is `reference/jgrid/key.yml` and the positions it is tested on (the anchors)
are in `reference/jgrid/anchors.csv`.

The key rests on the work of **Itō Hidemi (伊藤秀美)**, whose *日本海軍暗号の敗北: D暗号はいかに破られたか* (The Defeat of
the Japanese Navy's Codes, 紫峰出版, 2018) is the fullest study of the Imperial Navy's code systems. Itō redraws the
position chart used at Leyte with its coordinate kana as printed, explains the ship code and its large blocks and
small blocks, notes that both axes use the same string of kana, decodes Ozawa's waypoints on it, and prints the
Combined Fleet's table of the eleven position methods. Without that chart the sequence could not have been read: the
kit's contribution is only to show that the aircraft codes use the same sequence, to place it, and to test it on the
anchors.

```bash
python3 tools/jgrid.py decode メキ三ツ [--near 27,130] [--grid ship]   # the square (each 15° repeat, or the nearest)
python3 tools/jgrid.py encode 26-50N 129-30E   # a position's two kana, aircraft and ship codes
python3 tools/jgrid.py check              # every anchor: is it inside its square, and where in it?
python3 tools/jgrid.py key                # the sequence and where each grid puts it
```

Anchors are cited by their ids in `anchors.csv`: L (Leyte, the war history's figure and conversions), F and M (the
901st Air Group's charts, off Formosa and off the Philippines), O (Okinawa, April 1945), S (a conversion printed in the
war history). The reports number their aircraft in a similar way (F19, F30, KEA95): where one of those is meant below,
it is called an aircraft.

## 1. What the code looks like

「メキ三ツ」, 「ヤソ3ス」, 「ホヲ0ヲ」: two kana, a digit (written as a kanji or an Arabic numeral) and a kana. A report
of 21 April 1945 from the 11th Reconnaissance Squadron (偵察第11飛行隊, "Recon 11" below) gives its contacts this way in
its signal log, and draws them on a track chart ([C13120384900](https://www.jacar.archives.go.jp/das/image/C13120384900),
codes p15, chart p19). In October 1944 the 901st Air Group (第九〇一海軍航空隊) wrote a fifth character after the code:
「ホタ三クへ」, 「ノエ三スヤ」.

The official war history (戦史叢書 vol. 36, p. 225) calls the system 地点符号, "position codes", "used by the Navy".

## 2. How it works

- **Kana 1 is the column and kana 2 is the row of a 20′ × 20′ square.** The squares sit on 20′ lines, three to a
  degree. 戦史叢書 vol. 56 (*海軍捷号作戦 2*), fig. 34, p. 397, draws part of the grid off Samar on 25 Oct 1944: columns
  ヤ, ノ, ウ run 126°00′-126°20′-126°40′-127°00′E and rows テ, キ, ツ run 13°00′-12°40′-12°20′-12°00′N. The figure
  plots seven reports, and three of them check against bearings and distances given in the text (anchors L1-L3).
- **Both axes are lettered with one sequence of 45 kana.** The Navy's position chart (兵要地点図) prints its coordinate
  kana along both edges. Itō redraws the chart used at Leyte from 戦史叢書 vol. 56, 付図第二, with the letters as printed
  ([Itō, fig. 1.6, p. 21](https://books.google.com/books?id=XHhsDwAAQBAJ&pg=PA21)), and notes that the two axes use the
  same string (p. 73, n. 52):

  トリナクコスユメサマセミヨアケワタルヒンカシヲソライロハエテキツヘニホフネムレヌモヤノウチ

  Forty-five letters of 20′ make 15°. **Columns** take the letters in order **eastward** and **rows** take them in order
  **southward**, and after the last letter the sequence starts again, so each letter names a column every 15° of
  longitude and a row every 15° of latitude. The order is neither of the two standard orders of the syllabary, the
  iroha (the old poem order) or the gojūon (the fifty-sound table). Itō notes that the charts of 1942-43 used the iroha
  order, which US analysts found from a chart captured in the Solomons, and that the coordinates were still regular at
  the Marianas in June 1944 and random by Leyte in October (pp. 22, 330, 400, 542).
- **Where the sequence starts.** For the aircraft codes, the column ト begins at 127°20′E (and 112°20′, 142°20′) and
  the row ト has its southern edge at 7°20′N (and 22°20′, 37°20′). This placement was fitted to one column and one row
  of fig. 34 (ヤ at 126°00′E, ツ at 12°00′N) and then tested on every other anchor (section 3).
- **The fifth character is the large block.** The ship code (below) begins with a kana naming a large block
  (大ブロック) of 10° of latitude by 15° of longitude; on the chart used at Leyte, ヘ is 15°-25°N and ヤ is 5°-15°N,
  both 120°-135°E (Itō p. 21). Every 901st contact signed へ lies north of 15°N and every one signed ヤ south of it, so
  the aircraft code carries the same block, written last. It says which 15° repeat is meant. The April 1945 reports
  from Kanoya leave it off: their searches stayed inside one block.
- **The ship code is the same sequence, 22 letters on.** A ship code (第5地点表示法) is a block, a column kana, a row
  kana and two digits: 「ヘテソ22」 is 22°17′N 129°55′E (Itō p. 21). On the ship chart the column ト begins at
  120°00′E and the row ト at 14°40′N, so the ship chart's letter for any square is 22 places further along the sequence
  than the aircraft code's. Four of Ozawa's waypoints, signalled as ship codes and given in the war history as
  latitude and longitude, each fall in the square their code names (Itō p. 73; tested in `tools/test_tools.py`).
- **The last two characters (a digit and a kana) place the point inside the square.** Not decoded: see "Inside the
  square" below. Without them the code is good to about ±10 nm, which is about as good as the scouts' own navigation.

### The eleven position methods, and the 1942 base points

The Combined Fleet's operation order of 1941 (機密聯合艦隊命令作第1号) lists eleven position methods, チヘ1 to チヘ11
(Itō pp. 829-830; in English as "Place Indication System CHI-HE 1-11", JM 118, Chart 50-a/b, pp. 245-246). The fifth
(チヘ5) is the ship chart, 太平洋兵要地点図, for general operations. The sixth (チヘ6) is for aircraft signals: the
海軍航空兵要地点符字表 (Navy Ministry 軍極秘 No. 167), whose tables A to D each served half a month, with E in reserve.
Whether the aircraft grid here is that table, and whether its half-monthly change was a shift of the sequence's start
like the 22 places between the ship and aircraft codes, is not known: one placement holds from 10 October 1944 to the
end of April 1945.

The second method (チヘ2) is a different thing: in 1942 it gave a position as a bearing and distance from a named point.
The 5th Air Flotilla's aircraft signal abbreviations of April 1942
([C13120038100](https://www.jacar.archives.go.jp/das/image/C13120038100), p. 8, note 3) give places "by the place
abbreviations, or by bearing and distance from them (the second position method)", and a base air force order of 15
May 1942 ([C13120115200](https://www.jacar.archives.go.jp/das/image/C13120115200), p. 2) sets the "base-point letters
for the Second Position-Indication Method" (第二地点表示法ニ於ケル基点附字): ラエ = エ, ツラギ = ツ, トラック = ト,
ラボール = ホ, ヤルート = ヤ, 大鳥島 (Wake) = ヲ, 木更津 = キ, テニアン = テ, ミッドウェー = ミ and others. These letters
are not the large blocks.

## 3. The anchors

Each anchor is a code whose position is known some other way. Its `status` says how far it can be trusted, and
`jgrid.py check` (run by `tools/test_tools.py`) requires every **firm** and **second-hand** anchor to fall within 10 nm
of the square its code names:

| Status | Meaning | Tested |
|---|---|---|
| firm | code and position both from a record or the war history's figure: a plotted box, a drawn grid, a sketched track | yes |
| second-hand | the position from a later conversion (the war history's text, a bearing from a secondary source) | yes |
| approximate | the position given only as "about" (付近) | no |
| dead-reckoned | an aircraft's own position, worked out along its search line | no |
| uncertain-reading | a kana hard to read on the page | no |
| conflict | code and position plainly disagree | no |

Every firm and second-hand anchor falls inside its square or within 6 nm of it: the fig. 34 squares off Samar, the
901st's chart boxes off Formosa and the Philippines (13°N to 24°N, 122°E to 129°E), the war history's ヘリ4セ =
Ishigaki 203° 152 nm, and Recon 11's sketched contacts of 21 April 1945 off Kikai-jima. A box on a line can fall a
few miles outside (F7, F14, F17), which is within the chart's own accuracy (section 4). The two dead-reckoned own
positions of 7 April 1945 (O6, O7) fall 21 nm and 2 nm from their squares.

### The anchors that don't fit

| Anchor | Code | Distance | Why it is not used |
|---|---|---|---|
| L5 | フラ一ア | 65 nm | the war history's conversion (vol. 56 p. 122, "Manila 73° 124 nm"); the code or the conversion is wrong |
| L6 | ヘウ三ウ | 408 nm | the same code as F1, which the chart puts at 23°N; the war history converts it to 15°06′N |
| L10 | ニカ一カ | 14 nm | the war history's "about" (付近) |
| F10 | ソコ四ラ | 333 nm | the box lies in column ヤ; the telegram is only partly legible |
| F16 | レヨ四セ | 195 nm | the second kana is unclear on both chart and telegram; the box lies in row ヲ |
| M6 | ツヲ二ケ | 134 nm | the box lies in column レ, row ソ; the telegram and the 戦闘速報 both have ツヲ, and the chart label looked like トリ under the fold |

M6 is the only one where a clear reading conflicts with the key. M1 (?ラ二シヤ), whose first kana is hidden by the
fold, lies in column レ and row ラ, so the hidden kana is probably レ.

### Inside the square: the last two characters (open)

`jgrid.py check` prints where each anchor sits in its square. The 901st boxes are good to a quarter of a square, so
only coarse patterns show:

- All five 一 sit in the north-west quarter of their squares (L1, F4, F6, F12, M4; 0.21-0.44 east, 0.51-0.89 north).
- The last kana may carry the north-south position: イ is near the top all three times (0.84-0.95). セ is in the bottom
  third (S1, F7, F11). カ is in the upper part (0.71-0.89) and ク in the lower (0.27-0.37).
- But ケ (0.24-0.74), テ (0.56-0.98) and ソ don't fit, and the same 四 turns up at the bottom (セ, エ, ケ) and the top
  (ラ, テ). Fig. 34's 3ク, 4エ and 4ケ, two-thirds of the way down, agree with ク, エ and 四ケ here (0.13-0.37 north).

The ship code divides its square three by three into small blocks of 6′40″ and numbers a point in two digits, with 55
the centre and 00 the north-west corner (Itō pp. 20, 72). 五ソ (L2, L3, F9) and 0ヲ (L8) hint that the aircraft code's
digit and kana may encode the same small-block number, but a quadrant test does not fit. Decoding it would take anchors
with exact positions (a bearing and distance in a narrative, or a US ship's position), not plotted boxes.

## 4. Accuracy

A decoded square is 20′ on a side, so the code without its last two characters is good to about ±10 nm. How far an
anchor can be trusted depends on where its position came from.

### Measuring the 901st's charts

The 901st Air Group's night-search report for 10-28 Oct 1944 ([C13120398700](https://www.jacar.archives.go.jp/das/image/C13120398700))
ends with two charts (pp. 37-38, 別紙 索敵計画, "attachment: search plan") that draw twenty-three coded contacts on a
printed 1° graticule as boxed ☒ with code, suffix and date, plus one given in latitude and longitude. The codes were
read on both the chart and the sortie pages (pp. 4-27: orders, crew, track sketch, and the signals sent, with times),
wherever the signal could be found. Four chart labels are easily misread, and the signals settle them: ホク, not ホタ;
ツヲ, not トリ, under the fold; ム and モ, not ハ and キ; ノエ三ス, not 三テ.

The boxes were measured on the PDF's embedded 6617 × 4680 scans, with every graticule line fitted separately: the
lines are hand-ruled and lean by about 1°, and the fits leave 1-3 px (0.2-0.5′) of scatter. Each box centre was then
interpolated between the four lines around it. Checks: Garanbi as drawn is 4′ from its true position, the
(ホタ三クへ) box drawn on both charts measures the same to 2.6′, and a box the chart labels "N21°06′ E125°30′" measures
21°02′N 125°32′E. So a box is good to about ±5′, a quarter of a square. These are anchors F1-F17 and M1-M6.

### How far to trust the chart

The chart is the 901st staff's decoding of the signals, and its boxes agree with the key, so the staff read the grid
as the key does. Set against the flights' own tracks (search line and distance from the order, times from the sortie
page), most contacts agree, but two are well off:

| Contact | Aircraft, time | Chart | Flight | |
|---|---|---|---|---|
| ヘウ三ウへ | aircraft F13, 10 Oct 2108 | 23°09′N 123°07′E | 064° line, ~140 nm out by the track sketch: 22°55′N 123°07′E | agrees |
| ホリ三クへ | aircraft F18, 16 Oct 0045 | 22°05′N 123°43′E | 085° line: ~22°07′N 123°32′E | agrees |
| ホタ三クへ | aircraft F30, 26 Oct 0045 | 17°07′N 123°46′E | box bears 150° from Garanbi; the aircraft's line was 146° or 155° (order and crew table differ) | agrees in bearing |
| コヌ四エへ | aircraft F19, 11 Oct 2230-2345 | 24°27′N 128°53′E | 093° line; the aircraft's own 0100 signal says N22°06′ E125°30′ | ~230 nm apart |
| レス四セへ | aircraft KEA95, 17 Oct 0235 | 20°45′N 125°11′E | end of 129° 290 nm leg, contact 50 km ahead: ~18°35′N 125°13′E | 2° apart in latitude |
| ノエ三スヤ | aircraft KEA95, 25 Oct 0320 | 13°02′N 126°27′E | the track sketch marks the 0325 force "E127° N13°10′" | same row, 20-40′ apart |

So where a box and a flight's track disagree, either the crew encoded a position other than the one its track gives or
the track is wrong; this report doesn't show which. Two other details don't add up either. The 11 Oct fix is N22°06′ in
aircraft F19's signal but "N21°06′" on the chart. And aircraft KEA95's 17 Oct 0345 signal エコ四コへ ("pillar of fire")
is not on the chart; its track puts it near 19°55′N, a degree south of row コ.

### The April 1945 codes

The searches from Kanoya in April 1945 are tested by Recon 11's track chart of 21 April
([C13120384900](https://www.jacar.archives.go.jp/das/image/C13120384900) p19, codes in the signal log on p15): a
pencil sketch with islands but no graticule, located from Tokunoshima, Okinoerabu and Kikai to about ±10′. Its three
groups straddle the 130°E and 27°20′N lines the way their codes (メキ, メツ, サツ) say they should. The 762nd Air
Group's サテ一ア of 11 April, "the carriers south of Kikai-jima"
([C13120532400](https://www.jacar.archives.go.jp/das/image/C13120532400)), decodes to 27°40′-28°00′N 130°00′-130°20′E,
20-30 nm south of the island.

On 6 April the scouts' codes for TF 58 decode as follows (squares, ±10 nm), from Recon 11's report
([C13120384700](https://www.jacar.archives.go.jp/das/image/C13120384700)) and the 252nd Air Group's message log
([C13120531300](https://www.jacar.archives.go.jp/das/image/C13120531300)):

| Time | Code | Square |
|---|---|---|
| 0800 | メツ三ス | 27°00′-27°20′N 129°40′-130°00′E |
| 0845 | メヘ一タ | 26°40′-27°00′N 129°40′-130°00′E |
| 1130 | サキ四セ | 27°20′-27°40′N 130°00′-130°20′E |
| 1130-1420 | メキ三ツ, スキ三ツ | 27°20′-27°40′N, 129°40′-130°00′E and 129°00′-129°20′E |
| 1310 | スフ二イ | 25°40′-26°00′N 129°00′-129°20′E |
| 1420 | スホ二シ, スニ三ス | 26°00′-26°20′N and 26°20′-26°40′N, both 129°00′-129°20′E |
| 1505 | マキ三シ | 27°20′-27°40′N 130°20′-130°40′E |
| 1507 | メツ四セ | 27°00′-27°20′N 129°40′-130°00′E |

TG 58.3's South Dakota at noon (26°42′N 129°25′E) is in ユヘ and TG 58.1's Bennington at 1215 (26°32′N 129°36′E) in
ユニ; the 1420 squares スホ and スニ are one column, about 17 nm, west of them. Recon 11's second-stage order (p4) sends
its second line to 「メム三ス」, which decodes two rows south of メツ, at 25°00′-25°20′N; the 210th Air Group has the
0800 report as 「メツミス」, and the war history's "Kikai-jima 180° 70 nm" (O9) lies in メツ, so メム is probably a
miscopy. The first stage's first search aircraft reports 「サヌ一ア」 at 0905 (p37), a force read as transports
(輸送船), which decodes to 24°20′-24°40′N 130°00′-130°20′E.

Later April reports test the key against the US carriers' own positions (status *approximate*: the pairing of a
report with a group is inferred, and the group's position interpolated between its war diary's fixes):

- 7 April, Recon 11's second stage (C13120384700 pp. 38-39). メヘ一ア at 0814 (O11) holds TG 58.4, Yorktown's 0800
  fix (26-45.2N 129-41.0E; rg38-140001274/p13) lying inside メヘ; the First Mobile Base Air Force's orders copy it as
  メハ一ア (C13120266800 p36), which the key puts at 28°20′N, so the order's ハ is the clerk's slip. メヘ一タ at 0845 on
  6 April (O12) holds TG 58.1's Hornet (rg38-140006155/p04) on the column's edge. Three reports between 0900 and 0925
  (O14-O16: コム三ス, コホ一サ, スレ一タ) decode 50-150 nm south-west of all three task groups (column コ is 128°40′E;
  rows ム 25°00′, ホ 26°00′, レ 24°40′N): another force, or misplaced fixes; they place nothing yet.
- 20 April, Recon 11's search order (C13120384900 p03) gives a search line's base point as アシ〇コ (O19). Measured on
  the sortie's own track chart (p09, fitted to eight landmarks), it lies 1 nm from the square, 30°20′N 131°40′E: the
  farthest north of the anchors.
- 29 April, the Yatabe Air Group's fighter-bomber unit (C13120001900 p02) quotes two groups, スニ四テ and ユヘ四テ (O20,
  O21). Task Group 58.3 (Essex, Bunker Hill; rg38-140006935/p10, rg38-633434642/p31) and Task Group 58.4 (Yorktown;
  rg38-140001274/p62) lie 1 and 8 nm from those squares at 0850, the first to the south as ニ is to ヘ.
- 11 May (C13120002100 p01): the search is centred on スフ一カ (O22). Essex's and Shangri-La's 0800 positions, read so far
  only from the catalogue's OCR, fall inside スフ.

Recon 703's night scouts (G4M, [C13120385000](https://www.jacar.archives.go.jp/das/image/C13120385000)) coded their
**own positions** on the dawn search for 7 April, on 130°, 171° and 186° lines of 250 nm from Kanoya (table on the
track chart, p17; tip time changed to 0200, p10). The chart has courses, distances and times for each leg but no
graticule, so the positions are dead-reckoned:

- O7, 0225, 「サキ三ツ」, radar failed, continuing on the planned route. Only the 186° aircraft can be near column サ
  then: it reached its tip at 0218 (Kanoya 186° 250 nm) and turned west on a 30 nm leg. Seven minutes along it, it was
  at 27-18N 130-02E, 2′ south of the square. Starting from Cape Toi instead puts it 30′ east, outside サ, so the lines
  started from Kanoya.
- O6, 0155, 「ケツ一ア」, "course 3" (3コース) at the end of its search line. If course 3 is the 171° line, its tip
  (Kanoya 171° 250 nm) is 27-17N 131-36E, in row ツ and 21 nm west of column ケ (132°00′-132°20′E). The 130° aircraft's
  dog-leg ends near 28-15N 134-45E, and the 186° tip is 23 minutes too late.
- O8, 0527, 「ケワ四セ」, course 3's 0520 position on the way home (second kana ワ or ク). Not placed: the 171°
  aircraft turned for home at 0210 but landed only at 0600, so its 0520 position can't be dead-reckoned. Row ワ is at
  17°20′ or 32°20′N and row ク at 21°20′ or 36°20′N, neither on a way home to Kanoya, so the reading is in doubt.

## 5. Sources

- **Itō Hidemi, 日本海軍暗号の敗北** (2018; `ito-2018` in `records/SOURCES.yml`): §1.1.2.7 (pp. 20-22, notes pp. 71-73)
  on the ship code and the chart used at Leyte, fig. 1.6 (p. 21) with the sequence on both edges, and Appendix I.1
  (pp. 829-830) with the eleven methods. Searchable and partly previewable on Google Books.
- **Japanese Monograph 118**, *Operational History of Naval Communications* (`jm-118`), Chart 50-a/b, pp. 245-246:
  the eleven methods in English.
- **JACAR** (the Japan Center for Asian Historical Records, which serves the Imperial Navy's records held by the
  National Institute for Defense Studies), by reference code, as above. Codes appear throughout the April 1945 air
  groups' action reports. The search hits on a code only if it falls in the first ~300 characters of OCR text: the
  Yatabe Air Group's fighter-bomber unit (谷田部空 爆戦隊), 29 Apr ([C13120001900](https://www.jacar.archives.go.jp/das/image/C13120001900),
  ユヘ四テ, スニ四テ); the 762nd Air Group (762空), 11 Apr ([C13120532400](https://www.jacar.archives.go.jp/das/image/C13120532400),
  サテ一ア).
- **901st Air Group night-search report, 10-28 Oct 1944** ([C13120398700](https://www.jacar.archives.go.jp/das/image/C13120398700)),
  pp. 37-38 for the charts. The sortie pages give each signal's code and time: 10 Oct p4-5, 11-12 Oct p6, 16 Oct
  p10, 17 Oct p13, 18 Oct p14, 24-25 Oct p21 (Manila), 25-26 Oct p23, 26 Oct p25 (no contacts), 28 Oct p26 (Cavite).
  The pages not listed are radar-sensitivity graphs or haven't been read.
- **Recon 11, 6-11 Apr 1945** ([C13120384700](https://www.jacar.archives.go.jp/das/image/C13120384700)): orders pp. 3-4,
  narrative pp. 11-14, results p37. Its 6 April track charts (行動図, 別紙第一ノ一 to 第一ノ五, listed on p37) are not in
  the file. **Recon 703, 5-6 Apr 1945** ([C13120385000](https://www.jacar.archives.go.jp/das/image/C13120385000)):
  sortie narrative pp. 7-8, signals pp. 11-12, track charts pp. 15-18 (p17 is the 7 April dawn search).
- **戦史叢書** (the official Japanese war history), full scans at the
  [NIDS search site](https://www.nids.mod.go.jp/military_history_search/). Its keyword search names the volume, not the
  page; vols. 17, 36, 37, 56, 93 and 95 were searched page by page in an OCR of the downloaded scans (tesseract
  `jpn_vert`; the OCR text was not kept), and each passage used was then read on the scan. Vol. 56 converts many Leyte
  codes to "Manila *x*° *y* nm" (pp. 122, 128-129, 207-215; anchors L5-L10), and its 付図第二 is the chart Itō redraws.
  Vol. 36 p. 225 names the system, with ヘリ4セ = Ishigaki 203° 152 nm, 14 Oct 1944. Vol. 17, which covers Okinawa,
  converts only three codes, for 18 Mar 1945.
- **Not found:** the aircraft code table itself (海軍航空兵要地点符字表), and the Third Air Fleet's order of 1 Oct 1944
  on "local position indication for the Marianas reconnaissance and attack" (機密第七基地航空部隊命令作第七号
  マリアナ偵察攻撃ニ於ケル局地地点表示ノ件), listed in the 131st Air Group's war diary for October 1944
  ([C13120247200](https://www.jacar.archives.go.jp/das/image/C13120247200), p1) but not in it. The NIDS catalogue's
  特定地点符号表 (トチフ, Jan 1945; JACAR [C19010086900](https://www.jacar.archives.go.jp/das/image/C19010086900)) is a
  place-name code (A = North America … N = Japan), not this grid.

## 6. Open questions

1. The last two characters ("Inside the square", above): anchors with exact positions, such as a code beside a
   bearing and distance in a narrative, or a US ship's position at the time of a report.
2. When the placement changed: codes from before October 1944 or after April 1945 with a known position would show
   whether the start of the sequence moved with the half-monthly tables, and the June 1944 regular order Itō describes
   would show what came before.
3. M6 (ツヲ二ケヤ, 28 Oct 1944), the one clear reading that conflicts with the key: the US positions that night east of
   Samar would show whether the code or the chart box is wrong.
4. US positions for the 901st's contacts: TF 38's track for the nights of 11/12 and 16/17 Oct would show whether the
   chart or the crews were right about コヌ四エ and レス四セ.
5. The 7 April reports O14-O16, 50-150 nm south-west of Task Force 58: the escort carriers' and other forces'
   positions that morning would show what they saw. O22 needs Essex's and Shangri-La's 11 May positions read on the
   scans.
6. The sortie pages not read yet (pp. 9, 16-20) may have more signals; 14 Oct (ヘリ4セ) and 27 Oct (ツシ二ケへ) aren't
   identified.
