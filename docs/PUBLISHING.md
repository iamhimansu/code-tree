# Publishing a new version

## 1. Bump and build

1. Update `version` in `package.json` and add an entry to `CHANGELOG.md`.
2. Build and commit:

```bash
./scripts/package.sh
git commit -am "Release vX.Y.Z" && git push
```

`scripts/package.sh` writes `code-tree-X.Y.Z.vsix` (ignored by git).

## 2. GitHub Release

Needs the GitHub CLI signed in (`gh auth login`).

```bash
gh release create vX.Y.Z code-tree-X.Y.Z.vsix \
  --title "Code Tree X.Y.Z" \
  --notes "See CHANGELOG.md for what's new. Install: download the .vsix, then run: code --install-extension code-tree-X.Y.Z.vsix"
```

## 3. VS Code Marketplace

### One-time setup

1. Sign in at <https://marketplace.visualstudio.com/manage> with a Microsoft account.
2. Create a publisher with the ID **`iamhimansu`** — it must match `publisher` in
   `package.json`. If that ID is taken, pick another and change `package.json` to match.

### Each release — upload in the browser (no extra tools)

1. Open <https://marketplace.visualstudio.com/manage/publishers/iamhimansu>.
2. First release: **New extension → Visual Studio Code** and choose the `.vsix`.
   Later releases: open the extension's **⋯ menu → Update** and choose the new `.vsix`.
3. Verification takes a few minutes; then it's searchable as **Code Tree** in VS Code.

### Or from the command line

Needs a Personal Access Token from <https://dev.azure.com> (User settings → Personal access
tokens → **All accessible organizations**, scope **Marketplace → Manage**).

```bash
npx @vscode/vsce login iamhimansu
npx @vscode/vsce publish --packagePath code-tree-X.Y.Z.vsix
```

## Optional: Open VSX (for VSCodium, Cursor, etc.)

```bash
npx ovsx publish code-tree-X.Y.Z.vsix -p <open-vsx-token>
```
