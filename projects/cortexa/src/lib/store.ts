/** Scroll progress lives outside React so scrolling never re-renders the page. */
const subs = new Set<(p: number) => void>();
let value = 0;
export const scrollStore = {
  get: () => value,
  set(p: number) { value = p; subs.forEach((f) => f(p)); },
  subscribe: (f: (p: number) => void) => (subs.add(f), () => void subs.delete(f)),
};
