// The file being edited: the original bytes never change, every edit is a list of pieces.
// Inserting a byte at the start of a 500 MB file costs nothing, and undo only swaps the lists.
export class Buffer2 {
  constructor(u) { this.orig = u; this.add = new Uint8Array(1024); this.used = 0; this.pieces = u.length ? [[0, 0, u.length]] : []; this.length = u.length; this.undo = []; this.redo = []; this.rev = 0; this.saved = 0; }
  get dirty() { return this.rev !== this.saved; }
  _find(o) { let p = 0; const L = this.pieces; if (this.hint && this.hint[2] === this.pieces && o >= this.hint[1]) { let [i, s] = this.hint; while (i < L.length && o >= s + L[i][2]) { s += L[i][2]; i++; } this.hint = [i, s, L]; return [i, o - s]; } for (let i = 0; i < L.length; i++) { if (o < p + L[i][2]) { this.hint = [i, p, L]; return [i, o - p]; } p += L[i][2]; } return [L.length, 0]; }
  at(o) { if (o < 0 || o >= this.length) return -1; const [i, d] = this._find(o), q = this.pieces[i]; return (q[0] ? this.add : this.orig)[q[1] + d]; }
  slice(a, b = this.length) { a = Math.max(0, a); b = Math.min(this.length, b); const r = new Uint8Array(Math.max(0, b - a)); if (!r.length) return r; let [i, d] = this._find(a), n = 0; while (n < r.length) { const q = this.pieces[i++], l = Math.min(q[2] - d, r.length - n); r.set((q[0] ? this.add : this.orig).subarray(q[1] + d, q[1] + d + l), n); n += l; d = 0; } return r; }
  /** Whole content, without copying when nothing has changed. */
  bytes() { if (!this.pieces.length) return new Uint8Array(0); if (this.pieces.length === 1 && !this.pieces[0][0] && this.pieces[0][2] === this.orig.length) return this.orig; return this.slice(0); }
  blob(type = 'application/octet-stream') { return new Blob(this.pieces.map((q) => (q[0] ? this.add : this.orig).slice(q[1], q[1] + q[2])), { type }); }
  /** Replaces `del` bytes at `o` with `ins`. `join` keeps typing on nearby bytes in one undo step. */
  splice(o, del, ins, join) {
    o = Math.max(0, Math.min(o, this.length)); del = Math.max(0, Math.min(del, this.length - o)); ins = ins || new Uint8Array(0); if (!del && !ins.length) return;
    const last = this.undo.at(-1); if (!(join && last && last.join === join)) { this.undo.push({ pieces: this.pieces, length: this.length, rev: this.rev, join, at: o }); if (this.undo.length > 500) this.undo.shift(); } this.redo = [];
    if (this.used + ins.length > this.add.length) { const n = new Uint8Array(Math.max(this.add.length * 2, this.used + ins.length)); n.set(this.add.subarray(0, this.used)); this.add = n; } const at = this.used; this.add.set(ins, at); this.used += ins.length;
    const out = []; let p = 0; const put = (q) => { const l = out.at(-1); if (l && l[0] === q[0] && l[1] + l[2] === q[1]) out[out.length - 1] = [l[0], l[1], l[2] + q[2]]; else out.push(q); }; let done = false; const mid = () => { if (!done) { done = true; if (ins.length) put([1, at, ins.length]); } };
    for (const q of this.pieces) { const a = p, b = p + q[2]; p = b; if (b <= o) { put(q); continue; } if (a >= o + del) { mid(); put(q); continue; } if (a < o) put([q[0], q[1], o - a]); mid(); if (b > o + del) put([q[0], q[1] + o + del - a, b - o - del]); } mid();
    this.pieces = out; this.length += ins.length - del; this.rev = ++Buffer2.n;
  }
  _swap(from, to) { const s = from.pop(); if (!s) return -1; to.push({ pieces: this.pieces, length: this.length, rev: this.rev, at: s.at }); this.pieces = s.pieces; this.length = s.length; this.rev = s.rev; return s.at; }
  goBack() { return this._swap(this.undo, this.redo); }
  goForward() { return this._swap(this.redo, this.undo); }
  /** Positions changed in a stretch, to colour them. */
  isNew(o) { if (o < 0 || o >= this.length) return false; return !!this.pieces[this._find(o)[0]][0]; }
  /** Copy without the undo list, used when several places change together. */
  replaceAll(hits, ins) { if (!hits.length) return 0; const parts = []; let p = 0, n = 0; for (const [o, l] of hits) { if (o < p) continue; parts.push([p, o]); p = o + l; n++; } const before = { pieces: this.pieces, length: this.length, rev: this.rev, at: hits[0][0] }; const undo = this.undo; this.undo = []; for (let i = hits.length - 1, lim = Infinity; i >= 0; i--) { const [o, l] = hits[i]; if (o + l > lim) continue; this.splice(o, l, ins, 'all'); lim = o; } this.undo = undo; this.undo.push(before); return n; }
}
Buffer2.n = 0;
