// Gallery-wide preferences, shared by every island on a page and kept in localStorage.

export const QT_STYLES = ['Basic', 'Material', 'Universal', 'Fusion'] as const;
export type QtStyle = (typeof QT_STYLES)[number];

interface Prefs {
  style: QtStyle;
  dark: boolean;
  anatomy: boolean;
  learned: string[];
}

const KEY = 'qt-gallery:prefs';
const initial: Prefs = { style: 'Material', dark: true, anatomy: false, learned: [] };

function load(): Prefs {
  if (typeof localStorage === 'undefined') return initial;
  try {
    return { ...initial, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return initial;
  }
}

// Server render and hydration both start from `initial`; islands call initPrefs() on mount,
// so the saved values never cause a hydration mismatch.
export const prefs: Prefs = $state({ ...initial });

let started = false;
export function initPrefs() {
  if (started || typeof window === 'undefined') return;
  started = true;
  Object.assign(prefs, load());
  $effect.root(() => {
    $effect(() => {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    });
  });
  // Keep tabs in sync.
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) Object.assign(prefs, load());
  });
}

export function toggleLearned(slug: string) {
  prefs.learned = prefs.learned.includes(slug)
    ? prefs.learned.filter((s) => s !== slug)
    : [...prefs.learned, slug];
}
