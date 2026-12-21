# Using Code Tree

Code Tree draws Flutter-style tree lines in PHP files, so you can see at a glance what is
nested inside what — the same `│ ├ ╰ ─` guides the Dart extension shows for Flutter widgets.

## 1. Install

**From the VS Code Marketplace** (once published): open the Extensions view
(<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd>), search for **Code Tree**, click **Install**.

**From a `.vsix` file:** download `code-tree-<version>.vsix` from the
[Releases page](https://github.com/iamhimansu/code-tree/releases), then either

- run `code --install-extension code-tree-0.2.1.vsix`, or
- in VS Code open the Extensions view → **⋯** menu → **Install from VSIX…** and pick the file.

Then run **Developer: Reload Window** (<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>).

## 2. Open a PHP or Go file

Lines appear on their own in any file whose language mode is **PHP** (or **Blade**). The
language mode is shown at the right of the status bar — click it to change it if a file
isn't detected.

## 3. Reading the lines

| Mark | Meaning |
|---|---|
| `│` | The parent above continues — more children follow further down |
| `├───` | A child of the parent above, with more siblings after it |
| `╰───` | The last child of that parent |

Each guide starts under the first character of the parent's line and ends right before
the child, so you can follow any line up to its parent.

### Arrays and function arguments

```text
<?php
$config = [
├───'name' => 'app',
├───'db' => [
│   ├───'host' => 'localhost',
│   ╰───'options' => array(
│       ├───'timeout' => 5,
│       ╰───'retry' => 3,
│       ),
│   ],
╰───'debug' => false,
];

return view('home', [
├───'user' => $user,
╰───'items' => $items,
]);
```

### HTML templates

HTML elements nest just like arrays, and `<?php … ?>` blocks between them count as children.

```text
<ul class="menu">
├───<?php foreach ($items as $item): ?>
├───────<li>
│       ╰───<a href="<?= $item['url'] ?>">
│           ╰───<?= $item['label'] ?>
│           </a>
│       </li>
╰───<?php endforeach; ?>
</ul>
```

### Classes and methods

With `codeTree.includeBraces` on, `{ }` blocks get lines too: class members, statements
in methods, and `if` / `else` bodies.

```text
<?php
class Zero {
├───private $count = 0;
│
├───public function show() {
│   ├───if ($this->count) {
│   │   ╰───notify();
│   │   } else {
│   │   ╰───reset();
│   │   }
│   ╰───return [
│       ╰───'count' => $this->count,
│       ];
│   }
│
╰───public function hide(): void {
    }
}
```

### `if` without braces

PHP lets an `if`, `elseif`, `else`, `for`, `foreach` or `while` take a single statement
without `{ }`. With `codeTree.includeBraces` on, that statement hangs off its keyword too:

```text
├───if ($x > 1)
│   ╰───return 'big';
├───elseif ($x === 1)
│   ╰───return 'one';
├───else
│   ╰───return 'small';
│
╰───foreach ($items as $item)
    ╰───if ($item)
        ╰───echo $item;
```

One-line forms (`if ($x) foo();`) and the template syntax (`if ($x):` … `endif;`) get no extra line.

### Go

Go files work the same way. Composite literals always get lines; turn on
`codeTree.includeBraces` for func bodies, `if` / `for` / `switch` blocks and `struct` types.

```text
func main() {
├───servers := []Server{
│   ├───{
│   │   ├───Name:  "api",
│   │   ╰───Ports: []int{80, 443},
│   │   },
│   ╰───{Name: "db", Ports: []int{5432}},
│   }
╰───switch name {
    case "X":
    ├───fmt.Println("x")
    ╰───fmt.Println("again")
    }
}
```

## 4. Settings

Open settings (<kbd>Cmd</kbd>+<kbd>,</kbd>) and search for **Code Tree**, or add these to
your `settings.json`:

```jsonc
{
  "codeTree.enabled": true,          // show the lines
  "codeTree.includeBraces": true,    // also draw lines for class / method / if bodies
  "codeTree.color": "",              // e.g. "#7aa2f7"; empty = theme colour (#A3A3A3)
  "codeTree.languages": ["php", "blade", "go"]
}
```

You can also set the colour per theme with `workbench.colorCustomizations`:

```jsonc
"workbench.colorCustomizations": {
  "codeTree.guides": "#6b7280"
}
```

## 5. Turn it on and off

<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> → **Code Tree: Toggle On/Off**.

## 6. Troubleshooting

| What you see | Fix |
|---|---|
| No lines at all | Check the status bar says **PHP**, that `codeTree.enabled` is on, then **Developer: Reload Window**. Files over 1 MB are skipped. |
| Double lines | VS Code's own bracket guides draw in the same spot. Turn them off for PHP: `"[php]": { "editor.guides.bracketPairs": false }` |
| No lines in a class | Turn on `codeTree.includeBraces`. |
| A child isn't connected | Code Tree only links a child that starts its own line, like Flutter. Put it on a new line. |
| Lines slightly off in tab-indented files | Make sure the file's tab size (status bar) matches how the file was written. |
