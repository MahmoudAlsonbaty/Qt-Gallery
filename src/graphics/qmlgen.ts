// Small helpers for writing QML source from values.

export const num = (v: unknown, digits = 2): string => {
  const n = Number(v);
  if (!Number.isFinite(n)) return '0';
  return String(+n.toFixed(digits));
};
export const int = (v: unknown): string => String(Math.round(Number(v)));
export const str = (v: unknown): string => JSON.stringify(String(v));
export const bool = (v: unknown): string => String(Boolean(v));

/** Indent every non-empty line of a block. */
export const indent = (block: string, by = 4): string =>
  block
    .split('\n')
    .map((l) => (l.trim() ? ' '.repeat(by) + l : ''))
    .join('\n');

/** Join lines, dropping `null`/`false` entries, so optional lines read naturally in templates. */
export const lines = (...ls: (string | null | false | undefined)[]): string =>
  ls.filter((l): l is string => typeof l === 'string').join('\n');

/** An `import` header. */
export const imports = (...mods: string[]): string => mods.map((m) => `import ${m}`).join('\n');
