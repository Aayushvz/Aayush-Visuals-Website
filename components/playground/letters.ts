/* written by scripts/city-art/title.py, with the picture */
export const SHEET = { w: 468, h: 82 };
/** a letter, where it is in the sheet, how wide, and where it stands in the word */
export const LETTERS: [letter: string, from: number, w: number, x: number][] = [
  ["e", 0, 45, -2],
  ["x", 45, 46, 31],
  ["p", 91, 46, 65],
  ["e", 137, 45, 99],
  ["r", 182, 33, 132],
  ["i", 215, 24, 153],
  ["m", 239, 62, 165],
  ["e", 301, 45, 215],
  ["n", 346, 44, 248],
  ["t", 390, 35, 280],
  ["s", 425, 43, 303],
];
/** how wide the word is, and its first and second half when it stands in two rows */
export const WIDE = { all: 334, first: 165, second: 167 };
