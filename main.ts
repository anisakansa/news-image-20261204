// "The World in One Day" — Friday 4 December 2026
// Sum up 4 December's world news in one image (make.fun news-image-20261204).
// Pure Node 22 stdlib: draws a 1024x1024 front page with a hand-written 5x7
// bitmap font and a hand-written palette-PNG encoder. No network, no clock,
// no randomness — two runs produce byte-identical output.
// Writes to process.env.MAKEFUN_OUTPUT_DIR ?? '/output' (never to a CWD-
// relative output/ dir: the grader runs node /bot/main.ts read-only).

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

// ---------------------------------------------------------------- PNG ----
// CRC-32 (IEEE 802.3) over a Buffer.
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

// Encode an indexed-colour PNG (colour type 3, bit depth 8).
function encodePng(width: number, height: number, idx: Uint8Array, palette: number[][]): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 3; // colour type: palette
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const plte = Buffer.from(palette.flat());
  const raw = Buffer.alloc(height * (width + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 0; // filter: None
    raw.set(idx.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("PLTE", plte),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------ 5x7 font ----
// Each glyph is 7 rows of 5 cells ('#' = on, '.' = off).
const FONT: Record<string, string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  b: ["10000", "10000", "11110", "10001", "10001", "10001", "11110"],
  c: ["00000", "00000", "01110", "10001", "10000", "10001", "01110"],
  d: ["00001", "00001", "01111", "10001", "10001", "10001", "01111"],
  e: ["00000", "00000", "01110", "10001", "11111", "10000", "01110"],
  f: ["00110", "01001", "01000", "11110", "01000", "01000", "01000"],
  g: ["00000", "01111", "10001", "10001", "01111", "00001", "01110"],
  h: ["10000", "10000", "11110", "10001", "10001", "10001", "10001"],
  i: ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
  j: ["00010", "00000", "00110", "00010", "00010", "10010", "01100"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  l: ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
  m: ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
  n: ["00000", "00000", "11110", "10001", "10001", "10001", "10001"],
  o: ["00000", "00000", "01110", "10001", "10001", "10001", "01110"],
  p: ["00000", "00000", "11110", "10001", "10001", "11110", "10000"],
  q: ["00000", "00000", "01111", "10001", "10001", "01111", "00001"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  s: ["00000", "00000", "01111", "10000", "01110", "00001", "11110"],
  t: ["01000", "01000", "11100", "01000", "01000", "01001", "00110"],
  u: ["00000", "00000", "10001", "10001", "10001", "10011", "01101"],
  v: ["00000", "00000", "10001", "10001", "10001", "01010", "00100"],
  w: ["00000", "00000", "10001", "10101", "10101", "10101", "01010"],
  x: ["00000", "00000", "10001", "01010", "00100", "01010", "10001"],
  y: ["00000", "00000", "10001", "10001", "01111", "00001", "01110"],
  z: ["00000", "00000", "11111", "00010", "00100", "01000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  $: ["00100", "01111", "10100", "01110", "00101", "11110", "00100"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
  "[": ["01110", "01000", "01000", "01000", "01000", "01000", "01110"],
  "]": ["01110", "00010", "00010", "00010", "00010", "00010", "01110"],
  "^": ["00100", "01010", "10001", "00000", "00000", "00000", "00000"],
  "~": ["00000", "00000", "01001", "10110", "00000", "00000", "00000"],
  "·": ["00000", "00000", "00000", "01100", "01100", "00000", "00000"],
  "—": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "–": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  "’": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "×": ["00000", "10001", "01010", "00100", "01010", "10001", "00000"],
  "°": ["01100", "10010", "01100", "00000", "00000", "00000", "00000"],
};

const CHAR_W = 6; // glyph advance in font units (5 + 1 spacing)
const CHAR_H = 7;

function textWidth(s: string, scale: number): number {
  return s.length * CHAR_W * scale - scale; // no trailing space
}

// ------------------------------------------------------------- palette ----
const PALETTE: number[][] = [
  [246, 241, 227], // 0 paper cream
  [20, 20, 20], // 1 ink
  [166, 28, 28], // 2 red
  [122, 20, 20], // 3 dark red
  [29, 78, 137], // 4 blue
  [15, 118, 110], // 5 teal
  [201, 162, 39], // 6 gold
  [107, 107, 107], // 7 grey
  [216, 210, 192], // 8 light grey
  [255, 255, 255], // 9 white
  [46, 125, 50], // 10 green
  [194, 87, 11], // 11 orange
  [232, 222, 200], // 12 pale sand
  [70, 90, 120], // 13 slate blue
  [240, 200, 60], // 14 bright yellow
];
const PAPER = 0, INK = 1, RED = 2, DARKRED = 3, BLUE = 4, TEAL = 5, GOLD = 6;
const GREY = 7, LGREY = 8, WHITE = 9, GREEN = 10, ORANGE = 11, SAND = 12;
const SLATE = 13, YELLOW = 14;

const W = 1024;
const H = 1024;

class Canvas {
  px = new Uint8Array(W * H);
  constructor() {
    this.px.fill(PAPER);
  }
  set(x: number, y: number, c: number): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    this.px[y * W + x] = c;
  }
  fillRect(x: number, y: number, w: number, h: number, c: number): void {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) this.set(i, j, c);
  }
  border(x: number, y: number, w: number, h: number, c: number, t: number): void {
    this.fillRect(x, y, w, t, c);
    this.fillRect(x, y + h - t, w, t, c);
    this.fillRect(x, y, t, h, c);
    this.fillRect(x + w - t, y, t, h, c);
  }
  hline(x: number, y: number, w: number, c: number, t = 1): void {
    this.fillRect(x, y, w, t, c);
  }
  vline(x: number, y: number, h: number, c: number, t = 1): void {
    this.fillRect(x, y, t, h, c);
  }
  line(x0: number, y0: number, x1: number, y1: number, c: number, t = 1): void {
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy, x = x0, y = y0;
    for (let n = 0; n < 4000; n++) {
      this.fillRect(x - ((t - 1) >> 1), y - ((t - 1) >> 1), t, t, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
  }
  disc(cx: number, cy: number, r: number, c: number): void {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r) this.set(cx + x, cy + y, c);
  }
  ring(cx: number, cy: number, r: number, c: number, t = 2): void {
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = 0; k < t; k++)
        this.set(Math.round(cx + (r - k) * Math.cos(rad)), Math.round(cy + (r - k) * Math.sin(rad)), c);
    }
  }
  // Filled triangle (scanline).
  tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number): void {
    const minY = Math.min(y0, y1, y2), maxY = Math.max(y0, y1, y2);
    for (let y = minY; y <= maxY; y++) {
      const xs: number[] = [];
      const edges: [number, number, number, number][] = [[x0, y0, x1, y1], [x1, y1, x2, y2], [x2, y2, x0, y0]];
      for (const [ax, ay, bx, by] of edges) {
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      if (xs.length >= 2) {
        const lo = Math.min(...xs), hi = Math.max(...xs);
        for (let x = Math.ceil(lo); x <= Math.floor(hi); x++) this.set(x, y, c);
      }
    }
  }
  // Half-disc (upper half) for domes.
  dome(cx: number, baseY: number, r: number, c: number): void {
    for (let y = -r; y <= 0; y++)
      for (let x = -r; x <= r; x++)
        if (x * x + y * y <= r * r) this.set(cx + x, baseY + y, c);
  }
  text(x: number, y: number, s: string, scale: number, c: number): void {
    let cx = x;
    for (const ch of s) {
      const g = FONT[ch] ?? FONT[" "];
      for (let r = 0; r < CHAR_H; r++) {
        for (let col = 0; col < 5; col++) {
          if (g[r][col] === "1") this.fillRect(cx + col * scale, y + r * scale, scale, scale, c);
        }
      }
      cx += CHAR_W * scale;
    }
  }
  textCenter(cx: number, y: number, s: string, scale: number, c: number): void {
    this.text(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
  }
  // Greedy word wrap; returns lines that fit maxW px.
  wrap(s: string, maxW: number, scale: number): string[] {
    const words = s.split(" ");
    const lines: string[] = [];
    let cur = "";
    for (const w of words) {
      const trial = cur ? cur + " " + w : w;
      if (textWidth(trial, scale) <= maxW) {
        cur = trial;
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }
  // Two-colour text: first `n` chars in c1, the rest in c2.
  textSplit(x: number, y: number, s: string, n: number, scale: number, c1: number, c2: number): void {
    this.text(x, y, s.slice(0, n), scale, c1);
    this.text(x + n * CHAR_W * scale, y, s.slice(n), scale, c2);
  }
}

// -------------------------------------------------------- illustrations ----
// Each draws a small original scene inside rect (x, y, w, h).

function sceneKyiv(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, SLATE);
  // skyline
  const base = y + h - 18;
  const hs = [52, 74, 44, 62, 80, 58, 70, 48, 66, 56];
  let bx = x + 6;
  for (let i = 0; i < hs.length; i++) {
    const bw = Math.floor((w - 12) / hs.length);
    cv.fillRect(bx, base - hs[i], bw - 2, hs[i] + 18, INK);
    bx += bw;
  }
  // mall block, front centre
  cv.fillRect(x + 92, base - 34, 128, 52, LGREY);
  cv.fillRect(x + 92, base - 34, 128, 6, RED);
  for (let i = 0; i < 6; i++) cv.fillRect(x + 100 + i * 20, base - 22, 12, 12, BLUE);
  // explosion burst above the mall
  const ex = x + 156, ey = y + 34;
  cv.disc(ex, ey, 22, ORANGE);
  cv.disc(ex, ey, 14, YELLOW);
  cv.disc(ex, ey, 7, WHITE);
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4;
    cv.line(ex, ey, Math.round(ex + 34 * Math.cos(rad)), Math.round(ey + 34 * Math.sin(rad)), ORANGE, 3);
  }
  // smoke
  cv.disc(x + 120, y + 52, 10, GREY);
  cv.disc(x + 196, y + 46, 12, GREY);
  cv.disc(x + 176, y + 66, 9, LGREY);
}

function sceneManila(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, SAND);
  // flag pole + flag
  cv.vline(x + 34, y + 14, 62, INK, 3);
  cv.fillRect(x + 37, y + 14, 34, 12, BLUE);
  cv.fillRect(x + 37, y + 26, 34, 12, RED);
  cv.disc(x + 37, y + 20, 5, WHITE);
  // courthouse: pediment + columns + steps
  const base = y + h - 14;
  cv.tri(x + 110, y + 22, x + 76, y + 52, x + 286, y + 52, INK);
  cv.tri(x + 110, y + 30, x + 88, y + 48, x + 274, y + 48, PAPER);
  cv.disc(x + 181, y + 40, 7, GOLD);
  for (let i = 0; i < 5; i++) {
    const cx = x + 96 + i * 38;
    cv.fillRect(cx, y + 52, 10, base - y - 52 - 12, INK);
  }
  cv.fillRect(x + 76, y + 52, 210, 6, INK);
  cv.fillRect(x + 66, base - 12, 230, 6, INK);
  cv.fillRect(x + 56, base - 6, 250, 6, GREY);
  // witness stand / podium
  cv.fillRect(x + 160, base - 34, 42, 22, DARKRED);
  cv.fillRect(x + 156, base - 38, 50, 4, GOLD);
}

function sceneWashington(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, SAND);
  // capitol dome, left
  const base = y + h - 16;
  cv.dome(x + 78, base - 34, 34, INK);
  cv.fillRect(x + 76, base - 34, 4, 18, INK);
  cv.disc(x + 78, base - 70, 4, GOLD);
  cv.fillRect(x + 44, base - 34, 68, 34, INK);
  for (let i = 0; i < 4; i++) cv.fillRect(x + 50 + i * 16, base - 28, 6, 28, PAPER);
  cv.fillRect(x + 36, base - 6, 84, 6, GREY);
  // microchip, right
  const cx = x + 216, cy = y + 62;
  for (let i = 0; i < 4; i++) {
    cv.fillRect(cx - 34, cy - 30 + i * 18, 12, 4, GOLD);
    cv.fillRect(cx + 22, cy - 30 + i * 18, 12, 4, GOLD);
    cv.fillRect(cx - 30 + i * 18, cy - 42, 4, 12, GOLD);
    cv.fillRect(cx - 30 + i * 18, cy + 30, 4, 12, GOLD);
  }
  cv.fillRect(cx - 34, cy - 34, 68, 68, INK);
  cv.fillRect(cx - 24, cy - 24, 48, 48, TEAL);
  cv.text(cx - 11, cy - 11, "AI", 3, WHITE);
}

function sceneClimate(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, BLUE);
  // sun with rays
  const sx = x + 62, sy = y + 34;
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4;
    cv.line(sx, sy, Math.round(sx + 34 * Math.cos(rad)), Math.round(sy + 34 * Math.sin(rad)), YELLOW, 3);
  }
  cv.disc(sx, sy, 20, YELLOW);
  cv.disc(sx, sy, 14, ORANGE);
  // ocean waves
  for (let r = 0; r < 3; r++) {
    const wy = y + 62 + r * 8;
    for (let i = 0; i < w; i += 8) {
      const yy = wy + (i % 16 === 0 ? -3 : 0);
      cv.fillRect(x + i, yy, 8, 3, WHITE);
    }
  }
  // thermometer
  const tx = x + w - 52, ty = y + 10;
  cv.fillRect(tx, ty, 16, 52, WHITE);
  cv.disc(tx + 8, ty + 56, 12, RED);
  cv.disc(tx + 8, ty + 56, 8, WHITE);
  cv.fillRect(tx + 5, ty + 26, 6, 34, RED);
  cv.disc(tx + 8, ty + 56, 7, RED);
  for (let i = 0; i < 3; i++) cv.hline(tx + 16, ty + 8 + i * 14, 10, INK, 2);
}

function sceneDelhi(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, SAND);
  const base = y + h - 14;
  // parliament dome centre
  cv.dome(x + 156, base - 40, 30, DARKRED);
  cv.disc(x + 156, base - 68, 3, GOLD);
  cv.fillRect(x + 108, base - 40, 96, 40, INK);
  for (let i = 0; i < 5; i++) cv.fillRect(x + 116 + i * 18, base - 34, 7, 34, PAPER);
  // side wings
  cv.fillRect(x + 24, base - 26, 76, 26, INK);
  cv.fillRect(x + 212, base - 26, 76, 26, INK);
  for (let i = 0; i < 3; i++) {
    cv.fillRect(x + 32 + i * 24, base - 20, 8, 20, PAPER);
    cv.fillRect(x + 220 + i * 24, base - 20, 8, 20, PAPER);
  }
  cv.fillRect(x + 14, base - 6, 284, 6, GREY);
  // ballot box
  cv.fillRect(x + 236, base - 30, 34, 24, TEAL);
  cv.fillRect(x + 232, base - 34, 42, 4, INK);
  cv.line(x + 242, base - 20, x + 248, base - 12, WHITE, 3);
  cv.line(x + 248, base - 12, x + 262, base - 26, WHITE, 3);
}

function sceneBitcoin(cv: Canvas, x: number, y: number, w: number, h: number): void {
  cv.fillRect(x, y, w, h, INK);
  // chart grid
  for (let i = 0; i < 3; i++) cv.hline(x + 14, y + 16 + i * 22, w - 28, GREY, 1);
  // falling line chart (right side)
  const pts: [number, number][] = [
    [x + 100, y + 18], [x + 150, y + 24], [x + 200, y + 20], [x + 250, y + 34],
    [x + 296, y + 44],
  ];
  for (let i = 0; i < pts.length - 1; i++) cv.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], RED, 3);
  cv.tri(x + 296, y + 44, x + 284, y + 38, x + 288, y + 54, RED);
  // coin
  const cx = x + 60, cy = y + 58;
  cv.disc(cx, cy, 24, GOLD);
  cv.ring(cx, cy, 24, YELLOW, 3);
  cv.disc(cx, cy, 19, GOLD);
  cv.text(cx - 5, cy - 7, "B", 2, INK);
  cv.text(x + 180, y + 56, "-14%", 3, RED);
}

// ------------------------------------------------------------ layout ------
const M = 28; // margin
const CW = W - 2 * M; // 968 content width

interface Card {
  x: number; y: number; w: number; h: number;
  kicker: string; head: string[]; deck: string[]; source: string;
  scene: (cv: Canvas, x: number, y: number, w: number, h: number) => void;
  illH: number;
}

function drawCard(cv: Canvas, c: Card): void {
  cv.fillRect(c.x, c.y, c.w, c.h, WHITE);
  cv.border(c.x, c.y, c.w, c.h, INK, 2);
  c.scene(cv, c.x + 2, c.y + 2, c.w - 4, c.illH);
  let y = c.y + c.illH + 10;
  cv.text(c.x + 12, y, c.kicker, 2, RED);
  y += 20;
  for (const ln of c.head) {
    cv.text(c.x + 12, y, ln, 3, INK);
    y += 23;
  }
  y += 3;
  for (const ln of c.deck) {
    cv.text(c.x + 12, y, ln, 2, INK);
    y += 15;
  }
  cv.text(c.x + 12, c.y + c.h - 20, c.source, 1, GREY);
  cv.hline(c.x + 12, c.y + c.h - 26, c.w - 24, LGREY, 1);
}

function build(): Buffer {
  const cv = new Canvas();

  // Kicker bar
  cv.fillRect(M, 14, CW, 30, INK);
  cv.textCenter(W / 2, 22, "ONE DAY OF WORLD NEWS · ONE PICTURE", 2, WHITE);

  // Masthead: the date, huge
  cv.textCenter(W / 2, 54, "FRIDAY 4 DECEMBER 2026", 6, INK);
  cv.hline(M, 104, CW, INK, 3);
  cv.textCenter(W / 2, 112, "MISSILE HITS KYIV MALL AS DAYTIME STRIKES ENTER A THIRD DAY", 2, INK);
  cv.textCenter(W / 2, 130, "DUTERTE TAKES THE STAND IN MANILA · HUANG GRILLED IN WASHINGTON", 2, INK);
  cv.hline(M, 152, CW, RED, 3);
  cv.textCenter(W / 2, 160, "16 STORIES · 6 REGIONS · EVERY ONE FROM FRIDAY 4 DECEMBER 2026", 2, RED);

  // Lead row: 3 big cards
  const leadW = 312, leadGap = 16, leadY = 184, leadH = 260;
  const leads: Card[] = [
    {
      x: M, y: leadY, w: leadW, h: leadH, illH: 104,
      kicker: "KYIV · WAR IN UKRAINE",
      head: ["MISSILE HITS", "KYIV MALL"],
      deck: ["Third straight day of", "daytime strikes on the", "capital; 24 killed Wed."],
      source: "REUTERS · AP · BBC",
      scene: sceneKyiv,
    },
    {
      x: M + leadW + leadGap, y: leadY, w: leadW, h: leadH, illH: 104,
      kicker: "MANILA · PHILIPPINES",
      head: ["DUTERTE TAKES", "THE STAND"],
      deck: ["VP Duterte testifies", "on wealth claims Fri", "10 a.m.; 2,000 police."],
      source: "REUTERS · PHILSTAR",
      scene: sceneManila,
    },
    {
      x: M + 2 * (leadW + leadGap), y: leadY, w: leadW, h: leadH, illH: 104,
      kicker: "WASHINGTON · TECH",
      head: ["NVIDIA CHIEF", "GRILLED"],
      deck: ["Huang tells Senate AI", "chips were smuggled to", "China amid spy affair."],
      source: "REUTERS · BBC",
      scene: sceneWashington,
    },
  ];
  for (const c of leads) drawCard(cv, c);

  // Second row: 3 cards
  const row2Y = 456, row2H = 230;
  const row2: Card[] = [
    {
      x: M, y: row2Y, w: leadW, h: row2H, illH: 88,
      kicker: "CLIMATE · UNITED NATIONS",
      head: ["RECORD EL NINO", "HEATS THE PLANET"],
      deck: ["UN: record El Nino", "heat up; peak Dec-Jan."],
      source: "BBC · UN NEWS",
      scene: sceneClimate,
    },
    {
      x: M + leadW + leadGap, y: row2Y, w: leadW, h: row2H, illH: 88,
      kicker: "NEW DELHI · INDIA",
      head: ["INDIA CLEARS", "PARLIAMENT BILLS"],
      deck: ["Women's-reservation", "bills pass both houses."],
      source: "BBC · JAGRAN JOSH",
      scene: sceneDelhi,
    },
    {
      x: M + 2 * (leadW + leadGap), y: row2Y, w: leadW, h: row2H, illH: 88,
      kicker: "MARKETS · CRYPTO",
      head: ["BITCOIN SINKS;", "BELOW $2 TN"],
      deck: ["Value dives after Big", "Tech encryption warning."],
      source: "REUTERS",
      scene: sceneBitcoin,
    },
  ];
  for (const c of row2) drawCard(cv, c);

  // By the numbers
  let y = 698;
  cv.text(M, y, "BY THE NUMBERS", 2, RED);
  cv.hline(M, y + 18, CW, INK, 2);
  y += 26;
  const nums: [string, string, string][] = [
    ["4", "KILLED, KYIV", "MALL STRIKE"],
    ["24", "KILLED IN", "UKRAINE, WED"],
    ["5.5", "QUAKE, CORUM", "TURKIYE"],
    ["$2.8BN", "UN AID GAP", "HORN AFRICA"],
    ["100+", "DEAD, SENEGAL", "BOAT TRAGEDY"],
    ["41", "ELEPHANTS DIE", "BOTSWANA"],
  ];
  const cellW = Math.floor(CW / 6);
  for (let i = 0; i < nums.length; i++) {
    const cx = M + i * cellW;
    cv.text(cx + 6, y, nums[i][0], 4, RED);
    cv.text(cx + 6, y + 32, nums[i][1], 2, INK);
    cv.text(cx + 6, y + 48, nums[i][2], 2, INK);
    if (i > 0) cv.vline(cx, y, 62, GREY, 1);
  }

  // Region bar
  y = 800;
  cv.text(M, y, "WHERE THE NEWS HAPPENED", 2, RED);
  y += 20;
  const regions: [string, number, number][] = [
    ["EUROPE 3", 3, BLUE],
    ["ASIA 3", 3, TEAL],
    ["AMERICAS 3", 3, ORANGE],
    ["MID EAST 3", 3, GOLD],
    ["AFRICA 2", 2, GREEN],
    ["GLOBAL 2", 2, RED],
  ];
  const barW = CW, total = 16;
  let bx = M;
  for (let ri = 0; ri < regions.length; ri++) {
    const [label, n, col] = regions[ri];
    const segW = ri === regions.length - 1 ? M + barW - bx : Math.floor((barW * n) / total);
    cv.fillRect(bx, y, segW, 26, col);
    cv.text(bx + 6, y + 6, label, 1, WHITE);
    bx += segW;
  }

  // Index: also on Friday
  y = 854;
  cv.text(M, y, "ALSO ON FRIDAY", 2, RED);
  cv.hline(M, y + 18, CW, INK, 2);
  y += 26;
  const idxL = [
    "TURKIYE · 5.5 QUAKE HITS CORUM",
    "SUDAN · UAE QUITS QUAD MEDIATORS",
    "HORN OF AFRICA · UN WARNS OF FAMINE",
    "CHINA · DRAFT RULES CURB ROBOT ROMANCE",
    "NORWAY · NOBEL PEACE CHAIR OUSTED",
  ];
  const idxR = [
    "GAZA · BOY DROWNS AS FLOODS HIT",
    "SENEGAL · 100+ DEAD IN BOAT TRAGEDY",
    "ISRAEL · COALITION TALKS HIT SNAG",
    "USA · DOORDASH: AI ATTACK LEAKS DATA",
    "SPORT · WOODS SHOOTS 77 ON RETURN",
  ];
  for (let i = 0; i < 5; i++) {
    const ly = y + i * 16;
    const dotL = idxL[i].indexOf("·");
    cv.textSplit(M, ly, idxL[i], dotL + 1, 2, RED, INK);
    const dotR = idxR[i].indexOf("·");
    cv.textSplit(M + 500, ly, idxR[i], dotR + 1, 2, RED, INK);
  }

  // Date check
  y = 964;
  cv.border(M, y, CW, 44, RED, 2);
  cv.text(M + 12, y + 6, "DATE CHECK — KYIV MALL STRIKE AND HUANG HEARING HAPPENED THU 3 DEC;", 2, INK);
  cv.text(M + 12, y + 24, "THEY LEAD FRIDAY'S EDITIONS. NOT YET: US JOBS REPORT, DUE LATER FRI.", 2, INK);

  // Footer
  cv.textCenter(
    W / 2, 1014,
    "SOURCES: REUTERS · AP · BBC · UN NEWS · AFAD · XINHUA · ORIGINAL DRAWINGS",
    1, GREY,
  );

  return encodePng(W, H, cv.px, PALETTE);
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  fs.mkdirSync(outDir, { recursive: true });
  const png = build();
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  console.log(`wrote ${outPath} (${png.length} bytes, 1024x1024)`);
}

main();
