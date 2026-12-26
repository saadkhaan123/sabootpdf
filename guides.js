// Text of the guides. build.js turns each one into a page.
const a = (u, t) => `<a href="${u}">${t}</a>`;
module.exports = [
{ file: 'guide-print-passport-photo.html', short: 'How to print passport photos at the right size',
  desc: 'Print 2x2 inch or 35x45 mm passport photos at true size: head size, paper, printer settings and how to measure the result.',
  lead: 'Most size problems come from one printer setting. Here is how to get a photo that measures correctly, and when to use a photo shop instead.',
  tool: ['passport-photo.html', 'Open the passport photo maker'],
  body: `
<h2>Check the size your country asks for</h2>
<div class="scroll"><table><thead><tr><th>Passport</th><th>Printed photo</th><th>Chin to top of head</th></tr></thead><tbody>
<tr><td>United States</td><td>2 × 2 inch (51 × 51 mm)</td><td>25 to 35 mm</td></tr>
<tr><td>United Kingdom</td><td>35 × 45 mm</td><td>29 to 34 mm</td></tr></tbody></table></div>
<p>These figures come from the ${a('https://travel.state.gov/en/passports/apply/help/photos.html', 'US State Department')} and ${a('https://www.gov.uk/photos-for-passports/photo-requirements', 'GOV.UK')}. Many other countries use 35 × 45 mm, but head size and background rules differ. Read your passport office’s page before you print.</p>
<h2>Take a photo you can crop</h2>
<ul><li>Stand facing the camera in front of a plain, light wall.</li><li>Use even light from the front, so there is no shadow on your face or the wall.</li><li>Ask someone else to take it from about 1.5 metres away. Selfies distort the face.</li><li>Leave space around your head and shoulders. You can crop space away, but you cannot add it.</li><li>Do not use filters or retouching.</li></ul>
<h2>Make the print sheet</h2>
<ol><li>Open the passport photo maker and choose your photo.</li><li>Pick the photo size and the paper you will print on.</li><li>Zoom and move the photo until your head roughly fills the oval.</li><li>Save the print sheet.</li></ol>
<h2>Print at 100%</h2>
<p>In the print window, choose “Actual size” or a scale of 100%. Turn off “Fit to page”, “Scale to fit” and borderless printing, because each of these changes the size. Use photo paper and the best quality setting. For a US passport, matte and glossy are both accepted.</p>
<h2>Measure before you cut</h2>
<p>Measure one photo with a ruler, then measure from the chin to the top of the head. If the photo is too small or too large, check the scale setting and print again. Do not trim an oversized photo, because the head will still be the wrong size.</p>
<h2>When to use a photo shop</h2>
<p>You can take the saved 4 × 6 inch sheet to most photo shops and ask for a print with no resizing. This usually looks sharper than a home printer. The UK’s ${a('https://www.gov.uk/government/publications/passport-photos-guide-for-photographers/guidance-for-photographers', 'guidance for photographers')} warns that photos printed at home are usually not clear enough, so use a shop or booth for a UK paper application.</p>` },
{ file: 'guide-signature-20kb.html', short: 'How to get a signature under 20 KB for an online form',
  desc: 'Turn a paper signature into a clean JPG under 20 KB, and fix the common reasons online forms reject it.',
  lead: 'A phone photo of a signature is often several megabytes, while many forms accept only 20 KB. This takes a few minutes to fix.',
  tool: ['signature-resize.html', 'Open the signature resizer'],
  body: `
<h2>Read the form’s rules first</h2>
<p>Look for four things near the upload button: the maximum KB, any minimum KB, the width and height in pixels, and the file type. Exam and job forms change these between years, so do not rely on last year’s numbers.</p>
<h2>Sign and take the photo</h2>
<ol><li>Sign on plain white paper with a black or dark blue pen. Some forms ask for one colour only.</li><li>Lay the paper flat in daylight and hold the phone directly above it.</li><li>Keep your phone’s shadow off the paper.</li><li>Crop the photo close to the signature in your phone’s gallery.</li></ol>
<p>Cropping matters most. Empty paper uses up the pixels, so the signature itself ends up tiny.</p>
<h2>Bring it under the limit</h2>
<ol><li>Open the signature resizer and choose the photo.</li><li>Type the form’s KB limit. It starts at 20.</li><li>If the form gives pixel sizes, type the width and height.</li><li>Keep the white background option on, then save the JPG.</li></ol>
<h2>If the form still rejects it</h2>
<div class="scroll"><table><thead><tr><th>Problem</th><th>What to do</th></tr></thead><tbody>
<tr><td>File too large</td><td>Set the limit slightly lower, such as 18 KB for a 20 KB form.</td></tr>
<tr><td>File too small</td><td>The form has a minimum. Enter a larger width and height.</td></tr>
<tr><td>Wrong dimensions</td><td>Enter both width and height exactly as the form lists them.</td></tr>
<tr><td>Wrong file type</td><td>The tool saves JPG. If the form accepts only PNG or PDF, you need a different format.</td></tr>
<tr><td>Signature looks faint</td><td>Sign again with a thicker, darker pen and take the photo in better light.</td></tr></tbody></table></div>
<h2>Keep your signature private</h2>
<p>A clean image of your signature can be misused. Upload it only to the official form, and delete spare copies from shared computers. The SabootPDF resizer works in your browser and does not upload the image.</p>` },
{ file: 'guide-whatsapp-chat-to-pdf.html', short: 'How to save a WhatsApp chat as a PDF',
  desc: 'Export a WhatsApp chat on Android or iPhone and turn it into a dated PDF with photos. Includes what to keep if it may be used as evidence.',
  lead: 'WhatsApp exports a chat as a text or ZIP file, which is hard to read. These steps turn it into a dated, numbered PDF.',
  tool: ['index.html', 'Open the chat to PDF tool'],
  body: `
<h2>Export from Android</h2>
<ol><li>Open the chat and tap the three dots.</li><li>Tap More, then Export chat.</li><li>Choose “Include media” if you want photos, or “Without media” for a smaller file.</li><li>Save the file or send it to yourself.</li></ol>
<h2>Export from iPhone</h2>
<ol><li>Open the chat and tap the contact or group name.</li><li>Tap Export chat.</li><li>Choose whether to include media, then save the ZIP file to Files.</li></ol>
<p>Menus can change, so check ${a('https://faq.whatsapp.com/1180414079177245/', 'WhatsApp’s export instructions')} if yours look different. WhatsApp says view once messages are not exported.</p>
<h2>Turn the export into a PDF</h2>
<ol><li>Open the chat to PDF tool and choose the .zip or .txt file. You do not need to unzip it.</li><li>Check the date format. 03/04 can mean 3 April or March 4, and the tool warns you when it cannot tell.</li><li>Set a date range, sender or word if you need only part of the chat.</li><li>Press “Save as PDF” and choose “Save as PDF” as the printer.</li></ol>
<h2>If you may need it as evidence</h2>
<ul><li>Keep the original export file and do not edit or rename what is inside it.</li><li>Keep the phone and the chat. A PDF can be questioned, and someone may ask to see the original.</li><li>Include the messages before and after the important ones, so the context is clear.</li><li>Note who exported the chat and when.</li></ul>
<p>The PDF lists the SHA-256 fingerprint of the export file. If the file changes later, its fingerprint changes too. This does not prove who wrote a message, and courts have different rules, so ask a lawyer what is accepted where you live.</p>
<h2>Respect other people’s privacy</h2>
<p>A chat contains someone else’s words and often their phone number. Share the PDF only with people who need it, and use “Hide phone numbers” when the numbers do not matter.</p>` }];
