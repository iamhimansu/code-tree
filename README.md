# code-tree

A VS Code extension that draws Flutter-style tree lines (like the Dart extension's
"Flutter UI Guides") for languages that don't have them. **PHP** is supported first.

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
- Optional: `{ }` blocks such as `match` arms and closures (`codeTree.includeBraces`)

Strings, comments, heredoc/nowdoc and `<script>`/`<style>` contents are skipped.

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
| `codeTree.includeBraces` | `false` | Also draw lines for `{ }` blocks |
| `codeTree.languages` | `["php", "blade"]` | Language IDs to draw in |

Tip: VS Code's own bracket-pair guides draw in nearly the same place. To avoid double
lines in PHP only:

```json
"[php]": { "editor.guides.bracketPairs": false }
```

## Layout

- `extension.js` – VS Code glue: decorations, settings, refresh on edit
- `parsers/php.js` – PHP + HTML structure scanner (no dependencies)
- `guides.js` – turns parent→child links into `│ ├ ╰ ─` guide text, shared by all languages
- `test/render.js` – prints a file with the tree drawn in ASCII: `node test/render.js test/fixtures/a.php`
- `scripts/package.sh` – builds the `.vsix` with plain `zip`

## Credits

The guide drawing in `guides.js` follows the Flutter UI Guides from
[Dart-Code](https://github.com/Dart-Code/Dart-Code) (MIT licence), so the lines look the same.
