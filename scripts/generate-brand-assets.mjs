// Makes the wordmark, favicon and app icons from the RXJ logo.
//
//   node scripts/generate-brand-assets.mjs
//
// The source, public/logos/RXJ.png, is never changed: the files below are
// crops and smaller copies of it. The wordmark gets a transparent background;
// the icons keep the dark one, because the white letters would disappear on a
// light browser tab. Run this again when the logo changes.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "public/logos/RXJ.png");

// Where the letters are in the 1254 x 1254 source (measured: x 235 to 1019,
// y 431 to 753), with 64px of margin on every side
const WORDMARK = { left: 171, top: 367, width: 912, height: 450 };
// A square around the letters, for the icons
const SQUARE = { left: 187, top: 152, width: 880, height: 880 };

// The background is a near-black blue, no channel above about 50. The darkest
// shadow inside the letters is about 76
const BACKGROUND = [1, 1, 22];
const LETTER_MIN = 64;
// How far, in pixels, the soft edge of a letter reaches
const EDGE = 2;

// The source with its background removed. A pixel well inside a letter stays
// as it is. A pixel on an edge is a mix of letter and background: it takes the
// colour of the nearest inside pixel, and the share of that colour as its
// alpha, so no dark fringe is left on a light surface.
const removeBackground = async () => {
  const { data, info } = await sharp(source)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const out = Buffer.alloc(width * height * 4);

  const isLetter = (x, y) => {
    if (x < 0 || y < 0 || x >= width || y >= height) return false;
    const i = (y * width + x) * 3;
    return Math.max(data[i], data[i + 1], data[i + 2]) >= LETTER_MIN;
  };

  const inside = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let all = true;
      for (let dy = -EDGE; all && dy <= EDGE; dy++) {
        for (let dx = -EDGE; all && dx <= EDGE; dx++) {
          all = isLetter(x + dx, y + dy);
        }
      }
      inside[y * width + x] = all ? 1 : 0;
    }
  }

  const reach = EDGE * 2 + 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const pixel = y * width + x;
      let nearest = inside[pixel] ? pixel : -1;
      let best = Number.POSITIVE_INFINITY;
      for (let dy = -reach; !inside[pixel] && dy <= reach; dy++) {
        for (let dx = -reach; dx <= reach; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const distance = dx * dx + dy * dy;
          if (distance < best && inside[ny * width + nx]) {
            best = distance;
            nearest = ny * width + nx;
          }
        }
      }
      if (nearest < 0) continue;

      let alpha = 1;
      if (nearest !== pixel) {
        let dot = 0;
        let length = 0;
        for (let c = 0; c < 3; c++) {
          const full = data[nearest * 3 + c] - BACKGROUND[c];
          dot += (data[pixel * 3 + c] - BACKGROUND[c]) * full;
          length += full * full;
        }
        alpha = Math.min(1, Math.max(0, dot / length));
        // What is left of the background's own glow
        if (alpha < 0.08) alpha = 0;
      }
      for (let c = 0; c < 3; c++) out[pixel * 4 + c] = data[nearest * 3 + c];
      out[pixel * 4 + 3] = Math.round(alpha * 255);
    }
  }

  return sharp(out, { raw: { width, height, channels: 4 } }).png().toBuffer();
};

const png = (region, size, input = source) =>
  sharp(input)
    .extract(region)
    .resize(size)
    .png({ compressionLevel: 9, palette: false })
    .toBuffer();

// An .ico file that holds PNG images, which every current browser reads
const toIco = (images) => {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size === 256 ? 0 : size, 0);
    entry.writeUInt8(size === 256 ? 0 : size, 1);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    return entry;
  });

  return Buffer.concat([
    header,
    ...entries,
    ...images.map((image) => image.data),
  ]);
};

await mkdir(path.join(root, "public/brand"), { recursive: true });

const files = {
  "public/brand/rxj-wordmark.png": await png(
    WORDMARK,
    { width: 684 },
    await removeBackground(),
  ),
  "src/app/icon.png": await png(SQUARE, { width: 256, height: 256 }),
  "src/app/apple-icon.png": await png(SQUARE, { width: 180, height: 180 }),
  "src/app/favicon.ico": toIco(
    await Promise.all(
      [16, 32, 48].map(async (size) => ({
        size,
        data: await png(SQUARE, { width: size, height: size }),
      })),
    ),
  ),
};

for (const [file, data] of Object.entries(files)) {
  await writeFile(path.join(root, file), data);
  console.log(`${file}  ${(data.length / 1024).toFixed(1)} KB`);
}
