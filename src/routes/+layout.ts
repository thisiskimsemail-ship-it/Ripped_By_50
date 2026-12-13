// The app runs entirely in the browser (data comes from Supabase), so pages are
// pre-built as a static shell. That shell is what the service worker caches for
// offline use.
export const ssr = false;
export const prerender = true;
