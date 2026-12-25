# The Climb: build prompt for the About page

Date: 25 December 2026
Page: `/about` only ("Journey" in the menu). Nothing on any other page changes.
Status: plan approved with the recommended options (1A, 2A, 3A, 4A, 5A, painted layers). The opening (section 1) is built.

How this document works: Part 1 holds for every section. Part 2 is one prompt per section. Each section opens with **STARTS WITH** and closes with **ENDS WITH**, and every STARTS WITH is a word-for-word copy of the ENDS WITH before it. Part 3 stitches them together, and Part 4 says how we know it is done.

---

# Part 1. What holds everywhere

## 1.1 The idea in one line

One continuous climb up one mountain over one day: sunrise in the valley, morning on a ledge, midday on the trail, through the clouds, sunset on the summit, night at the campfire in the footer.

## 1.2 The look

Proof of the look, made in code: [look-test.webp](about-climb/look-test.webp). Match its rock, gullies and long shadows. Better than it in three ways: smaller and more natural trees, whiter snow, finer mist.

- Anime film background painting: real shapes, clear light, few strong colours. The same family as the clouds already in Journey.
- **Light:** one low sun, from the left. Lit faces are warm, shaded faces are cool violet or blue. Never grey, never black.
- **Shadow:** mountains throw real shadows on each other, soft at the edge the further they fall. Hollows are darker than ridges.
- **Texture:** broken layered rock, snow lying in the gullies, forest thinning out at the tree line, meadows between.
- **Air:** the further off, the more a thing takes on the colour of the sky. This is what gives depth, more than size does.
- **Grain:** a very fine grain over gradients, so they never show bands.

Never: lens flares, sparkles, neon, glass cards, glowing borders, purple-to-blue "tech" gradients, floating particles without a reason.

## 1.3 Words on the page

- No numbering, no small caps labels over titles, no "scroll" hints, no decorative figures or coordinates.
- No invented facts. Every fact comes from the site as it stands; those to confirm are in 4.4.
- Titles in Aeonik, as in the Journey section. Body never under 16 px, line length 45 to 70 characters.
- Contrast at least 4.5:1 for body text, measured against the lightest and the darkest frame behind it.

## 1.4 How it is put together

```
<div class="climb">                      grid, one cell, everything overlaps
  <div class="climb__view">              sticky, top 0, 100vh, behind
    <img poster>                         the first frame, in the HTML
    <canvas>                             the whole climb, one WebGL2 canvas
  </div>
  <div class="climb__acts">              ordinary sections in ordinary flow
    Opening  About  Experience  Rise  Journey  Summit
  </div>
</div>
Projects, Skills, Contact, Footer        ordinary page
```

- **One canvas** for the whole climb. No section owns its own mountain picture, so there is no seam to see.
- Every section is a normal tall `<section>` in the page. The browser scrolls it. Nothing blocks, snaps or takes over the wheel, the keyboard, or a finger.
- Files, in `components/about/climb/`:

| File | Does | Knows about |
|---|---|---|
| `Climb.tsx` | lays the sections over the view, starts and stops the engine | React, the engine's three calls |
| `engine.ts` | loads pictures, draws layers | WebGL only |
| `path.ts` | scroll position in, camera and hour out | nothing: pure, tested |
| `hours.ts` | the colours of each hour and the mixing between them | `colours.ts` from Journey (oklch) |
| `layers.ts` | list of layers: picture, place, depth, when needed | nothing |
| `shaders.ts` | sky, layer, mist | nothing |
| `Opening.tsx`, `Ledge.tsx`, `Trail.tsx`, `Summit.tsx` | the words | React |
| `climb.css` | layout | |

- Art: `scripts/climb-art/` (`terrain.py` makes the ground, `build.py` makes the pictures) into `public/about/climb/`.

## 1.5 Scroll and camera

- `path.ts` holds a list of **keys**: a scroll position (in screens from the top of the climb), a camera place `x, y, z`, and an hour. Between keys it runs a monotone cubic curve, so both the place **and the speed** are continuous. The camera never jerks and never overshoots.
- Section positions are read from the page once, and again on resize. They are never read in a frame.
- The camera follows the scroll through a critically damped spring, settling in about 0.25 s. A mouse wheel's steps turn into one glide. A trackpad feels direct.
- Over any stretch where there is something to read, the camera moves at a quarter of its usual speed or less. It never stops dead: the air keeps drifting.
- Scrolling back is the same film backwards. There is no state that "has played".
- Jumping (End key, a link, find in page, reload halfway): if the target is over 1.5 screens away the camera goes there directly under a 200 ms fade of mist, instead of flying through everything.
- A gentle sway from the pointer: at most 0.6% of the screen width, only with a mouse, spring-smoothed.

**How words come in.** One rule for the whole climb: up from below by 48 px with opacity 0 to 1, over 18% of a screen of scroll, title first, then each following block 5% later. They leave by going up with the page. Only `transform` and `opacity` change. Text at rest is always at whole pixels, so it is sharp.

## 1.6 The pictures

- A layer is one part of the world: a range, a peak, a hill, a line of pines. It has its place and its distance; the shader puts it on screen, so near things pass quickly and far things barely move.
- A picture has no colour. It is four pictures of numbers: **sun** (how much light lands), **sky** (how open it is), **kind** (rock, forest, snow), **shape** (where it is solid). They are stored as grey, stacked in one lossy WebP, and joined on the graphics card once, at load, with mipmaps.
- The colour comes live from the hour. That is why one set of pictures does the whole day and why light can change with the scroll.
- Colour under a transparent edge is spread outwards by 8 px, so no layer has a dark or light outline.
- Mist sheets lie **between** layers and drift. They are drawn from one tileable noise picture that Journey already loads.

## 1.7 The hours

Mixed in oklch, so no change passes through grey or brown.

| Hour | Sky, top | Sky, low | Air | Lit snow | Shade |
|---|---|---|---|---|---|
| Sunrise | `#5a54c4` | `#ffb296` | `#e89eb2` | `#ffcfb0` | `#8482d6` |
| Morning | `#dfe3ee` | `#f5f2ec` | `#f5f2ec` | `#fff6ea` | `#b9bfd6` |
| Midday | `#3f7fd8` | `#cfe6f7` | `#bcd6ee` | `#fffaf0` | `#7f9bd6` |
| In cloud | `#f8c6ba` | `#f8c6ba` | `#f8c6ba` | (hidden) | (hidden) |
| Sunset | `#4a3fa0` | `#ff9a6b` | `#c98ac0` | `#ffc08e` | `#6a5bb0` |
| Dusk | `#14122b` | `#3a2a5c` | the Projects background | `#6f5f9c` | `#1d1838` |

`#f5f2ec` is the page's own cream. `#f8c6ba` is Journey's sky in 2020.

## 1.8 Loading

| When | What | Budget |
|---|---|---|
| In the HTML | the first frame as a picture (`poster-wide` or `poster-tall`, preloaded, high priority), title, text | 110 KB |
| After first paint | engine code, in its own chunk | 25 KB gzip |
| Then | opening layers | 350 KB |
| When the page is idle, or one screen before they are needed | ledge, trail | 700 KB |
| When Experience is reached | cloud peaks, summit | 450 KB |

- Decoded off the main thread (`createImageBitmap`), at most one picture sent to the graphics card per frame.
- The canvas is laid out exactly like the poster and fades over it in 400 ms. If the poster and the first drawn frame differ by more than a hair, that is a bug.
- If someone scrolls faster than pictures arrive, mist covers what is missing, and it clears when they do. There is never an empty hole.
- Data saver on: posters only.

## 1.9 Speed

- 60 frames a second or the display's own rate. Drawing takes under 8 ms on an ordinary laptop, scripts under 2 ms.
- The canvas draws at most 2.1 million points on a computer and 1.2 million on a phone. If ten frames in a row are late it draws one step smaller; after 5 s of calm it tries one step larger, once.
- One `requestAnimationFrame` loop for camera, drawing and words. In each frame, all reading first, then all writing. No layout is measured while scrolling.
- Layers outside the view, behind the camera or fully in mist are not drawn. While Journey covers the view, the climb does not draw at all.
- Off screen or in a hidden tab: nothing runs. Standing still: only the drift, at 30 frames a second.
- Graphics memory: at most 120 MB on a computer, 40 MB on a phone. A phone lets go of pictures two sections back.
- Never: `filter: blur`, `backdrop-filter`, `box-shadow` or `background-position` animated over the canvas.

---

# Part 2. The sections

## Section 1. Opening (2 screens)

**STARTS WITH**
> The top of the page. Sunrise. Nothing before it.

**What you see.** A wide valley before sunrise reaches it. A great snow peak right of centre, a lower range on the left, a gap between them where the sky is warmest. Violet sky above, peach at the horizon. The word **aayush**, enormous, stands in the sky and spans about 80% of the width. The great peak and the left range cover the feet of the letters, so it is clearly *behind* the mountains. Dark pines frame the bottom corners.

**Layers, back to front:** sky and sun, the name, far range, mist, left range, great peak, mist, forest hills, mist, pines left and right.

**The name.** Aeonik, tight. Colour: warm white `#fff1e2` at the bottom, thinning into the sky at the top, as if lit from below by the sunrise. The sun rises behind the letters and brightens the edge near it. At least 70% of every letter's height stays in view at rest, so it reads as "aayush" at a glance. It is drawn into the picture; the real title "About Aayush Raj" is in the page for search engines and screen readers.

**On load.** Mist lies in the valley and thins over 1.6 s while the sun comes up by its own width. Nothing waits for this: scrolling works from the first moment.

**The scroll.**

| Screens | Camera | Light and words |
|---|---|---|
| 0 to 0.3 | barely moves forward | the sun climbs, the peak's edge catches it |
| 0.3 to 1.2 | flies forward; the pines slide out left and right, forest passes below | the name rises and grows slightly, passes over the top of the screen |
| 1.2 to 2 | sinks towards the valley mist between the ranges | the colour drains towards morning, the mist becomes cream |

**ENDS WITH**
> Camera low in the valley, moving forward slowly, great peak high on the right, pale. Cream morning mist (`#f5f2ec`) fills the lower two thirds of the screen. The name is gone. No words on screen. Hour: morning.

## Section 2. About you, the ledge (3.3 screens)

**STARTS WITH**
> Camera low in the valley, moving forward slowly, great peak high on the right, pale. Cream morning mist (`#f5f2ec`) fills the lower two thirds of the screen. The name is gone. No words on screen. Hour: morning.

**Why it can be read.** The mist here *is* the page's own cream. Dark ink on it has the same contrast as the cream sections have today, with no box behind the words. Peaks stay as pale shapes at the top and at the sides; a few pine tops stand in the mist at the very bottom.

**Three stops, each about one screen, all content that exists today:**

1. **Who.** The dotted portrait on the right, now in dark ink dots on cream, still coming alive under the pointer. On the left: "i am Aayush Raj.", "Product Designer and Design Engineer", and the paragraph that begins "Curiosity. Craft. Stubbornness."
2. **How it began.** The wide photo on the left, the quote "I came to design through code, and I never really left either one." on the right, its paragraph below.
3. **The facts.** One quiet table on the mist, not three cards: based in India, designing since 2020, 15+ completed projects, 22 languages shipped, 500K visits served, open to full-time. Under it the three places of study: VIT, Google UX Design, IBM.

**Rules.** The photo is a plain picture with small rounded corners and one soft shadow that falls to the right, away from the sun. The two "I started in computer science" paragraphs say the same thing twice today: keep the one under the quote. "5+ years" and "06" disagree today: say "since 2020" and neither.

**The scroll.** The camera drifts forward and slightly up, a tenth of a screen per screen. Between stops, a near pine top or a bank of mist passes, so each stop feels like a new place.

After the third stop the mist sinks away downwards, blue comes in from the top, and the camera tilts up along the great peak.

**ENDS WITH**
> The mist has sunk below the screen. Clear blue midday sky. The great peak's near ridge fills the right 60% of the screen from bottom to top, with a trail zigzagging up it. Camera rising slowly. No words on screen. Hour: midday.

## Section 3. Experience, the trail (5.6 screens)

**STARTS WITH**
> The mist has sunk below the screen. Clear blue midday sky. The great peak's near ridge fills the right 60% of the screen from bottom to top, with a trail zigzagging up it. Camera rising slowly. No words on screen. Hour: midday.

**What you see.** The sunlit side of the mountain: warm rock, white snow, a worn path in switchbacks. Behind it the valley we came from sinks lower at every stop, and the air gets bluer. The title **Experience** stands top left and stays while the camps go by, as **Journey** does in the next section.

**A camp.** A flat place on the trail with a small ridge tent, a pole and a **cloth flag** carrying the company's logo. The flag waves in the wind, with folds that catch the light, and throws a shadow on the snow. Logos are printed in one ink (warm white) on a cloth in the company's colour, so six very different logos look like one set. A company without a logo file gets its name in type.

**The words.** On the left, in the sky, dark ink: company, role, dates, one sentence on what was done, and a link to the case study where there is one. Not in a card. They come up as the camp comes to rest and leave upwards with it.

**The camps, lowest first, newest highest:**

| | Company | Role | When | Sentence | Link |
|---|---|---|---|---|---|
| 1 | Canvas & Co. | Product designer and creative strategist | 2024 | My first work outside college, on real products. | none |
| 2 | Layover | Founding product designer | 2025 to 2026 | A college startup taken from zero to one: research, structure and 20+ screens. | `/work/layover` |
| 3 | Riviera | Design manager | 2025 to 2026 | The identity, the platform and the team of 100+ who made all of it. | `/work/riviera` |
| 4 | Mike Tyson Invitational | UI/UX designer | 2025 to 2026 | From the visual direction to all ten pages, built in Webflow. | `/work/mike-tyson-invitational` |
| 5 | Elevation Capital | Design engineer | 2025 | A report on AI in Indian startups, turned from a PDF into a site. | `/work/elevation-capital` |
| 6 | KPMG India | Product design intern | June to July 2026 | The CPGRAMS grievance chatbot, in 22 languages. The first version is live. | `/work/cpgrams` |
| 7 | Now | Open to full-time roles | today | Finishing computer science at VIT. | Contact, further down |

The seventh has no flag on its pole yet: a bare pole at the highest camp.

**The scroll.** 0.8 screens per camp: 0.45 at rest, 0.35 on the way. The camera rises along the ridge and moves a little left and right with the switchbacks. The part of the trail already walked is marked by footprints in the snow. All seven are an ordinary list in the page, so they can be tabbed through; focusing one scrolls to it.

After the last camp the trail runs up into cloud. Mist comes down from the top and closes over the ridge.

**ENDS WITH**
> The whole screen is one flat, soft colour: the inside of a cloud, `#f8c6ba`. Camera rising. The mountain is gone. No words on screen. Hour: in cloud.

## Section 4. Journey, above the clouds (0.8 screens of rising, then as today)

**STARTS WITH**
> The whole screen is one flat, soft colour: the inside of a cloud, `#f8c6ba`. Camera rising. The mountain is gone. No words on screen. Hour: in cloud.

**What changes and what does not.** The cards, their flight, the clouds, the changing sky and the title stay as they are: they are approved.

- The section gains 0.8 screens before the first card. In them, its sky fades in from exactly the flat colour above, the cloud banks come **down** from over the top of the screen to their places (we are rising past them), then the title, then the first card flies in.
- Far off, between the back bank and the middle bank, the tops of three snow peaks stand out of the clouds, in the sky's own colours. They move slower than everything else. One of them is the summit we are going to.
- It gains 0.7 screens after "Today": the last card flies off, the banks sink, and the sky goes from Today's violet to sunset.

**ENDS WITH**
> Violet sky (`#dac9fc`) warming to sunset from the horizon up. A sea of cloud across the lower third of the screen. No cards, no title. Camera rising slowly, looking level. Hour: turning to sunset.

## Section 5. Closer, the summit (1.8 screens)

**STARTS WITH**
> Violet sky (`#dac9fc`) warming to sunset from the horizon up. A sea of cloud across the lower third of the screen. No cards, no title. Camera rising slowly, looking level. Hour: turning to sunset.

**What you see.** The rock of the summit rises into the picture from below, right of centre, dark against the light, its left edges lined with gold. On it stands a small figure with a backpack, seen from behind, a scarf moving in the wind. Out over the sea of clouds, further and higher, stand the next mountains, with the sun going down beside them.

**The words.** One line, large, in the sky on the left: **Still climbing.** Nothing else.

**The figure** is about 9% of the screen height, drawn as a simple shape with a lit edge. It is not a portrait and has no face to get wrong.

**The scroll.**

| Screens | What happens |
|---|---|
| 0 to 0.6 | the summit comes up, the camera slows |
| 0.6 to 1.1 | rest: the words, the wind, the clouds moving below |
| 1.1 to 1.8 | the sun sinks behind the clouds, the first stars, the sky goes to dusk, the summit becomes a dark shape and the bottom of the picture settles into the Projects background |

**ENDS WITH**
> Dusk. The lower edge of the picture is exactly the background colour of Projects (`--hero-bg`), with no line between them. A few stars at the top. No words on screen. The canvas scrolls away with the page.

## Section 6. The ordinary page again

**STARTS WITH**
> Dusk. The lower edge of the picture is exactly the background colour of Projects (`--hero-bg`), with no line between them. A few stars at the top. No words on screen. The canvas scrolls away with the page.

Order: **Projects** (the deck, unchanged), **Skills** (the credit cards, moved here, unchanged), **Contact** (unchanged), **Footer** (unchanged: the night lake and the campfire, which now reads as camp after the climb).

Removed from this page: the old dark hero, the strip of moving logos and the status bar at the bottom. Their content lives on in sections 1 to 3. The components stay in the project only if another page uses them.

**ENDS WITH**
> The campfire.

---

# Part 3. Stitching

## 3.1 The seams

| Seam | What carries across it | How it is hidden |
|---|---|---|
| Opening to ledge | the same peak and far range | mist rises to the page's cream |
| Ledge to trail | the same peak, now near | the mist sinks and uncovers it |
| Trail to Journey | one flat colour, the same number in both | cloud fills the screen |
| Journey to summit | the sky's colour, the sea of cloud | clouds sink, the sun warms them |
| Summit to Projects | one flat colour, the same number in both | the picture darkens to it |

## 3.2 Rules for every seam

1. Camera place and speed match on both sides. A test checks this for every seam.
2. The hour matches on both sides. The same test checks it.
3. No words on screen in the 15% of a screen before and after a seam.
4. Never two seams' effects at once.
5. A slow scroll, a fast flick, and scrolling back up must all look intentional at every seam.

## 3.3 Length

Opening 2, ledge 3.3, trail 5.6, rise 0.8, Journey as today, fall 0.7, summit 1.8. The whole climb is about 20 screens on a computer. Someone who only wants the projects or contact can reach them from the menu at any point.

---

# Part 4. The rest of the ground

## 4.1 Phones and small screens

- Same climb, own framing: camera centred on the great peak, name at 88% of the width, `poster-tall`.
- Half-size pictures, fewer layers (no second mist sheet, one row of pines).
- Words are **not** pinned. They flow as a normal page over the picture, which stays behind them, so a long text on a short phone can never be cut off.
- On the trail, the flag stands in the upper 40% of the screen and the words below it on a cream mist.
- Journey stays the list it is today.
- Heights use the screen with the browser's bar hidden, as elsewhere on the site, so nothing jumps when the bar moves.
- Checked at 360x640, 390x844, 820x1180, 1080x620, 1280x720, 1533x690, 1920x1080 and 2560x1080. Text enlarged to 200% still works.

## 4.2 When things are missing

| Case | What happens |
|---|---|
| Less motion asked for | no flight: each section has one still picture, words are simply there |
| No WebGL2, or it fails | the same still pictures |
| The graphics card drops the canvas | the poster shows at once; it is rebuilt when the card is back |
| A picture does not load | that layer is left out and the mist covers it; one more try |
| No JavaScript | poster, all words, all links |
| Resize or turning the phone | sections are measured again, the place in the story is kept |
| Printing | words only |

## 4.3 Access and search

One `h1` ("About Aayush Raj"), an `h2` for each section, real lists for camps and studies. The canvas is hidden from screen readers. Everything can be reached by keyboard with a visible focus. Page title, description and the structured data for search stay. `Experience` is added to the structured data only with confirmed facts.

The navbar uses its frosted look over the picture and its present look elsewhere.

## 4.4 Facts to confirm with Aayush

They are built as written above and are one file to change (`trail.ts`):
1. Are these the right companies, and are any missing (E-Cell VIT, Crestic Era)?
2. Are roles and dates right, above all Elevation Capital in 2025?
3. Is he working anywhere now? If so it replaces "Now".

## 4.5 Done means

- [ ] At every size in 4.1: no sideways scroll, nothing cut off, nothing overlapping.
- [ ] Recorded slow, fast and backwards through every seam, and looked at frame by frame.
- [ ] Median frame at the display's rate over the whole climb; no frame over 50 ms after load.
- [ ] First picture visible under 1.5 s and stable (no layout shift) on a simulated ordinary phone connection. Opening artwork under 500 KB, everything under 2 MB.
- [ ] Contrast measured on real frames at each place where there are words.
- [ ] Less motion, no WebGL, data saver and no JavaScript each looked at.
- [ ] Tests for the path (order, continuity of place and speed), the hours and the camps pass, with all existing tests, the type check and the production build.
- [ ] No other page has changed.
- [ ] What could not be tested here (a real phone, Safari) is said plainly.

## 4.6 Order of work

1. Art for the opening. 2. The engine and the path. 3. The opening on the page, shown to Aayush, because it sets the look. 4. Ledge. 5. Trail. 6. The way into and out of Journey. 7. Summit. 8. Order of the rest, removals. 9. Phones and missing cases. 10. Speed, seams, final check.
