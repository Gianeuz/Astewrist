import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOut, Keyframe, useReducedMotion } from 'react-native-reanimated';
import { useAppTheme } from './ui';

const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
const logo = FadeInDown.duration(300).easing(easeOut).withInitialValues({
  opacity: 0,
  transform: [{ translateY: 8 }],
});
const title = FadeInDown.delay(240).duration(250).easing(easeOut).withInitialValues({
  opacity: 0,
  transform: [{ translateY: 8 }],
});
const fade = FadeOut.duration(200).easing(easeOut);

const signal = (delay: number) =>
  FadeInDown.delay(delay).duration(250).easing(easeOut).withInitialValues({
    opacity: 0,
    transform: [{ translateY: 6 }],
  });
const layers = [
  {
    image: require('../../public/launch-prompt.png'),
    enter: new Keyframe({
      0: { opacity: 0, transform: [{ translateX: -4 }] },
      100: { opacity: 1, transform: [{ translateX: 0 }], easing: easeOut },
    }).delay(160).duration(150),
  },
  {
    image: require('../../public/launch-cursor.png'),
    enter: new Keyframe({
      0: { opacity: 0 },
      15: { opacity: 1 },
      35: { opacity: 1 },
      50: { opacity: 0 },
      65: { opacity: 1 },
      100: { opacity: 1 },
    }).delay(240).duration(500),
  },
  { image: require('../../public/launch-inner.png'), enter: signal(320) },
  { image: require('../../public/launch-outer.png'), enter: signal(400) },
];

export function LaunchIntro({ ready }: { ready: boolean }) {
  const theme = useAppTheme();
  const reduced = useReducedMotion();
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    if (reduced) return;
    const timer = setTimeout(() => setFinished(true), 900);
    return () => clearTimeout(timer);
  }, [reduced]);

  if (ready && (finished || reduced)) return null;
  return (
    <Animated.View
      accessible={false}
      exiting={reduced ? undefined : fade}
      style={[styles.cover, { backgroundColor: theme.colors.canvas }]}
    >
      <Animated.View entering={reduced ? undefined : logo} style={styles.mark}>
        <Animated.Image source={require('../../public/launch-base.png')} style={styles.layer} />
        {layers.map(({ image, enter }) => (
          <Animated.Image
            key={image}
            source={image}
            entering={reduced ? undefined : enter}
            style={styles.layer}
          />
        ))}
      </Animated.View>
      <Animated.Text
        entering={reduced ? undefined : title}
        style={{ color: theme.colors.text, fontWeight: '800', fontSize: 22, letterSpacing: 2.6 }}
      >
        ASTEWRIST
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  mark: { width: 128, height: 128 },
  layer: { position: 'absolute', width: '100%', height: '100%' },
  cover: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    zIndex: 10000,
  },
});
