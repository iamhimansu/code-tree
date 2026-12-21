// Snapshot test: renders every fixture with and without braces mode and
// compares it to test/snapshots/. Run `node test/check.js --update` after an
// intended change, then review the snapshot diff.
const fs = require('fs');
const path = require('path');
const { render } = require('./render');

const fixtures = path.join(__dirname, 'fixtures');
const snapshots = path.join(__dirname, 'snapshots');
const update = process.argv.includes('--update');
fs.mkdirSync(snapshots, { recursive: true });

let failed = 0;
for (const name of fs.readdirSync(fixtures).sort()) {
  for (const braces of [false, true]) {
    const out = render(path.join(fixtures, name), braces);
    const snap = path.join(snapshots, `${name}${braces ? '.braces' : ''}.txt`);
    const label = `${name}${braces ? ' (braces)' : ''}`;
    if (out.includes('⚠')) {
      console.log(`FAIL ${label}: guide drawn over code\n${out.split('\n').filter((l) => l.includes('⚠')).join('\n')}`);
      failed++;
      continue;
    }
    if (update || !fs.existsSync(snap)) {
      fs.writeFileSync(snap, out);
      console.log(`wrote ${label}`);
    } else if (fs.readFileSync(snap, 'utf8') !== out) {
      console.log(`FAIL ${label}: differs from snapshot (node test/render.js test/fixtures/${name}${braces ? ' braces' : ''})`);
      failed++;
    } else {
      console.log(`ok   ${label}`);
    }
  }
}
if (failed) { console.log(`\n${failed} failed`); process.exit(1); }
