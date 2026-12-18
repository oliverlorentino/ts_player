import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  PanResponder,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { clamp, scrubTarget } from "../lib/gesture";
import type { Preferences } from "../types";
import { colors } from "../ui";

interface Props {
  position: React.RefObject<number>;
  duration: React.RefObject<number>;
  dragging: React.RefObject<boolean>;
  prefs: Preferences;
  seek: (seconds: number) => void;
  hide: () => void;
  toggle: () => void;
}

// Keep frame-by-frame finger movement local to the overlay, away from VLC.
export default function SeekSurface(props: Props) {
  const live = useRef(props);
  live.current = props;
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const left = Math.max(20, insets.left);
  const right = Math.max(20, insets.right);
  const bottom = Math.max(4, insets.bottom - 8);
  const [preview, setPreview] = useState<number>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastTap = useRef(0);
  const gesture = useMemo(() => {
    let start = 0,
      startX = 0,
      target = 0;
    let absolute = false,
      moved = false,
      ignored = false;
    function cancel() {
      clearTimeout(timer.current);
      lastTap.current = 0;
      live.current.dragging.current = false;
      setPreview(undefined);
      ignored = true;
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: ({ nativeEvent: e }) => {
        clearTimeout(timer.current);
        start = live.current.position.current;
        startX = e.pageX;
        absolute = e.pageY >= height - bottom - 32;
        moved = ignored = false;
      },
      onPanResponderMove: (_, g) => {
        if (ignored) return;
        if (
          g.numberActiveTouches > 1 ||
          (!moved && Math.abs(g.dy) > 10 && Math.abs(g.dy) > Math.abs(g.dx))
        ) {
          cancel();
          return;
        }
        if (!moved && Math.abs(g.dx) < 8) return;
        const p = live.current;
        if (p.duration.current <= 0) {
          cancel();
          return;
        }
        if (!moved) {
          moved = true;
          lastTap.current = 0;
          p.dragging.current = true;
          p.hide();
        }
        target = scrubTarget(
          start,
          g.dx,
          width,
          p.duration.current,
          p.prefs.swipeSeconds,
          absolute ? { x: startX, left, right } : undefined,
        );
        setPreview(target / p.duration.current);
      },
      onPanResponderRelease: (event, g) => {
        const p = live.current;
        if (ignored) return;
        if (moved) {
          cancel();
          p.seek(target);
          return;
        }
        if (Math.abs(g.dy) > 10 || Math.abs(g.dx) >= 8) {
          cancel();
          return;
        }
        const now = Date.now();
        if (lastTap.current && now - lastTap.current < 280) {
          cancel();
          p.hide();
          p.seek(
            p.position.current +
              (event.nativeEvent.pageX < width / 2 ? -1 : 1) *
                p.prefs.doubleTapSeconds,
          );
        } else {
          lastTap.current = now;
          timer.current = setTimeout(() => {
            lastTap.current = 0;
            live.current.toggle();
          }, 280);
        }
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: cancel,
    });
  }, [width, height, bottom, left, right]);

  useEffect(() => {
    setPreview(undefined);
    return () => {
      clearTimeout(timer.current);
      lastTap.current = 0;
      live.current.dragging.current = false;
    };
  }, [gesture]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      {...gesture.panHandlers}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="播放进度，左右滑动调整，轻点显示控件"
      accessibilityActions={[
        { name: "increment" },
        { name: "decrement" },
        { name: "activate" },
      ]}
      onAccessibilityAction={({ nativeEvent: { actionName } }) => {
        if (actionName === "activate") props.toggle();
        else
          props.seek(
            props.position.current +
              (actionName === "increment" ? 1 : -1) *
                props.prefs.doubleTapSeconds,
          );
      }}
    >
      {preview !== undefined && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left,
            right,
            bottom: bottom + 14,
            height: 1.5,
            backgroundColor: "#ffffff45",
          }}
        >
          <View
            style={{
              height: "100%",
              width: `${clamp(preview, 0, 1) * 100}%`,
              backgroundColor: colors.accent,
            }}
          />
        </View>
      )}
    </View>
  );
}
