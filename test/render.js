// Prints a file with Code Tree guides overlaid, exactly as the extension draws them.
// Usage: node test/render.js <file.php|file.go> [braces]
// Tabs are expanded to 4 columns, like the editor, so guides line up visually.
// A '⚠' marks a guide character that would land on top of code (a bug).
const fs = require('fs');
const parsers = { php: require('../parsers/php'), go: require('../parsers/go') };
const { buildGuides, buildLineDecorations } = require('../guides');

const TAB = 4;
const expand = (s) => s.replace(/\t/g, ' '.repeat(TAB));

function render(file, includeBraces) {
  const text = fs.readFileSync(file, 'utf8');
  const lines = text.split(/\r?\n/);
  const parser = parsers[file.split('.').pop()] || parsers.php;
  const nodes = parser.parse(text, { includeBraces });
  const decos = new Map(buildLineDecorations(lines, buildGuides(lines, nodes, TAB), TAB).map((d) => [d.line, d]));
  return lines.map((l, n) => {
  const cells = expand(l).split('');
  const d = decos.get(n);
  if (d) {
    // The guide text is zero-width and starts at the anchor's visual column.
    const col = expand(l.slice(0, d.anchor)).length;
    [...d.text].forEach((c, i) => {
      if (c === ' ' || c === '\u00a0') return;
      const cur = cells[col + i];
      cells[col + i] = cur === undefined || cur === ' ' ? c : '⚠';
    });
  }
  return String(n + 1).padStart(3) + ' ' + Array.from(cells, (c) => c ?? ' ').join('');
  }).join('\n') + '\n';
}

module.exports = { render };

if (require.main === module) {
  process.stdout.write(render(process.argv[2], process.argv[3] === 'braces'));
}
