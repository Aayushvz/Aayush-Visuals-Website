# Experiments page: the city, rebuilt

## Why
The old map is one block repeated: same ground, flat roofs, four-frame people,
unreadable nights, three starter-level games, unsteady music, and a long list
of input and layout bugs.

## The map
2880 x 2240 art pixels, nine districts round two crossing pairs of streets.
Each has its own ground, buildings, trees, light, sound and people.

| | West | Centre | East |
|---|---|---|---|
| North | Lantern Garden: Lotus Pond | Old Town: Invoice, Contract | The Yard: CAT |
| Middle | Sports Quarter: Design Premier League, Mike Tyson | Fountain Square: start | Festival Grounds: Yantra |
| South | Seaside: Pocket Golf | Neon Row: Webline, Brickfall, Skyward | Downtown: DropBy, Night Lines, Swingline, Undercity |

## Art
`scripts/city-art` sculpts everything in voxels and renders colour, surface
direction and glow. The game lights those live, so lamps, windows and neon
fall on walls and people. The same script lays out the map, paints the ground
with its shadows, and writes `world-data.json`, which the game and the tests read.

## Engine
WebGL2, kept out of React. Draw at art resolution, light it, then scale up
with sub-pixel camera movement so it glides on any screen. Things sort by
depth; a building fades when you walk behind it. Traffic keeps to lanes that
never cross and brakes for people. Without WebGL2 the page shows the plain list.

## Games
Four new, each with real depth: Swingline (rope physics), Night Lines (draw a
metro), Undercity (turn-based dungeon), Pocket Golf (nine holes). The three old
ones gain power-ups, new walls and bosses. Rules live in pure `.ts` files with tests.

## Sound
A scheduled synth band with one piece per district, crossfading as you walk.
Nine hidden tapes unlock pieces in the Game Boy. Sound choice is remembered.

## Screens
Start screen, HUD, project panel, Game Boy, arcade and map rebuilt as one
family. Keys never act while typing. Phones get a stick, a run toggle and
safe-area spacing. No invented facts, no filler numbers, no emoji.
