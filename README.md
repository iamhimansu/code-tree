# code-tree

A VS Code extension that draws Flutter-style tree lines (like the Dart extension's
"Flutter UI Guides") for languages that don't have them. Supports **PHP / Blade** and **Go**.

```php
$config = [
├───'name' => 'app',
├───'db' => [
│   ├───'host' => 'localhost',
│   ╰───'opts' => array(
│       ├───'timeout' => 5,
│       ╰───'retry' => 3,
│       ),
│   ],
╰───'debug' => false,
];
```

## What gets lines (PHP / Blade)

- Multi-line arrays: `[ ... ]` and `array( ... )`
- Multi-line call arguments: `foo( ... )`, `->get([ ... ])`, attributes `#[...]`
- HTML elements in PHP templates, including `<?php ... ?>` / `<?= ?>` blocks between them
- Optional (`codeTree.includeBraces`): `{ }` blocks such as class bodies, methods, `match` arms
  and closures, plus **brace-less** bodies like `if ($x)` followed by `foo();` on the next line
  (also `elseif`, `else`, `for`, `foreach`, `while`)

Strings, comments, heredoc/nowdoc and `<script>`/`<style>` contents are skipped.

## What gets lines (Go)

```go
cfg := &Config{
├───Addr: ":8080",
╰───TLS: TLS{
    ╰───Cert: "a.pem",
    },
}
```

- Composite literals: `[]T{ ... }`, `map[K]V{ ... }`, `&Config{ ... }`, nested ones too
- Multi-line call arguments and parameter lists
- `import ( ... )`, `const ( ... )`, `var ( ... )` groups
- Optional (`codeTree.includeBraces`): func bodies, `if` / `else` / `for` / `switch` / `select`
  (each `case:` holds its own statements), `struct` and `interface` types

Raw strings, runes and comments are skipped. Statements end at line breaks, as in Go itself.

## Install

- **Marketplace:** search for **Code Tree** in VS Code's Extensions view (once published).
- **From a release:** download `code-tree-<version>.vsix` from
  [Releases](https://github.com/iamhimansu/code-tree/releases), then:

  ```bash
  code --install-extension code-tree-0.2.1.vsix
  ```

- **From source:**

  ```bash
  ./scripts/package.sh
  code --install-extension code-tree-0.2.1.vsix
  ```

Then run **Developer: Reload Window** in VS Code. New to it? Read the [tutorial](https://github.com/iamhimansu/code-tree/blob/main/docs/TUTORIAL.md). Publishing steps: [docs/PUBLISHING.md](https://github.com/iamhimansu/code-tree/blob/main/docs/PUBLISHING.md).

## Settings

| Setting | Default | |
|---|---|---|
| `codeTree.enabled` | `true` | Turn lines on/off (also: command **Code Tree: Toggle On/Off**) |
| `codeTree.color` | `#A3A3A3` (theme color `codeTree.guides`) | Any CSS color, e.g. `#7aa2f7` |
| `codeTree.includeBraces` | `false` | Also draw lines for code blocks (and brace-less `if`/loops in PHP) |
| `codeTree.languages` | `["php", "blade", "go"]` | Language IDs to draw in |

Tip: VS Code's own bracket-pair guides draw in nearly the same place. To avoid double
lines in PHP only:

```json
"[php]": { "editor.guides.bracketPairs": false }
```

## Layout

- `extension.js` – VS Code glue: decorations, settings, refresh on edit
- `parsers/php.js` – PHP + HTML structure scanner (no dependencies)
- `parsers/go.js` – Go structure scanner
- `parsers/common.js` – line index and helpers shared by the scanners
- `guides.js` – turns parent→child links into `│ ├ ╰ ─` guide text, shared by all languages
- `test/render.js` – prints a file with the tree drawn: `node test/render.js test/fixtures/main.go braces`
- `test/check.js` – snapshot test over every fixture (`npm test`; `node test/check.js --update` after an intended change)
- `scripts/package.sh` – builds the `.vsix` with plain `zip`

## Credits

The guide drawing in `guides.js` follows the Flutter UI Guides from
[Dart-Code](https://github.com/Dart-Code/Dart-Code) (MIT licence), so the lines look the same.
