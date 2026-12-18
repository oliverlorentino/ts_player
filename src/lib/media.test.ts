import { describe, expect, it } from "vitest";
import {
  isFolder,
  isPhoto,
  mergePage,
  updateResume,
  withProgress,
} from "./media";
import { photoTap, scrubTarget } from "./gesture";
import { Jellyfin, serverUrl } from "./jellyfin";

const photo = { Id: "a", Type: "Photo", Name: "1.jpg" };
const movie = { Id: "v", Name: "2.mp4", Type: "Video" };
const album = {
  Id: "b",
  Name: "Trips",
  Type: "PhotoAlbum",
  MediaType: "Photo",
};
const api = new Jellyfin({
  userId: "viewer",
  server: "https://example.org/media",
  deviceId: "test",
  token: "sample",
  userName: "test",
  serverName: "test",
});

describe("mixed folders", () => {
  it("keeps albums navigable and reads photos in order across duplicate page boundaries", () => {
    expect(isFolder(album)).toBe(true);
    const start = mergePage(undefined, {
      Items: [album, movie, photo],
      TotalRecordCount: 6,
    });
    const next = mergePage(start, {
      Items: [photo, { Id: "c", MediaType: "Photo", Name: "3" }],
      TotalRecordCount: 6,
    });
    expect(next.items.filter(isPhoto).map((p) => p.Id)).toEqual(["a", "c"]);
    expect(next.next).toBe(5);
    expect(start.items).toHaveLength(3);
    const empty = mergePage(next, { Items: [], TotalRecordCount: 6 });
    expect(empty.total).toBe(empty.next);
  });
  it("keeps posters separate and loads tagless photos under a reverse proxy", () => {
    expect(isPhoto({ ...movie, ImageTags: { Primary: "x" } })).toBe(false);
    const large = api.image(photo, "Primary", 2560, true)!;
    expect(new URL(large.uri).pathname).toBe("/media/Items/a/Images/Primary");
    expect(large.headers.Authorization).toContain(api.session.token);
    expect(large.cacheKey).not.toContain(api.session.token);
    expect(large.cacheKey).not.toEqual(api.image(photo)?.cacheKey);
    expect(api.image(photo, "Primary", 2560, true, true)?.uri).toBe(
      "https://example.org/media/Items/a/Download",
    );
  });
  it("rejects scheme-relative off-server playback paths", () => {
    expect(() =>
      serverUrl("https://example.org", "//other.example/video"),
    ).toThrow();
  });
  it("updates resume immediately and removes completed items", () => {
    const started = withProgress(movie, 3.5, 60);
    expect(started.UserData?.PlaybackPositionTicks).toBe(35000000);
    expect(updateResume([movie], started)).toEqual([started]);
    expect(updateResume([started], withProgress(movie, 60, 60))).toEqual([]);
  });
});

describe("playback and photo gestures", () => {
  it("uses the full timeline only for bottom edge drags, respecting landscape insets", () => {
    const bottom = { x: 300, left: 50, right: 50 };
    expect(scrubTarget(100, 200, 1000, 3600, 120, bottom)).toBe(1800);
    expect(scrubTarget(100, 200, 1000, 3600, 120)).toBe(124);
    expect(scrubTarget(100, -400, 1000, 3600, 120, bottom)).toBe(0);
    expect(scrubTarget(100, 900, 1000, 3600, 120, bottom)).toBe(3600);
  });
  it("reserves the middle for tools and does not flip a zoomed photo", () => {
    expect([50, 200, 360].map((x) => photoTap(x, 400, false))).toEqual([
      -1, 0, 1,
    ]);
    expect(photoTap(360, 400, true)).toBe(0);
  });
});
