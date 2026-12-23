/**
 * Free-utility UX friction monitor for StandbyKW (rage-click telemetry only, zero paid/checkout nudges).
 */
export function initUxFriction(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const w = window as any;
  if (w.__uxMonInit) return;
  w.__uxMonInit = true;
  if (location.pathname.startsWith('/admin') || document.documentElement.dataset.pageType === '404') return;
  if (w.__isAdm || /[?&](embed|qa)=1(&|$)/.test(location.search)) return;

  let clicks: [number, number, number][] = [];
  let sent = false;
  document.addEventListener(
    'pointerdown',
    (ev) => {
      if (sent || (ev.pointerType === 'mouse' && ev.button)) return;
      const target = ev.target instanceof Element ? ev.target : null;
      if (!target || target.closest('a[href],button,input,select,textarea,summary,label')) return;
      const now = Date.now();
      clicks = clicks.filter((c) => now - c[0] <= 750);
      clicks.push([now, ev.clientX, ev.clientY]);
      const cluster = clicks.filter((c) => (c[1] - ev.clientX) ** 2 + (c[2] - ev.clientY) ** 2 <= 1764);
      if (cluster.length >= 3) {
        sent = true;
        clicks = [];
        const label = (target.id ? `#${target.id}` : target.tagName.toLowerCase()).slice(0, 48);
        fetch('/api/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
          body: JSON.stringify({ type: 'ux_friction', path: location.pathname, meta: `rage_click:${label}` }),
        }).catch(() => {});
      }
    },
    true
  );
}
