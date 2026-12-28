// Entropy, strings, search, comparison and conversions. No access to the page: runs in the worker and in the tests.
import { entropy, randomEntropy, latin1, utf8, bin, concat, hex, inflate, deflate, enc } from './bytes.js';

// ------------------------------------------------------------------ entropy
export const CLASSES = ['empty', 'text', 'data', 'packed', 'random'];
/** 0 repeated bytes, 1 text, 2 code or data, 3 compressed, 4 like random (encrypted or very well compressed). */
function classOf(u, a, b) {
  const n = b - a, h = new Uint32Array(256); for (let i = a; i < b; i++) h[u[i]]++; let e = 0, txt = 0; for (let i = 0; i < 256; i++) if (h[i]) { const p = h[i] / n; e -= p * Math.log2(p); if ((i > 31 && i < 127) || i === 9 || i === 10 || i === 13) txt += h[i]; }
  const max = randomEntropy(n), gap = max - e; return [e, e < 1 ? 0 : txt > n * .92 && e < 6.6 ? 1 : gap < (n < 1024 ? .28 : 90 / n + .012) ? 4 : gap < (n < 1024 ? .7 : .55) ? 3 : 2];
}
export function profile(u, want = 1200) {
  const n = u.length, size = Math.max(256, Math.ceil(n / want / 256) * 256), k = Math.ceil(n / size), e = new Float32Array(k), c = new Uint8Array(k), hist = new Float64Array(256), pairs = new Uint32Array(65536);
  for (let i = 0; i < k; i++) { const a = i * size, b = Math.min(n, a + size); const r = classOf(u, a, b); e[i] = r[0]; c[i] = r[1]; }
  for (let i = 0; i < n; i++) hist[u[i]]++; const step = n > 67108864 ? Math.ceil(n / 67108864) : 1; for (let i = 0; i + 1 < n; i += step) pairs[u[i] << 8 | u[i + 1]]++;
  return { size, e, c, hist, pairs, total: entropyOf(hist, n), chi: chi(hist, n), mean: hist.reduce((s, v, i) => s + v * i, 0) / (n || 1), regions: regions(u, c, size) };
}
const entropyOf = (h, n) => { let e = 0; for (const v of h) if (v) e -= v / n * Math.log2(v / n); return e; };
const chi = (h, n) => { if (!n) return 0; const x = n / 256; let s = 0; for (const v of h) s += (v - x) ** 2 / x; return s; };
/** Joins the blocks of the same kind, then measures every long stretch again as a whole. */
function regions(u, c, size) {
  const s = c.slice(); for (let i = 1; i + 1 < s.length; i++) if (s[i - 1] === s[i + 1] && s[i] !== s[i - 1] && c.length > 24) s[i] = s[i - 1];
  // compressed data alternates between 3 and 4: keep one name for the stretch
  const g = (v) => (v >= 3 ? 3 : v); let out = [];
  for (let i = 0; i < s.length; i++) { const l = out.at(-1); if (l && l.g === g(s[i])) { l.b = Math.min(u.length, (i + 1) * size); l.n++; l.r += s[i] === 4; } else out.push({ g: g(s[i]), a: i * size, b: Math.min(u.length, (i + 1) * size), n: 1, r: s[i] === 4 ? 1 : 0 }); }
  while (out.length > 24 || (out.length > 1 && c.length > 60 && out.some((q) => q.n < 3 && q.g !== 0))) { const m = out.reduce((k, r, i) => (r.b - r.a < out[k].b - out[k].a ? i : k), 0), p = out[m - 1] || out[m + 1], q = out[m]; p.a = Math.min(p.a, q.a); p.b = Math.max(p.b, q.b); p.n += q.n; p.r += q.r; out.splice(m, 1); out = out.reduce((r, z) => { const l = r.at(-1); if (l && l.g === z.g) { l.b = z.b; l.n += z.n; l.r += z.r; } else r.push(z); return r; }, []); }
  return out.map((r) => { const h = new Float64Array(256), n = r.b - r.a; for (let i = r.a; i < r.b; i++) h[u[i]]++; const e = entropyOf(h, n), x = chi(h, n); let k = r.g; if (k === 3 && n >= 4096 && x > 180 && x < 340) k = 4; else if (k === 3 && n < 4096 && r.r / r.n > .8) k = 3; return { offset: r.a, length: n, kind: CLASSES[k], entropy: e, chi: x }; });
}
/** A thumbnail of the file: up to 256 x 256 cells, average value and kind of byte of each cell. */
export function map(u, side = 256) { const cells = side * side, n = u.length, per = Math.max(1, n / cells), k = Math.min(cells, Math.ceil(n / per)), v = new Uint8Array(k); for (let i = 0; i < k; i++) { const a = Math.floor(i * per), b = Math.max(a + 1, Math.min(n, Math.floor((i + 1) * per))), st = Math.max(1, Math.floor((b - a) / 32)); let s = 0, c = 0; for (let j = a; j < b; j += st) { s += u[j]; c++; } v[i] = s / c; } return { v, side, per }; }

// ------------------------------------------------------------------ strings
const KINDS = [
  ['url', /\b(?:https?|ftp|wss?|file):\/\/[^\s"'<>\\^`{|}]{4,}/i], ['email', /\b[\w.+-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{2,63}){1,4}\b/i], ['ip', /(?<![\d.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?![\d.])/],
  ['key', /-----BEGIN |\b(?:AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|AIza[\w-]{35}|xox[abprs]-[\w-]{10,}|eyJ[\w-]{10,}\.eyJ[\w-]{10,})|\b(?:password|passwd|pwd|secret|api[_-]?key|token)\s*[=:]\s*["']?[^\s"']{4,}/i],
  ['path', /(?:^|[\s"'(=])(?:[A-Za-z]:\\[^\s"<>|*?]{2,}|\\\\[\w.-]+\\[^\s"<>|*?]+|\/(?:usr|home|etc|var|opt|tmp|Users|System|Library|bin|sbin|dev|proc)\/[^\s"'<>]+)/], ['registry', /\b(?:HKEY_[A-Z_]+|HKLM|HKCU)\\|\bSoftware\\Microsoft\\/i], ['hash', /\b(?:[a-f0-9]{128}|[a-f0-9]{96}|[a-f0-9]{64}|[a-f0-9]{40}|[a-f0-9]{32})\b/i],
  ['command', /\b(?:powershell|cmd\.exe|wscript|cscript|mshta|rundll32|regsvr32|certutil|bitsadmin|schtasks|curl |wget |chmod |bash -c)\b/i], ['base64', /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)[A-Za-z0-9+/]{40,}={0,2}$/],
];
export const STRING_KINDS = KINDS.map((k) => k[0]);
export function strings(u, { min = 5, max = 150000 } = {}) {
  const out = []; let cut = false; const put = (o, l, e, s) => { if (out.length >= max) { cut = true; return; } const t = s.length > 600 ? s.slice(0, 600) : s; let k = ''; if (t.length >= 6) for (const [n, re] of KINDS) if (re.test(t)) { k = n; break; } out.push({ o, l, e, s: t, k }); };
  const ok = (b) => (b >= 32 && b < 127) || b === 9;
  for (let i = 0; i < u.length && !cut;) {
    // UTF-16 LE: a character and a zero
    if (ok(u[i]) && u[i + 1] === 0 && ok(u[i + 2]) && u[i + 3] === 0) { let j = i; while (j + 1 < u.length && ok(u[j]) && u[j + 1] === 0) j += 2; if ((j - i) / 2 >= min) { let s = ''; for (let k = i; k < Math.min(j, i + 1200); k += 2) s += String.fromCharCode(u[k]); put(i, j - i, 'UTF-16', s); i = j; continue; } }
    if (!ok(u[i]) && u[i] < 0xc3) { i++; continue; } let j = i, chars = 0, multi = false;
    for (;;) { const b = u[j]; if (ok(b)) { j++; chars++; } else if (b >= 0xc3 && b <= 0xdf && (u[j + 1] & 0xc0) === 0x80) { j += 2; chars++; multi = true; } else if (b >= 0xe2 && b <= 0xef && (u[j + 1] & 0xc0) === 0x80 && (u[j + 2] & 0xc0) === 0x80) { j += 3; chars++; multi = true; } else break; }
    if (chars >= min) { const a = u.subarray(i, Math.min(j, i + 1800)), s = multi ? utf8(a) : latin1(a); if (!multi || /[ -~]{3}/.test(s)) put(i, j - i, multi ? 'UTF-8' : 'ASCII', s); } i = Math.max(i + 1, j);
  }
  const count = {}; for (const s of out) if (s.k) count[s.k] = (count[s.k] || 0) + 1; return { list: out, count, cut };
}

// ------------------------------------------------------------------ search
/** "FF D8 ?? E0" -> bytes and mask; null when it is not hexadecimal. */
export function hexPattern(s) { const t = s.replace(/0x|[\s,;:\-]/gi, ''); if (!t || t.length % 2 || !/^[0-9a-f?]+$/i.test(t)) return null; const v = [], m = []; for (let i = 0; i < t.length; i += 2) { const a = t[i], b = t[i + 1]; v.push((a === '?' ? 0 : parseInt(a, 16)) << 4 | (b === '?' ? 0 : parseInt(b, 16))); m.push((a === '?' ? 0 : 0xf0) | (b === '?' ? 0 : 15)); } return m.some((x) => x) ? { v: Uint8Array.from(v), m: Uint8Array.from(m) } : null; }
/** Text in UTF-8 and in UTF-16, or bytes. Returns the positions, `max` at most. */
export function findAll(u, q, max = 5000) {
  const pats = []; if (q.hex) { const p = hexPattern(q.hex); if (!p) return null; pats.push(p); } else { const b = enc(q.text); if (!b.length) return null; const w = new Uint8Array(q.text.length * 2); for (let i = 0; i < q.text.length; i++) { w[i * 2] = q.text.charCodeAt(i) & 255; w[i * 2 + 1] = q.text.charCodeAt(i) >> 8; } pats.push({ v: b }, { v: w }); }
  const low = (b) => (b >= 65 && b <= 90 ? b + 32 : b), hits = [];
  for (const { v, m } of pats) { const n = v.length, fold = !q.hex && !q.exact, a = fold ? v.map(low) : v, f = a[0], fm = m ? m[0] : 255; for (let i = 0; i <= u.length - n && hits.length < max * 2; i++) { if (((fold ? low(u[i]) : u[i]) & fm) !== f) continue; let j = 1; if (m) while (j < n && (u[i + j] & m[j]) === a[j]) j++; else if (fold) while (j < n && low(u[i + j]) === a[j]) j++; else while (j < n && u[i + j] === a[j]) j++; if (j === n) hits.push([i, n]); } }
  hits.sort((x, y) => x[0] - y[0]); return hits.slice(0, max);
}

// ------------------------------------------------------------------ comparison
/** Same positions: stretches where the two files are different. */
export function diffSame(a, b, max = 20000) { const n = Math.min(a.length, b.length), out = []; let bytes = 0, cur = null; for (let i = 0; i < n; i++) if (a[i] !== b[i]) { bytes++; if (cur && i - (cur.a + cur.al) < 4) { cur.al = cur.bl = i - cur.a + 1; } else if (out.length < max) { cur = { a: i, al: 1, b: i, bl: 1, t: 'mod' }; out.push(cur); } } if (a.length > n) out.push({ a: n, al: a.length - n, b: n, bl: 0, t: 'del' }); if (b.length > n) out.push({ a: n, al: 0, b: n, bl: b.length - n, t: 'add' }); return { list: out, equal: n - bytes, changed: bytes, cut: out.length >= max }; }
/** Follows inserted and deleted bytes: finds the parts in common with a rolling hash, then describes the rest. */
export function diffAligned(a, b, max = 20000) {
  const n = Math.min(a.length, b.length); let p = 0; while (p < n && a[p] === b[p]) p++; let s = 0; while (s < n - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  const ae = a.length - s, be = b.length - s, same = [[0, 0, p]], W = ae - p > 33554432 ? 128 : ae - p > 4194304 ? 48 : 16, M = 16777619; let pw = 1; for (let i = 1; i < W; i++) pw = Math.imul(pw, M);
  if (ae - p >= W && be - p >= W) {
    const H = (u, o) => { let h = 0; for (let i = 0; i < W; i++) h = Math.imul(h, M) + u[o + i] + 1 | 0; return h; }, idx = new Map(); for (let i = p; i + W <= ae; i += W) { const h = H(a, i), l = idx.get(h); if (!l) idx.set(h, [i]); else if (l.length < 24) l.push(i); }
    let i = p, la = p, h = H(b, i), lb = p;
    while (i + W <= be) { const c = idx.get(h); let hit = null; if (c) for (const o of c) { if (o < la) continue; let k = 0; while (k < W && a[o + k] === b[i + k]) k++; if (k < W) continue; let x = 0; while (o - x > la && i - x > lb && a[o - x - 1] === b[i - x - 1]) x++; while (o + k < ae && i + k < be && a[o + k] === b[i + k] && k < 67108864) k++; if (!hit || k + x > hit[2] + (o - la > hit[0] - la ? 64 : 0)) hit = [o - x, i - x, k + x]; if (k > 4096) break; } if (hit) { same.push(hit); la = hit[0] + hit[2]; i = lb = hit[1] + hit[2]; if (i + W <= be) h = H(b, i); } else { h = Math.imul(h - Math.imul(b[i] + 1, pw), M) + b[i + W] + 1 | 0; i++; } }
  }
  same.push([ae, be, s]); const out = []; let x = 0, y = 0, eq = 0;
  for (const [o, i, l] of same) { if (o > x || i > y) { const al = o - x, bl = i - y; out.push({ a: x, al, b: y, bl, t: al && bl ? 'mod' : al ? 'del' : 'add' }); } eq += l; x = o + l; y = i + l; }
  return { list: out.slice(0, max), equal: eq, changed: Math.max(a.length, b.length) - eq, cut: out.length > max };
}

// ------------------------------------------------------------------ conversions
export const OPS = {
  xor: (u, k) => { const p = keyBytes(k); return u.map((b, i) => b ^ p[i % p.length]); }, add: (u, k) => { const n = Number(k); if (!Number.isInteger(n)) throw new Error('key'); return u.map((b) => b + n); }, not: (u) => u.map((b) => ~b), reverse: (u) => u.slice().reverse(), rol: (u) => u.map((b) => b << 1 | b >> 7), swap16: (u) => { const r = u.slice(); for (let i = 0; i + 1 < r.length; i += 2) [r[i], r[i + 1]] = [r[i + 1], r[i]]; return r; }, swap32: (u) => { const r = u.slice(); for (let i = 0; i + 3 < r.length; i += 4) r.subarray(i, i + 4).reverse(); return r; },
  b64dec: (u) => { let t = latin1(u).replace(/[\s\0]/g, '').replace(/-/g, '+').replace(/_/g, '/').replace(/^data:[^,]*,/, '').replace(/=+$/, ''); if (!t || !/^[A-Za-z0-9+/]+$/.test(t)) throw new Error('input'); if (t.length % 4 === 1) throw new Error('input'); return bin(atob(t)); },
  b64enc: (u) => { const r = []; for (let i = 0; i < u.length; i += 49152) r.push(bin(btoa(latin1(u, i, 49152)))); return concat(r); }, hexdec: (u) => { const t = latin1(u).replace(/0x|\\x|[\s,:;]/gi, ''); if (!t || t.length % 2 || !/^[0-9a-f]+$/i.test(t)) throw new Error('input'); const r = new Uint8Array(t.length / 2); for (let i = 0; i < r.length; i++) r[i] = parseInt(t.substr(i * 2, 2), 16); return r; }, hexenc: (u) => { const r = []; for (let i = 0; i < u.length; i += 32768) r.push(bin(hex(u.subarray(i, i + 32768)))); return concat(r); },
  urldec: (u) => { try { return enc(decodeURIComponent(utf8(u).replace(/\+/g, ' '))); } catch { throw new Error('input'); } }, rot13: (u) => u.map((b) => (b >= 65 && b <= 90 ? (b - 52) % 26 + 65 : b >= 97 && b <= 122 ? (b - 84) % 26 + 97 : b)), utf16dec: (u) => enc(new TextDecoder(u[0] === 254 ? 'utf-16be' : 'utf-16le').decode(u)),
  gunzip: (u) => inflate(u, 'gzip', 536870912), zlibdec: (u) => inflate(u, 'deflate', 536870912), rawdec: (u) => inflate(u, 'deflate-raw', 536870912), gzip: (u) => deflate(u, 'gzip'),
};
export function keyBytes(k) { k = String(k ?? ''); if (!k) throw new Error('key'); const h = /^0x|^[0-9a-f]{2}([\s,]?[0-9a-f]{2})*$/i.test(k.trim()) ? hexPattern(k) : null; return h ? h.v : enc(k); }
/** Tries the 255 one-byte keys and puts first the ones that give readable text or a known file. */
export function guessXor(u, detect) { const s = u.subarray(0, 4096), out = []; const good = new Float32Array(256); for (let i = 32; i < 127; i++) good[i] = .4; for (const c of 'etaoinsrhldcumfpgwybvkxjqzETAOINSRHLDCUMFPGWYB') good[c.charCodeAt(0)] = 1; good[32] = 1.3; good[10] = good[13] = .8; good[0] = -.2; for (let k = 1; k < 256; k++) { const d = s.map((b) => b ^ k); let v = 0; for (const b of d) v += good[b] || (b < 32 ? -1.5 : -.8); v /= d.length; const id = detect(d); if (id !== 'unknown' && id !== 'text' && id !== 'mp3' && id !== 'aac') v += 3; out.push({ key: k, score: v, id, text: latin1(d.subarray(0, 60)).replace(/[^ -~]/g, '.') }); } return out.sort((a, b) => b.score - a.score).slice(0, 8); }
