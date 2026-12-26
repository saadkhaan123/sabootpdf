'use strict';
// pages: [{ bytes: Uint8Array (RGB JPEG), w, h }], size: 'a4' | 'letter' | 'fit'
function buildPdf(pages, size) {
  const enc = new TextEncoder(), out = [], at = []; let pos = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; out.push(b); pos += b.length; };
  const obj = (n, ...p) => { at[n] = pos; put(n + ' 0 obj\n'); p.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n'); put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`);
  pages.forEach((p, i) => {
    const n = 3 + i * 3, wide = p.w > p.h;
    let [W, H] = size === 'letter' ? [612, 792] : [595.28, 841.89], m = 24;
    if (wide) [W, H] = [H, W];
    if (size === 'fit') { const k = Math.min(0.75, 14000 / Math.max(p.w, p.h)); W = p.w * k; H = p.h * k; m = 0; }
    const k = Math.min((W - 2 * m) / p.w, (H - 2 * m) / p.h), w = p.w * k, h = p.h * k, f = x => x.toFixed(2);
    const s = `q ${f(w)} 0 0 ${f(h)} ${f((W - w) / 2)} ${f((H - h) / 2)} cm /I Do Q`;
    obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${f(W)} ${f(H)}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    obj(n + 1, `<</Length ${s.length}>>\nstream\n${s}\nendstream`);
    obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.bytes.length}>>\nstream\n`, p.bytes, '\nendstream');
  });
  const x = pos, total = 3 + pages.length * 3;
  put(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) put(String(at[i]).padStart(10, '0') + ' 00000 n \n');
  put(`trailer\n<</Size ${total}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`);
  return out;
}
if (typeof module !== 'undefined') module.exports = { buildPdf };

if (typeof document !== 'undefined') (() => {
  const $ = id => document.getElementById(id);
  let items = [];
  const say = (t, bad) => { $('status').textContent = t; $('status').classList.toggle('bad', !!bad); };
  function show() {
    $('out').replaceChildren(...items.map((it, i) => {
      const li = document.createElement('li'), s = document.createElement('span'), img = new Image();
      img.src = it.url; img.alt = ''; s.textContent = `${i + 1}. ${it.file.name}`;
      const btn = (t, f, off) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-label', t + ' ' + it.file.name); b.disabled = off; b.onclick = () => { f(); show(); }; return b; };
      li.append(img, s,
        btn('Up', () => items.splice(i - 1, 2, items[i], items[i - 1]), i === 0),
        btn('Down', () => items.splice(i, 2, items[i + 1], items[i]), i === items.length - 1),
        btn('Remove', () => { URL.revokeObjectURL(it.url); items.splice(i, 1); }));
      return li;
    }));
    $('save').disabled = !items.length;
  }
  $('files').onchange = e => { for (const f of e.target.files) items.push({ file: f, url: URL.createObjectURL(f) }); e.target.value = ''; say(''); show(); };
  $('save').onclick = async () => {
    $('save').disabled = true;
    let name = '';
    try {
      const pages = [];
      for (const { file } of items) {
        name = file.name; say(`Adding ${pages.length + 1} of ${items.length}…`);
        const b = await createImageBitmap(file), k = Math.min(1, 2600 / Math.max(b.width, b.height)), c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k));
        const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close();
        const j = await new Promise((ok, no) => c.toBlob(z => z ? ok(z) : no(new Error()), 'image/jpeg', +$('q').value));
        pages.push({ bytes: new Uint8Array(await j.arrayBuffer()), w: c.width, h: c.height });
      }
      const pdf = new Blob(buildPdf(pages, $('size').value), { type: 'application/pdf' }), a = document.createElement('a');
      a.href = URL.createObjectURL(pdf); a.download = 'images.pdf'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      say(`PDF saved: ${pages.length} page(s), ${(pdf.size / 1e6).toFixed(2)} MB`);
    } catch { say(`${name} could not be opened. Remove it and try again.`, true); }
    $('save').disabled = !items.length;
  };
})();
