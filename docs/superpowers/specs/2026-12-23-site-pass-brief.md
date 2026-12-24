# Brief: the whole-site pass

23 Dec 2026. The working prompt for this round. Written after reading the
code, the November audit (`docs/PERF-AUDIT.md`) and measuring a production
build at 1440x900 and on a 390x844 phone profile (CPU 4x slower).

## Who it is for

Recruiters, founders and designers who open the site once, on a laptop or a
phone, and decide in under a minute. Nothing may make them wait, stutter
under their scroll, or read like a template.

## Rules

- **Locked:** the look of the five boxes; the phone pop-ups; the navbar; the
  footer; the floor behind the stack.
- No filler: no tiny labels, stray numbers, eyebrows or slogans. No interface
  for things that do not exist.
- No scroll hijacking. A pinned section holds the page by being tall, so the
  wheel, trackpad, keyboard and scrollbar all keep working.
- `prefers-reduced-motion` gets the same content without the travel.
- Facts about Aayush come from the resumes and the site. Nothing is invented.
- Every change is measured or looked at, before and after.

## What the study found

| # | Finding | Evidence |
|---|---|---|
| 1 | Scrolling freezes as the stack approaches: its textures are computed, and its shaders compiled, on the main thread | freezes of 1.48 s and 1.05 s on desktop, 1.4 s on a phone |
| 2 | The preloader holds **every** page | 3.5 s before Contact is usable, though it paints in 0.12 s |
| 3 | The hero redraws its reflection cube, six faces, every frame | 33-40 fps on desktop, 5 fps on the phone profile |
| 4 | Shaders compile mid-scroll in the Statement section: four WebGL canvases for four logos | 100-480 ms hitches |
| 5 | Three of the four pop-up scenes, the phone sheets and all their styles ship in the first load | home page JS and CSS |
| 6 | 7,000 lines of code nobody imports, and a 16,000-line stylesheet sent to every page | 48 KB gzipped CSS on `/contact` |
| 7 | All case-study copy ships to `/work` and `/about`, which show only titles and covers | `projectData.ts`, 277 KB of source |
| 8 | "View more tools" card: its title is dark on dark | unreadable |
| 9 | The assistant matches one keyword and gives one canned reply; anything else gets the same fallback | `offlineAnswer` |
| 10 | Autoplaying loops ignore reduced motion | `ProjectMedia` |

## The work

### A. The stack holds the page
Pin `#archive` for about one and a quarter screens of scroll, then release.
Something small must answer the scroll while it holds, or a held page feels
broken: the pile turns a few degrees as you go through. Opening a box still
centres the scene. Shorter hold on a phone. Works when the section is taller
than the window.
*Done when:* it settles centred, holds, and lets go without a jump, in both
directions, at 1024x768, 1440x900, 1920x1080 and 390x844.

### B. The scenes
Finish the deck, library, ticket and handheld: no blank sleeves while art
loads, no clipped or colliding spine text, buttons seated in their wells.
Plain-spoken notes.

### C. No freezes
Surfaces for the boxes are computed in a worker. Shaders compile in parallel
before anything is drawn. Textures upload one per frame. The same for the
Statement logos: one renderer for all four.
*Done when:* no task over 200 ms during a full scroll of `/` on desktop.

### D. A faster way in
- First visit: the name still runs through the scripts and lands on the mark,
  in half the time.
- Later pages and repeat visits in the same session: the mark, briefly.
- The hero's reflections refresh every few frames (they drift slowly; it
  cannot be seen), and its resolution steps down only on machines that cannot
  keep up.
*Done when:* usable in under 2.2 s on a first visit and under 0.9 s after.

### E. Less to download
Split the pop-ups and scenes out of the first load. Send `/work` and `/about`
a card-sized version of the project data. Delete dead files and dead CSS.
*Done when:* home first-load JS and CSS are both measurably smaller and
screenshots match.

### F. Details
Fix the unreadable card. Loops respect reduced motion. Anything else spotted
on the way that is clearly wrong.

### G. Shotsu, with no API
A small answering engine that runs in the visitor's browser. No key, no
network, no cost, no invented facts.

It must:
1. **Know him.** Experience, each project, skills, tools, education, awards,
   leadership, story (gaming thumbnails in 2020 to KPMG in 2026), process,
   taste (the music, books, films and games in the stack), availability,
   contact, and how this site was made.
2. **Understand loosely.** Typos, slang, short forms, some Hinglish,
   "you/your" meaning Aayush, several questions in one message.
3. **Follow a conversation.** "Tell me more", "why?", "what was his role?",
   "and the team?" refer to what was just being discussed.
4. **Answer in shape.** Who / what / when / how many / why / can he / compare /
   list each get a different kind of answer. The same question twice is not
   answered with the same words.
5. **Bridge anything else.** A question about the weather, a capital city,
   cricket, pizza or a sum gets a short honest reply, then an easy turn to
   something true about Aayush that is actually related.
6. **Stay decent.** Private questions are declined lightly. It never claims
   to know what it does not, and says where to ask.

*Done when:* a test file of real questions, on-topic, vague, misspelt,
follow-up and off-topic, passes, and no answer is a dead end.

## Order
A, B, C (the freeze is worst), D, G, E, F, then a full check of every page on
desktop and phone, and a before/after table appended to the performance audit.
