'use strict';
function totals(rows, disc, tax, digits) {
  const p = 10 ** digits, r = x => Math.round((x + Number.EPSILON * Math.sign(x)) * p) / p;
  const lines = rows.map(x => r((+x.qty || 0) * (+x.price || 0)));
  const sub = r(lines.reduce((a, b) => a + b, 0)), off = r(sub * (+disc || 0) / 100), vat = r((sub - off) * (+tax || 0) / 100);
  return { lines, sub, off, vat, due: r(sub - off + vat) };
}
if (typeof module !== 'undefined') module.exports = { totals };

if (typeof document !== 'undefined') (() => {
  const $ = id => document.getElementById(id), KEY = 'sabootpdf-invoice';
  const F = ['heading', 'from', 'to', 'no', 'date', 'due', 'notes', 'cur', 'tax', 'disc'];
  const codes = Intl.supportedValuesOf ? Intl.supportedValuesOf('currency') : ['USD', 'EUR', 'GBP', 'PKR', 'INR', 'AED', 'SAR', 'CAD', 'AUD'];
  $('cur').replaceChildren(...codes.map(c => new Option(c, c)));
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const blank = () => ({ heading: 'Invoice', from: '', to: '', no: '001', date: today(), due: '', notes: '', cur: 'USD', tax: '0', disc: '0', rows: [{ item: '', qty: 1, price: '' }] });

  function addRow(r) {
    const tr = document.createElement('tr');
    for (const [k, label] of [['item', 'Item'], ['qty', 'Quantity'], ['price', 'Price']]) {
      const td = tr.insertCell(), i = document.createElement('input');
      i.dataset.k = k; i.value = r[k]; i.setAttribute('aria-label', label);
      if (k !== 'item') { i.type = 'number'; i.step = 'any'; td.className = 'num'; }
      td.append(i);
    }
    tr.insertCell().className = 'num';
    const td = tr.insertCell(), b = document.createElement('button');
    td.className = 'noprint'; b.type = 'button'; b.textContent = 'Remove'; b.onclick = () => { tr.remove(); update(); };
    td.append(b); $('rows').append(tr);
  }
  const read = () => ({ ...Object.fromEntries(F.map(f => [f, $(f).value])), rows: [...$('rows').rows].map(tr => Object.fromEntries([...tr.querySelectorAll('input')].map(i => [i.dataset.k, i.value]))) });
  function fill(d) { F.forEach(f => { $(f).value = d[f] ?? ''; }); $('rows').replaceChildren(); d.rows.forEach(addRow); update(); }
  function update() {
    const d = read(), nf = new Intl.NumberFormat('en', { style: 'currency', currency: d.cur || 'USD', currencyDisplay: 'code' });
    const t = totals(d.rows, d.disc, d.tax, nf.resolvedOptions().maximumFractionDigits);
    [...$('rows').rows].forEach((tr, i) => { tr.cells[3].textContent = nf.format(t.lines[i]); tr.classList.toggle('empty', !d.rows[i].item.trim() && !d.rows[i].price); });
    // Labels of empty fields are left out of the PDF.
    ['from', 'to', 'no', 'date', 'due', 'notes'].forEach(f => $(f).closest('label').classList.toggle('empty', !$(f).value.trim()));
    const out = [];
    const row = (k, v, c) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = nf.format(v); if (c) a.className = b.className = c; out.push(a, b); };
    if (t.off || t.vat) row('Subtotal', t.sub);
    if (t.off) row(`Discount ${+d.disc}%`, -t.off);
    if (t.vat) row(`Tax ${+d.tax}%`, t.vat);
    row('Total due', t.due, 'due');
    $('totals').replaceChildren(...out);
    try { localStorage.setItem(KEY, JSON.stringify(d)); $('status').textContent = 'Draft saved in this browser'; }
    catch { $('status').textContent = 'Draft not saved: browser storage is off'; }
  }
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* start blank */ }
  fill(d && Array.isArray(d.rows) ? d : blank());
  $('inv').addEventListener('input', update);
  $('add').onclick = () => { addRow({ item: '', qty: 1, price: '' }); update(); };
  let armed;
  $('clear').onclick = () => {
    if (!armed) { $('clear').textContent = 'Press again to clear'; armed = setTimeout(() => { armed = 0; $('clear').textContent = 'Clear invoice'; }, 4000); return; }
    clearTimeout(armed); armed = 0; $('clear').textContent = 'Clear invoice'; fill(blank());
  };
  $('inv').onsubmit = e => { e.preventDefault(); const t = document.title; document.title = 'invoice-' + ($('no').value || '001'); print(); document.title = t; };
})();
