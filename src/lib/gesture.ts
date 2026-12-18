export const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));
export function swipeTarget(
  start: number,
  deltaX: number,
  width: number,
  duration: number,
  sensitivity: number,
) {
  return clamp(
    start + (deltaX / Math.max(width, 1)) * sensitivity,
    0,
    Math.max(0, duration - 0.1),
  );
}
export function formatTime(seconds = 0) {
  const n = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return n >= 3600
    ? `${Math.floor(n / 3600)}:${String(Math.floor(n / 60) % 60).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`
    : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`;
}

export function scrubTarget(
  start: number,
  dx: number,
  width: number,
  duration: number,
  sensitivity: number,
  bottom?: { x: number; left: number; right: number },
) {
  if (!bottom) return swipeTarget(start, dx, width, duration, sensitivity);
  const span = Math.max(1, width - bottom.left - bottom.right);
  return (
    clamp((bottom.x + dx - bottom.left) / span, 0, 1) * Math.max(0, duration)
  );
}

export function photoTap(x: number, width: number, zoomed: boolean) {
  if (zoomed || width <= 0) return 0;
  return x < width * 0.32 ? -1 : x > width * 0.68 ? 1 : 0;
}
