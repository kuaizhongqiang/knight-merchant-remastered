#!/usr/bin/env node
/** Deterministic procedural placeholder PNG generator (M2-04, status: planned / stage: placeholder). */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

const ROOT = resolve(import.meta.dirname, '../../..');
const OUT_DIR = resolve(ROOT, 'assets/runtime/placeholder');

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
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = pixelAt(x, y);
      const offset = rowStart + 1 + x * 4;
      raw[offset] = r;
      raw[offset + 1] = g;
      raw[offset + 2] = b;
      raw[offset + 3] = a;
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

const SIZE = 64;
const GROUND_WIDTH = 64;
const GROUND_HEIGHT = 32;

function groundPixel(x, y) {
  const dx = Math.abs(x - (GROUND_WIDTH - 1) / 2) / (GROUND_WIDTH / 2);
  const dy = Math.abs(y - (GROUND_HEIGHT - 1) / 2) / (GROUND_HEIGHT / 2);
  if (dx + dy > 1) return [0, 0, 0, 0];
  const border = dx + dy > 0.92;
  return border ? [232, 213, 168, 255] : [104, 136, 84, 255];
}

function buildingPixel(x, y) {
  const inBody = x >= 16 && x <= 47 && y >= 28 && y <= 56;
  const inRoof = y >= 10 && y <= 28 && Math.abs(x - 31.5) <= (y - 10) * 1.1;
  if (inRoof) return [178, 96, 68, 255];
  if (inBody) return x >= 29 && x <= 35 && y >= 40 ? [72, 54, 40, 255] : [214, 198, 166, 255];
  return [0, 0, 0, 0];
}

function fogPixel(x, y) {
  const hatch = (x + y) % 12 < 3;
  return hatch ? [28, 34, 42, 210] : [28, 34, 42, 150];
}

mkdirSync(OUT_DIR, { recursive: true });
writePng(resolve(OUT_DIR, 'ground-tile.png'), GROUND_WIDTH, GROUND_HEIGHT, groundPixel);
writePng(resolve(OUT_DIR, 'building.png'), SIZE, SIZE, buildingPixel);
writePng(resolve(OUT_DIR, 'fog.png'), SIZE, SIZE, fogPixel);
console.log('Generated 3 deterministic placeholder PNGs in assets/runtime/placeholder/');
