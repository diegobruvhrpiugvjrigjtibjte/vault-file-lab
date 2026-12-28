// The hexadecimal view: only the visible rows exist, so a file of 500 MB scrolls like a small one.
import { hx, hex, latin1, enc } from '../lib/bytes.js';
import { hexPattern } from '../lib/analyze.js';

const MAXH = 6000000; // browsers do not accept taller pages: beyond this the bar moves in proportion
export const byteClass = (b) => (b === 0 ? 'z' : b === 255 ? 'f' : b > 126 ? 'h' : b > 32 ? '' : 'c');
/** Lines of a hexadecimal dump as text, for copies and reports. */
export function dump(u, base = 0, cols = 16) { const r = []; for (let i = 0; i < u.length; i += cols) { const p = u.subarray(i, i + cols); r.push(`${hx(base + i)}  ${hex(p, ' ').toUpperCase().padEnd(cols * 3 - 1)}  ${latin1(p).replace(/[^ -~]/g, '.')}`); } return r.join('\n'); }

export class HexView {
  constructor(el, { onMove, onEdit, onMenu, readOnly } = {}) {
    this.el = el; this.on = { move: onMove || (() => {}), edit: onEdit || (() => {}), menu: onMenu || (() => {}) }; this.readOnly = readOnly;
    el.innerHTML = '<div class="hx__s"><div class="hx__h"></div><div class="hx__r" aria-hidden="true"></div></div>'; this.box = el.firstChild; this.space = this.box.firstChild; this.rows = this.box.lastChild;
    this.buf = null; this.top = 0; this.cur = 0; this.anchor = null; this.half = false; this.pane = 'hex'; this.insert = false; this.cols = 16; this.want = 0; this.hits = []; this.marks = []; this.ranges = null; this.colour = true;
    const m = document.createElement('span'); m.className = 'hx__m'; m.textContent = '0'.repeat(100); this.rows.appendChild(m); this.meter = m;
    new ResizeObserver(() => this.fit()).observe(el);
    this.box.addEventListener('scroll', () => { if (Math.abs(this.box.scrollTop - this.put) < 1.5) return; this.top = Math.round(this.box.scrollTop / this.px); this.put = this.box.scrollTop; this.draw(); });
    this.box.addEventListener('wheel', (e) => { if (e.ctrlKey || !this.buf) return; e.preventDefault(); this.acc = (this.acc || 0) + (e.deltaMode === 1 ? e.deltaY : e.deltaY / this.rh); const n = Math.trunc(this.acc); this.acc -= n; if (n) this.scrollTo(this.top + n); }, { passive: false });
    this._pointer(); this._keys();
  }
  use(buf, s = {}) { this.buf = buf; this.cur = Math.min(s.cur || 0, buf.length); this.anchor = s.anchor ?? null; this.top = s.top || 0; this.half = false; this.pane = s.pane || 'hex'; this.fit(); }
  state() { return { cur: this.cur, anchor: this.anchor, top: this.top, pane: this.pane }; }
  fit() {
    if (!this.buf || !this.el.clientWidth) return; const r = this.meter.getBoundingClientRect(); this.cw = r.width / 100; this.rh = Math.round(r.height); const w = this.box.clientWidth - 24, ow = this.buf.length > 0xffffffff ? 10 : 8, need = (c) => (ow + 2 + c * 3 + Math.ceil(c / 8) - 1 + 2 + c) * this.cw;
    const old = this.cols, c = this.want || ([32, 16, 8].find((n) => need(n) <= w && (n < 32 || w > 1100)) || (need(8) <= w ? 8 : 4)); this.cols = c; if (old !== c) this.top = Math.floor(this.top * old / c); this.ow = ow; this.size(); this.draw();
  }
  size() { this.total = Math.floor(this.buf.length / this.cols) + 1; this.vis = Math.max(1, Math.floor(this.box.clientHeight / this.rh)); const h = Math.min(MAXH, this.total * this.rh + 8); this.space.style.height = h + 'px'; const free = Math.max(1, h - this.box.clientHeight), last = Math.max(0, this.total - this.vis); this.px = last ? free / last : this.rh; this.box.classList.toggle('is-tall', this.total * this.rh > MAXH); }
  scrollTo(row) { this.top = Math.max(0, Math.min(row, this.total - this.vis)); this.put = this.top * this.px; this.box.scrollTop = this.put; this.put = this.box.scrollTop; this.draw(); }
  draw() { if (this.wait) return; this.wait = requestAnimationFrame(() => { this.wait = 0; this.paint(); }); }
  range() { if (this.anchor === null) return [this.cur, 0]; const a = Math.min(this.anchor, this.cur), b = Math.min(this.buf.length, Math.max(this.anchor, this.cur) + 1); return [a, b - a]; }
  paint() {
    const B = this.buf; if (!B || !this.rh) return; const c = this.cols, start = this.top * c, n = (this.vis + 1) * c, u = B.slice(start, start + n), [sa, sn] = this.range(), out = [], half = c > 8 || c === 8 ? 8 : 4;
    const marks = this.marks.filter((m) => m.o < start + n && m.o + m.l > start), hits = this.hits.length ? near(this.hits, start, start + n) : [], diff = this.ranges ? near(this.ranges, start, start + n) : [];
    for (let r = 0; r <= this.vis; r++) {
      const o = start + r * c; if (o > B.length) break; let a = '', t = '';
      for (let i = 0; i < c; i++) {
        const p = o + i, b = p < start + u.length ? u[p - start] : -1; if (i && i % half === 0) a += ' '; if (b < 0 && p !== B.length) { a += '   '; t += ' '; continue; }
        let k = b < 0 ? 'e' : this.colour ? byteClass(b) : ''; if (sn && p >= sa && p < sa + sn) k += ' s'; else { for (const h of hits) if (p >= h[0] && p < h[0] + h[1]) { k += ' q'; break; } for (const d of diff) if (p >= d[0] && p < d[0] + d[1]) { k += ' d d' + (d[2] || 0); break; } for (const m of marks) if (p >= m.o && p < m.o + m.l) { k += ' m'; break; } } if (b >= 0 && !this.readOnly && B.undo.length && B.isNew(p)) k += ' n'; if (p === this.cur && !this.readOnly) k += this.half ? ' u uh' : ' u';
        const cl = k ? ` class="${k}"` : ''; a += `<i${cl}>${b < 0 ? '  ' : HEX[b]}</i> `; const ch = b < 0 ? ' ' : b > 31 && b < 127 ? b === 60 ? '&lt;' : b === 38 ? '&amp;' : String.fromCharCode(b) : '·'; t += cl ? `<i${cl}>${ch}</i>` : ch;
      }
      out.push(`<div><b>${hx(o, this.ow)}</b>  ${a} <span>${t}</span></div>`);
    }
    this.rows.innerHTML = out.join(''); this.rows.appendChild(this.meter); this.rows.dataset.pane = this.pane;
  }
  see(o, middle) { const r = Math.floor(o / this.cols); if (r < this.top || r >= this.top + this.vis) this.scrollTo(middle ? r - Math.floor(this.vis / 3) : r < this.top ? r : r - this.vis + 1); else this.draw(); }
  go(o, n = 0, middle = true) { o = Math.max(0, Math.min(o, this.buf.length)); this.half = false; if (n > 0) { this.anchor = o; this.cur = Math.min(this.buf.length, o + n) - 1; if (this.cur < o) { this.cur = o; this.anchor = null; } } else { this.cur = o; this.anchor = null; } this.see(o, middle); this.on.move(); }
  changed(at) { this.half = false; this.size(); if (at !== undefined) { this.cur = Math.min(at, this.buf.length); this.anchor = null; } this.cur = Math.min(this.cur, this.buf.length); this.top = Math.min(this.top, Math.max(0, this.total - this.vis)); this.see(this.cur); this.on.edit(); this.on.move(); }

  // ---- pointer
  at(e) {
    const r = this.rows.getBoundingClientRect(), x = (e.clientX - r.left - 12) / this.cw - this.ow - 2, row = Math.floor((e.clientY - r.top) / this.rh), c = this.cols, half = c >= 8 ? 8 : 4, w = c * 3 + Math.ceil(c / half) - 1; let col, pane;
    if (x >= w + .5) { pane = 'text'; col = Math.floor(x - w - 1); } else { pane = 'hex'; const g = half * 3 + 1, q = Math.floor(Math.max(0, x) / g); col = q * half + Math.min(half - 1, Math.floor((Math.max(0, x) - q * g) / 3)); }
    return { o: Math.max(0, Math.min(this.buf.length, (this.top + row) * c + Math.max(0, Math.min(c - 1, col)))), pane, row };
  }
  _pointer() {
    const b = this.box; let drag = null, timer;
    b.addEventListener('pointerdown', (e) => { if (!this.buf || e.offsetX > b.clientWidth) return; const p = this.at(e); if (e.pointerType === 'touch') { drag = { touch: true, y: e.clientY, top: this.top, p, x: e.clientX }; return; } if (e.button === 2) { const [a, n] = this.range(); if (!(n && p.o >= a && p.o < a + n)) { this.pane = p.pane; this.go(p.o, 0, false); } return; } if (e.button) return; e.preventDefault(); this.el.focus({ preventScroll: true }); this.pane = p.pane; this.half = false; if (e.shiftKey) { this.anchor ??= this.cur; this.cur = Math.min(p.o, Math.max(0, this.buf.length - 1)); } else { this.cur = p.o; this.anchor = null; } drag = { from: this.anchor ?? p.o, e }; b.setPointerCapture(e.pointerId); this.draw(); this.on.move(); });
    const move = () => { if (!drag || drag.touch) return; const p = this.at(drag.e), o = Math.min(p.o, Math.max(0, this.buf.length - 1)); if (o !== drag.from || this.anchor !== null) { this.anchor = drag.from; this.cur = o; this.draw(); this.on.move(); } };
    b.addEventListener('pointermove', (e) => { if (!drag) return; if (drag.touch) { if (b.classList.contains('is-tall')) this.scrollTo(drag.top + Math.round((drag.y - e.clientY) / this.rh)); return; } drag.e = e; move(); const r = b.getBoundingClientRect(), d = e.clientY < r.top ? -1 : e.clientY > r.bottom ? 1 : 0; clearInterval(timer); if (d) timer = setInterval(() => { if (!drag) { clearInterval(timer); return; } this.scrollTo(this.top + d * 2); move(); }, 40); });
    const up = (e) => { clearInterval(timer); if (drag?.touch && e.type === 'pointerup' && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) { this.pane = drag.p.pane; this.go(drag.p.o, 0, false); } drag = null; }; b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    b.addEventListener('contextmenu', (e) => { if (!this.buf) return; e.preventDefault(); this.on.menu(e); });
    b.addEventListener('dblclick', (e) => { if (!this.buf || e.pointerType === 'touch') return; const o = this.at(e).o, k = kindOf(this.buf.at(o)); let a = o, z = o; while (a > 0 && o - a < 4096 && kindOf(this.buf.at(a - 1)) === k) a--; while (z + 1 < this.buf.length && z - o < 4096 && kindOf(this.buf.at(z + 1)) === k) z++; this.anchor = a; this.cur = z; this.draw(); this.on.move(); });
  }

  // ---- keyboard
  step(d, shift) { if (shift) this.anchor ??= Math.min(this.cur, Math.max(0, this.buf.length - 1)); else this.anchor = null; this.half = false; this.cur = Math.max(0, Math.min(shift ? Math.max(0, this.buf.length - 1) : this.buf.length, this.cur + d)); this.see(this.cur); this.on.move(); }
  group() { const t = Date.now(); if (t - (this.last || 0) > 1200 || this.cur !== this.next) this.key = 't' + t; this.last = t; return this.key; }
  write(u) { if (this.readOnly || !u.length) return; const [a, n] = this.range(), B = this.buf; B.splice(a, n || (this.insert ? 0 : u.length), u, n ? undefined : this.group()); this.changed(a + u.length); this.next = this.cur; }
  erase(back) { if (this.readOnly) return; const [a, n] = this.range(); if (n) { this.buf.splice(a, n); this.changed(a); } else if (back ? a > 0 : a < this.buf.length) { this.buf.splice(back ? a - 1 : a, 1, null, this.group()); this.changed(back ? a - 1 : a); this.next = this.cur; } }
  digit(d) {
    const B = this.buf, g = this.group(); if (this.half) { const v = B.at(this.cur) & 0xf0 | d; B.splice(this.cur, 1, Uint8Array.of(v), g); this.changed(this.cur + 1); this.next = this.cur; return; }
    const [a, n] = this.range(); if (n) B.splice(a, n, Uint8Array.of(d << 4)); else if (this.insert || a >= B.length) B.splice(a, 0, Uint8Array.of(d << 4), g); else B.splice(a, 1, Uint8Array.of(d << 4 | B.at(a) & 15), g); this.changed(a); this.half = true; this.next = this.cur; this.draw();
  }
  _keys() {
    const E = this.el; E.tabIndex = 0;
    E.addEventListener('keydown', (e) => {
      if (!this.buf || e.target !== E) return; const k = e.key, c = this.cols, ctrl = e.ctrlKey || e.metaKey; let used = true;
      if (k === 'ArrowLeft') this.step(-1, e.shiftKey); else if (k === 'ArrowRight') this.step(1, e.shiftKey); else if (k === 'ArrowUp') this.step(this.cur >= c ? -c : 0, e.shiftKey); else if (k === 'ArrowDown') this.step(this.cur + c <= this.buf.length ? c : 0, e.shiftKey);
      else if (k === 'PageUp') this.step(-c * this.vis, e.shiftKey); else if (k === 'PageDown') this.step(c * this.vis, e.shiftKey); else if (k === 'Home') this.step(ctrl ? -this.cur : -(this.cur % c), e.shiftKey); else if (k === 'End') this.step(ctrl ? this.buf.length : c - 1 - this.cur % c, e.shiftKey);
      else if (k === 'Escape') { if (this.anchor === null) { E.blur(); used = false; } else this.go(this.cur, 0, false); } else if (ctrl && k.toLowerCase() === 'a') { if (this.buf.length) { this.anchor = 0; this.cur = this.buf.length - 1; this.draw(); this.on.move(); } }
      else if (this.readOnly || ctrl || e.altKey) used = false; else if (k === 'Tab' && !e.shiftKey && this.pane === 'hex') { this.pane = 'text'; this.half = false; this.draw(); } else if (k === 'Tab' && e.shiftKey && this.pane === 'text') { this.pane = 'hex'; this.draw(); }
      else if (k === 'Insert') { this.insert = !this.insert; this.on.move(); } else if (k === 'Delete') this.erase(false); else if (k === 'Backspace') this.erase(true); else if (this.pane === 'hex' && /^[0-9a-f]$/i.test(k)) this.digit(parseInt(k, 16)); else if (this.pane === 'text' && [...k].length === 1) this.write(enc(k)); else used = false;
      if (used) { e.preventDefault(); e.stopPropagation(); }
    });
    E.addEventListener('copy', (e) => { if (e.target !== E) return; const s = this.copyText(this.pane === 'text' ? 'text' : 'hex'); if (s === null) return; e.preventDefault(); e.clipboardData.setData('text/plain', s); this.on.move('copied'); });
    E.addEventListener('cut', (e) => { if (e.target !== E || this.readOnly) return; const s = this.copyText(this.pane === 'text' ? 'text' : 'hex'); if (s === null) return; e.preventDefault(); e.clipboardData.setData('text/plain', s); this.erase(); });
    E.addEventListener('paste', (e) => { if (e.target !== E) return; const s = e.clipboardData.getData('text/plain'); if (!s) return; e.preventDefault(); e.stopPropagation(); this.pasteText(s); });
  }
  pasteText(s) { const p = this.pane === 'hex' && !s.includes('?') ? hexPattern(s) : null; this.write(p ? p.v : enc(s)); }
  /** The selected bytes in the chosen form; null when there are none or they are too many for the clipboard. */
  copyText(form) {
    const [a, n] = this.range(); if (!n || n > 8388608) return null; const u = this.buf.slice(a, a + n);
    if (form === 'text') { try { return new TextDecoder('utf-8', { fatal: true }).decode(u); } catch { return latin1(u); } } if (form === 'base64') { let s = ''; for (let i = 0; i < u.length; i += 49152) s += btoa(latin1(u, i, 49152)); return s; }
    if (form === 'c') return `unsigned char data[${n}] = {\n${chunk(u, 12).map((l) => '  ' + Array.from(l, (b) => '0x' + HEX[b]).join(', ')).join(',\n')}\n};`; if (form === 'py') return `data = bytes.fromhex(\n${chunk(u, 32).map((l) => `    "${hex(l)}"`).join('\n')}\n)`; if (form === 'js') return `new Uint8Array([${Array.from(u, (b) => '0x' + HEX[b]).join(', ')}])`; if (form === 'dump') return dump(u, a); return hex(u, ' ').toUpperCase();
  }
}
const HEX = Array.from({ length: 256 }, (_, i) => i.toString(16).toUpperCase().padStart(2, '0'));
const chunk = (u, n) => { const r = []; for (let i = 0; i < u.length; i += n) r.push(u.subarray(i, i + n)); return r; };
const kindOf = (b) => (b === 0 ? 0 : b > 126 ? 3 : b > 32 ? 1 : 2);
/** The entries of a sorted list [[offset, length], ...] that touch a stretch. */
function near(list, a, b) { let lo = 0, hi = list.length; while (lo < hi) { const m = lo + hi >> 1; if (list[m][0] + list[m][1] <= a) lo = m + 1; else hi = m; } const r = []; for (let i = lo; i < list.length && list[i][0] < b; i++) r.push(list[i]); return r; }
