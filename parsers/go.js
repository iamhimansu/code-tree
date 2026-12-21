'use strict';
// Structure scanner for Go.
//
// Always guided:
//   - multi-line ( ) and [ ]: call arguments, parameter lists, and
//     import ( ... ) / const ( ... ) / var ( ... ) / type ( ... ) groups
//   - composite literals: []T{ ... }, map[K]V{ ... }, &Config{ ... }
// With includeBraces, code blocks too: func bodies, if/else/for/switch/select
// (each case: with its own statements), struct and interface types.
//
// Go ends statements at line breaks (automatic semicolons), so a new line
// after a complete statement starts a new child.

const { lineIndex, finalize } = require('./common');

const CLOSER_OF = { ')': '(', ']': '[', '}': '{' };
// A '{' straight after these words opens a block, not a composite literal.
const BLOCK_WORDS = new Set(['struct', 'interface', 'else', 'switch', 'select', 'for']);
// In statements starting with these words, the '{' that ends the header opens
// a block (Go requires composite literals there to be parenthesised).
const HEADER_WORDS = new Set(['if', 'for', 'switch', 'select', 'else']);
const KEYWORDS = new Set(['break', 'case', 'chan', 'const', 'continue', 'default', 'defer', 'else',
  'fallthrough', 'for', 'func', 'go', 'goto', 'if', 'import', 'interface', 'map', 'package', 'range',
  'return', 'select', 'struct', 'switch', 'type', 'var']);
// Keywords after which a line break still ends the statement (Go spec, "Semicolons").
const ENDING_KEYWORDS = new Set(['break', 'continue', 'fallthrough', 'return']);

function parse(text, opts) {
  const includeBraces = !!(opts && opts.includeBraces);
  const n = text.length;
  const index = lineIndex(text);
  const { lineOf } = index;

  const stack = [];
  const out = [];
  let i = 0;

  // Last significant token: 'word' | 'lit' | 'op' | ')' | ']' | '}' | '++' | '--'.
  let last = { kind: 'op', word: '' };
  // Context of the statement being read at the current nesting level.
  let ctx = { stmtWord: '', sawFunc: false };

  const top = () => stack[stack.length - 1];
  const token = (off) => {
    const t = top();
    if (t && t.expect) { t.items.push(off); t.expect = false; }
  };
  const close = (entry, off) => {
    if (!entry.guided || entry.items.length === 0) return;
    out.push({ openLine: entry.openLine, closeLine: lineOf(off), items: entry.items });
  };
  const endStatement = () => {
    const t = top();
    if (t && !(t.kind === 'case' && !t.headerDone)) t.expect = true;
    ctx = { stmtWord: '', sawFunc: false };
  };
  const endsLine = () => {
    const k = last.kind;
    return k === 'lit' || k === ')' || k === ']' || k === '}' || k === '++' || k === '--' ||
      (k === 'word' && (!KEYWORDS.has(last.word) || ENDING_KEYWORDS.has(last.word)));
  };

  while (i < n) {
    const ch = text[i];

    if (ch === '\n') {
      if (endsLine()) { endStatement(); last = { kind: 'op', word: '' }; }
      i++;
      continue;
    }
    if (ch === ' ' || ch === '\t' || ch === '\r') { i++; continue; }

    if (ch === '/' && text[i + 1] === '/') {
      while (i < n && text[i] !== '\n') i++;
      continue;
    }
    if (ch === '/' && text[i + 1] === '*') {
      const e = text.indexOf('*/', i + 2);
      const end = e < 0 ? n : e + 2;
      // A block comment spanning lines acts like a line break (spec).
      if (text.slice(i, end).includes('\n') && endsLine()) { endStatement(); last = { kind: 'op', word: '' }; }
      i = end;
      continue;
    }

    if (ch === '"' || ch === "'") {
      token(i);
      let j = i + 1;
      while (j < n && text[j] !== '\n') {
        if (text[j] === '\\') { j += 2; continue; }
        if (text[j] === ch) { j++; break; }
        j++;
      }
      i = j;
      last = { kind: 'lit', word: '' };
      continue;
    }
    if (ch === '`') {
      token(i);
      const e = text.indexOf('`', i + 1);
      i = e < 0 ? n : e + 1;
      last = { kind: 'lit', word: '' };
      continue;
    }

    if (/[A-Za-z_\u00C0-\uFFFF]/.test(ch)) {
      let j = i + 1;
      while (j < n && /[\w\u00C0-\uFFFF]/.test(text[j])) j++;
      const word = text.slice(i, j);
      const t = top();
      if ((word === 'case' || word === 'default') && !ctx.stmtWord && t && (t.kind === '{' || t.kind === 'case')) {
        // Each case is a node holding the statements that follow it.
        const owner = t.kind === 'case' ? stack[stack.length - 2] : t;
        if (owner && owner.kind === '{' && owner.block) {
          if (t.kind === 'case') close(stack.pop(), i);
          owner.expect = true;
          token(i);
          stack.push({ kind: 'case', openLine: lineOf(i), items: [], expect: false, headerDone: false, guided: includeBraces });
          ctx = { stmtWord: word, sawFunc: false };
          last = { kind: 'word', word };
          i = j;
          continue;
        }
      }
      token(i);
      if (!ctx.stmtWord) { ctx.stmtWord = word; ctx.line = lineOf(i); }
      // "func(...) T {" is a declaration or literal with a body, but in
      // "map[K]func() T{", "[]func()" or "chan func()" it is only part of a type.
      if (word === 'func') {
        ctx.sawFunc = !(last.kind === ']' || (last.kind === 'word' && (last.word === 'chan' || last.word === 'map')) ||
          (last.kind === 'op' && last.word === '*'));
      }
      last = { kind: 'word', word };
      i = j;
      continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(text[i + 1] || ''))) {
      token(i);
      let j = i + 1;
      while (j < n && /[\w.]/.test(text[j])) j++;
      if (!ctx.stmtWord) ctx.stmtWord = '#';
      last = { kind: 'lit', word: '' };
      i = j;
      continue;
    }

    if (ch === '(' || ch === '[' || ch === '{') {
      token(i);
      let block = false;
      if (ch === '{') {
        block = ctx.sawFunc || (last.kind === 'word' && BLOCK_WORDS.has(last.word)) || HEADER_WORDS.has(ctx.stmtWord);
      }
      // A block hangs off the line its statement starts on ("if a &&\n b {").
      const openLine = block && ctx.line !== undefined ? ctx.line : lineOf(i);
      stack.push({
        kind: ch, openLine, items: [], expect: true, block,
        guided: !block || includeBraces, saved: ctx,
      });
      ctx = { stmtWord: '', sawFunc: false };
      last = { kind: 'op', word: ch };
      i++;
      continue;
    }
    if (ch === ')' || ch === ']' || ch === '}') {
      const opener = CLOSER_OF[ch];
      let k = stack.length - 1;
      while (k >= 0 && stack[k].kind !== opener) k--;
      if (k >= 0) {
        for (let t = stack.length - 1; t >= k; t--) close(stack[t], i);
        const closed = stack[k];
        stack.length = k;
        // Back in the enclosing statement ("if x := f(a); ok {", "return T{...}").
        // A finished block ends the func/if part of it.
        ctx = closed.block ? { stmtWord: closed.saved.stmtWord, sawFunc: false } : closed.saved;
      }
      last = { kind: ch, word: '' };
      i++;
      continue;
    }

    if (ch === ',') {
      const t = top();
      if (t && t.kind !== 'case') t.expect = true;
      last = { kind: 'op', word: ',' };
      i++;
      continue;
    }
    if (ch === ':' && text[i + 1] !== '=') {
      const t = top();
      if (t && t.kind === 'case' && !t.headerDone) {
        t.headerDone = true;
        t.expect = true;
        ctx = { stmtWord: '', sawFunc: false };
        last = { kind: 'op', word: ':' };
        i++;
        continue;
      }
    }
    if (ch === ';') {
      // "for i := 0; i < n; i++ {" and "if v, ok := m[k]; ok {" keep their header.
      if (!HEADER_WORDS.has(ctx.stmtWord)) endStatement();
      last = { kind: 'op', word: ';' };
      i++;
      continue;
    }
    if ((ch === '+' || ch === '-') && text[i + 1] === ch) {
      token(i);
      last = { kind: ch + ch, word: '' };
      i += 2;
      continue;
    }

    token(i);
    last = { kind: 'op', word: ch };
    i++;
  }

  for (let t = stack.length - 1; t >= 0; t--) close(stack[t], n);
  return finalize(text, index, out);
}

module.exports = { parse };
