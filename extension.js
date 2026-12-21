'use strict';
const vscode = require('vscode');
const PARSERS = {
  php: require('./parsers/php'),
  blade: require('./parsers/php'),
  go: require('./parsers/go'),
};
const DEFAULT_LANGUAGES = ['php', 'blade', 'go'];
const { buildGuides, buildLineDecorations } = require('./guides');

const MAX_CHARS = 1_000_000;
const INSTANT_CHARS = 50_000;

let decoType;
const timers = new Map();

function cfg() { return vscode.workspace.getConfiguration('codeTree'); }

function isTarget(doc) {
  return !!PARSERS[doc.languageId] && cfg().get('languages', DEFAULT_LANGUAGES).includes(doc.languageId);
}

function update(editor) {
  if (!editor || !decoType) return;
  const doc = editor.document;
  const c = cfg();
  const text = doc.getText();
  if (!c.get('enabled', true) || !isTarget(doc) || text.length > MAX_CHARS) {
    editor.setDecorations(decoType, []);
    return;
  }

  const tabSize = typeof editor.options.tabSize === 'number' ? editor.options.tabSize : 4;
  const lines = text.split(/\r?\n/);
  const nodes = PARSERS[doc.languageId].parse(text, { includeBraces: c.get('includeBraces', false) });
  const guides = buildGuides(lines, nodes, tabSize);
  const userColor = c.get('color', '');
  const color = userColor || new vscode.ThemeColor('codeTree.guides');

  const decorations = buildLineDecorations(lines, guides, tabSize).map((d) => ({
    range: new vscode.Range(d.line, d.anchor, d.line, d.anchor),
    renderOptions: {
      before: {
        color,
        contentText: d.text,
        fontStyle: 'normal',
        margin: '0 1px 0 -1px',
        width: '0',
      },
    },
  }));
  editor.setDecorations(decoType, decorations);
}

function schedule(editor, delay) {
  const key = editor.document.uri.toString();
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => {
    timers.delete(key);
    for (const e of vscode.window.visibleTextEditors) {
      if (e.document.uri.toString() === key) update(e);
    }
  }, delay));
}

function refreshAll() { vscode.window.visibleTextEditors.forEach((e) => update(e)); }

function activate(context) {
  decoType = vscode.window.createTextEditorDecorationType({
    rangeBehavior: vscode.DecorationRangeBehavior.ClosedClosed,
  });
  context.subscriptions.push(
    decoType,
    vscode.window.onDidChangeVisibleTextEditors(refreshAll),
    vscode.window.onDidChangeTextEditorOptions((e) => update(e.textEditor)),
    vscode.workspace.onDidChangeTextDocument((e) => {
      for (const ed of vscode.window.visibleTextEditors) {
        if (ed.document !== e.document) continue;
        // Redraw at once for normal files, so guides follow new lines as you type.
        if (e.document.getText().length < INSTANT_CHARS) update(ed);
        else schedule(ed, 100);
      }
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('codeTree')) refreshAll();
    }),
    vscode.commands.registerCommand('codeTree.toggle', async () => {
      const on = cfg().get('enabled', true);
      await cfg().update('enabled', !on, vscode.ConfigurationTarget.Global);
      vscode.window.setStatusBarMessage(`Code Tree ${on ? 'off' : 'on'}`, 2000);
    }),
  );
  refreshAll();
}

function deactivate() { for (const t of timers.values()) clearTimeout(t); }

module.exports = { activate, deactivate };
