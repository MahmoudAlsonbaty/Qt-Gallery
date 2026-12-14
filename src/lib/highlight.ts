// A tiny QML highlighter for the live code panes. It is small enough to run on every
// keystroke and uses the same palette as the site's Shiki theme.

const KEYWORDS = new Set([
  'import', 'property', 'signal', 'function', 'readonly', 'required', 'default', 'alias',
  'var', 'let', 'const', 'if', 'else', 'return', 'for', 'while', 'new', 'as', 'pragma',
  'component', 'enum', 'on',
]);
const LITERALS = new Set(['true', 'false', 'null', 'undefined', 'parent', 'this']);
const TYPES = new Set(['int', 'real', 'bool', 'string', 'color', 'url', 'list', 'double', 'date', 'point', 'rect', 'size']);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const TOKEN =
  /(\/\/.*$|\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][\w]*)|(\s+)|(.)/gm;

export function highlightLine(line: string): string {
  let out = '';
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  const rest = (i: number) => line.slice(i);
  while ((m = TOKEN.exec(line))) {
    const [tok, comment, str, num, ident, ws] = m;
    if (comment) out += `<span class="t-com">${esc(tok)}</span>`;
    else if (str) out += `<span class="t-str">${esc(tok)}</span>`;
    else if (num) out += `<span class="t-num">${tok}</span>`;
    else if (ident) {
      const after = rest(TOKEN.lastIndex);
      if (KEYWORDS.has(ident)) out += `<span class="t-kw">${tok}</span>`;
      else if (LITERALS.has(ident)) out += `<span class="t-lit">${tok}</span>`;
      else if (TYPES.has(ident)) out += `<span class="t-type">${tok}</span>`;
      else if (/^on[A-Z]/.test(ident) && /^\s*:/.test(after)) out += `<span class="t-sig">${tok}</span>`;
      else if (/^\s*:/.test(after)) out += `<span class="t-prop">${tok}</span>`;
      else if (/^[A-Z]/.test(ident)) out += `<span class="t-type">${tok}</span>`;
      else out += `<span class="t-id">${tok}</span>`;
    } else if (ws) out += tok;
    else out += `<span class="t-pun">${esc(tok)}</span>`;
  }
  return out;
}

export function highlight(code: string): string {
  return code.split('\n').map(highlightLine).join('\n');
}
