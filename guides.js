'use strict';
// Turns parsed tree nodes into per-line guide strings, using the same algorithm
// as the Dart extension's "Flutter UI Guides" (Dart-Code, MIT licence):
// one guide per parent -> child link, drawn with box characters in the editor font.

const NBSP = ' ';
const VERTICAL = '│';
const HORIZONTAL = '─';
const BOTTOM_CORNER = '╰';
const MIDDLE_CORNER = '├';

function firstNonWhitespace(text) {
  const m = /\S/.exec(text);
  return m ? m.index : text.length;
}

// nodes: [{ openLine, childLines: [line, ...] }]
// Returns guides: [{ start: {line, ch}, end: {line, ch} }] (character indexes).
function buildGuides(lines, nodes) {
  const guides = [];
  for (const node of nodes) {
    const parentLine = node.openLine;
    const start = { line: parentLine, ch: firstNonWhitespace(lines[parentLine] || '') };
    for (const childLine of node.childLines) {
      if (childLine <= parentLine) continue;
      guides.push({ start, end: { line: childLine, ch: firstNonWhitespace(lines[childLine] || '') } });
    }
  }
  return guides;
}

// Returns [{ line, anchor, text }]: draw `text` as zero-width content placed
// before character `anchor` of `line`.
function buildLineDecorations(lines, guides, tabSize) {
  const byLine = new Map();
  for (const g of guides) {
    for (let l = g.start.line; l <= g.end.line; l++) {
      if (!byLine.has(l)) byLine.set(l, []);
      byLine.get(l).push(g);
    }
  }

  const result = [];
  for (const [line, lineGuides] of byLine) {
    const text = lines[line] || '';
    const firstGuideChar = Math.min(...lineGuides.map((g) => Math.min(g.start.ch, g.end.ch)));
    const lastGuideChar = Math.max(...lineGuides.map((g) => Math.max(g.start.ch, g.end.ch)));
    const lastLineChar = text.length;
    const anchor = Math.max(lastLineChar < firstGuideChar ? 0 : firstGuideChar, 0);

    const chars = new Array(lastGuideChar).fill(NBSP);
    for (const g of lineGuides) {
      if (line !== g.end.line) {
        if (chars[g.start.ch] === NBSP) chars[g.start.ch] = VERTICAL;
        else if (chars[g.start.ch] === BOTTOM_CORNER) chars[g.start.ch] = MIDDLE_CORNER;
      } else {
        for (let c = g.start.ch; c <= g.end.ch; c++) {
          chars[c] = c === g.start.ch ? BOTTOM_CORNER : HORIZONTAL;
        }
      }
    }

    // Never draw over the user's text.
    chars.fill(NBSP, firstNonWhitespace(text), text.length);
    chars.splice(0, anchor);

    // Expand tabs so the guides follow the rendered tab width.
    const out = [];
    for (let i = 0; i < chars.length; i++) {
      out.push(chars[i]);
      if (text[anchor + i] === '\t') {
        const pad = chars[i] === HORIZONTAL || chars[i] === BOTTOM_CORNER || chars[i] === MIDDLE_CORNER
          ? HORIZONTAL : NBSP;
        for (let c = 0; c < tabSize - 1; c++) out.push(pad);
      }
    }
    result.push({ line, anchor, text: out.join('') });
  }
  return result;
}

module.exports = { buildGuides, buildLineDecorations };
