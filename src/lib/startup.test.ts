import { expect, it } from "vitest";
import type { Playback } from "../types";
import { canUseFastPlayer, startPosition } from "./startup";

const video = { Index: 0, Type: "Video", Codec: "h264" };
const audio = { Index: 1, Type: "Audio", Codec: "aac" };
const p: Playback = {
  playSessionId: "s",
  isHls: false,
  method: "DirectPlay",
  url: "https://example.org/stream.mp4",
  source: { Id: "m", Container: "MP4", MediaStreams: [video, audio] },
};

it("limits iOS fast playback to simple direct MP4 video", () => {
  expect(canUseFastPlayer(p)).toBe(true);
  expect(canUseFastPlayer({ ...p, method: "Transcode", isHls: true })).toBe(
    false,
  );
  expect(
    canUseFastPlayer({ ...p, source: { ...p.source, Container: "mkv" } }),
  ).toBe(false);
  for (const streams of [
    undefined,
    [],
    [video, audio, audio],
    [video, { ...audio, Codec: "dts" }],
    [video, audio, { Index: 2, Type: "Subtitle" }],
    [video, audio, { Index: 2, Type: "Subtitle", IsExternal: true }],
  ]) {
    expect(
      canUseFastPlayer({
        ...p,
        source: { ...p.source, MediaStreams: streams },
      }),
    ).toBe(false);
  }
});
it("keeps meaningful resume points and safely restarts near the end", () => {
  expect(startPosition(1343.623, 2574)).toBe(1343.623);
  expect(startPosition(1343, 0)).toBe(1343);
  for (const time of [-2, NaN, Infinity, 2573, 3000])
    expect(startPosition(time, 2574)).toBe(0);
});
