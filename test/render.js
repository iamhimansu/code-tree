// Prints a file with Code Tree guides overlaid, exactly as the extension draws them.
// Usage: node test/render.js <file.php> [braces]
const fs = require('fs');
const php = require('../parsers/php');
const { buildGuides, buildLineDecorations } = require('../guides');

const text = fs.readFileSync(process.argv[2], 'utf8');
const lines = text.split(/\r?\n/);
const nodes = php.parse(text, { includeBraces: process.argv[3] === 'braces' });
const decos = new Map(buildLineDecorations(lines, buildGuides(lines, nodes), 4).map((d) => [d.line, d]));

lines.forEach((l, n) => {
  let row = l;
  const d = decos.get(n);
  if (d) {
    // The guide text is zero-width, so it overlays the characters after the anchor.
    const chars = l.split('');
    [...d.text].forEach((c, i) => {
      if (c !== ' ') chars[d.anchor + i] = (chars[d.anchor + i] === undefined || /\s/.test(chars[d.anchor + i])) ? c : '!';
    });
    row = Array.from(chars, (c) => c ?? ' ').join('');
  }
  console.log(String(n + 1).padStart(3) + ' ' + row);
});
