'use strict';
/* QR encoder: byte mode, error correction level M, versions 1 to 40. */
const ECC = [10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28];
const BLOCKS = [1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49];
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x, y) => x % 3, (x, y) => (x + y) % 3, (x, y) => ((x / 3 | 0) + (y / 2 | 0)) % 2,
  (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];

function rawModules(v) {
  let r = (16 * v + 128) * v + 64;
  if (v > 1) { const n = (v / 7 | 0) + 2; r -= (25 * n - 10) * n - 55; if (v > 6) r -= 36; }
  return r;
}
const dataWords = v => (rawModules(v) >> 3) - ECC[v - 1] * BLOCKS[v - 1];

function gmul(a, b) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((b >>> i) & 1) * a; } return z; }
function rs(data, n) {
  const g = Array(n - 1).fill(0).concat(1); let root = 1;
  for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) { g[j] = gmul(g[j], root); if (j + 1 < n) g[j] ^= g[j + 1]; } root = gmul(root, 2); }
  const r = Array(n).fill(0);
  for (const b of data) { const f = b ^ r.shift(); r.push(0); g.forEach((c, i) => { r[i] ^= gmul(c, f); }); }
  return r;
}

function makeQr(text, forceMask = -1) {
  const bytes = new TextEncoder().encode(text);
  let v = 1;
  while (v <= 40 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > dataWords(v) * 8) v++;
  if (v > 40) throw new Error('This text is too long for a QR code. Shorten it.');
  const bits = [], add = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >>> i) & 1); }, cap = dataWords(v) * 8;
  add(4, 4); add(bytes.length, v < 10 ? 8 : 16); bytes.forEach(b => add(b, 8));
  add(0, Math.min(4, cap - bits.length)); add(0, (8 - bits.length % 8) % 8);
  for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) add(p, 8);
  const words = []; for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));

  const nb = BLOCKS[v - 1], ec = ECC[v - 1], total = rawModules(v) >> 3, short = nb - total % nb, len = (total / nb | 0) - ec, blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = words.slice(k, k += len + (i < short ? 0 : 1)); blocks.push([d, rs(d, ec)]); }
  const all = [];
  for (let i = 0; i <= len; i++) for (const [d] of blocks) if (i < d.length) all.push(d[i]);
  for (let i = 0; i < ec; i++) for (const [, e] of blocks) all.push(e[i]);

  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(0)), fixed = Array.from({ length: n }, () => Array(n).fill(0));
  const set = (x, y, d) => { m[y][x] = d ? 1 : 0; fixed[y][x] = 1; };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const x = cx + dx, y = cy + dy, r = Math.max(Math.abs(dx), Math.abs(dy));
    if (x >= 0 && y >= 0 && x < n && y < n) set(x, y, r !== 2 && r !== 4);
  }
  if (v > 1) {
    const k = (v / 7 | 0) + 2, step = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2, pos = [6];
    for (let p = n - 7; pos.length < k; p -= step) pos.splice(1, 0, p);
    pos.forEach((cx, i) => pos.forEach((cy, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === k - 1) || (i === k - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
  }
  if (v > 6) {
    let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = v << 12 | r;
    for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, c = i / 3 | 0, d = (b >>> i) & 1; set(a, c, d); set(c, a, d); }
  }
  const format = mask => { // level M is 0
    let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const b = (mask << 10 | r) ^ 0x5412, at = i => (b >>> i) & 1;
    for (let i = 0; i < 6; i++) set(8, i, at(i));
    set(8, 7, at(6)); set(8, 8, at(7)); set(7, 8, at(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, at(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, at(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, at(i));
    set(8, n - 8, 1);
  };
  format(0);
  let i = 0;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let q = 0; q < n; q++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - q : q;
      if (!fixed[y][x] && i < all.length * 8) { m[y][x] = (all[i >> 3] >>> (7 - (i & 7))) & 1; i++; }
    }
  }
  const flip = k => { for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fixed[y][x] && MASKS[k](x, y) === 0) m[y][x] ^= 1; };
  let best = forceMask;
  if (best < 0) { let low = Infinity; for (let k = 0; k < 8; k++) { flip(k); format(k); const p = penalty(m); if (p < low) { low = p; best = k; } flip(k); } }
  flip(best); format(best);
  return m;
}

function penalty(m) {
  const n = m.length; let p = 0, dark = 0;
  const cols = m.map((_, x) => m.map(r => r[x]));
  for (const g of [m, cols]) for (const r of g) {
    for (let i = 0, run = 1; i < n; i++) { if (i + 1 < n && r[i] === r[i + 1]) run++; else { if (run >= 5) p += run - 2; run = 1; } }
    const s = r.join('');
    for (let i = 0; i + 11 <= n; i++) { const t = s.slice(i, i + 11); if (t === '10111010000' || t === '00001011101') p += 40; }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    dark += m[y][x];
    if (y + 1 < n && x + 1 < n && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
  }
  return p + Math.floor(Math.abs(dark * 20 / (n * n) - 10)) * 10;
}

const wifi = (ssid, pass, type) => { const e = s => s.replace(/([\\;,:"])/g, '\\$1'); return `WIFI:T:${type};S:${e(ssid)};${type === 'nopass' ? '' : `P:${e(pass)};`};`; };
function svg(m) {
  const n = m.length + 8; let d = '';
  m.forEach((r, y) => r.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path d="${d}"/></svg>`;
}
if (typeof module !== 'undefined') module.exports = { makeQr, rs, wifi };

if (typeof document !== 'undefined') (() => {
  const $ = id => document.getElementById(id); let cur = null;
  const save = (blob, name) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  function paint(c, m, s) {
    c.width = c.height = (m.length + 8) * s; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000';
    m.forEach((r, j) => r.forEach((v, i) => { if (v) x.fillRect((i + 4) * s, (j + 4) * s, s, s); }));
  }
  function update() {
    const w = $('kind').value === 'wifi';
    $('textBox').hidden = w; $('wifiBox').hidden = !w; $('passBox').hidden = $('sec').value === 'nopass';
    const v = w ? ($('ssid').value ? wifi($('ssid').value, $('pass').value, $('sec').value) : '') : $('text').value.trim();
    cur = null; $('status').textContent = '';
    if (v) try { cur = makeQr(v); paint($('qr'), cur, Math.max(2, Math.floor(320 / (cur.length + 8)))); } catch (e) { $('status').textContent = e.message; }
    $('qr').hidden = !cur; $('png').disabled = $('svg').disabled = !cur;
  }
  $('form').addEventListener('input', update); $('form').onsubmit = e => e.preventDefault();
  $('png').onclick = () => { const c = document.createElement('canvas'); paint(c, cur, Math.ceil(1200 / (cur.length + 8))); c.toBlob(b => save(b, 'qr-code.png')); };
  $('svg').onclick = () => save(new Blob([svg(cur)], { type: 'image/svg+xml' }), 'qr-code.svg');
  update();
})();
