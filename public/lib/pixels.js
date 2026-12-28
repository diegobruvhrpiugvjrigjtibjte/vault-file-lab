// Messages hidden in the lowest bits of the pixels. Takes the colours of a picture, 4 bytes for each pixel.
import { detectId } from './detect.js';

export const ORDERS = [['RGB', [0, 1, 2]], ['BGR', [2, 1, 0]], ['RGBA', [0, 1, 2, 3]], ['R', [0]], ['G', [1]], ['B', [2]], ['A', [3]]];
/** Joins one bit from each colour. `bit` 0 is the lowest; `down` reads by columns; `little` puts the first bit at the bottom of the byte. */
export function readBits({ data, width, height }, { order = 'RGB', bit = 0, down = false, little = false } = {}, max = 65536) {
  const ch = ORDERS.find((o) => o[0] === order)[1], n = width * height, out = new Uint8Array(Math.min(max, Math.floor(n * ch.length / 8))); let k = 0, v = 0, b = 0;
  for (let i = 0; i < n && k < out.length; i++) { const p = (down ? (i % height) * width + Math.floor(i / height) : i) * 4; for (const c of ch) { const x = data[p + c] >> bit & 1; v = little ? v | x << b : v << 1 | x; if (++b === 8) { out[k++] = v; v = b = 0; if (k === out.length) break; } } }
  return out;
}
/** Readable text near the beginning. Chance almost never makes 20 readable characters in a row. */
function text(u) {
  const look = (o) => { let e = o; while (e < u.length) { const c = u[e]; if (c === 9 || c === 10 || c === 13 || (c >= 32 && c < 127)) e++; else if (c >= 0xc2 && c < 0xe0 && u[e + 1] >> 6 === 2) e += 2; else if (c >= 0xe0 && c < 0xf0 && u[e + 1] >> 6 === 2 && u[e + 2] >> 6 === 2) e += 3; else if (c >= 0xf0 && c < 0xf5 && u[e + 1] >> 6 === 2 && u[e + 2] >> 6 === 2 && u[e + 3] >> 6 === 2) e += 4; else break; } return e; };
  for (let o = 0; o < Math.min(u.length, 4096);) { const e = look(o), s = u.subarray(o, e); if (s.length >= 20) { const t = new TextDecoder().decode(s), kinds = new Set(t).size, words = (t.match(/[\p{L}\p{N} ]/gu) || []).length / t.length; if (kinds > 5 && words > .55) return { at: o, length: s.length, text: t }; } o = Math.max(e, o + 1); }
  return null;
}
/** Tries the usual ways of hiding something. Returns what looks like a text or a known file. */
export function findHidden(img) {
  const out = [], seen = new Set(); let opaque = true; for (let i = 3; i < img.data.length; i += 4) if (img.data[i] !== 255) { opaque = false; break; }
  for (const bit of [0, 1]) for (const [order] of ORDERS) { if (opaque && order.includes('A')) continue; for (const down of [false, true]) for (const little of [false, true]) {
    const o = { order, bit, down, little }, u = readBits(img, o, 65536), t = text(u); let r = null; if (t) r = { ...o, kind: 'text', ...t }; else for (const at of [0, 4]) { const id = detectId(u.subarray(at)); if (['png', 'jpeg', 'gif', 'pdf', 'docx', 'xlsx', 'zip', '7z', 'rar', 'pe', 'elf', 'ole', 'vault', 'sqlite', 'wav', 'pem', 'pgp'].includes(id) && !(id === 'pe')) { r = { ...o, kind: 'file', id, at }; break; } }
    if (r) { const k = r.text || r.id; if (!seen.has(k)) { seen.add(k); out.push(r); } } } }
  return out;
}
/** One bit of one colour as a black and white picture. Real pictures look like noise at bit 0; a flat band at the top is suspicious. */
export function plane({ data, width, height }, channel, bit) { const r = new Uint8ClampedArray(width * height * 4); for (let i = 0; i < r.length; i += 4) { const v = data[i + channel] >> bit & 1 ? 255 : 0; r[i] = r[i + 1] = r[i + 2] = v; r[i + 3] = 255; } return r; }
