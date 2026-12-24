# Curiosity Stack: in-room "stage" for desktop

Status: approved by the user up front ("write a very detailed prompt and then implement it. You have all the permissions"). Phone behaviour is locked and out of scope.

## 1. The brief

On desktop, clicking any of the four archive boxes (Music, Books, Movies, Games) no longer opens a floating modal. Instead:

1. The clicked box answers the click: it pulls out of the stack toward the camera and turns its label to face you.
2. The whole stack glides to the left side of the section and settles there, slightly smaller.
3. A themed scene grows in on the right, in the same lit room as the stack (same cream backdrop and the same 3D floor), not on a dark card:
   - **Music**: a turntable that really plays (Apple 30-second previews), with a crate of records.
   - **Books**: a walnut bookcase plus an open book with real pages.
   - **Movies**: a cinema screen, plus a hand of real paper cinema tickets, one per film.
   - **Games**: an upright handheld console (Game Boy form factor) with cartridges.
4. Closing reverses it: the scene leaves, the stack glides back to the centre, and the pulled box slides home.

The Playground box keeps navigating to `/playground`.

**Realism rule**: no decorative micro-text. That means no eyebrows ("ARCHIVE 002 · …"), no fake model numbers ("AV-1200 · DIRECT DRIVE"), no counters ("01 / 14", "FILE 02/05", "01A"), no instructional fine print, no status chips in tracking-wide mono, and no folio numbers. Text appears only where the real object would carry it, or where it is the content (title, author, note).

**Lock**: below the stage breakpoint everything renders exactly as today (`ArchiveOverlayModal` bottom sheet with the current overlay markup). The phone variant of every overlay must be byte-for-byte unchanged in output.

## 2. When "stage mode" applies

`stage = matchMedia("(min-width: 1024px) and (min-height: 600px) and (hover: hover)")`

- Below 1024px wide (phones, small tablets), on screens under 600px tall, or on touch-first devices: use the existing modal.
- The check is live. If the window crosses the breakpoint while something is open, the *same* `activeOverlay` re-renders in the other presentation (stage to modal or modal to stage). Nothing closes and nothing is lost except in-flight audio, which restarts paused.
- During SSR and first paint, `stage` is `false`. Nothing is open at first paint, so there is no mismatch.

## 3. Architecture

```
CuriosityStackSection           owns activeOverlay + stage flag
├─ CuriosityStackStage          the boxes; gets activeOverlay, marks selected box
├─ StagePanel (stage && open)   right-hand scene, in-section, not portalled
│    └─ <XOverlay variant="stage" onClose>
└─ ArchiveOverlayModal (!stage) unchanged phone path
     └─ <XOverlay />            variant defaults to "sheet" → current output
```

- Each overlay gets `variant?: "sheet" | "stage"`, defaulting to `"sheet"`. Every stage-only difference is gated on `variant === "stage"`: dropped micro-text, the ticket fan, the upright console. This makes the phone lock structural, not a matter of discipline.
- Stage styling lives in `overlays.css` under `.csoStage …`, so no sheet selector changes.
- `StagePanel` is a new file, `components/curiosity-stack/StagePanel.tsx`. It contains the panel frame, the close button, the entrance and exit motion, focus handling, and the Escape key.

## 4. Layout and geometry

- `.cstackSection__container` becomes the positioning context.
- **Left column**: the stack. Its wrapper is shifted with CSS variables, without re-parenting:
  - `--stack-x`: the px offset from its centred position to the centre of the left 40% of the container.
  - `--stack-s`: the scale, `clamp(0.72, leftColWidth / stageWidth, 0.9)`.
  - The offset is measured in JS on open and on every resize while open, using the untransformed `offsetLeft` and `offsetWidth`, so measurements never compound.
  - `transform-origin: 50% 79%`, which is the stack's floor contact point. Scaling therefore keeps the base on the floor, and the measured `--floor-y` stays correct.
- **Right column**: the panel, absolutely positioned.
  - `left: 42%; right: 0`.
  - Vertically centred on the stack: `top` equals the stage wrapper's top, and the height is that wrapper's height, clamped to `min(100dvh - nav clearance - 32px, 760px)` and a minimum of 520px.
  - Content that is taller scrolls inside the panel with the scrollbar hidden.
- The panel is a CSS size container (`container-type: inline-size`, name `stage`). Its internal layouts respond to the panel's own width, never the viewport:
  - **≥ 720px**: two-column scenes (turntable plus controls, book plus case).
  - **< 720px** (roughly 1024–1279 viewports): the scenes stack, with the turntable or book shrunk to fit.
- The floor's light pool follows the stack: `.cstackFloor__spot` moves with `left: calc(50% + var(--stack-x))` on the same easing.
- Section height is unchanged, so nothing below the section shifts.

## 5. Motion choreography

Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (a strong ease-out) for travel, and a spring overshoot `cubic-bezier(0.34, 1.56, 0.64, 1)` for the box pull.

**Open** (from idle):

| t (ms) | what |
|---|---|
| 0 | Clicked box: `--pull` 0 → 1.6 (spring, 420ms). Its spin settles to the nearest whole turn so the printed front faces the camera. The other boxes dim to brightness 0.82 over 400ms. |
| 60 | Stack: translate to `--stack-x`, scale to `--stack-s`, 850ms. The floor spot follows. |
| 280 | Panel enters: opacity 0 → 1, x 48px → 0, blur 10px → 0, 700ms. Its children (object, title, body, controls) stagger in 70ms apart, each rising 14px. |
| ~1000 | At rest. Focus moves to the panel's close button with `preventScroll`. |

**Switch** (another box clicked while open):
- The old box's pull returns to 0 and the new box pulls out. The stack does not move.
- Panel content cross-fades: the old content leaves (x −24px, opacity 0, 200ms), then the new content enters (as above, without the 280ms delay). The panel frame itself stays put.

**Close** (close button, Escape, clicking the same box, or clicking empty section space):

| t (ms) | what |
|---|---|
| 0 | Panel leaves: opacity → 0, x → 40px, blur 6px, 300ms. |
| 120 | Stack returns to centre and scale 1, 800ms. The pull returns to 0 and the dim lifts. |
| ~920 | Idle. Focus returns to the box that opened the panel. |

**Click feedback** on any box: a 90ms press (the box dips 2% in scale) before the pull, so the click lands physically. This is done with a class toggle, not a state change.

**Interruptibility**:
- Everything travels by CSS transition on variables, so a reversal mid-flight retargets from the current position. There are no queued timelines and no locks.
- Rapid open → close → open just retargets.
- The panel uses `AnimatePresence` (`mode="popLayout"`), so an exit in flight can be overtaken.

**Reduced motion**:
- Travel and pull complete in 0.01s.
- The panel only cross-fades, over 200ms.
- The record does not spin, the curtains are already open, and there is no page-turn flap.

## 6. Interaction rules and edge cases

- **Tap vs drag**: unchanged. A drag that turns a box never opens anything. Boxes stay draggable in stage mode, and the riders behave as now.
- **Same box clicked again**: closes. **Playground box**: navigates (closing first is unnecessary).
- **Outside click**: a click on the section background closes. The background is the section, the studio env and the floor; the stack and the panel do not count. A pointer-up that ends a drag never counts as an outside click.
- **Escape**: closes the stage (handled in `StagePanel`). The Escape handler the stack already has (it tidies the boxes) only runs when nothing is open, as today.
- **Scroll**:
  - The page is not scroll-locked; it is an in-page scene.
  - On open, if the section is not fully visible, smooth-scroll so its centre sits in the viewport (`block: "center"`).
  - If the user scrolls the section entirely out of view while music plays, pause the audio (IntersectionObserver at 0.15). It does not resume automatically.
- **Focus and accessibility**:
  - The panel is `role="region"` with an `aria-label` such as "Music". It is not a modal, so there is no focus trap.
  - Opening moves focus to the close button. Closing restores focus to the opening box, or to the stack if that box is gone.
  - The selected box gets `aria-expanded="true"` and `aria-controls` pointing at the panel id.
- **Cursor**: the site's custom cursor stays active in stage mode, because the panel is in-page. Interactive controls inside the panel keep `cursor: pointer`, and the custom dot follows normally.
- **Resize while open**: recompute `--stack-x`, `--stack-s` and the panel bounds. Crossing the breakpoint switches presentation (§2).
- **Very wide screens (≥ 1800px)**: the container caps at 1400px, so the columns stay together and never drift to the screen edges.
- **Short desktop heights (600–760px)**: the panel height clamps and its content scrolls inside.
- **Audio**:
  - Previews stop and unload when the music scene unmounts (on close or switch).
  - If a preview fails to load, the play control disables and the sleeve stays drawn. There is no spinner and no error text.
  - If `/api/track` is slow, the drawn sleeve shows immediately.
- **Covers**: the same `Cover` fallbacks as now. Films and games use drawn art until TMDB or RAWG keys exist.
- **Keyboard on boxes**: Enter or Space opens, exactly like a click. Arrow keys still rotate the focused box.
- **Game console keys**: the console's arrow and Enter handlers are active only while the games scene is mounted, and they ignore events whose target is outside the panel. This stops ←/→ on a focused box from flipping games.

## 7. Scenes (stage variant)

All four scenes sit on the room's cream backdrop. The text ink is `#1f1a14`, with secondary text at 62% and tertiary at 42%. Objects get physically plausible shadows: a contact shadow plus a soft long shadow toward the bottom right, matching the room's key light from the upper left.

- **Music**
  - Turntable on the left, viewed slightly from above (perspective `rotateX(14deg)`), with its own floor shadow.
  - On the right: the title, artist, album and year, the italic note, the live spectrum, the scrubber, the transport controls, and the Apple Music and Spotify links.
  - Below: a wooden crate with records standing in it, leaning slightly. The active record lifts out.
  - Removed: the "Now spinning" status chip, the model badge, the VOL label (the slider stays, with its `aria-label`), the crate header and counter, and the fine print. The Apple Music link remains as the source credit.
- **Books**
  - The open book on the left with real pages: paper texture, page curl and gutter shadow, and stacked page edges.
  - The walnut bookcase on the right.
  - Removed: the status chip, the "Why read it" label (its paragraph stays), the folio number and the "Pull a spine" hint. The ribbon stays as a physical bookmark.
- **Movies**
  - The cinema screen on top. The curtains part once per open, not per film; switching films re-projects with a flicker.
  - Below: a fanned hand of five cinema tickets, one per film, overlapping and slightly rotated like a hand of cards. Clicking a ticket brings it to the front, straightens it and lifts it. The front ticket shows the film title (large), director · year, and "Admit One". It also has a perforated tear-off stub and paper grain, printed in two inks.
  - Removed: the category chip, the strip frame numbers and the row/seat numbers. Letterboxd and IMDb appear as small links under the hand, not on the ticket.
- **Games**
  - An upright handheld in the box's cobalt, with:
    - a screen bezel and an unlabelled red power LED;
    - a D-pad, slanted A and B buttons, and two start/select pills;
    - diagonal speaker slots.
  - Its LCD shows the box art, the title, platform · year, and the note. A brings up the design lesson.
  - Below: cartridges standing on the floor.
  - Removed: the brand wordmark, the POWER label, "FILE 0x/0y", the button hint glyphs and the help line.

## 8. What can fail, and the guard against each

| Risk | Guard |
|---|---|
| The transform on the stage wrapper breaks the measured floor-y | Scale from the contact point; measure with offset metrics, not `getBoundingClientRect`. |
| The 3D faces blur when the wrapper is scaled | Scale the wrapper, not the faces. Keep `will-change` only while moving (class `is-travelling`, removed on `transitionend`). |
| The panel overlaps the stack at 1024px | The left column is 42% of the container and the stack scale is clamped by it; verified at 1024, 1280, 1440 and 1920. |
| Two Escape handlers fight | The stack's handler already ignores Escape when `activeOverlay` is set. |
| Console arrow keys hijack the page | They are scoped to events whose target is inside the panel, or the body when nothing is focused. |
| Audio keeps playing offscreen | IntersectionObserver pause, plus unmount cleanup. |
| A breakpoint flip mid-animation leaves stale vars | Clear `--stack-x` and `--stack-s` whenever `!stage` or nothing is open. |
| A hydration mismatch from `matchMedia` | The `stage` flag starts `false` and is set in an effect. |
| Phone regression | `variant` defaults to `"sheet"`; stage CSS is namespaced `.csoStage`; check the phone after the change. |

## 9. Verification

- Desktop, at 1024×768, 1280×800, 1440×900 and 1920×1080:
  - open each box and check the stack and panel positions with no overlap or overflow;
  - switch between boxes;
  - close via the button, Escape, the same box and an outside click;
  - check focus return.
- Music plays and pauses; scrolling the section away pauses it.
- Reduced motion: the travel is instant.
- Phone, at 375×812: the bottom sheet and its markup are identical to before.
- `tsc` is clean, there are no console errors, and there is no horizontal overflow.
