# The Climb, round two: a brief for each task

From Aayush's review of the About page. Only the About page changes. In order;
each is finished and looked at (laptop and phone) before the next begins.

## 1. The opening
- A small, lower-case "about" stands on the shoulder of the big "aayush", in the
  same type and the same evening light, left-aligned with the "a". It is part of
  the picture: it goes behind the peaks and away with the name.
- The sky gets depth: light coming out of the sun, high cloud with lit edges,
  distant ridges in layers, more contrast between lit snow and blue shade.
- Done when: first HTML frame and live picture match; "about aayush" reads at
  360 px and at 2560 px.

## 2. The ledge
- "I came to design through code..." goes, with its photo and text. Two stops
  remain: who he is, and the facts. No gap where it was.

## 3. The trail
- The mountain: finer rock, real strata and cracks, clean snow with blue shade in
  its hollows, warm light on edges, a deeper picture (near ridge, far range).
- The words: "Experience" is a fixed heading. A camp's words never cross it: they
  arrive from below, wait, and leave where they stand. One leaves before the
  next comes.
- Done when: no frame shows words over the title at any size.

## 4. The journey
- The flicker between two years: find it on film, frame by frame; fix the cause.
- The cloud under a card: soft round billows in several depths, no hard cut
  edge, no crawling outline; sharp enough for a phone's screen.
- On a phone: a card is no taller than about 60% of the screen. Year, title and
  one or two lines of text (written for it, saying nothing new). A large screen
  keeps the full story.

## 5. The summit
- The figure: redrawn at a higher resolution with real proportions: hair, jacket,
  backpack with straps, one foot higher than the other, stick, scarf in the
  wind, light of the low sun down one side.

## 6. His picture
- One file to swap (public/about/portrait.webp). The dots are made from it.

## 7. Loading and speed
- 60 frames a second through the whole page on a second visit; on a first visit
  no hitch that comes from our own work.
- Nothing is fetched before it is near. First picture as early as possible.
- Checked on a production build, on a laptop, and as a phone four times slower.

## Where it ended

1. Done. "about" stands on the shoulder of the name; cloud with light and shade in every sky.
2. Done. The section and its photograph are gone.
3. Done. New rock (`trail_land`, cut by its own water); a camp's words are gone before they would move. The passages in and out of the trail go through banks of cloud (`SEA`, front = 2) rather than a flat colour.
4. Done. Filmed on the production build: no odd frames. One small card at a time on phones.
5. Done. `scripts/climb-art/person.py` makes the figure as a sculpture lit by the sun it looks at.
6. Waits for his photograph: replace `public/about/portrait.webp` (and `portrait-suit.webp`, then `scripts/journey-art/build.py`, for the Today card).
7. Done. The opening's pictures are asked for in the page itself, those of later sections only once it is up; the deck draws only the cards that show; graphics are set up while the page is quiet.

Not tested: a real telephone, Safari.
