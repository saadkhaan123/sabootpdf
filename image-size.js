'use strict';
const $ = id => document.getElementById(id);
const blobOf = (c, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('This image is too large for the browser.')), 'image/jpeg', q));
let files = [], urls = [], run = 0, timer;

function draw(bmp, w, h, sign) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: sign });
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.imageSmoothingQuality = 'high';
  const k = Math.min(w / bmp.width, h / bmp.height), dw = bmp.width * k, dh = bmp.height * k, dx = (w - dw) / 2, dy = (h - dh) / 2;
  x.drawImage(bmp, dx, dy, dw, dh);
  if (sign) {
    const ax = Math.ceil(dx), ay = Math.ceil(dy), im = x.getImageData(ax, ay, Math.max(1, Math.floor(dw)), Math.max(1, Math.floor(dh))), d = im.data, hist = new Uint32Array(256);
    const lum = i => (d[i] * 3 + d[i + 1] * 6 + d[i + 2]) / 10 | 0;
    for (let i = 0; i < d.length; i += 4) hist[lum(i)]++;
    let paper = 0, best = 0;
    hist.forEach((n, i) => { if (n > best) { best = n; paper = i; } });
    const hi = paper * 0.82, lo = paper * 0.35;
    for (let i = 0; i < d.length; i += 4) {
      const f = Math.min(1, Math.max(0, (lum(i) - lo) / Math.max(1, hi - lo)));
      for (let j = 0; j < 3; j++) d[i + j] = d[i + j] * (1 - f) + 255 * f;
    }
    x.putImageData(im, ax, ay);
  }
  return c;
}

async function shrink(file, limit, W, H, sign) {
  const bmp = await createImageBitmap(file), exact = W && H;
  let w = W || (H ? Math.round(bmp.width * H / bmp.height) : bmp.width), h = H || (W ? Math.round(bmp.height * W / bmp.width) : bmp.height);
  if (!W && !H) { const k = Math.min(1, 4000 / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k); }
  w = Math.max(1, w); h = Math.max(1, h);
  for (;;) {
    const c = draw(bmp, w, h, sign);
    let best = await blobOf(c, 0.95);
    if (best.size > limit) {
      best = null;
      const floor = W || H ? 0.02 : 0.45;
      let lo = floor, hi = 0.95;
      const least = await blobOf(c, floor);
      if (least.size <= limit) {
        best = least;
        for (let i = 0; i < 7; i++) { const q = (lo + hi) / 2, b = await blobOf(c, q); if (b.size <= limit) { best = b; lo = q; } else hi = q; }
      }
    }
    if (best) { bmp.close(); return { blob: best, w, h }; }
    if (W || H || Math.min(w, h) < 24) { bmp.close(); throw new Error('Cannot fit this limit' + (exact || W || H ? ' at that pixel size. Use a smaller width and height.' : '. Raise the KB limit.')); }
    w = Math.max(1, Math.round(w * 0.82)); h = Math.max(1, Math.round(h * 0.82));
  }
}

async function go() {
  const id = ++run; if (!files.length) return;
  const kb = +$('kb').value;
  if (!$('kb').checkValidity() || !kb || !$('w').checkValidity() || !$('h').checkValidity()) { $('status').textContent = 'Check the size limits above.'; return; }
  $('status').textContent = 'Working…';
  urls.forEach(URL.revokeObjectURL); urls = []; $('out').replaceChildren();
  for (const f of files) {
    const li = document.createElement('li'), s = document.createElement('span');
    try {
      const r = await shrink(f, kb * 1000, +$('w').value, +$('h').value, $('sign').checked);
      if (id !== run) return;
      const u = URL.createObjectURL(r.blob); urls.push(u);
      const img = new Image(); img.src = u; img.alt = '';
      s.textContent = `${f.name}: ${(r.blob.size / 1000).toFixed(1)} KB, ${r.w} × ${r.h} px (was ${(f.size / 1000).toFixed(0)} KB)`;
      const b = document.createElement('button'); b.textContent = 'Save JPG'; b.className = 'main';
      b.onclick = () => { const a = document.createElement('a'); a.href = u; a.download = f.name.replace(/\.[^.]+$/, '') + '-' + kb + 'kb.jpg'; a.click(); };
      li.append(img, s, b);
    } catch (e) {
      if (id !== run) return;
      s.className = 'bad'; s.textContent = f.name + ': ' + (e.name === 'InvalidStateError' ? 'This browser cannot open this image type.' : e.message); li.append(s);
    }
    $('out').append(li);
  }
  $('status').textContent = '';
}
$('files').onchange = e => { files = [...e.target.files]; go(); };
for (const i of ['kb', 'w', 'h', 'sign']) $(i).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(go, 350); });
