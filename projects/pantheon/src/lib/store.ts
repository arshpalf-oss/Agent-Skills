/** storage that never throws — Safari private mode and blocked-storage iframes
 *  both make bare localStorage/sessionStorage access blow up. */
export function readStore(store: "local" | "session", key: string): string | null {
  try {
    const s = store === "local" ? window.localStorage : window.sessionStorage;
    return s.getItem(key);
  } catch {
    return null;
  }
}

export function writeStore(store: "local" | "session", key: string, value: string): void {
  try {
    const s = store === "local" ? window.localStorage : window.sessionStorage;
    s.setItem(key, value);
  } catch {
    /* storage is a nice-to-have, never a hard dependency */
  }
}
