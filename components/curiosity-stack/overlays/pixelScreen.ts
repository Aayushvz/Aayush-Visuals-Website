/*
  The handheld's screen: a small grid of pixels, four shades of green,
  and a bitmap face drawn for it. Nothing on it is web text.
*/

export const LCD_W = 112;
export const LCD_H = 101;
const PX = 7; // device pixels per LCD pixel before the browser scales it

/* five wide, seven tall, one row per hex pair; "w" when narrower */
const FONT: Record<string, string> = {
  A: "0E11111F111111", B: "1E11111E11111E", C: "0E11101010110E", D: "1E11111111111E", E: "1F10101E10101F",
  F: "1F10101E101010", G: "0E11101711110F", H: "1111111F111111", I: "3:07020202020207", J: "0702020202120C",
  K: "11121418141211", L: "4:0808080808080F", M: "111B1515111111", N: "11191513111111", O: "0E11111111110E",
  P: "1E11111E101010", Q: "0E11111115120D", R: "1E11111E141211", S: "0F10100E01011E", T: "1F040404040404",
  U: "1111111111110E", V: "11111111110A04", W: "11111115151B11", X: "11110A040A1111", Y: "11110A04040404",
  Z: "1F01020408101F",
  "0": "0E11131519110E", "1": "3:02060202020207", "2": "0E11010204081F", "3": "1F02040201110E", "4": "02060A121F0202",
  "5": "1F101E0101110E", "6": "0608101E11110E", "7": "1F010204080808", "8": "0E11110E11110E", "9": "0E11110F01020C",
  ".": "1:00000000000001", ",": "2:00000000000102", "'": "1:01010000000000", ":": "1:00000100000100", ";": "2:00000100000102",
  "-": "3:00000007000000", "/": "01010204081010", "!": "1:01010101010001", "?": "0E110102040004", " ": "3:00000000000000",
};

const glyph = (ch: string) => {
  const g = FONT[ch] ?? FONT["?"];
  const [w, rows] = g.includes(":") && g.length > 2 ? [Number(g[0]), g.slice(2)] : [5, g];
  return { w, rows };
};
export const widthOf = (t: string) => [...t].reduce((a, c) => a + glyph(c).w + 1, -1);

export function wrap(text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.toUpperCase().replace(/[’‘]/g, "'").replace(/[—–]/g, "-").split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (widthOf(next) > max && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

const INK = "#1f2c12";
const LINE = 10;

export class PixelScreen {
  private g: CanvasRenderingContext2D;
  constructor(private c: HTMLCanvasElement) {
    c.width = LCD_W * PX;
    c.height = LCD_H * PX;
    this.g = c.getContext("2d")!;
  }
  clear() {
    this.g.clearRect(0, 0, this.c.width, this.c.height);
    /* pixels that are off are still just visible, as on the real thing */
    this.g.fillStyle = "rgba(31,44,18,.045)";
    for (let y = 0; y < LCD_H; y++) for (let x = 0; x < LCD_W; x++) this.g.fillRect(x * PX, y * PX, PX - 1, PX - 1);
  }
  rect(x: number, y: number, w: number, h: number) {
    const g = this.g;
    g.fillStyle = INK;
    for (let j = Math.max(0, y); j < Math.min(LCD_H, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(LCD_W, x + w); i++) g.fillRect(i * PX, j * PX, PX - 0.6, PX - 0.6);
  }
  text(t: string, x: number, y: number, on = true) {
    const g = this.g;
    for (const ch of t) {
      const { w, rows } = glyph(ch);
      for (let j = 0; j < 7; j++) {
        const bits = parseInt(rows.slice(j * 2, j * 2 + 2), 16);
        for (let i = 0; i < w; i++) {
          if (!((bits >> (w - 1 - i)) & 1)) continue;
          const px = (x + i) * PX;
          const py = (y + j) * PX;
          if (py < 0 || py >= this.c.height) continue;
          if (on) {
            g.fillStyle = INK;
            g.fillRect(px, py, PX - 0.6, PX - 0.6);
          } else {
            g.fillStyle = "#a9b665";
            g.fillRect(px, py, PX, PX);
          }
        }
      }
      x += w + 1;
    }
  }
}

export interface Row {
  y: number;
  h: number;
  lines: string[];
}

/** the list, spaced to fill the screen evenly */
export function menuRows(titles: string[]): Row[] {
  const sets = titles.map((t) => wrap(t, LCD_W - 18));
  const used = sets.reduce((a, l) => a + l.length * LINE - 1, 0);
  const gap = Math.max(1, Math.min(9, Math.floor((LCD_H - 4 - used) / sets.length)));
  let y = Math.floor((LCD_H - used - gap * (sets.length - 1)) / 2);
  return sets.map((lines) => {
    const h = lines.length * LINE - 1;
    const r = { y, h, lines };
    y += h + gap;
    return r;
  });
}

export function drawMenu(s: PixelScreen, rows: Row[], cursor: number) {
  s.clear();
  rows.forEach((r, n) => {
    const on = n === cursor;
    if (on) s.rect(2, r.y - 2, LCD_W - 4, r.h + 2);
    r.lines.forEach((l, k) => s.text(l, 12, r.y + k * LINE, !on));
    if (on) {
      const y = r.y;
      ["1000", "1100", "1110", "1111", "1110", "1100", "1000"].forEach((b, j) =>
        [...b].forEach((q, i) => q === "1" && s.text(".", 5 + i, y + j - 6, false))
      );
    }
  });
}

export function pageLines(title: string, sub: string, body: string) {
  return { head: wrap(title, LCD_W - 12), sub: sub.toUpperCase(), body: wrap(body, LCD_W - 10) };
}

/** returns how many body lines are still hidden below */
export function drawPage(s: PixelScreen, p: ReturnType<typeof pageLines>, scroll: number) {
  s.clear();
  const top = p.head.length * LINE + 3;
  const start = top + 6;
  const fit = Math.floor((LCD_H - start) / LINE);
  const max = Math.max(0, p.body.length - fit);
  const at = Math.min(scroll, max);
  p.body.slice(at, at + fit).forEach((l, k) => s.text(l, 5, start + k * LINE));
  s.rect(0, 0, LCD_W, top);
  p.head.forEach((l, k) => s.text(l, 5, 2 + k * LINE, false));
  return max;
}
