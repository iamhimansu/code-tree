'use strict';
// Lightweight structure scanner for PHP files (PHP code + embedded HTML).
// Finds "tree nodes" — multi-line ( ) and [ ] in PHP code, and HTML elements —
// and the lines where each of their direct children starts.
// No dependencies, so it can run inside VS Code or plain Node for tests.

const { lineIndex, finalize, skipTrivia } = require('./common');

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link',
  'meta', 'source', 'track', 'wbr', 'param', 'keygen', 'command']);
const RAW = new Set(['script', 'style', 'textarea']);
const CLOSER_OF = { ')': '(', ']': '[', '}': '{' };
// Control keywords whose body may be a single statement without { }.
const CONTROL = new Set(['if', 'elseif', 'for', 'foreach', 'while']);
const TRIVIA = { hashComments: true, stopAtPhpClose: true };

function parse(text, opts) {
  const includeBraces = !!(opts && opts.includeBraces);
  const n = text.length;

  const index = lineIndex(text);
  const { lineOf } = index;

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

  // Brace-less bodies ("if ($x)\n    foo();") become a virtual node whose only
  // child is the next statement. It ends at that statement's ';', or at the
  // '}' of the statement's own block.
  let ctlParenAt = -1;
  let ctlLine = 0; // offset of the '(' right after if/elseif/for/foreach/while
  const top = () => stack[stack.length - 1];
  const maybeBody = (openLine, j) => {
    if (!includeBraces) return;
    const c = text[j];
    if (j >= n || c === '{' || c === ':' || c === ';' || (c === '?' && text[j + 1] === '>')) return;
    stack.push({ kind: 'stmt', openLine, items: [], expect: true, guided: true });
  };
  const closeStatements = (off, onlyFinished) => {
    while (top() && top().kind === 'stmt' && (!onlyFinished || top().items.length > 0)) {
      close(stack.pop(), off);
    }
  };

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
        ctl: i === ctlParenAt ? ctlLine : undefined,
      });
      i++;
      continue;
    }
    if (ch === ')' || ch === ']' || ch === '}') {
      const opener = CLOSER_OF[ch];
      let k = stack.length - 1;
      while (k >= 0 && stack[k].kind !== opener) k--;
      let ctl;
      if (k >= 0) {
        const kept = [];
        for (let t = stack.length - 1; t > k; t--) {
          if (stack[t].kind === 'el') kept.unshift(stack[t]); else close(stack[t], i);
        }
        ctl = stack[k].ctl;
        close(stack[k], i);
        stack.length = k;
        stack.push(...kept);
      }
      // "if (...) {" ends a brace-less body whose statement was that block.
      if (ch === '}') closeStatements(i, true);
      if (ch === ')' && ctl !== undefined) maybeBody(ctl, skipTrivia(text, i + 1, TRIVIA));
      // A finished block ("function x() { ... }") ends a statement/member, so
      // whatever comes next in the enclosing { } block is a new child.
      if (ch === '}' && includeBraces) {
        const top = stack[stack.length - 1];
        if (top && top.kind === '{') top.expect = true;
      }
      i++;
      continue;
    }
    if (ch === ';') closeStatements(i, false);
    if (ch === ',' || (ch === ';' && includeBraces)) {
      const t = top();
      if (t && t.kind !== 'el' && (ch === ',' || t.kind === '{')) t.expect = true;
      i++;
      continue;
    }
    if (/[A-Za-z_]/.test(ch) && !/[\w$\\]/.test(text[i - 1] || '') && !/(->|::)$/.test(text.slice(Math.max(0, i - 3), i).replace(/\?/, ''))) {
      phpToken(i);
      let j = i + 1;
      while (j < n && /\w/.test(text[j])) j++;
      const word = text.slice(i, j).toLowerCase();
      if (CONTROL.has(word)) {
        const k = skipTrivia(text, j, TRIVIA);
        if (text[k] === '(') { ctlParenAt = k; ctlLine = lineOf(i); }
      } else if (word === 'else') {
        const k = skipTrivia(text, j, TRIVIA);
        if (!/^if\b/i.test(text.slice(k, k + 3))) maybeBody(lineOf(i), k);
      }
      i = j;
      continue;
    }
    phpToken(i);
    i++;
  }

  for (let t = stack.length - 1; t >= 0; t--) close(stack[t], n);

  return finalize(text, index, out);
}

module.exports = { parse };
