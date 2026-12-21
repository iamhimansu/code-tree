# Changelog

## 0.3.1
- Guides line up on blank lines and on lines you've just started typing in tab-indented files such as Go. Columns are measured as the editor shows them, not by character count.
- Guides redraw on every edit (files under 50k characters), so they follow new lines as you type instead of lagging behind.

## 0.3.0
- **Go support:** composite literals, multi-line calls and parameter lists, `import`/`const`/`var` groups; with `codeTree.includeBraces`, func bodies, `if`/`for`/`switch`/`select` blocks (each `case:` with its own statements) and `struct`/`interface` types.
- **Brace-less PHP bodies:** `if`, `elseif`, `else`, `for`, `foreach` and `while` followed by a single statement on the next line now get a guide (with `codeTree.includeBraces`).
- Blocks with a multi-line Go `if` header hang off the line the statement starts on.
- Snapshot tests for every fixture (`npm test`).

## 0.2.1
- `{ }` blocks (class bodies, methods, if/else) now get a guide for every member and statement, including ones after a closing `}`.

## 0.2.0
- Guides now render exactly like the Dart extension's Flutter UI Guides: `│ ├ ╰ ─` in the editor font, colour `#A3A3A3` (theme colour `codeTree.guides`).
- A child only counts when it starts its own line, matching Flutter.

## 0.1.0
- First version: PHP and Blade support for multi-line arrays, call arguments, attributes and HTML elements.
