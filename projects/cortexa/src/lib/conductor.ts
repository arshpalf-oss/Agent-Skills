/**
 * Native-scroll conductor (from the build-threejs-scroll-worlds skill, trimmed).
 * Turns scrollY into one fractional chapter value, e.g. 2.35. Exact value drives UI; the world damps its own copy.
 */
export function chapterProgress(sections: HTMLElement[], y: number): number {
  const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const anchors = sections.map((el, i) => {
    if (i === 0) return 0;
    if (i === sections.length - 1) return max;
    return Math.min(max, Math.max(0, el.offsetTop + el.offsetHeight * 0.5 - window.innerHeight * 0.5));
  });
  for (let i = 1; i < anchors.length; i++) anchors[i] = Math.max(anchors[i], anchors[i - 1] + 1);
  if (y <= anchors[0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) {
    if (y <= anchors[i + 1]) return i + Math.min(1, Math.max(0, (y - anchors[i]) / (anchors[i + 1] - anchors[i])));
  }
  return anchors.length - 1;
}
