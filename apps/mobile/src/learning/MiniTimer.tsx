import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ActionButton, formatDuration, useAppTheme, useT } from '../components/ui';
import { pendingSessionEnd, useAstewristStore } from '../store/useAstewristStore';
import {
  MOTION_DURATION,
  MOTION_EASING,
  useDelayedUnmount,
  useMotionDuration,
} from '../theme/motion';
import { MIN_TOUCH_TARGET, TYPE } from '../theme/tokens';
import { CompletionMark, useEndAlert } from './SessionCompletion';

// Only this leaf listens to seconds. The question and the timer controls stay still.
function ClockLabel({ id }: { id: string }) {
  const tr = useT();
  const { colors } = useAppTheme();
  const router = useRouter();
  const display = useAstewristStore(({ session: s }) => s.breakSec || s.blockSec || s.remainingSec);
  const rest = useAstewristStore((s) => !!s.session.breakSec);
  const title = useAstewristStore((s) => s.session.config?.title);
  const text = (rest ? tr('session.break') + ' · ' : '') + formatDuration(display) + ' · ' + title;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={text}
      style={styles.label}
      onPress={() => router.push(`/active-session/${id}` as never)}
    >
      <Text
        numberOfLines={1}
        style={[TYPE.h3, { color: colors.text, fontVariant: ['tabular-nums'] }]}
      >
        {text}
      </Text>
    </Pressable>
  );
}

function TimerBar({ id, complete, focused }: { id: string; complete: boolean; focused: boolean }) {
  const { colors } = useAppTheme();
  const router = useRouter();
  const tr = useT();
  const status = useAstewristStore((s) => s.session.status);
  const pause = useAstewristStore((s) => s.pauseOrResumeSession);
  const mode = useAstewristStore((s) => s.session.config?.mode);
  const seconds = useAstewristStore((s) => (complete ? s.session.elapsedSec : 0));
  const acknowledge = useEndAlert(id);
  const duration = useMotionDuration(MOTION_DURATION.fast);
  const { mounted } = useDelayedUnmount(!complete, MOTION_DURATION.fast);
  const wasRunning = useRef(!complete);
  const fade = useSharedValue(complete ? 1 : 0);
  useEffect(() => {
    if (!complete) return;
    wasRunning.current = false;
    fade.set(focused && duration ? withTiming(1, { duration, easing: MOTION_EASING.out }) : 1);
  }, [complete, duration, focused, fade]);
  const outgoing = useAnimatedStyle(() => ({ opacity: 1 - fade.get() }));
  const incoming = useAnimatedStyle(() => ({ opacity: duration ? fade.get() : 1 }));
  const caption = tr(mode === 'deep_work' ? 'session.focusComplete' : 'session.complete');
  const time = seconds % 60 ? formatDuration(seconds) : seconds / 60 + ' min';
  return (
    <View style={{ backgroundColor: colors.primarySoft }}>
      {mounted && (
        <Animated.View
          aria-hidden={complete}
          pointerEvents={complete ? 'none' : 'auto'}
          style={[styles.row, complete && StyleSheet.absoluteFill, outgoing]}
        >
          <ClockLabel id={id} />
          <ActionButton
            compact
            variant="secondary"
            label={tr(
              status === 'paused'
                ? 'landing.resume'
                : status === 'alerting'
                  ? 'session.alert'
                  : 'landing.pause',
            )}
            onPress={status === 'alerting' ? () => router.push('/alerts/session-alert') : pause}
          />
        </Animated.View>
      )}
      {complete && (
        <Animated.View style={[styles.row, incoming]}>
          <CompletionMark
            size={21}
            color={colors.successText}
            animate={focused && wasRunning.current}
            announcement={caption + ' · ' + time}
          />
          <View
            style={[
              styles.label,
              { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start' },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                TYPE.h4,
                { lineHeight: TYPE.h3.lineHeight, color: colors.text, flexShrink: 1 },
              ]}
            >
              {caption}
            </Text>
            <Text style={[TYPE.h4, { color: colors.text }]}> · {time}</Text>
          </View>
          <ActionButton
            compact
            variant="secondary"
            label={tr(acknowledge ? 'session.done' : 'session.summary')}
            onPress={
              acknowledge ??
              (() =>
                router.push({ pathname: '/active-session/[id]', params: { id, from: 'study' } }))
            }
          />
        </Animated.View>
      )}
    </View>
  );
}

export function MiniTimer({ resetOnBlur = false }: { resetOnBlur?: boolean }) {
  const focused = useIsFocused();
  const id = useAstewristStore((s) => s.session.id);
  const status = useAstewristStore((s) => s.session.status);
  const running = status === 'active' || status === 'paused' || status === 'alerting';
  const pending = useAstewristStore((s) => id && pendingSessionEnd(s, id));
  const [seen, setSeen] = useState<string | null>(null);
  useEffect(() => {
    if (focused && (running || pending)) setSeen(id);
    else if (!focused && resetOnBlur) setSeen(null);
  }, [focused, id, running, pending, resetOnBlur]);
  if (!id || (!running && (status !== 'completed' || (!pending && seen !== id)))) return null;
  return <TimerBar key={id} id={id} complete={!running} focused={focused} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  label: { flex: 1, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center' },
});
