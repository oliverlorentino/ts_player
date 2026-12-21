import type { Playback } from "../types";

// Only use the fast path when it preserves all of Still's track controls.
export function canUseFastPlayer(p: Playback) {
  const container = p.source.Container?.trim().toLowerCase();
  if (
    p.method !== "DirectPlay" ||
    p.isHls ||
    !["mp4", "m4v"].includes(container ?? "")
  )
    return false;
  const streams = p.source.MediaStreams ?? [];
  const video = streams.filter((s) => s.Type === "Video");
  const audio = streams.filter((s) => s.Type === "Audio");
  return (
    video.length === 1 &&
    video[0].Codec?.toLowerCase() === "h264" &&
    audio.length === 1 &&
    audio[0].Codec?.toLowerCase() === "aac" &&
    !streams.some((s) => s.Type === "Subtitle" || s.IsExternal)
  );
}

export function startPosition(seconds: number, duration: number) {
  if (
    !Number.isFinite(seconds) ||
    seconds <= 0 ||
    (duration > 0 && seconds >= duration - 2)
  )
    return 0;
  return seconds;
}
