// Run: node test.js
const assert = require('assert'), zlib = require('zlib');
const { parseChat, detectOrder, isoDate, hideNumbers, readZip } = require('./app.js');

let m = parseChat('12/25/23, 9:41\u202fPM - Ali: hi\nsecond line\n12/26/23, 9:00 AM - Messages are encrypted.\n12/26/23, 9:01 AM - Ali: IMG-1.jpg (file attached)');
assert.equal(m.length, 3);
assert.equal(m[0].text, 'hi\nsecond line');
assert.equal(m[0].ap, 'p');
assert.equal(m[1].sender, '');
assert.equal(m[2].file, 'IMG-1.jpg');
assert.equal(detectOrder(m), 'mdy');
assert.equal(isoDate(m[0], 'mdy'), '2023-12-25');

m = parseChat('[25/12/2023, 21:41:05] Sara: سلام\r\n\u200e[26/12/2023, 08:00:00] Sara: \u200e<attached: 0001-PHOTO.jpg>\r\n');
assert.equal(m.length, 2);
assert.equal(m[0].text, 'سلام');
assert.equal(m[0].stamp, '25/12/2023, 21:41:05');
assert.equal(m[1].file, '0001-PHOTO.jpg');
assert.equal(detectOrder(m), 'dmy');

m = parseChat('٢٥/١٢/٢٠٢٣، ٩:٤١ م - علي: مرحبا');
assert.equal(m[0].sender, 'علي');
assert.equal(isoDate(m[0], 'dmy'), '2023-12-25');
assert.equal(detectOrder(parseChat('01/02/2024, 10:00 - A: x')), '');
assert.equal(hideNumbers('call +92 300 1234567 ok'), 'call [number hidden 67] ok');
assert.equal(hideNumbers('Rs 120,000'), 'Rs 120,000');

// Build a small ZIP with one deflated and one stored file.
function zip(files) {
  const a = [], c = []; let off = 0;
  for (const [name, data, method] of files) {
    const n = Buffer.from(name), d = method ? zlib.deflateRawSync(data) : data, h = Buffer.alloc(30), e = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(method, 8); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    e.writeUInt32LE(0x02014b50, 0); e.writeUInt16LE(method, 10); e.writeUInt32LE(d.length, 20); e.writeUInt32LE(data.length, 24); e.writeUInt16LE(n.length, 28); e.writeUInt32LE(off, 42);
    a.push(h, n, d); c.push(e, n); off += 30 + n.length + d.length;
  }
  const cd = Buffer.concat(c), z = Buffer.alloc(22);
  z.writeUInt32LE(0x06054b50, 0); z.writeUInt16LE(files.length, 8); z.writeUInt16LE(files.length, 10); z.writeUInt32LE(cd.length, 12); z.writeUInt32LE(off, 16);
  return new Blob([...a, cd, z]);
}
const { totals } = require('./invoice.js'), { buildPdf } = require('./jpg-to-pdf.js');
assert.deepEqual(totals([{ qty: 3, price: 19.99 }, { qty: 1, price: 0.1 }], 10, 5, 2), { lines: [59.97, 0.1], sub: 60.07, off: 6.01, vat: 2.7, due: 56.76 });
{ // every xref offset must point at its object
  const pdf = Buffer.concat(buildPdf([{ bytes: Buffer.from([255, 216, 255]), w: 10, h: 20 }, { bytes: Buffer.from([1]), w: 20, h: 10 }], 'a4').map(b => Buffer.from(b)));
  const s = pdf.toString('latin1'), x = +/startxref\n(\d+)/.exec(s)[1];
  assert.equal(s.slice(x, x + 4), 'xref');
  [...s.slice(x).matchAll(/(\d{10}) 00000 n/g)].forEach((m, i) => assert(s.startsWith(i + 1 + ' 0 obj', +m[1])));
}
const { makeQr, rs, wifi } = require('./qr-code.js'), { layout, setDpi } = require('./passport-photo.js');
// Published worked example: "HELLO WORLD", version 1-M.
assert.deepEqual(rs([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10), [196, 35, 39, 119, 235, 215, 231, 226, 93, 23]);
assert.equal(makeQr('a').length, 21);
assert.equal(makeQr('x'.repeat(2331)).length, 177);
assert.throws(() => makeQr('x'.repeat(2332)));
assert.equal(wifi('a;b', 'p:1', 'WPA'), 'WIFI:T:WPA;S:a\\;b;P:p\\:1;;');
assert.equal(layout(50.8, 50.8, 101.6, 152.4).n, 2);
assert.equal(layout(35, 45, 101.6, 152.4).n, 6);
assert.deepEqual([...setDpi(new Uint8Array([255, 216, 255, 224, 0, 16, 74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1]))].slice(13), [1, 1, 44, 1, 44]);
(async () => {
  const z = await readZip(zip([['_chat.txt', Buffer.from('سلام '.repeat(500)), 8], ['a.jpg', Buffer.from([1, 2, 3]), 0]]));
  assert.deepEqual(z.names, ['_chat.txt', 'a.jpg']);
  assert.equal(await (await z.open('_chat.txt')).text(), 'سلام '.repeat(500));
  assert.equal((await z.open('a.jpg')).size, 3);
  await assert.rejects(readZip(new Blob(['nope'])));
  console.log('All tests passed');
})();
