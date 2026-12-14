const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefix an internal path with the GitHub Pages base path. */
export const url = (path = '/') => BASE + (path.startsWith('/') ? path : '/' + path);
