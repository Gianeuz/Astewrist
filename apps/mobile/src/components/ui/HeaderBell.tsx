import React from 'react';
import { Platform, Pressable, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { nativePressStyle } from '../../theme/responsive';
import { selectTopAlert } from '../../store/useAstewristStore';
import { useJournalSelector } from '../../learning/Journal';
import { day } from '../../learning/journalCore';
import { useAppTheme } from './hooks';
import { styles } from './styles';

export function HeaderBellPressable({
  topAlert,
  hasIndicator,
  onPress,
}: {
  topAlert: ReturnType<typeof selectTopAlert>;
  hasIndicator: boolean;
  onPress: () => void;
}) {
  const theme = useAppTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        topAlert
          ? 'View active alerts'
          : hasIndicator
            ? 'View notifications, items need attention'
            : 'View active alerts'
      }
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          backgroundColor:
            Platform.OS === 'web'
              ? 'transparent'
              : pressed
                ? theme.colors.surfaceMuted
                : topAlert
                  ? theme.colors.warmSurface
                  : theme.colors.surface,
        },
        nativePressStyle(pressed),
      ]}
    >
      <Ionicons
        name={topAlert ? 'notifications' : 'notifications-outline'}
        size={18}
        color={topAlert ? theme.colors.amber : theme.colors.text}
      />
      {hasIndicator ? (
        <View
          pointerEvents="none"
          aria-hidden
          style={[
            styles.bellDot,
            {
              backgroundColor: topAlert ? theme.colors.amber : theme.colors.primary,
              borderColor: theme.colors.surface,
            },
          ]}
        />
      ) : null}
    </Pressable>
  );
}

export function HeaderBellWithJournal({
  topAlert,
  onPress,
}: {
  topAlert: ReturnType<typeof selectTopAlert>;
  onPress: () => void;
}) {
  const hasStudyAttention = useJournalSelector((data) => {
    const now = Date.now();
    const today = day(now);
    const hasTodayDeadline = data.deadlines.some((item) => item.date === today);
    if (hasTodayDeadline) return true;
    return Object.values(data.marks).some((mark) => mark.due <= now);
  });
  const hasIndicator = Boolean(topAlert) || hasStudyAttention;
  return <HeaderBellPressable topAlert={topAlert} hasIndicator={hasIndicator} onPress={onPress} />;
}
export class BellJournalBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
