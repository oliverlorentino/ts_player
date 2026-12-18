import type { MediaItem } from "../types";

export function isFolder(item: MediaItem) {
  return (
    !!item.IsFolder ||
    [
      "CollectionFolder",
      "Folder",
      "Series",
      "Season",
      "BoxSet",
      "UserView",
      "PhotoAlbum",
      "Playlist",
    ].includes(item.Type ?? "")
  );
}

export function isPhoto(item: MediaItem) {
  return (
    !isFolder(item) && (item.Type === "Photo" || item.MediaType === "Photo")
  );
}

export interface FolderPage {
  items: MediaItem[];
  next: number;
  total: number;
}

export function mergePage(
  previous: FolderPage | undefined,
  result: { Items: MediaItem[]; TotalRecordCount: number },
): FolderPage {
  const items = previous ? [...previous.items] : [];
  const seen = new Set(items.map((item) => item.Id));
  for (const item of result.Items) {
    if (!seen.has(item.Id)) {
      items.push(item);
      seen.add(item.Id);
    }
  }
  // The server cursor counts raw rows, even if the library changed between pages.
  const next = (previous?.next ?? 0) + result.Items.length;
  return {
    items,
    next,
    total: result.Items.length
      ? Math.max(next, result.TotalRecordCount ?? next)
      : next,
  };
}

export function withProgress(
  item: MediaItem,
  seconds: number,
  duration: number,
): MediaItem {
  const complete = duration > 0 && seconds >= duration - 1;
  return {
    ...item,
    RunTimeTicks: duration > 0 ? Math.round(duration * 1e7) : item.RunTimeTicks,
    UserData: {
      ...item.UserData,
      PlaybackPositionTicks: complete ? 0 : Math.round(seconds * 1e7),
      Played: complete,
    },
  };
}

export function updateResume(rows: MediaItem[], item: MediaItem) {
  const others = rows.filter((row) => row.Id !== item.Id);
  return item.UserData?.PlaybackPositionTicks
    ? [item, ...others].slice(0, 8)
    : others;
}
