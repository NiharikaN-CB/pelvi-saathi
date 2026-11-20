/**
 * Generates the PWA icons (original artwork: a coral blossom on the leaf-green
 * brand colour) as PNGs with no dependencies beyond Node's zlib.
 *
 * Usage: node scripts/make-icons.mjs   → public/icons/*.png
 */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const hex = (h) => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const LEAF = hex("#8CCE68");
const CREAM = hex("#FFFDE5");
const ROSE = hex("#E26B71");
const BLUSH = hex("#F8C9C3");
const FOREST = hex("#2E7A3A");

/** Draws one icon; `scale` < 1 shrinks the artwork into the maskable safe zone. */
function render(size, { scale = 1 } = {}) {
  const px = Buffer.alloc(size * size * 4);
  const SS = 3; // supersampling for smooth edges
  const petals = Array.from({ length: 5 }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return [Math.cos(a) * 0.2 * scale, Math.sin(a) * 0.2 * scale];
  });
  const colourAt = (x, y) => {
    // x, y in [-0.5, 0.5]
    const r = Math.hypot(x, y);
    if (r < 0.05 * scale) return FOREST;
    if (r < 0.1 * scale) return ROSE;
    for (const [px_, py] of petals) {
      const d = Math.hypot(x - px_, y - py);
      if (d < 0.125 * scale) return d < 0.1 * scale ? BLUSH : ROSE;
    }
    if (r < 0.4 * scale) return CREAM;
    return LEAF;
  };
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      let acc = [0, 0, 0];
      for (let sj = 0; sj < SS; sj++) {
        for (let si = 0; si < SS; si++) {
          const x = (i + (si + 0.5) / SS) / size - 0.5;
          const y = (j + (sj + 0.5) / SS) / size - 0.5;
          const c = colourAt(x, y);
          acc = acc.map((v, k) => v + c[k]);
        }
      }
      const o = (j * size + i) * 4;
      px[o] = Math.round(acc[0] / (SS * SS));
      px[o + 1] = Math.round(acc[1] / (SS * SS));
      px[o + 2] = Math.round(acc[2] / (SS * SS));
      px[o + 3] = 255;
    }
  }
  return encodePng(size, size, px);
}

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const out = resolve(import.meta.dirname, "../public/icons");
mkdirSync(out, { recursive: true });
const files = {
  "icon-192.png": render(192),
  "icon-512.png": render(512),
  "maskable-512.png": render(512, { scale: 0.78 }),
  "apple-touch-icon.png": render(180),
};
for (const [name, png] of Object.entries(files)) {
  writeFileSync(resolve(out, name), png);
  console.log(`public/icons/${name}: ${png.length} bytes`);
}
