export function startLoop(update, render) {
  let frame; let last = performance.now();
  const tick = (now) => { update(Math.min((now - last) / 1000, 0.1)); last = now; render(); frame = requestAnimationFrame(tick); };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
