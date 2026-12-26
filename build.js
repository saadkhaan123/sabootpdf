// Writes every page except index.html, whose menu it updates and sitemap.xml. Run: node build.js
const fs = require('fs'), base = 'https://saadkhaan123.github.io/sabootpdf/';
const nav = [['index.html', 'Chat to PDF'], ['image-size.html', 'Image to KB'], ['signature-resize.html', 'Signature'], ['jpg-to-pdf.html', 'JPG to PDF'], ['invoice.html', 'Invoice'], ['passport-photo.html', 'Passport photo'], ['qr-code.html', 'QR code'], ['guides.html', 'Guides']];
const guides = require('./guides.js');
const page = (file, title, desc, h1, lead, body, info, script) => fs.writeFileSync(file, `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${desc}">
<link rel="canonical" href="${base + file}">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'none'; form-action 'none'; base-uri 'none'">
<meta property="og:type" content="website"><meta property="og:site_name" content="SabootPDF">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${base + file}">
<meta property="og:image" content="https://saadkhaan123.github.io/sabootpdf/share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="site.css">
</head>
<body>
<header class="top"><a class="brand" href="index.html">SabootPDF</a><nav aria-label="Tools">${nav.map(([f, n]) => `<a href="${f}"${f === file ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav></header>
<main>
<div class="noprint"><h1>${h1}</h1><p class="lead">${lead}</p></div>
${body}
<div class="info noprint">${info.map(([h, p]) => `<section><h2>${h}</h2><p>${p}</p></section>`).join('')}</div>
</main>
<footer>SabootPDF tools run on your device. No account and no upload. <a href="privacy.html">Privacy and contact</a></footer>
${script ? `<script src="${script}"></script>` : ''}
</body>
</html>
`);

const imageForm = (kb, w, h, sign) => `<div class="panel"><label>Images<input type="file" id="files" accept="image/*" multiple></label>
<div class="fields"><label>Maximum size (KB)<input type="number" id="kb" value="${kb}" min="3" max="20000" list="sizes"></label><datalist id="sizes"><option value="20"><option value="50"><option value="100"><option value="200"><option value="1000"></datalist>
<label>Width (px)<input type="number" id="w" value="${w}" min="10" max="8000" placeholder="Automatic"></label><label>Height (px)<input type="number" id="h" value="${h}" min="10" max="8000" placeholder="Automatic"></label></div>
<label class="check"><input type="checkbox" id="sign"${sign ? ' checked' : ''}>Signature: make the paper background white</label>
<p class="status" id="status" role="status"></p><ul class="list" id="out"></ul></div>`;

page('image-size.html', 'Compress image to 20KB, 50KB, 100KB or 200KB | SabootPDF',
  'Compress a photo or signature to an exact KB limit and pixel size for application forms. Free, and your image is never uploaded.',
  'Compress an image to an exact KB limit', 'Set the limit your form asks for. Photos and signatures are resized on this device and never uploaded.',
  imageForm(50, '', '', false),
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

page('signature-resize.html', 'Resize signature to 20KB with a white background | SabootPDF',
  'Turn a phone photo of your signature into a clean JPG under 20KB for online forms. Whitens the paper and sets exact pixels. Never uploaded.',
  'Resize a signature to 20 KB', 'Take a photo of your signature. This page whitens the paper and brings the file under the limit, without uploading it.',
  imageForm(20, '', '', true),
  [['How do I get a clear signature?', 'Sign with a dark pen on plain white paper. Take the photo in even light from directly above, then crop close to the signature.'], ['My form asks for exact pixels', 'Type the width and height from the form. The signature is fitted inside without stretching.'], ['Step-by-step help', '<a href="guide-signature-20kb.html">How to get a signature under 20 KB</a>'], ['The form still rejects the file', 'Some forms also set a minimum size. Raise the KB limit or the pixel size, and check that the form accepts JPG.']], 'image-size.js');

page('passport-photo.html', 'Passport photo maker: 2x2 inch and 35x45 mm, free | SabootPDF',
  'Crop a photo to passport size and get a 4x6 or A4 print sheet. 2x2 inch, 35x45 mm or custom. Free, and your photo is never uploaded.',
  'Make a passport photo and print sheet', 'Crop your photo to the right size and save a sheet of copies to print. Your photo never leaves this device.',
  `<form class="panel" id="form"><label>Photo<input type="file" id="file" accept="image/*"></label>
<div class="fields"><label>Photo size<select id="size"><option value="35x45">35 × 45 mm (UK, EU, Pakistan and others)</option><option value="50.8x50.8">2 × 2 inch (US)</option><option value="custom">Custom size</option></select></label>
<label>Print sheet<select id="paper"><option value="101.6x152.4">4 × 6 inch</option><option value="127x177.8">5 × 7 inch</option><option value="210x297">A4</option></select></label></div>
<div class="fields" id="custom" hidden><label>Width (mm)<input type="number" id="cw" min="15" max="100" step="any" value="35"></label><label>Height (mm)<input type="number" id="ch" min="15" max="100" step="any" value="45"></label></div>
<div class="photo" id="editor" hidden><canvas id="view" aria-label="Photo preview. Drag to move, or use the sliders."></canvas><div><label>Zoom<input type="range" id="zoom" min="1" max="4" step="0.01" value="1"></label><label>Left and right<input type="range" id="x" min="0" max="100" step="0.1" value="50"></label><label>Up and down<input type="range" id="y" min="0" max="100" step="0.1" value="50"></label><label class="check"><input type="checkbox" id="guide" checked>Show face guide (not saved)</label></div></div>
<p class="status" id="status" role="status"></p><div class="bar"><button type="button" class="main" id="sheet">Save print sheet</button><button type="button" id="one">Save one photo</button></div></form>`,
  [['How do I print it at the right size?', 'Print the sheet on matching paper at 100% or “Actual size”. Turn off “Fit to page”, then measure one photo before cutting.'], ['Will my photo be accepted?', 'This tool sets the size only. Head size, background, lighting and age of the photo also matter, so check the official rules for your country. The oval is a rough guide.'], ['Printing help', '<a href="guide-print-passport-photo.html">How to print passport photos at the right size</a>'], ['Does it change my face or background?', 'No. Many passport offices reject edited photos, so it only crops and resizes.']], 'passport-photo.js');

page('qr-code.html', 'Free QR code generator that never expires | SabootPDF',
  'Make a QR code for a link, text or Wi-Fi. It never expires, has no sign-up and no tracking. Save as PNG or SVG.',
  'Make a QR code that never expires', 'For a link, text or your Wi-Fi. The code holds your content directly, so it does not depend on this site.',
  `<form class="panel" id="form"><div class="fields"><label>Type<select id="kind"><option value="text">Link or text</option><option value="wifi">Wi-Fi</option></select></label></div>
<div id="textBox"><label>Link or text<textarea id="text" rows="3" placeholder="https://example.com"></textarea></label></div>
<div class="fields" id="wifiBox" hidden><label>Network name<input id="ssid" autocomplete="off"></label><label>Security<select id="sec"><option value="WPA">WPA / WPA2 / WPA3</option><option value="nopass">No password</option></select></label><label id="passBox">Wi-Fi password<input id="pass" autocomplete="off"></label></div>
<canvas id="qr" hidden role="img" aria-label="Your QR code"></canvas><p class="status" id="status" role="status"></p><div class="bar"><button type="button" class="main" id="png" disabled>Save PNG</button><button type="button" id="svg" disabled>Save SVG for print</button></div></form>`,
  [['Can I change the link later?', 'No. The content is fixed inside the code. To change it, make a new code.'], ['How large should I print it?', 'At least 2 × 2 cm for close scanning, and larger for posters. Keep the white border, and test it with your phone before printing many copies.'], ['Is my Wi-Fi password sent anywhere?', 'No. The code is made on this device. Anyone who scans the printed code can read the password.']], 'qr-code.js');

page('privacy.html', 'Privacy and contact | SabootPDF', 'How SabootPDF handles your files: they are processed in your browser and never uploaded.',
  'Privacy and contact', 'Your chats, images and invoices are processed in your browser. SabootPDF never receives them.', '',
  [['What is stored', 'Only your invoice draft, in your own browser. “Clear invoice” resets it, and clearing browser data removes it. Chats and images are not stored.'], ['Tracking', 'SabootPDF sets no cookies and has no ads or analytics.'], ['Hosting', 'The site is hosted on GitHub Pages. GitHub may log visitor IP addresses for security. See the <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub privacy statement</a>.'], ['Contact', 'Report a problem on <a href="https://github.com/saadkhaan123/sabootpdf/issues">GitHub Issues</a>. That page is public, so do not post chats or personal files there.']], '');

const link = g => `<li><a href="${g.file}">${g.short}</a><p>${g.desc}</p></li>`;
page('guides.html', 'Guides: passport photos, signatures and WhatsApp chats | SabootPDF', 'Step-by-step guides for printing passport photos, shrinking a signature and saving a WhatsApp chat as a PDF.',
  'Guides', 'Short, practical steps for the jobs people use these tools for.', `<ul class="panel guides">${guides.map(link).join('')}</ul>`, [], '');
for (const g of guides) page(g.file, g.short + ' | SabootPDF', g.desc, g.short, g.lead,
  `<article class="panel text"><p><a href="${g.tool[0]}">${g.tool[1]}</a>. It is free and runs in your browser.</p>${g.body}
<h2>More guides</h2><ul>${guides.filter(x => x !== g).map(x => `<li><a href="${x.file}">${x.short}</a></li>`).join('')}</ul></article>`, [], '');

// Keep the home page menu in step with the other pages.
const home = fs.readFileSync('index.html', 'utf8');
fs.writeFileSync('index.html', home.replace(/<nav aria-label="Tools">.*?<\/nav>/s, () => `<nav aria-label="Tools">${nav.map(([f, n]) => `<a href="${f}"${f === 'index.html' ? ' aria-current="page"' : ''}>${n}</a>`).join('')}</nav>`));

fs.writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...nav, ...guides.map(g => [g.file]), ['privacy.html']].map(([f]) => `<url><loc>${base}${f === 'index.html' ? '' : f}</loc></url>`).join('\n')}\n</urlset>\n`);
