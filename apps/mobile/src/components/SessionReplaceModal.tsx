import React, { useEffect } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { RADII, SPACING, TYPE } from '../theme/tokens';
import { webDataSet } from '../theme/responsive';
import { useAstewristStore } from '../store/useAstewristStore';
import { ActionButton, StatusPill, useAppTheme, useT } from './ui';

export interface SessionReplaceModalProps {
  visible: boolean;
  onReturnOrResume: () => void;
  onEndAndStart: () => void;
  onCancel: () => void;
}

export function SessionReplaceModal({
  visible,
  onReturnOrResume,
  onEndAndStart,
  onCancel,
}: SessionReplaceModalProps) {
  const theme = useAppTheme();
  const tr = useT();
  const reduced = useReducedMotion();

  const sessionTitle = useAstewristStore((s) => s.session.config?.title ?? '');
  const sessionStatus = useAstewristStore((s) => s.session.status);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [visible, onCancel]);

  if (!visible) return null;

  const isPaused = sessionStatus === 'paused';
  const isAlerting = sessionStatus === 'alerting';
  const statusLabel = isPaused
    ? tr('landing.pause') === 'Pause'
      ? 'Paused'
      : 'Naka-pause'
    : isAlerting
      ? 'Alert'
      : tr('output.activeTag');

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? 'none' : 'fade'}
      onRequestClose={onCancel}
    >
      <View style={styles.backdrop}>
        <Pressable
          {...webDataSet({ noScale: 'true' })}
          accessibilityRole="button"
          accessibilityLabel={tr('replace.cancel')}
          style={StyleSheet.absoluteFill}
          onPress={onCancel}
        />
        <View
          accessibilityViewIsModal
          style={[
            styles.dialog,
            {
              backgroundColor: theme.colors.surfaceElevated,
              borderColor: theme.colors.borderStrong,
            },
          ]}
        >
          <View style={styles.headerRow}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: theme.colors.warmSurface },
              ]}
            >
              <Ionicons name="timer-outline" size={20} color={theme.colors.amber} />
            </View>
            <StatusPill
              label={statusLabel}
              variant={isAlerting ? 'warning' : isPaused ? 'neutral' : 'primary'}
            />
          </View>

          <View style={{ gap: 6 }}>
            <Text accessibilityRole="header" style={[TYPE.h2, { color: theme.colors.text }]}>
              {tr('replace.title')}
            </Text>
            {sessionTitle ? (
              <Text
                numberOfLines={2}
                style={[TYPE.h4, { color: theme.colors.actionText }]}
              >
                {sessionTitle}
              </Text>
            ) : null}
            <Text style={[TYPE.bodyM, { color: theme.colors.textSecondary }]}>
              {tr('replace.body')}
            </Text>
          </View>

          <View style={styles.actions}>
            <ActionButton
              label={tr(isPaused ? 'replace.resume' : 'replace.return')}
              icon={isPaused ? 'play' : 'open-outline'}
              variant="primary"
              onPress={onReturnOrResume}
            />
            <ActionButton
              label={tr('replace.endAndStart')}
              icon="swap-horizontal-outline"
              variant="danger"
              onPress={onEndAndStart}
            />
            <ActionButton
              label={tr('replace.cancel')}
              variant="ghost"
              onPress={onCancel}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 24, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: SPACING.sm,
    paddingTop: 4,
  },
});
