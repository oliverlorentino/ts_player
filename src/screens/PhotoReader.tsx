import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import * as Orientation from "expo-screen-orientation";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { MediaItem } from "../types";
import type { Jellyfin } from "../lib/jellyfin";
import { Button, colors, IconButton } from "../ui";
import { clamp, photoTap } from "../lib/gesture";

interface ReaderProps {
  api: Jellyfin;
  photos: MediaItem[];
  startId: string;
  more: boolean;
  loading: boolean;
  error: string;
  onMore: () => void;
  onClose: () => void;
}

function PhotoPage({
  api,
  item,
  width,
  height,
  active,
  onZoom,
  onTap,
}: {
  api: Jellyfin;
  item: MediaItem;
  width: number;
  height: number;
  active: boolean;
  onZoom: (zoomed: boolean) => void;
  onTap: (x: number) => void;
}) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [original, setOriginal] = useState(false);
  const zoom = useRef(false);
  const pinching = useRef(false);
  const source = api.image(item, "Primary", 2560, true, original);
  return (
    <View style={{ width, height }}>
      <ScrollView
        style={StyleSheet.absoluteFill}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        alwaysBounceHorizontal={false}
        alwaysBounceVertical={false}
        minimumZoomScale={1}
        maximumZoomScale={5}
        bouncesZoom={false}
        bounces={false}
        centerContent
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={({ nativeEvent }) => {
          const next = nativeEvent.zoomScale > 1.01;
          if (zoom.current !== next) {
            zoom.current = next;
            if (active) onZoom(next);
          }
        }}
      >
        <Pressable
          style={{ width, height }}
          accessibilityLabel={item.Name}
          onTouchStart={(e) => {
            pinching.current = e.nativeEvent.touches.length > 1;
          }}
          onPress={(e) => {
            if (!pinching.current) onTap(e.nativeEvent.pageX);
          }}
        >
          {!failed && (
            <Image
              key={attempt}
              style={StyleSheet.absoluteFill}
              source={source}
              recyclingKey={source?.cacheKey}
              priority={active ? "high" : "low"}
              cachePolicy="memory-disk"
              contentFit="contain"
              allowDownscaling={original}
              onLoad={() => setLoaded(true)}
              onError={() => {
                if (!original) setOriginal(true);
                else setFailed(true);
              }}
            />
          )}
        </Pressable>
      </ScrollView>
      {!loaded && !failed && active && (
        <View pointerEvents="none" style={s.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      )}
      {failed && (
        <View style={s.center} pointerEvents="box-none">
          <Text style={s.message}>这张图片无法加载</Text>
          <Button
            secondary
            onPress={() => {
              setOriginal(false);
              setFailed(false);
              setAttempt((n) => n + 1);
            }}
          >
            重试
          </Button>
        </View>
      )}
    </View>
  );
}

export default function PhotoReader({
  api,
  photos,
  startId,
  more,
  loading,
  error,
  onMore,
  onClose,
}: ReaderProps) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pager = useRef<FlatList<MediaItem>>(null);
  const [index, setIndex] = useState(() =>
    Math.max(
      0,
      photos.findIndex((p) => p.Id === startId),
    ),
  );
  const [toolbar, setToolbar] = useState(true);
  const [zoomed, setZoomed] = useState(false);
  const [reset, setReset] = useState({ id: "", revision: 0 });
  const [advance, setAdvance] = useState(false);
  const prefetched = useRef(-1);
  const current = photos[index];
  const last = index === photos.length - 1;
  useEffect(() => {
    void Orientation.unlockAsync().catch(() => {});
    return () => {
      void Orientation.lockAsync(Orientation.OrientationLock.PORTRAIT_UP).catch(
        () => {},
      );
    };
  }, []);
  useEffect(() => {
    setZoomed(false);
  }, [width, height]);
  function go(next: number) {
    if (next < 0 || zoomed) return;
    if (next >= photos.length) {
      if (more) setAdvance(true);
      return;
    }
    setAdvance(false);
    setIndex(next);
    pager.current?.scrollToOffset({ offset: next * width, animated: true });
  }
  useEffect(() => {
    if (advance && !last) {
      go(index + 1);
      return;
    }
    if (!more || error) {
      if (advance) setAdvance(false);
      return;
    }
    if (loading) return;
    // Prefetch one page near the boundary. Only an explicit next tap can
    // continue across several consecutive video-only pages.
    if (
      advance ||
      (index >= photos.length - 3 && prefetched.current !== photos.length)
    ) {
      prefetched.current = photos.length;
      onMore();
    }
  }, [advance, more, loading, index, photos.length, error, onMore]);

  function tap(x: number) {
    const step = photoTap(x, width, zoomed);
    if (!step) setToolbar((v) => !v);
    else go(index + step);
  }

  return (
    <View style={s.root} onAccessibilityEscape={onClose}>
      <StatusBar hidden />
      <FlatList
        key={`${width}x${height}`}
        ref={pager}
        data={photos}
        horizontal
        pagingEnabled
        scrollEnabled={!zoomed}
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={index}
        initialNumToRender={1}
        maxToRenderPerBatch={2}
        windowSize={3}
        contentInsetAdjustmentBehavior="never"
        getItemLayout={(_, i) => ({
          length: width,
          offset: i * width,
          index: i,
        })}
        keyExtractor={(item) => item.Id}
        onScrollBeginDrag={() => setAdvance(false)}
        onMomentumScrollEnd={(e) => {
          setIndex(
            clamp(
              Math.round(e.nativeEvent.contentOffset.x / width),
              0,
              photos.length - 1,
            ),
          );
        }}
        renderItem={({ item, index: i }) => (
          <PhotoPage
            key={item.Id === reset.id ? reset.revision : 0}
            api={api}
            item={item}
            width={width}
            height={height}
            active={i === index}
            onZoom={setZoomed}
            onTap={tap}
          />
        )}
      />
      {toolbar && (
        <>
          <View
            style={[
              s.top,
              {
                paddingTop: insets.top + 4,
                paddingLeft: insets.left + 8,
                paddingRight: insets.right + 8,
              },
            ]}
          >
            <IconButton
              name="chevron-back"
              label="返回文件夹"
              onPress={onClose}
            />
            <Text style={s.title} numberOfLines={1}>
              {current?.Name}
            </Text>
            {zoomed ? (
              <IconButton
                name="contract-outline"
                label="恢复原比例"
                onPress={() => {
                  setZoomed(false);
                  setReset((prev) => ({
                    id: current.Id,
                    revision: prev.revision + 1,
                  }));
                }}
              />
            ) : (
              <View style={{ width: 46 }} />
            )}
          </View>
          <View style={[s.bottom, { bottom: insets.bottom + 14 }]}>
            <View style={{ opacity: !index || zoomed ? 0.3 : 1 }}>
              <IconButton
                name="chevron-back"
                label="上一张"
                onPress={() => go(index - 1)}
              />
            </View>
            <Text style={s.counter}>
              {index + 1} / {photos.length}
              {more ? "+" : ""}
            </Text>
            <View style={{ opacity: (last && !more) || zoomed ? 0.3 : 1 }}>
              <IconButton
                name="chevron-forward"
                label="下一张"
                onPress={() => go(index + 1)}
              />
            </View>
          </View>
        </>
      )}
      {last &&
        (!!error ||
          advance ||
          (more && !loading && prefetched.current === photos.length)) && (
          <Pressable
            style={[s.notice, { bottom: insets.bottom + (toolbar ? 74 : 16) }]}
            onPress={() => {
              if (!loading) {
                setAdvance(true);
                if (error) onMore();
              }
            }}
          >
            <Text style={s.message}>
              {error
                ? "下一页加载失败 · 点此重试"
                : loading
                  ? "正在读取下一页…"
                  : "继续查找下一张"}
            </Text>
          </Pressable>
        )}
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  center: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  top: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#00000099",
    paddingBottom: 6,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    textAlign: "center",
    color: colors.text,
  },
  bottom: {
    position: "absolute",
    alignSelf: "center",
    paddingHorizontal: 6,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#141719ce",
  },
  counter: {
    color: colors.text,
    minWidth: 84,
    textAlign: "center",
    fontSize: 13,
    fontVariant: ["tabular-nums"],
  },
  notice: {
    position: "absolute",
    alignSelf: "center",
    backgroundColor: "#151d1ee6",
    padding: 12,
    borderRadius: 18,
  },
  message: { color: colors.text, fontSize: 14 },
});
