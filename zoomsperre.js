(() => {
  const opt = { passive: false };
  addEventListener("wheel", e => { if (e.ctrlKey) e.preventDefault(); }, opt);
  addEventListener("keydown", e => {
    if (!(e.ctrlKey || e.metaKey)) return;
    if (["+", "-", "=", "_", "0"].includes(e.key)) e.preventDefault();
  }, opt);
  for (const g of ["gesturestart", "gesturechange", "gestureend"])
    addEventListener(g, e => e.preventDefault(), opt);
  addEventListener("touchmove", e => { if (e.touches.length > 1) e.preventDefault(); }, opt);
  let zuletzt = 0;
  addEventListener("touchend", e => {
    const t = Date.now();
    if (t - zuletzt < 300 && e.target.closest?.("#spiel, canvas")) e.preventDefault();
    zuletzt = t;
  }, opt);
})();
