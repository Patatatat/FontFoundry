// Pure Node icon generator for FontFoundry (zero external dependencies).
// Generates build/icon.svg, build/icon.png (512x512), and build/icon.ico (multi-size).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const buildDir = path.resolve(process.cwd(), 'build');
fs.mkdirSync(buildDir, { recursive: true });

// 1. Crisp SVG icon (editorial dark ink tile with vermilion registration dot & geometric F)
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <rect x="0" y="0" width="512" height="512" rx="108" fill="#141413"/>
  <rect x="24" y="24" width="464" height="464" rx="88" fill="none" stroke="#2D2C29" stroke-width="4"/>
  <!-- Geometric editorial serif-inspired F -->
  <rect x="132" y="112" width="248" height="48" rx="6" fill="#F7F6F3"/>
  <rect x="132" y="112" width="56" height="288" rx="6" fill="#F7F6F3"/>
  <rect x="132" y="238" width="184" height="44" rx="6" fill="#F7F6F3"/>
  <!-- Bottom serif foot -->
  <rect x="108" y="368" width="104" height="32" rx="6" fill="#F7F6F3"/>
  <!-- Foundry vermilion registration accent -->
  <circle cx="358" cy="368" r="36" fill="#C8553D"/>
</svg>
`;
fs.writeFileSync(path.join(buildDir, 'icon.svg'), svg, 'utf8');

// 2. Pure-JS rasterizer with 2x supersampling for crisp anti-aliased edges
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function inRoundedRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = Math.max(rx + rad, Math.min(x, rx + rw - rad));
  const cy = Math.max(ry + rad, Math.min(y, ry + rh - rad));
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= rad * rad;
}

function inCircle(x, y, cx, cy, r) {
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function sampleColor(u, v) {
  // u, v in [0, 512]
  if (!inRoundedRect(u, v, 0, 0, 512, 512, 108)) {
    return [0, 0, 0, 0];
  }
  let r = 20, g = 20, b = 19, a = 255; // #141413
  // Subtle inner frame
  const outerFrame = inRoundedRect(u, v, 24, 24, 464, 464, 88);
  const innerFrame = inRoundedRect(u, v, 28, 28, 456, 456, 84);
  if (outerFrame && !innerFrame) {
    r = 45; g = 44; b = 41; // #2D2C29
  }
  // White geometric F (#F7F6F3)
  const inF =
    inRoundedRect(u, v, 132, 112, 248, 48, 6) ||
    inRoundedRect(u, v, 132, 112, 56, 288, 6) ||
    inRoundedRect(u, v, 132, 238, 184, 44, 6) ||
    inRoundedRect(u, v, 108, 368, 104, 32, 6);
  if (inF) {
    r = 247; g = 246; b = 243;
  }
  // Vermilion registration dot (#C8553D)
  if (inCircle(u, v, 358, 368, 36)) {
    r = 200; g = 85; b = 61;
  }
  return [r, g, b, a];
}

function renderPng(size) {
  const ss = size <= 64 ? 4 : 2;
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const scale = 512 / size;
  for (let y = 0; y < size; y++) {
    const rowOff = y * (size * 4 + 1);
    raw[rowOff] = 0; // filter byte: None
    for (let x = 0; x < size; x++) {
      let sr = 0, sg = 0, sb = 0, sa = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const u = (x + (sx + 0.5) / ss) * scale;
          const v = (y + (sy + 0.5) / ss) * scale;
          const [cr, cg, cb, ca] = sampleColor(u, v);
          sr += cr * (ca / 255);
          sg += cg * (ca / 255);
          sb += cb * (ca / 255);
          sa += ca;
        }
      }
      const samples = ss * ss;
      const alpha = sa / samples;
      const pOff = rowOff + 1 + x * 4;
      if (alpha > 0) {
        raw[pOff] = Math.round((sr / samples) / (alpha / 255));
        raw[pOff + 1] = Math.round((sg / samples) / (alpha / 255));
        raw[pOff + 2] = Math.round((sb / samples) / (alpha / 255));
        raw[pOff + 3] = Math.round(alpha);
      } else {
        raw[pOff] = raw[pOff + 1] = raw[pOff + 2] = raw[pOff + 3] = 0;
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', compressed), pngChunk('IEND', Buffer.alloc(0))]);
}

function buildIco(entries) {
  // ICONDIR header (6 bytes) + entries (16 bytes each) + PNG payloads
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type 1 = ICO
  header.writeUInt16LE(entries.length, 4);

  const dir = Buffer.alloc(16 * entries.length);
  let offset = 6 + dir.length;
  for (let i = 0; i < entries.length; i++) {
    const { size, data } = entries[i];
    const dOff = i * 16;
    dir[dOff] = size >= 256 ? 0 : size;
    dir[dOff + 1] = size >= 256 ? 0 : size;
    dir[dOff + 2] = 0; // palette count
    dir[dOff + 3] = 0; // reserved
    dir.writeUInt16LE(1, dOff + 4); // planes
    dir.writeUInt16LE(32, dOff + 6); // bpp
    dir.writeUInt32LE(data.length, dOff + 8);
    dir.writeUInt32LE(offset, dOff + 12);
    offset += data.length;
  }
  return Buffer.concat([header, dir, ...entries.map((e) => e.data)]);
}

const png512 = renderPng(512);
fs.writeFileSync(path.join(buildDir, 'icon.png'), png512);

const sizes = [16, 32, 48, 64, 256];
const icoEntries = sizes.map((size) => ({ size, data: renderPng(size) }));
fs.writeFileSync(path.join(buildDir, 'icon.ico'), buildIco(icoEntries));

console.log('Generated icons in build/: icon.svg, icon.png (512x512), icon.ico (16/32/48/64/256)');
