import React, { useEffect, useImperativeHandle, useRef } from "react";
import { StyleSheet } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

export interface FastHandle {
  seek: (seconds: number) => void;
}

interface Props {
  url: string;
  start: number;
  paused: boolean;
  rate: number;
  onFrame: (duration: number, measuredFrame: boolean) => void;
  onTime: (seconds: number) => void;
  onEnd: () => void;
  onFailure: () => void;
}

const FastVideo = React.forwardRef<FastHandle, Props>(
  function FastVideo(props, ref) {
    const live = useRef(props);
    live.current = props;
    const failed = useRef(false);
    const displayed = useRef(false);
    const player = useVideoPlayer(props.url, (p) => {
      p.audioMixingMode = "doNotMix";
      p.timeUpdateEventInterval = 0.25;
      // Expo queues this seek while the asset is loading, before play().
      if (props.start > 0) p.currentTime = props.start;
    });
    useImperativeHandle(
      ref,
      () => ({
        seek: (seconds) => {
          player.currentTime = seconds;
        },
      }),
      [player],
    );
    function fail() {
      if (failed.current) return;
      failed.current = true;
      player.pause();
      live.current.onFailure();
    }
    function ready(measuredFrame: boolean) {
      if (failed.current || displayed.current) return;
      displayed.current = true;
      live.current.onFrame(player.duration, measuredFrame);
    }
    useEffect(() => {
      const listeners = [
        player.addListener("statusChange", ({ status }) => {
          if (status === "error") fail();
        }),
        player.addListener("timeUpdate", ({ currentTime }) => {
          if (failed.current || !Number.isFinite(currentTime)) return;
          // Some devices deliver the first-frame notification before the view attaches.
          if (
            !displayed.current &&
            player.playing &&
            currentTime > live.current.start
          )
            ready(false);
          if (displayed.current && player.playing)
            live.current.onTime(currentTime);
        }),
        player.addListener("playToEnd", () => {
          if (!failed.current) live.current.onEnd();
        }),
      ];
      if (player.status === "error") fail();
      return () => {
        listeners.forEach((listener) => listener.remove());
      };
    }, [player]);
    useEffect(() => {
      if (failed.current) return;
      if (props.paused) {
        player.pause();
        return;
      }
      player.play();
      if (player.playbackRate !== props.rate) player.playbackRate = props.rate;
      const timer = setTimeout(() => {
        if (!displayed.current) fail();
      }, 12000);
      return () => clearTimeout(timer);
    }, [player, props.paused, props.rate]);
    return (
      <VideoView
        style={StyleSheet.absoluteFill}
        player={player}
        nativeControls={false}
        fullscreenOptions={{ enable: false }}
        allowsPictureInPicture={false}
        allowsVideoFrameAnalysis={false}
        contentFit="contain"
        onFirstFrameRender={() => ready(true)}
      />
    );
  },
);

export default FastVideo;
