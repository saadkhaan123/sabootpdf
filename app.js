'use strict';

/* ---------- Settings: paste your payment/donation page link here ---------- */
const SUPPORT_URL = '';

/* ---------- Chat parser ---------- */
const MARKS = '[\\u200e\\u200f\\u202a-\\u202e\\u2066-\\u2069\\ufeff]*';
const HEADER = new RegExp(
  '^' + MARKS + '(\\[)?' + MARKS +
  '(\\d{1,4})([./-])(\\d{1,2})\\3(\\d{1,4})[,،]? ' + MARKS +
  '(\\d{1,2})[:.](\\d{2})(?:[:.](\\d{2}))?(?: ?([ap]\\.? ?m\\.?|[صم]))?' + MARKS +
  '(?:\\] ?| - )', 'i');

// One-to-one character replacement, so match lengths still apply to the original line.
function normalise(s) {
  return s.replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660)
    .replace(/[۰-۹]/g, c => c.charCodeAt(0) - 0x6f0)
    .replace(/[\u00a0\u202f\u2009]/g, ' ');
}

function parseChat(text) {
  const out = [];
  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    const m = HEADER.exec(normalise(line));
    if (!m || (!m[1] && !/ - $/.test(m[0]))) {
      if (out.length) out[out.length - 1].text += '\n' + line;
      continue;
    }
    const rest = line.slice(m[0].length).replace(new RegExp('^' + MARKS), '');
    const who = /^([^\n]{1,80}?):(?: |$)/.exec(rest);
    out.push({
      parts: [+m[2], +m[4], +m[5]], h: +m[6], min: +m[7], sec: +(m[8] || 0),
      ap: m[9] ? (/^[pم]/i.test(m[9]) ? 'p' : 'a') : '',
      stamp: line.slice(0, m[0].length).replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff[\]]/g, '').replace(/ - $/, '').trim(),
      sender: who ? who[1].trim() : '',
      text: who ? rest.slice(who[0].length) : rest
    });
  }
  out.forEach((m, i) => {
    m.no = i + 1;
    m.text = m.text.replace(/\n+$/, '');
    const a = /<attached: ([^>\n]+)>/i.exec(m.text) || /^[\u200e\u200f]*([^\n]+?\.[a-z0-9]{2,5}) \([^)\n]*\)/i.exec(m.text);
    m.file = a ? a[1].trim() : '';
  });
  return out;
}

// Returns 'ymd', 'dmy', 'mdy', or '' when the export alone cannot settle it.
function detectOrder(msgs) {
  if (msgs.some(m => m.parts[0] > 31)) return 'ymd';
  if (msgs.some(m => m.parts[0] > 12)) return 'dmy';
  if (msgs.some(m => m.parts[1] > 12)) return 'mdy';
  const drops = order => {
    let n = 0, last = '';
    for (const m of msgs) { const d = isoDate(m, order); if (d < last) n++; last = d; }
    return n;
  };
  const d = drops('dmy'), u = drops('mdy');
  return d === u ? '' : d < u ? 'dmy' : 'mdy';
}

function isoDate(m, order) {
  let [a, b, c] = m.parts, y, mo, d;
  if (order === 'ymd') [y, mo, d] = [a, b, c];
  else if (order === 'mdy') [mo, d, y] = [a, b, c];
  else [d, mo, y] = [a, b, c];
  if (y < 100) y += 2000;
  const p = n => String(n).padStart(2, '0');
  return y + '-' + p(mo) + '-' + p(d);
}

function hideNumbers(s) {
  return s.replace(/\+?\d[\d\s().\u00a0\u202f-]{7,}\d/g, x => {
    const n = x.replace(/\D/g, '');
    return n.length < 9 || n.length > 15 ? x : '[number hidden ' + n.slice(-2) + ']';
  });
}

/* ---------- Minimal ZIP reader (no library, nothing leaves the device) ---------- */
async function readZip(blob) {
  const tailStart = Math.max(0, blob.size - 65557);
  const tail = new DataView(await blob.slice(tailStart).arrayBuffer());
  let e = tail.byteLength - 22;
  while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('This ZIP file is damaged or incomplete. Export the chat again.');
  const count = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), off = tail.getUint32(e + 16, true);
  if (off === 0xffffffff || count === 0xffff) throw new Error('This ZIP is too large. Export the chat without media.');
  const cd = await blob.slice(off, off + size).arrayBuffer(), v = new DataView(cd), files = new Map();
  for (let p = 0, i = 0; i < count; i++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('This ZIP file is damaged. Export the chat again.');
    const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
    const name = new TextDecoder().decode(new Uint8Array(cd, p + 46, nl)).split('/').pop();
    if (name) files.set(name, { method: v.getUint16(p + 10, true), size: v.getUint32(p + 20, true), at: v.getUint32(p + 42, true) });
    p += 46 + nl + xl + cl;
  }
  const open = async (name, type) => {
    const f = files.get(name);
    if (!f) return null;
    const h = new DataView(await blob.slice(f.at, f.at + 30).arrayBuffer());
    const start = f.at + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    const raw = blob.slice(start, start + f.size);
    if (f.method === 0) return new Blob([raw], { type });
    if (f.method !== 8) throw new Error('This ZIP uses an unsupported format.');
    const buf = await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    return new Blob([buf], { type });
  };
  return { names: [...files.keys()], open };
}

if (typeof module !== 'undefined') module.exports = { parseChat, detectOrder, isoDate, hideNumbers, readZip };

/* ---------- Page ---------- */
if (typeof document !== 'undefined') (() => {
  const $ = id => document.getElementById(id);
  const PREVIEW = 150;
  const IMG = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
  let S = null, urls = new Map(), run = 0;

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const status = (t, bad) => { $('status').textContent = t; $('status').classList.toggle('bad', !!bad); };

  async function load(file) {
    status('Reading ' + file.name + '…');
    try {
      let zip = null, text;
      if (/\.zip$/i.test(file.name)) {
        zip = await readZip(file);
        const txts = zip.names.filter(n => /\.txt$/i.test(n));
        const name = txts.find(n => /chat/i.test(n)) || txts[0];
        if (!name) throw new Error('No chat text was found in this ZIP. Choose the file made by “Export chat”.');
        text = await (await zip.open(name)).text();
      } else text = await file.text();
      const msgs = parseChat(text);
      if (!msgs.length) throw new Error('No messages were recognised. Choose the .txt or .zip made by “Export chat” in WhatsApp.');
      let hash = '';
      try {
        const d = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
        hash = [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
      } catch { /* shown on the cover as not calculated */ }
      urls.forEach(u => URL.revokeObjectURL(u));
      urls = new Map();
      const order = detectOrder(msgs);
      S = { name: file.name, size: file.size, zip, msgs, hash };
      $('order').value = order || 'dmy';
      $('orderNote').hidden = !!order;
      const people = [...new Set(msgs.map(m => m.sender).filter(Boolean))];
      $('person').replaceChildren(new Option('Everyone', ''), ...people.map(p => new Option(p, p)));
      ['from', 'to', 'word'].forEach(i => { $(i).value = ''; });
      $('hide').checked = false;
      document.body.classList.add('loaded');
      status(msgs.length.toLocaleString('en') + (msgs.length === 1 ? ' message' : ' messages') + ' read from ' + file.name);
      render();
    } catch (e) { status(e.message || 'The file could not be read.', true); }
  }

  function selected() {
    const o = $('order').value, f = $('from').value, t = $('to').value, p = $('person').value, w = $('word').value.trim().toLowerCase();
    return S.msgs.filter(m => {
      const d = isoDate(m, o);
      return (!f || d >= f) && (!t || d <= t) && (!p || m.sender === p) && (!w || m.text.toLowerCase().includes(w));
    });
  }

  function cover(list) {
    const mask = $('hide').checked ? hideNumbers : x => x, o = $('order').value;
    const c = el('section', 'cover');
    c.append(el('h2', '', $('title').value.trim() || 'WhatsApp conversation record'));
    const dl = el('dl');
    const row = (k, v) => { if (v) dl.append(el('dt', '', k), el('dd', '', v)); };
    row('Reference', $('ref').value.trim());
    row('Prepared by', $('by').value.trim());
    row('Participants', [...new Set(list.map(m => m.sender).filter(Boolean))].map(mask).join(', '));
    if (list.length) row('Period', isoDate(list[0], o) + ' to ' + isoDate(list[list.length - 1], o));
    row('Messages', list.length.toLocaleString('en') + ' of ' + S.msgs.length.toLocaleString('en') + ' in the export');
    const filters = [];
    if ($('from').value) filters.push('from ' + $('from').value);
    if ($('to').value) filters.push('until ' + $('to').value);
    if ($('person').value) filters.push('sender ' + mask($('person').value));
    if ($('word').value.trim()) filters.push('containing “' + $('word').value.trim() + '”');
    if (list.length < S.msgs.length) row('Filters used', filters.join('; ') + '. Gaps in message numbers show where messages were left out.');
    if ($('hide').checked) row('Redaction', 'Phone numbers are hidden except for the last two digits.');
    row('Source file', mask(S.name) + ' (' + S.size.toLocaleString('en') + ' bytes)');
    row('SHA-256', S.hash || 'Not calculated');
    row('Created', new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC');
    c.append(dl, el('p', 'fine', 'Formatted from a chat export supplied by the user. This record does not prove who sent a message or that the export was unaltered. Keep the original export and phone.'));
    return c;
  }

  async function fill(box, list, id) {
    const mask = $('hide').checked ? hideNumbers : x => x, o = $('order').value;
    const frag = document.createDocumentFragment(), jobs = [];
    let day = '', group = null;
    for (const m of list) {
      const d = isoDate(m, o);
      if (d !== day) { group = el('div', 'keep'); group.append(el('h3', 'day', d)); frag.append(group); day = d; }
      const r = el('article', m.sender ? 'msg' : 'msg sys');
      r.append(el('span', 'no', m.no));
      const b = el('div', 'body'), h = el('p', 'meta');
      const n = el('b', '', m.sender ? mask(m.sender) : 'System'); n.dir = 'auto';
      h.append(n, el('time', '', m.stamp));
      const t = el('p', 'text', mask(m.text)); t.dir = 'auto';
      b.append(h, t);
      if (m.file && S.zip) {
        const type = IMG[m.file.split('.').pop().toLowerCase()];
        if (!S.zip.names.includes(m.file)) b.append(el('p', 'fine', 'Attachment is not in the export'));
        else if (type && $('photos').checked) {
          const img = el('img'); img.alt = m.file; b.append(img);
          jobs.push(async () => {
            if (!urls.has(m.file)) urls.set(m.file, URL.createObjectURL(await S.zip.open(m.file, type)));
            img.src = urls.get(m.file);
            await img.decode();
          });
        } else b.append(el('p', 'fine', 'Attachment is in the export'));
      }
      r.append(b);
      // The day heading stays with its first message across PDF pages.
      (group || frag).append(r); group = null;
    }
    box.append(frag);
    let failed = 0;
    for (const j of jobs) {
      if (id !== run) return failed;
      try { await j(); } catch { failed++; }
    }
    return failed;
  }

  async function render(all) {
    if (!S) return false;
    const id = ++run, list = selected(), doc = $('doc');
    doc.replaceChildren(cover(list));
    $('print').disabled = !list.length;
    $('count').textContent = list.length ? list.length.toLocaleString('en') + (list.length === 1 ? ' message' : ' messages') + ' in this PDF' : 'No messages match. Change the filters.';
    const show = all ? list : list.slice(0, PREVIEW), box = el('section', 'msgs');
    doc.append(box);
    if (show.length < list.length) doc.append(el('p', 'more', 'Preview shows the first ' + PREVIEW + '. The PDF includes all ' + list.length.toLocaleString('en') + '.'));
    const failed = await fill(box, show, id);
    if (id !== run) return false;
    if (failed) status(failed + ' photo(s) could not be opened. Check them in the original export.', true);
    return true;
  }

  $('file').onchange = e => { if (e.target.files[0]) load(e.target.files[0]); e.target.value = ''; };
  const drop = $('drop');
  addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('over'); });
  addEventListener('dragleave', () => drop.classList.remove('over'));
  addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('over'); if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); });

  let timer;
  $('opts').addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => render(), 200); });
  $('opts').addEventListener('submit', async e => {
    e.preventDefault();
    clearTimeout(timer);
    $('print').disabled = true; $('print').textContent = 'Preparing…';
    const ok = await render(true);
    $('print').textContent = 'Save as PDF';
    $('print').disabled = false;
    if (!ok) return;
    const old = document.title;
    document.title = $('title').value.trim() || 'chat-record';
    print();
    document.title = old;
    render();
  });
  $('sample').onclick = () => load(new File([[
    '03/11/2026, 10:02 - Messages and calls are end-to-end encrypted.',
    '03/11/2026, 10:04 - Bilal Traders: Assalam o Alaikum, 40 chairs ready hain. Total 120,000.',
    '03/11/2026, 10:06 - Ayesha: وعلیکم السلام، میں نے 60,000 ایڈوانس بھیج دیا ہے۔',
    '03/11/2026, 10:09 - Bilal Traders: Received. Delivery 15 November ko hogi.',
    '16/11/2026, 18:30 - Ayesha: Delivery abhi tak nahi aayi.\nPlease update dein.',
    '17/11/2026, 09:12 - Bilal Traders: माफ़ कीजिए, two more days.',
    '20/11/2026, 11:45 - Ayesha: Mera number +92 300 0000000 hai, call karein.'
  ].join('\n')], 'sample-chat.txt'));

  if (/^https:\/\//.test(SUPPORT_URL)) { $('support').href = SUPPORT_URL; $('support').hidden = false; }
})();
