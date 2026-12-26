'use strict';
const px = mm => Math.round(mm / 25.4 * 300);
// How many w x h mm photos fit on a sheet, turning the sheet if that fits more.
function layout(w, h, sw, sh, gap = 2, edge = 4) {
  const fit = (a, b) => { const c = Math.max(0, Math.floor((a - 2 * edge + gap) / (w + gap))), r = Math.max(0, Math.floor((b - 2 * edge + gap) / (h + gap))); return { sw: a, sh: b, cols: c, rows: r, n: c * r }; };
  const a = fit(sw, sh), b = fit(sh, sw);
  return b.n > a.n ? b : a;
}
// Browsers write JPEGs without a print size, so mark them as 300 dots per inch.
function setDpi(b) {
  if (b[2] === 0xff && b[3] === 0xe0 && b[6] === 0x4a && b[7] === 0x46) { b[13] = 1; b[14] = b[16] = 300 >> 8; b[15] = b[17] = 300 & 255; }
  return b;
}
if (typeof module !== 'undefined') module.exports = { layout, setDpi, px };

if (typeof document !== 'undefined') (() => {
  const $ = id => document.getElementById(id), C = $('view'); let bmp = null, name = 'photo';
  const size = () => $('size').value === 'custom' ? [+$('cw').value, +$('ch').value] : $('size').value.split('x').map(Number);
  const valid = () => size().every(v => v >= 15 && v <= 100);
  function place(W, H) {
    const k = Math.max(W / bmp.width, H / bmp.height) * $('zoom').value, w = bmp.width * k, h = bmp.height * k;
    return [-(w - W) * $('x').value / 100, -(h - H) * $('y').value / 100, w, h];
  }
  function crop(W, H) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, ...place(W, H)); return c;
  }
  function show() {
    $('custom').hidden = $('size').value !== 'custom';
    const ok = bmp && valid(); $('editor').hidden = !bmp; $('one').disabled = $('sheet').disabled = !ok;
    if (!bmp) return;
    if (!ok) { $('status').textContent = 'Enter a width and height from 15 to 100 mm.'; return; }
    const [w, h] = size(), H = 420, W = Math.round(H * w / h); C.width = W; C.height = H;
    const x = C.getContext('2d'); x.drawImage(crop(W, H), 0, 0);
    if ($('guide').checked) { x.strokeStyle = '#a3262a'; x.lineWidth = 2; x.setLineDash([7, 6]); x.beginPath(); const r = w === h ? 0.3 : 0.35; x.ellipse(W / 2, H * 0.46, H * r * 0.74, H * r, 0, 0, 7); x.stroke(); }
    const L = layout(w, h, ...$('paper').value.split('x').map(Number));
    const small = place(px(w), px(h))[2] > bmp.width * 1.15;
    $('status').textContent = `${px(w)} × ${px(h)} px at 300 DPI. ${L.n} on the print sheet.` + (small ? ' This photo is low resolution at this zoom and may print blurry.' : '');
    $('sheet').disabled = !L.n;
  }
  async function save(c, file) {
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.95)), u = setDpi(new Uint8Array(await b.arrayBuffer())), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([u], { type: 'image/jpeg' })); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  $('file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const b = await createImageBitmap(f); bmp?.close(); bmp = b; name = f.name.replace(/\.[^.]+$/, ''); $('zoom').value = 1; $('x').value = $('y').value = 50; show(); }
    catch { $('status').textContent = 'This browser cannot open that image. Choose a JPG or PNG.'; }
  };
  $('form').addEventListener('input', e => { if (e.target.id !== 'file') show(); }); $('form').onsubmit = e => e.preventDefault();
  let drag = null;
  C.onpointerdown = e => { drag = [e.clientX, e.clientY, +$('x').value, +$('y').value]; C.setPointerCapture(e.pointerId); };
  C.onpointermove = e => {
    if (!drag) return;
    const [, , w, h] = place(C.width, C.height), s = C.width / C.clientWidth;
    if (w - C.width > 1) $('x').value = drag[2] - (e.clientX - drag[0]) * s / (w - C.width) * 100;
    if (h - C.height > 1) $('y').value = drag[3] - (e.clientY - drag[1]) * s / (h - C.height) * 100;
    show();
  };
  C.onpointerup = C.onpointercancel = () => { drag = null; };
  $('one').onclick = () => save(crop(...size().map(px)), name + '-passport.jpg');
  $('sheet').onclick = () => {
    const [w, h] = size(), L = layout(w, h, ...$('paper').value.split('x').map(Number)), c = document.createElement('canvas');
    c.width = px(L.sw); c.height = px(L.sh); const x = c.getContext('2d'), one = crop(px(w), px(h)), g = px(2);
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#bbb'; x.lineWidth = 1;
    const x0 = Math.round((c.width - L.cols * (one.width + g) + g) / 2), y0 = Math.round((c.height - L.rows * (one.height + g) + g) / 2);
    for (let r = 0; r < L.rows; r++) for (let i = 0; i < L.cols; i++) { const X = x0 + i * (one.width + g), Y = y0 + r * (one.height + g); x.drawImage(one, X, Y); x.strokeRect(X - 0.5, Y - 0.5, one.width + 1, one.height + 1); }
    save(c, name + '-sheet.jpg');
  };
  show();
})();
