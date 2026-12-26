// Writes the three extra tool pages and sitemap.xml. Run: node build.js
const fs = require('fs'), base = 'https://saadkhaan123.github.io/sabootpdf/';
const nav = [['index.html', 'Chat to PDF'], ['image-size.html', 'Image to KB'], ['jpg-to-pdf.html', 'JPG to PDF'], ['invoice.html', 'Invoice']];
const page = (file, title, desc, h1, lead, body, info, script) => fs.writeFileSync(file, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${base + file}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src blob:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<link rel="stylesheet" href="site.css">
</head>
<body>
<header class="top"><a class="brand" href="index.html">SabootPDF</a><nav aria-label="Tools">${nav.map(([f, n]) => `<a href="${f}"${f === file ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></header>
<main>
<div class="noprint"><h1>${h1}</h1><p class="lead">${lead}</p></div>
${body}
<div class="info noprint">${info.map(([h, p]) => `<section><h2>${h}</h2><p>${p}</p></section>`).join('')}</div>
</main>
<footer>SabootPDF tools run on your device. No account and no upload.</footer>
<script src="${script}"></script>
</body>
</html>
`);

page('image-size.html', 'Compress image to 20KB, 50KB, 100KB or 200KB | SabootPDF',
  'Compress a photo or signature to an exact KB limit and pixel size for application forms. Free, and your image is never uploaded.',
  'Compress an image to an exact KB limit', 'Set the limit your form asks for. Photos and signatures are resized on this device and never uploaded.',
  `<div class="panel"><label>Images<input type="file" id="files" accept="image/*" multiple></label>
<div class="fields"><label>Maximum size (KB)<input type="number" id="kb" value="50" min="3" max="20000" list="sizes"></label><datalist id="sizes"><option value="20"><option value="50"><option value="100"><option value="200"><option value="1000"></datalist>
<label>Width (px)<input type="number" id="w" min="10" max="8000" placeholder="Automatic"></label><label>Height (px)<input type="number" id="h" min="10" max="8000" placeholder="Automatic"></label></div>
<label class="check"><input type="checkbox" id="sign">Signature: make the paper background white</label>
<p class="status" id="status" role="status"></p><ul class="list" id="out"></ul></div>`,
  [['Which size should I choose?', 'Use the limit printed on your form. Many forms ask for 20 KB for a signature and 50 to 200 KB for a photo.'], ['What if I set width and height?', 'The image is fitted inside that exact size with white space at the edges, so faces are not stretched.'], ['What format do I get?', 'A JPG file, which most forms accept.']], 'image-size.js');

page('jpg-to-pdf.html', 'JPG to PDF converter, free and private | SabootPDF',
  'Combine JPG, PNG and WebP images into one PDF. Reorder pages, choose A4 or Letter. Free, no sign-up, and your images are never uploaded.',
  'Combine images into one PDF', 'Add JPG, PNG or WebP images, put them in order, and save one PDF. Nothing is uploaded.',
  `<div class="panel"><label>Images<input type="file" id="files" accept="image/*" multiple></label>
<div class="fields"><label>Page size<select id="size"><option value="a4">A4</option><option value="letter">US Letter</option><option value="fit">Same as image</option></select></label>
<label>Quality<select id="q"><option value="0.85">High</option><option value="0.6">Medium, smaller file</option><option value="0.35">Low, smallest file</option></select></label></div>
<ul class="list" id="out"></ul><p class="status" id="status" role="status"></p><button class="main" id="save" disabled>Save PDF</button></div>`,
  [['Can I add more images later?', 'Yes. Choose images again and they are added to the end of the list.'], ['Is there a watermark?', 'No. The PDF contains only your images.']], 'jpg-to-pdf.js');

page('invoice.html', 'Free invoice generator, no sign-up | SabootPDF',
  'Make a clean invoice in any currency and save it as a PDF. Free, no sign-up, no watermark. Your details stay in your browser.',
  'Make an invoice, no sign-up', 'Fill in the invoice below and save it as a PDF. Your draft is saved in this browser as you type.',
  `<form id="inv"><div class="panel noprint"><div class="fields"><label>Currency<select id="cur"></select></label><label>Tax (%)<input type="number" id="tax" min="0" max="100" step="any" value="0"></label><label>Discount (%)<input type="number" id="disc" min="0" max="100" step="any" value="0"></label></div>
<div class="bar"><button class="main">Save as PDF</button><button type="button" id="add">Add item</button><button type="button" id="clear">Clear invoice</button><span id="status" role="status"></span></div></div>
<div class="sheet"><input id="heading" aria-label="Heading" value="Invoice"><div class="cols"><label>From<textarea id="from" placeholder="Your name, address, email"></textarea></label><label>Bill to<textarea id="to" placeholder="Client name and address"></textarea></label>
<div><label>Invoice number<input id="no" value="001"></label><label>Date<input type="date" id="date"></label><label>Due<input type="date" id="due"></label></div></div>
<div class="scroll"><table><thead><tr><th>Item</th><th class="num">Quantity</th><th class="num">Price</th><th class="num">Amount</th><th class="noprint"></th></tr></thead><tbody id="rows"></tbody></table></div>
<dl class="totals" id="totals"></dl><label>Notes and payment details<textarea id="notes" placeholder="How the client should pay"></textarea></label></div></form>`,
  [['Where is my invoice saved?', 'Only in this browser. Clearing browser data removes it, so save a PDF copy. On a shared computer, use “Clear invoice” when you finish.'], ['How do I save the PDF?', 'Press “Save as PDF”, then choose “Save as PDF” as the printer.']], 'invoice.js');

fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${nav.map(([f]) => `<url><loc>${base}${f === 'index.html' ? '' : f}</loc></url>`).join('\n')}\n</urlset>\n`);
