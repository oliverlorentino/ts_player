import React from "react";
import { act, create, type ReactTestRenderer } from "react-test-renderer";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { defaults } from "../types";
import { Jellyfin } from "../lib/jellyfin";
import Library from "./Library";
import PhotoReader from "./PhotoReader";
import SeekSurface from "./SeekSurface";
import Player from "./Player";

vi.mock("react-native", () => ({
  View: "View",
  Pressable: "Pressable",
  Text: "Text",
  ScrollView: "ScrollView",
  TextInput: "TextInput",
  ActivityIndicator: "ActivityIndicator",
  AppState: { addEventListener: () => ({ remove: vi.fn() }) },
  Modal: "Modal",
  StatusBar: "StatusBar",
  FlatList: "FlatList",
  StyleSheet: { create: (v: unknown) => v, absoluteFill: {} },
  useWindowDimensions: () => ({ width: 400, height: 800 }),
  PanResponder: { create: (handlers: unknown) => ({ panHandlers: handlers }) },
}));
vi.mock("react-native-safe-area-context", () => ({
  SafeAreaView: "SafeAreaView",
  useSafeAreaInsets: () => ({ left: 0, right: 0, bottom: 24, top: 40 }),
}));
vi.mock("expo-image", () => ({ Image: "Image" }));
vi.mock("expo-keep-awake", () => ({ useKeepAwake: () => {} }));
vi.mock("expo-file-system/legacy", () => ({}));
vi.mock("react-native-vlc-media-player", () => ({ VLCPlayer: "VLCPlayer" }));
vi.mock("../lib/storage", () => ({
  readPosition: async () => 93,
  savePosition: async () => {},
}));
const native = vi.hoisted(() => ({
  play: vi.fn(),
  pause: vi.fn(),
  currentTime: 0,
  duration: 600,
  playing: true,
  addListener: vi.fn(() => ({ remove: vi.fn() })),
}));
vi.mock("expo-video", async () => {
  const { useMemo } = await import("react");
  return {
    VideoView: "VideoView",
    useVideoPlayer: (url: string, setup: (v: typeof native) => void) =>
      useMemo(() => {
        setup(native);
        return native;
      }, [url]),
  };
});
vi.mock("expo-screen-orientation", () => ({
  unlockAsync: async () => {},
  lockAsync: async () => {},
  OrientationLock: { PORTRAIT_UP: 1 },
}));
vi.mock("../ui", () => ({
  Icon: "Icon",
  IconButton: "IconButton",
  Button: "Button",
  ErrorNote: "ErrorNote",
  colors: {},
  ui: {},
}));
let tree: ReactTestRenderer;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});
afterEach(async () => {
  await act(async () => tree?.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

async function openVideo(preferVlc = false) {
  const api = new Jellyfin({
    userId: "u",
    deviceId: "d",
    server: "https://example.org",
    token: "sample",
    userName: "u",
    serverName: "server",
  });
  vi.spyOn(api, "playback").mockResolvedValue({
    url: "https://example.org/stream.mp4",
    method: "DirectPlay",
    playSessionId: "p",
    isHls: false,
    source: {
      Id: "file",
      Container: "mp4",
      RunTimeTicks: 600e7,
      MediaStreams: [
        { Index: 0, Type: "Video", Codec: "h264" },
        { Index: 1, Type: "Audio", Codec: "aac" },
      ],
    },
  });
  vi.spyOn(api, "report").mockResolvedValue(undefined);
  await act(async () => {
    tree = create(
      <Player
        api={api}
        tappedAt={performance.now()}
        prefs={{ ...defaults, preferVlc }}
        onClose={vi.fn()}
        item={{ Id: "v", Name: "test" }}
      />,
    );
  });
  return api;
}
it("prepares the resume point before play, keeps custom controls and does not seek again on display", async () => {
  let startedAt = 0;
  native.play.mockImplementationOnce(() => {
    startedAt = native.currentTime;
  });
  const api = await openVideo();
  expect(startedAt).toBe(93);
  const view = tree.root.findByProps({ nativeControls: false });
  native.currentTime = 94;
  await act(async () => view.props.onFirstFrameRender());
  expect(native.currentTime).toBe(94);
  expect(native.play).toHaveBeenCalledOnce();
  expect(api.report).toHaveBeenCalledWith(
    "Playing",
    "v",
    expect.anything(),
    93,
    false,
  );
  await act(async () => tree.root.findByType(SeekSurface).props.seek(210));
  expect(native.currentTime).toBe(210);
});
it("reuses the negotiated playback on first-frame timeout", async () => {
  vi.useFakeTimers();
  const api = await openVideo();
  act(() => {
    vi.advanceTimersByTime(12000);
  });
  expect(
    tree.root.findByProps({ autoAspectRatio: true }).props.source.uri,
  ).toBe("https://example.org/stream.mp4");
  expect(api.playback).toHaveBeenCalledOnce();
  expect(native.pause).toHaveBeenCalledOnce();
});
it("respects VLC-only mode", async () => {
  await openVideo(true);
  expect(tree.root.findByProps({ autoAspectRatio: true })).toBeTruthy();
  expect(native.play).not.toHaveBeenCalled();
});

it("only displays a line during drag and commits once without toggling playback controls", async () => {
  vi.useFakeTimers();
  const seek = vi.fn(),
    toggle = vi.fn(),
    hide = vi.fn();
  const props = {
    position: { current: 120 },
    duration: { current: 500 },
    dragging: { current: false },
    prefs: defaults,
    seek,
    toggle,
    hide,
  };
  await act(async () => {
    tree = create(<SeekSurface {...props} />);
  });
  const surface = tree.root.findByProps({ accessibilityRole: "adjustable" });
  const event = { nativeEvent: { pageX: 100, pageY: 785 } };
  const motion = { dx: 100, dy: 1, numberActiveTouches: 1 };
  const down = () => surface.props.onPanResponderGrant(event);
  const tap = () => {
    down();
    surface.props.onPanResponderRelease(event, { dx: 0, dy: 0 });
  };
  expect(surface.children).toHaveLength(0);
  act(() => {
    down();
    surface.props.onPanResponderMove(event, motion);
  });
  expect(surface.children).toHaveLength(1);
  expect(seek).not.toHaveBeenCalled();
  act(() => surface.props.onPanResponderRelease(event, motion));
  expect(surface.children).toHaveLength(0);
  expect(seek).toHaveBeenCalledExactlyOnceWith(250);
  act(() => {
    tap();
    tap();
    vi.advanceTimersByTime(350);
  });
  expect(seek).toHaveBeenLastCalledWith(110);
  expect(surface.children).toHaveLength(0);
  expect(toggle).not.toHaveBeenCalled();
  act(() => {
    down();
    surface.props.onPanResponderMove(event, motion);
    surface.props.onPanResponderTerminate();
  });
  expect(surface.children).toHaveLength(0);
  expect(seek).toHaveBeenCalledTimes(2);
});

it("keeps a paged folder and its list mounted after playback, and restores it after visiting a child", async () => {
  const root = { Id: "r", Name: "Home", Type: "Folder" };
  const child = { Id: "c", Name: "Child", Type: "Folder" };
  const movie = { Id: "v", Name: "Movie", Type: "Video" };
  const api = new Jellyfin({
    userId: "u",
    server: "https://example.org",
    deviceId: "d",
    token: "t",
    userName: "u",
    serverName: "test",
  });
  const views = vi.spyOn(api, "views").mockResolvedValue([root]);
  const resume = vi.spyOn(api, "resume").mockResolvedValue([]);
  const items = vi
    .spyOn(api, "items")
    .mockImplementation(async (id, start) =>
      id === "c"
        ? { Items: [], TotalRecordCount: 0 }
        : { Items: start ? [movie] : [child], TotalRecordCount: 2 },
    );
  const props = {
    api,
    prefs: defaults,
    onPreferences: vi.fn(),
    onSettings: vi.fn(),
    onPlay: vi.fn(),
  };
  await act(async () => {
    tree = create(<Library {...props} />);
  });
  const list = () => tree.root.findByProps({ numColumns: 2 });
  const open = async (item: typeof root) =>
    act(async () => list().props.renderItem({ item }).props.onPress());
  await open(root);
  await act(async () => {
    await list().props.ListFooterComponent.props.children[1].props.onPress();
  });
  const original = list();
  await open(movie);
  expect(props.onPlay).toHaveBeenCalledWith(movie);
  await act(async () =>
    tree.update(
      <Library
        {...props}
        lastWatched={{ ...movie, UserData: { PlaybackPositionTicks: 42 } }}
      />,
    ),
  );
  expect(list()).toBe(original);
  expect(list().props.data).toEqual([child, movie]);
  expect(items).toHaveBeenCalledTimes(2);
  await open(child);
  await act(async () =>
    list().props.ListHeaderComponent.props.children[1].props.children[0].props.onPress(),
  );
  expect(list().props.data).toEqual([child, movie]);
  expect(items).toHaveBeenCalledTimes(3);
  expect(views).toHaveBeenCalledTimes(1);
  expect(resume).toHaveBeenCalledTimes(1);
});

it("pages through photos, waits for the next batch and locks paging while zoomed", async () => {
  const photos = ["a", "b", "c"].map((Id) => ({ Id, Name: Id, Type: "Photo" }));
  const props = {
    api: {} as Jellyfin,
    photos: photos.slice(0, 2),
    startId: "b",
    more: true,
    loading: false,
    error: "",
    onMore: vi.fn(),
    onClose: vi.fn(),
  };
  await act(async () => {
    tree = create(<PhotoReader {...props} />);
  });
  const pager = () => tree.root.findByProps({ pagingEnabled: true }).props;
  const active = () => {
    const index = pager().initialScrollIndex;
    return pager().renderItem({ item: photos[index], index }).props;
  };
  expect(pager().initialScrollIndex).toBe(1);
  expect(props.onMore).toHaveBeenCalledOnce();
  await act(async () => tree.update(<PhotoReader {...props} loading />));
  act(() => active().onTap(380));
  await act(async () =>
    tree.update(<PhotoReader {...props} photos={photos} more={false} />),
  );
  expect(pager().initialScrollIndex).toBe(2);
  act(() => active().onZoom(true));
  expect(pager().scrollEnabled).toBe(false);
  act(() => active().onTap(20));
  expect(pager().initialScrollIndex).toBe(2);
  act(() => active().onZoom(false));
  act(() => active().onTap(20));
  expect(pager().initialScrollIndex).toBe(1);
  act(() =>
    pager().onMomentumScrollEnd({ nativeEvent: { contentOffset: { x: 0 } } }),
  );
  expect(pager().initialScrollIndex).toBe(0);
});
