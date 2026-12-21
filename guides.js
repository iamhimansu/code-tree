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

// Visual column of character index `idx`, with tabs expanded to tab stops.
function visualCol(text, idx, tabSize) {
  let col = 0;
  for (let i = 0; i < idx && i < text.length; i++) {
    col = text[i] === '\t' ? col + tabSize - (col % tabSize) : col + 1;
  }
  return col;
}

// nodes: [{ openLine, childLines: [line, ...] }]
// Returns guides: [{ start: {line, col}, end: {line, col} }] in visual columns,
// so a guide crossing a blank or tab-indented line still lands where it is seen.
function buildGuides(lines, nodes, tabSize = 4) {
  const indentCol = (line) => {
    const text = lines[line] || '';
    return visualCol(text, firstNonWhitespace(text), tabSize);
  };
  const guides = [];
  for (const node of nodes) {
    const parentLine = node.openLine;
    const start = { line: parentLine, col: indentCol(parentLine) };
    for (const childLine of node.childLines) {
      if (childLine <= parentLine) continue;
      guides.push({ start, end: { line: childLine, col: indentCol(childLine) } });
    }
  }
  return guides;
}

// Returns [{ line, anchor, text }]: draw `text` as zero-width content placed
// before character `anchor` of `line`; it starts at that character's visual column.
function buildLineDecorations(lines, guides, tabSize = 4) {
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
    const firstGuideCol = Math.min(...lineGuides.map((g) => Math.min(g.start.col, g.end.col)));
    const lastGuideCol = Math.max(...lineGuides.map((g) => Math.max(g.start.col, g.end.col)));

    const cols = new Array(lastGuideCol + 1).fill(NBSP);
    for (const g of lineGuides) {
      if (line !== g.end.line) {
        if (cols[g.start.col] === NBSP) cols[g.start.col] = VERTICAL;
        else if (cols[g.start.col] === BOTTOM_CORNER) cols[g.start.col] = MIDDLE_CORNER;
      } else {
        for (let c = g.start.col; c <= g.end.col; c++) {
          cols[c] = c === g.start.col ? BOTTOM_CORNER : HORIZONTAL;
        }
      }
    }

    // Never draw over the user's text.
    const textStart = visualCol(text, firstNonWhitespace(text), tabSize);
    const textEnd = visualCol(text, text.length, tabSize);
    for (let c = textStart; c < Math.min(textEnd, cols.length); c++) cols[c] = NBSP;

    // Anchor at the last leading-whitespace character that starts at or before
    // the first guide. A blank or short line anchors at its end, and the guide
    // text pads out from there to the right column.
    const indentEnd = firstNonWhitespace(text);
    let anchor = 0;
    while (anchor < indentEnd && visualCol(text, anchor + 1, tabSize) <= firstGuideCol) anchor++;
    const anchorCol = visualCol(text, anchor, tabSize);

    const out = cols.slice(anchorCol).join('').replace(/\u00a0+$/, '');
    if (out) result.push({ line, anchor, text: out });
  }
  return result;
}

module.exports = { buildGuides, buildLineDecorations, visualCol };
