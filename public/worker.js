// One worker for each open file: the page stays free while a file is examined, and closing the file stops everything.
import { identify, carve, detectId, TYPES } from './lib/detect.js';
import { parse, extract } from './lib/parse.js';
import { profile, map, strings, findAll, diffSame, diffAligned, OPS, guessXor } from './lib/analyze.js';
import { clean } from './lib/clean.js';
import { hex } from './lib/bytes.js';

let U = new Uint8Array(0), NAME = '';
const HASHES = [['CRC-32', 'createCRC32'], ['Adler-32', 'createAdler32'], ['MD5', 'createMD5'], ['SHA-1', 'createSHA1'], ['SHA-224', 'createSHA224'], ['SHA-256', 'createSHA256'], ['SHA-384', 'createSHA384'], ['SHA-512', 'createSHA512'], ['SHA3-256', 'createSHA3', 256], ['SHA3-512', 'createSHA3', 512], ['BLAKE2b-512', 'createBLAKE2b', 512], ['BLAKE3', 'createBLAKE3'], ['RIPEMD-160', 'createRIPEMD160'], ['Whirlpool', 'createWhirlpool'], ['xxHash64', 'createXXHash64']];

async function digest(u, names, onStep) {
  const lib = await import('./vendor/hashes.js'), list = HASHES.filter((h) => !names || names.includes(h[0])), hs = await Promise.all(list.map((h) => lib[h[1]](h[2]))); hs.forEach((h) => h.init());
  for (let i = 0; i < u.length; i += 2097152) { const p = u.subarray(i, i + 2097152); for (const h of hs) h.update(p); if (onStep) onStep(Math.min(1, (i + 2097152) / u.length)); } return Object.fromEntries(list.map((h, i) => [h[0], hs[i].digest('hex')]));
}
const back = (r) => { const b = r.byteOffset === 0 && r.byteLength === r.buffer.byteLength ? r : r.slice(); return b; };

const DO = {
  async open({ blob, name }, send) {
    U = new Uint8Array(await blob.arrayBuffer()); NAME = name;
    const kind = identify(U, NAME); send({ kind }); send({ info: await parse(U, kind.id, NAME) });
    const p = profile(U); send({ profile: p }); send({ map: map(U) }); send({ hashes: await digest(U, ['MD5', 'SHA-1', 'SHA-256', 'SHA-512']) }); send({ carved: U.length <= 536870912 ? carve(U).filter((c) => !(kind.id === 'vault')) : [] }); return true;
  },
  strings: ({ min }) => strings(U, { min }), find: ({ q }) => findAll(U, q),
  hashes: async ({ range }, send) => digest(range ? U.subarray(range[0], range[1]) : U, null, (p) => send({ progress: p })),
  hmac: async ({ key, algo }) => { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: algo }, false, ['sign']); return hex(new Uint8Array(await crypto.subtle.sign('HMAC', k, U))); },
  extract: async ({ x }) => back(await extract(U, x)), clean: async () => { const id = detectId(U), r = await clean(U, id), after = await parse(r.bytes, id); return { bytes: back(r.bytes), removed: r.removed, left: after.meta }; },
  convert: async ({ op, key, range }) => back(await OPS[op](range ? U.subarray(range[0], range[1]) : U, key)), xor: ({ range }) => guessXor(range ? U.subarray(range[0], range[1]) : U, detectId),
  compare: async ({ blob, aligned }) => { const b = new Uint8Array(await blob.arrayBuffer()); return (aligned ? diffAligned : diffSame)(U, b); },
  async vault({ mode, password, publicKey, privateKey, recap, level, name, mime }) {
    const V = await import('./vendor/vault-engine.js');
    if (mode === 'detect') return V.detect(U);
    if (mode === 'encrypt') return back(await V.encryptPasswordVault(U, { name, type: mime }, password, { securityLevel: level }));
    if (mode === 'encryptKey') return back(await V.encryptForPublicKey(U, { fileName: name, mimeType: mime }, publicKey));
    if (mode === 'keys') { const k = await V.createKeyFiles(password); return k; }
    const r = await V.openAny(U, { password, privateKeyText: privateKey, keyPassword: password, recapText: recap, recapPassword: password }); if (Number(r.meta?.maxOpens) > 0) throw new Error('limits'); return { bytes: back(r.bytes), name: r.fileName || r.meta?.fileName || 'file' };
  },
};
onmessage = async ({ data: { id, op, args } }) => {
  try { const r = await DO[op](args || {}, (part) => postMessage({ id, part })); const t = r instanceof Uint8Array ? [r.buffer] : r?.bytes instanceof Uint8Array ? [r.bytes.buffer] : []; postMessage({ id, ok: r }, t); }
  catch (e) { postMessage({ id, error: String(e?.code || e?.message || e) }); }
};
void TYPES;
