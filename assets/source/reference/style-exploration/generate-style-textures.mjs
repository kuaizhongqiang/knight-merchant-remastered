#!/usr/bin/env node
/**
 * Issue #203 / M8-02-0-B: deterministic original style textures for the Blender
 * style exploration (no third-party images, no generative AI).
 *
 * Usage: node assets/source/reference/style-exploration/generate-style-textures.mjs
 * Output: assets/source/reference/style-exploration/textures/*.png (Git LFS).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

const OUT = resolve(import.meta.dirname, 'textures');
const SIZE = 256;

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, payload) {
  const name = Buffer.from(type, 'ascii');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(payload.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([name, payload])), 0);
  return Buffer.concat([length, name, payload, crc]);
}

function writePng(path, width, height, pixelAt) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y += 1) {
    const row = y * (1 + width * 4);
    raw[row] = 0;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = pixelAt(x, y);
      const off = row + 1 + x * 4;
      raw[off] = clamp255(r);
      raw[off + 1] = clamp255(g);
      raw[off + 2] = clamp255(b);
      raw[off + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  writeFileSync(path, png);
}

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const clamp255 = (v) => Math.round(clamp(v, 0, 255));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function hash2(x, y, seed = 0) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x, y, scale, seed = 0) {
  const fx = x / scale;
  const fy = y / scale;
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const tx = smooth(fx - x0);
  const ty = smooth(fy - y0);
  const a = hash2(x0, y0, seed);
  const b = hash2(x0 + 1, y0, seed);
  const c = hash2(x0, y0 + 1, seed);
  const d = hash2(x0 + 1, y0 + 1, seed);
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}

function fbm(x, y, scale, seed = 0, octaves = 4) {
  let total = 0;
  let amp = 0.5;
  let norm = 0;
  let s = scale;
  for (let i = 0; i < octaves; i += 1) {
    total += valueNoise(x, y, s, seed + i * 17) * amp;
    norm += amp;
    amp *= 0.5;
    s *= 0.5;
  }
  return total / norm;
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function mix(a, b, t) {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
function shade(c, f) {
  return [c[0] * f, c[1] * f, c[2] * f];
}

mkdirSync(OUT, { recursive: true });

const textures = {
  paper(x, y) {
    const base = hex('#E8D5A8');
    const n = fbm(x, y, 48, 1);
    const fine = fbm(x + 40, y - 20, 6, 2);
    const stain = fbm(x * 1.2, y * 0.8, 96, 3);
    const fib = (Math.sin((x + y * 0.35) * 0.8 + fbm(x, y, 20, 4) * 6) + 1) / 2;
    let c = mix(shade(base, 0.88), shade(base, 1.06), n);
    c = mix(c, [140, 112, 74], Math.max(0, stain - 0.63) * 0.9);
    c = mix(c, [255, 246, 226], Math.max(0, fine - 0.6) * 0.35);
    return shade(c, 0.95 + fib * 0.08);
  },
  wood(x, y) {
    const base = hex('#654528');
    const dark = hex('#332315');
    const light = hex('#987146');
    const plank = Math.floor(x / 64);
    const gap = (x % 64 < 3 || x % 64 > 61) ? 1 : 0;
    const grain =
      (Math.sin((y + Math.sin(x * 0.09 + plank * 1.3) * 9 + fbm(x, y, 26, 5) * 18) * 0.23) + 1) / 2;
    const streak = fbm(x * 0.35, y * 2.2, 36, 6 + plank);
    const knot = valueNoise(x, y, 11, 8) > 0.78 ? 0.35 : 0;
    let c = mix(base, light, grain * 0.45 + streak * 0.25);
    c = mix(c, dark, knot + gap * 0.7 + Math.max(0, fbm(x, y, 12, 9) - 0.62) * 0.5);
    return c;
  },
  plaster(x, y) {
    const base = hex('#D9CDB4');
    const n = fbm(x, y, 40, 10);
    const mott = fbm(x + 80, y + 30, 14, 11);
    const crack = Math.abs(fbm(x, y, 55, 12) - 0.5) < 0.018 && fbm(x + 20, y, 90, 13) > 0.45 ? 0.55 : 0;
    const stain = Math.max(0, fbm(x, y, 70, 14) - 0.58) * 1.1;
    let c = mix(shade(base, 0.9), shade(base, 1.04), n);
    c = mix(c, hex('#B5A486'), stain * 0.35);
    c = mix(c, hex('#7E725E'), crack + Math.max(0, mott - 0.7) * 0.35);
    return c;
  },
  roof_tiles(x, y) {
    const base = hex('#9A5B3A');
    const row = Math.floor(y / 32);
    const off = row % 2 ? 16 : 0;
    const col = Math.floor((x + off) / 32);
    const lx = (x + off) % 32;
    const ly = y % 32;
    const edge = ly < 3 || lx < 2 ? 0.55 : 0;
    const roundShade = 0.78 + 0.28 * Math.sin(((lx / 32) * Math.PI));
    const tileShift = hash2(col, row, 21) * 0.25;
    const n = fbm(x, y, 28, 22) * 0.25;
    let c = shade(mix(base, hex('#C07A52'), 0.25 + tileShift), roundShade + n);
    c = mix(c, hex('#4F3328'), edge + Math.max(0, fbm(x, y, 10, 23) - 0.7) * 0.25);
    return c;
  },
  thatch(x, y) {
    const base = hex('#B89343');
    const n = fbm(x * 0.4, y * 2.4, 22, 30);
    const strand = (Math.sin(x * 0.85 + fbm(x, y, 18, 31) * 7) + 1) / 2;
    const gap = valueNoise(x, y, 6, 32) > 0.82 ? 0.35 : 0;
    let c = mix(shade(base, 0.72), hex('#E0BC6A'), 0.25 + n * 0.6 + strand * 0.15);
    c = mix(c, hex('#6F5324'), gap + Math.max(0, fbm(x, y, 35, 33) - 0.68) * 0.5);
    return c;
  },
  stone(x, y) {
    const base = hex('#8D9194');
    const row = Math.floor(y / 42);
    const off = row % 2 ? 28 : 0;
    const bx = (x + off) % 56;
    const by = y % 42;
    const mortar = bx < 3 || by < 3 ? 0.62 : 0;
    const grain = fbm(x, y, 18, 40);
    const crack = Math.abs(fbm(x + row * 13, y, 45, 41) - 0.5) < 0.014 ? 0.4 : 0;
    const moss = Math.max(0, fbm(x, y, 64, 42) - 0.66) * 1.2;
    let c = mix(shade(base, 0.82), shade(base, 1.1), grain);
    c = mix(c, hex('#4E5557'), mortar + crack);
    c = mix(c, hex('#6F7A42'), moss * 0.45);
    return c;
  },
  grass(x, y) {
    const base = hex('#6F7A42');
    const n = fbm(x, y, 72, 50);
    const blades = fbm(x * 2.2, y * 0.8, 12, 51);
    const light = fbm(x + 30, y + 10, 30, 52);
    let c = mix(shade(base, 0.78), shade(base, 1.14), n);
    c = mix(c, hex('#8B9552'), Math.max(0, light - 0.58) * 0.6);
    c = mix(c, hex('#536039'), Math.max(0, 0.58 - blades) * 0.55);
    return c;
  },
  soil(x, y) {
    const base = hex('#7A6440');
    const furrow = (Math.sin(y * 0.22 + fbm(x, y, 40, 60) * 2) + 1) / 2;
    const grain = fbm(x, y, 12, 61);
    const pebble = valueNoise(x, y, 8, 62) > 0.83 ? 0.25 : 0;
    let c = mix(shade(base, 0.8), hex('#A0845A'), 0.35 + furrow * 0.45 + grain * 0.2);
    c = mix(c, hex('#463626'), pebble + furrow * 0.12);
    return c;
  },
  water(x, y) {
    const base = hex('#5B6B73');
    const ripple = (Math.sin(x * 0.12 + Math.sin(y * 0.16) * 2 + fbm(x, y, 34, 70) * 5) + 1) / 2;
    const n = fbm(x, y, 50, 71);
    const foam = Math.max(0, fbm(x * 1.5, y * 0.5, 18, 72) - 0.72) * 1.4;
    let c = mix(shade(base, 0.72), hex('#8199A3'), n * 0.65 + ripple * 0.35);
    c = mix(c, hex('#D8E0DE'), foam * 0.55);
    return c;
  },
  metal(x, y) {
    const base = hex('#6C7278');
    const n = fbm(x, y, 30, 80);
    const scratch = Math.abs(Math.sin(y * 0.6 + x * 0.08 + fbm(x, y, 60, 81) * 4)) > 0.985 ? 1 : 0;
    let c = mix(shade(base, 0.78), shade(base, 1.18), n);
    c = mix(c, hex('#B7BEC2'), scratch * 0.35 + Math.max(0, fbm(x, y, 14, 82) - 0.68) * 0.3);
    return c;
  },
  gold(x, y) {
    const base = hex('#C9A24B');
    const n = fbm(x, y, 26, 90);
    const glint = valueNoise(x, y, 5, 91) > 0.86 ? 0.35 : 0;
    const edge = Math.max(0, 0.45 - fbm(x, y, 22, 92)) * 0.5;
    let c = mix(shade(base, 0.7), hex('#F0D27A'), n * 0.85);
    c = mix(c, hex('#FFF0B8'), glint);
    c = mix(c, hex('#7C5A22'), edge);
    return c;
  },
  cloth(x, y) {
    const base = hex('#EDE4D0');
    const weave = ((Math.sin(x * 1.45) + Math.sin(y * 1.45)) / 2 + 1) / 2;
    const n = fbm(x, y, 34, 100);
    let c = mix(shade(base, 0.8), shade(base, 1.05), n);
    c = shade(c, 0.88 + weave * 0.14);
    return c;
  },
  ink_hatch(x, y) {
    const line = Math.abs(((x + y) % 16) - 8) < 1.4 ? 0 : 1;
    const cross = Math.abs(((x - y + 256) % 16) - 8) < 1.2 ? 0 : 1;
    const n = fbm(x, y, 20, 110);
    const v = 0.55 + n * 0.35;
    return [v * line * 0.7 + v * cross * 0.3, v * line * 0.7 + v * cross * 0.3, v * line * 0.7 + v * cross * 0.3];
  },
};

for (const [name, fn] of Object.entries(textures)) {
  writePng(resolve(OUT, `${name}.png`), SIZE, SIZE, (x, y) => fn(x, y));
}
console.log(`generated ${Object.keys(textures).length} original style textures in ${OUT}`);
