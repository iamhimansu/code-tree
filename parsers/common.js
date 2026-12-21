'use strict';
// Helpers shared by the language scanners.

// Returns { lineStarts, lineOf(offset) } for a text.
function lineIndex(text) {
  const lineStarts = [0];
  for (let k = 0; k < text.length; k++) if (text.charCodeAt(k) === 10) lineStarts.push(k + 1);
  const lineOf = (off) => {
    let lo = 0, hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= off) lo = mid; else hi = mid - 1;
    }
    return lo;
  };
  return { lineStarts, lineOf };
}

// Turns closed entries ({ openLine, closeLine, items: [offsets] }) into nodes
// ({ openLine, closeLine, childLines }): the unique lines after the opening
// line where a child starts. Like Flutter, a child only counts when it is the
// first thing on its line.
function finalize(text, index, entries) {
  const { lineStarts, lineOf } = index;
  return entries.map((c) => {
    const seen = new Set();
    const childLines = [];
    for (const off of c.items) {
      const l = lineOf(off);
      if (l <= c.openLine || seen.has(l)) continue;
      if (text.slice(lineStarts[l], off).trim() !== '') continue;
      seen.add(l);
      childLines.push(l);
    }
    childLines.sort((a, b) => a - b);
    return { openLine: c.openLine, closeLine: c.closeLine, childLines };
  }).filter((c) => c.childLines.length > 0);
}

// Index just past the whitespace and comments starting at j.
// lineComment: also treat '#' as a line comment (PHP).
function skipTrivia(text, j, { hashComments = false, stopAtPhpClose = false } = {}) {
  const n = text.length;
  while (j < n) {
    const c = text[j];
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') { j++; continue; }
    if ((c === '/' && text[j + 1] === '/') || (hashComments && c === '#' && text[j + 1] !== '[')) {
      while (j < n && text[j] !== '\n' && !(stopAtPhpClose && text[j] === '?' && text[j + 1] === '>')) j++;
      continue;
    }
    if (c === '/' && text[j + 1] === '*') {
      const e = text.indexOf('*/', j + 2);
      j = e < 0 ? n : e + 2;
      continue;
    }
    break;
  }
  return j;
}

module.exports = { lineIndex, finalize, skipTrivia };
