'use strict';
// Lightweight structure scanner for PHP files (PHP code + embedded HTML).
// Finds "tree nodes" — multi-line ( ) and [ ] in PHP code, and HTML elements —
// and the lines where each of their direct children starts.
// No dependencies, so it can run inside VS Code or plain Node for tests.

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
  'meta', 'source', 'track', 'wbr', 'param', 'keygen', 'command']);
const RAW = new Set(['script', 'style', 'textarea']);
const CLOSER_OF = { ')': '(', ']': '[', '}': '{' };

function parse(text, opts) {
  const includeBraces = !!(opts && opts.includeBraces);
  const n = text.length;

  const lineStarts = [0];
  for (let k = 0; k < n; k++) if (text.charCodeAt(k) === 10) lineStarts.push(k + 1);
  const lineOf = (off) => {
    let lo = 0, hi = lineStarts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (lineStarts[mid] <= off) lo = mid; else hi = mid - 1;
    }
    return lo;
  };

  const stack = [];
  const out = [];
  let i = 0;
  let mode = 'html';
  let inText = false;

  const close = (entry, off) => {
    if (!entry.guided || entry.items.length === 0) return;
    out.push({ openLine: entry.openLine, closeLine: lineOf(off), items: entry.items });
  };
  const nearestEl = () => {
    for (let k = stack.length - 1; k >= 0; k--) if (stack[k].kind === 'el') return stack[k];
    return null;
  };
  const htmlItem = (off) => { const el = nearestEl(); if (el) el.items.push(off); };
  const phpToken = (off) => {
    const top = stack[stack.length - 1];
    if (top && top.kind !== 'el' && top.expect) { top.items.push(off); top.expect = false; }
  };
  const skipPhpBlock = (j) => { const e = text.indexOf('?>', j); return e < 0 ? n : e + 2; };

  const openTagRe = /<([A-Za-z][\w:.\-]*)/y;
  const closeTagRe = /<\/([A-Za-z][\w:.\-]*)[^>]*>?/y;
  const heredocRe = /<<<[ \t]*(["']?)([A-Za-z_]\w*)\1\r?\n/y;

  while (i < n) {
    const ch = text[i];

    if (mode === 'html') {
      if (ch === '<') {
        if (text.startsWith('<?', i)) {
          htmlItem(i); inText = false;
          i += text.startsWith('<?php', i) ? 5 : text.startsWith('<?=', i) ? 3 : 2;
          mode = 'php';
          continue;
        }
        if (text.startsWith('<!--', i)) {
          const e = text.indexOf('-->', i + 4);
          i = e < 0 ? n : e + 3; inText = false;
          continue;
        }
        if (text[i + 1] === '!') {
          htmlItem(i); inText = false;
          const e = text.indexOf('>', i);
          i = e < 0 ? n : e + 1;
          continue;
        }
        closeTagRe.lastIndex = i;
        let m = closeTagRe.exec(text);
        if (m) {
          inText = false;
          const name = m[1].toLowerCase();
          let k = stack.length - 1;
          while (k >= 0 && !(stack[k].kind === 'el' && stack[k].name === name)) k--;
          if (k >= 0) {
            const kept = [];
            for (let t = stack.length - 1; t > k; t--) {
              if (stack[t].kind === 'el') close(stack[t], i); else kept.unshift(stack[t]);
            }
            close(stack[k], i);
            stack.length = k;
            stack.push(...kept);
          }
          i += m[0].length;
          continue;
        }
        openTagRe.lastIndex = i;
        m = openTagRe.exec(text);
        if (m) {
          inText = false;
          htmlItem(i);
          const name = m[1].toLowerCase();
          let j = i + m[0].length;
          let quote = null;
          while (j < n) {
            const c = text[j];
            if (c === '<' && text[j + 1] === '?') { j = skipPhpBlock(j + 2); continue; }
            if (quote) { if (c === quote) quote = null; j++; continue; }
            if (c === '"' || c === "'") { quote = c; j++; continue; }
            if (c === '>') break;
            j++;
          }
          const selfClosing = text[j - 1] === '/';
          const entry = { kind: 'el', name, openLine: lineOf(i), items: [], guided: true };
          i = Math.min(n, j + 1);
          if (VOID.has(name) || selfClosing) continue;
          if (RAW.has(name)) {
            const re = new RegExp('</' + name + '\\s*>', 'ig');
            re.lastIndex = i;
            const e = re.exec(text);
            i = e ? e.index + e[0].length : n;
            continue;
          }
          stack.push(entry);
          continue;
        }
        // A bare '<' (e.g. "{{ $a < $b }}") is just text.
      }
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i++; continue; }
      if (!inText) { htmlItem(i); inText = true; }
      i++;
      continue;
    }

    // ---- PHP mode ----
    if (ch === '?' && text[i + 1] === '>') { i += 2; mode = 'html'; inText = false; continue; }
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i++; continue; }

    if ((ch === '#' && text[i + 1] !== '[') || (ch === '/' && text[i + 1] === '/')) {
      let j = i;
      while (j < n && text[j] !== '\n' && !(text[j] === '?' && text[j + 1] === '>')) j++;
      i = j;
      continue;
    }
    if (ch === '/' && text[i + 1] === '*') {
      const e = text.indexOf('*/', i + 2);
      i = e < 0 ? n : e + 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      phpToken(i);
      let j = i + 1;
      while (j < n) {
        if (text[j] === '\\') { j += 2; continue; }
        if (text[j] === ch) { j++; break; }
        j++;
      }
      i = j;
      continue;
    }
    if (ch === '<' && text.startsWith('<<<', i)) {
      heredocRe.lastIndex = i;
      const m = heredocRe.exec(text);
      if (m) {
        phpToken(i);
        const endRe = new RegExp('^[ \\t]*' + m[2] + '\\b', 'gm');
        endRe.lastIndex = i + m[0].length;
        const e = endRe.exec(text);
        i = e ? e.index + e[0].length : n;
        continue;
      }
    }
    if (ch === '(' || ch === '[' || ch === '{') {
      phpToken(i);
      stack.push({
        kind: ch, openLine: lineOf(i), items: [], expect: true,
        guided: ch !== '{' || includeBraces,
      });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']' || ch === '}') {
      const opener = CLOSER_OF[ch];
      let k = stack.length - 1;
      while (k >= 0 && stack[k].kind !== opener) k--;
      if (k >= 0) {
        const kept = [];
        for (let t = stack.length - 1; t > k; t--) {
          if (stack[t].kind === 'el') kept.unshift(stack[t]); else close(stack[t], i);
        }
        close(stack[k], i);
        stack.length = k;
        stack.push(...kept);
      }
      // A finished block ("function x() { ... }") ends a statement/member, so
      // whatever comes next in the enclosing { } block is a new child.
      if (ch === '}' && includeBraces) {
        const top = stack[stack.length - 1];
        if (top && top.kind === '{') top.expect = true;
      }
      i++;
      continue;
    }
    if (ch === ',' || (ch === ';' && includeBraces)) {
      const top = stack[stack.length - 1];
      if (top && top.kind !== 'el' && (ch === ',' || top.kind === '{')) top.expect = true;
      i++;
      continue;
    }
    phpToken(i);
    i++;
  }

  for (let t = stack.length - 1; t >= 0; t--) close(stack[t], n);

  // Child lines: unique lines (after the opening line) where a child starts.
  return out.map((c) => {
    const seen = new Set();
    const childLines = [];
    for (const off of c.items) {
      const l = lineOf(off);
      if (l <= c.openLine || seen.has(l)) continue;
      // Like Flutter, a child only counts when it is the first thing on its line.
      if (text.slice(lineStarts[l], off).trim() !== '') continue;
      seen.add(l);
      childLines.push(l);
    }
    childLines.sort((a, b) => a - b);
    return { openLine: c.openLine, closeLine: c.closeLine, childLines };
  }).filter((c) => c.childLines.length > 0);
}

module.exports = { parse };
