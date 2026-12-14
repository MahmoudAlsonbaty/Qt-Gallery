/** APIs at or above this Qt version are flagged as "recent": they won't exist on older Qt 6 installs. */
export const RECENT_SINCE = '6.5';

export function compareVersion(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

export const isRecent = (since?: string) => !!since && compareVersion(since, RECENT_SINCE) >= 0;
