import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing, FadeInDown, Keyframe, useAnimatedStyle, useReducedMotion, useSharedValue,
  withDelay, withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { BrandMark, useAppTheme } from '../ui';
import {
  HEADER_TIMEOUT_MS, INTRO_MS, REVEAL_MS, SLIDE_MS, logoTransform, waitForHeader, type LaunchProps, type LogoView,
} from './launchMotion';

const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
const logo = FadeInDown.duration(300).easing(easeOut).withInitialValues({
  opacity: 0,
  transform: [{ translateY: 8 }],
});
const title = FadeInDown.delay(140).duration(250).easing(easeOut).withInitialValues({
  opacity: 0,
  transform: [{ translateY: 8 }],
});
const glide = Easing.bezier(0.4, 0, 0.2, 1);

const asterisk = new Keyframe({
  0: { opacity: 0, transform: [{ rotate: '-240deg' }, { scale: 0.9 }] },
  10: { opacity: 1, transform: [{ rotate: '-216deg' }, { scale: 0.91 }], easing: Easing.in(Easing.quad) },
  100: { opacity: 1, transform: [{ rotate: '0deg' }, { scale: 1 }], easing: Easing.out(Easing.quad) },
}).delay(140).duration(INTRO_MS - 140);

export function LaunchIntro({ ready, target, onFinish }: LaunchProps) {
  const theme = useAppTheme();
  const reduced = useReducedMotion();
  const mark = useRef<LogoView>(null);
  const [finished, setFinished] = useState(false);
  const destination = useSharedValue({ x: 0, y: 0, scale: 1 });
  const progress = useSharedValue(0);
  const coverOpacity = useSharedValue(1);
  const backdrop = useSharedValue(1);
  const label = useSharedValue(1);
  const motion = useAnimatedStyle(() => {
    const p = progress.get();
    const { x, y, scale } = destination.get();
    return {
      transform: [{ translateX: p * x }, { translateY: p * y }, { scale: 1 + p * (scale - 1) }],
    };
  });
  const cover = useAnimatedStyle(() => ({ opacity: coverOpacity.get() }));
  const background = useAnimatedStyle(() => ({ opacity: backdrop.get() }));
  const wordmark = useAnimatedStyle(() => ({ opacity: label.get() }));

  useEffect(() => {
    if (reduced) return;
    const timer = setTimeout(() => setFinished(true), INTRO_MS);
    return () => clearTimeout(timer);
  }, [reduced]);

  useEffect(() => {
    if (!ready) return;
    if (!finished && !reduced) return;
    const fadeOnly = () => {
      coverOpacity.set(withTiming(0, { duration: reduced ? 150 : SLIDE_MS }, (done) => {
        if (done) scheduleOnRN(onFinish);
      }));
    };
    if (reduced) return fadeOnly();
    // A destination can unmount during a redirect before its measurement returns.
    const fallback = setTimeout(onFinish, HEADER_TIMEOUT_MS + SLIDE_MS + 500);
    const cancel = waitForHeader(target, (node) => {
      if (!node || !mark.current) return fadeOnly();
      mark.current.measureInWindow((x, y, width, height) => {
        node.measureInWindow((left, top, w, h) => {
          if (!width || !w) return fadeOnly();
          destination.set(logoTransform(
            { x, y, width, height },
            { x: left, y: top, width: w, height: h },
          ));
          label.set(withTiming(0, { duration: 150, easing: easeOut }));
          backdrop.set(withDelay(SLIDE_MS - REVEAL_MS, withTiming(0, {
            duration: REVEAL_MS, easing: glide,
          })));
          progress.set(withTiming(1, { duration: SLIDE_MS, easing: glide }, (done) => {
            if (done) scheduleOnRN(onFinish);
          }));
        });
      });
    });
    return () => {
      clearTimeout(fallback);
      cancel();
    };
  }, [ready, reduced, finished, target, onFinish, destination, label, backdrop, progress, coverOpacity]);

  return (
    <Animated.View aria-hidden style={[styles.cover, cover]}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.canvas }, background]} />
      <Animated.View ref={mark} collapsable={false} style={motion}>
        <Animated.View entering={reduced ? undefined : logo}>
          <BrandMark size={128} layer="watch" />
          <Animated.View entering={reduced ? undefined : asterisk} style={StyleSheet.absoluteFill}>
            <BrandMark size={128} layer="asterisk" />
          </Animated.View>
        </Animated.View>
      </Animated.View>
      <Animated.View style={wordmark}>
        <Animated.Text
          entering={reduced ? undefined : title}
          style={{ color: theme.colors.text, fontWeight: '800', fontSize: 22, letterSpacing: 2.6 }}
        >
          ASTEWRIST
        </Animated.Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    zIndex: 10000,
  },
});
