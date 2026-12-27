import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { LaunchTarget } from '../launch/launchMotion';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useIsFocused, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { nativePressStyle, webDataSet } from '../../theme/responsive';
import { selectTopAlert, useAstewristStore } from '../../store/useAstewristStore';
import { useAppTheme, useT } from './hooks';
import { ThemeToggleIcon } from './ThemeToggleIcon';
import { HeaderLogo } from './BrandMark';
import { BellJournalBoundary, HeaderBellPressable, HeaderBellWithJournal } from './HeaderBell';
import { styles } from './styles';

export function AppHeader({
  leadingAction,
  title,
  showBack = false,
  onBack,
  hideBell = false,
  hideThemeToggle = false,
}: {
  title?: string;
  leadingAction?: React.ReactNode;
  showBack?: boolean;
  onBack?: () => void;
  hideBell?: boolean;
  hideThemeToggle?: boolean;
}) {
  const theme = useAppTheme();
  const tr = useT();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const themeMode = useAstewristStore((s) => s.themeMode);
  const setThemeMode = useAstewristStore((s) => s.setThemeMode);
  const topAlert = useAstewristStore(selectTopAlert);

  const handleBellPress = () => {
    if (!topAlert) {
      router.push('/learning?page=news');
      return;
    }
    if (topAlert.sourceType === 'safety_net') {
      router.push('/alerts/safety-net');
    } else {
      router.push('/alerts/session-alert');
    }
  };

  // On web the header rule in index.html includes the device's safe-area inset.
  const nativeTopPadding = Platform.OS === 'web' ? undefined : Math.max(10, insets.top + 6);
  const launchTarget = React.useContext(LaunchTarget);
  const focused = useIsFocused();

  return (
    <View
      {...webDataSet({ safeArea: 'header' })}
      style={[
        styles.header,
        {
          backgroundColor: theme.colors.canvas,
          borderBottomColor: theme.colors.border,
          paddingTop: nativeTopPadding,
        },
      ]}
    >
      <View style={styles.brandRow}>
        {leadingAction ??
          (showBack && (
            <Pressable
              accessibilityRole="button"
              {...webDataSet({ glass: 'back' })}
              accessibilityLabel="Go back"
              onPress={onBack ?? (() => router.canGoBack() ? router.back() : router.replace('/'))}
              hitSlop={6}
              style={({ pressed }) => [
                styles.backBtn,
                themeMode === 'light' && { borderWidth: 1, borderColor: theme.colors.borderStrong },
                {
                  backgroundColor: pressed
                    ? theme.colors.surfaceMuted
                    : themeMode === 'light'
                      ? theme.colors.surface
                      : 'transparent',
                },
                nativePressStyle(pressed),
              ]}
            >
              <Ionicons name="chevron-back" size={22} color={theme.colors.primary} />
            </Pressable>
          ))}
        <View
          ref={focused ? launchTarget : null}
          collapsable={false}
          style={launchTarget && focused ? { opacity: 0 } : undefined}
        >
          <HeaderLogo size={showBack || leadingAction ? 28 : 34} />
        </View>
        <View style={styles.brandCopy}>
          <Text
            numberOfLines={showBack ? 2 : 1}
            style={[styles.brandTitle, { color: theme.colors.text }]}
          >
            {title ?? tr('brand.name')}
          </Text>
        </View>
      </View>

      <View {...webDataSet({ glass: 'toolbar' })} style={styles.headerActions}>
        {!hideThemeToggle ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Navy Dark Mode'
            }
            hitSlop={4}
            onPress={() => setThemeMode(themeMode === 'dark' ? 'light' : 'dark')}
            style={({ pressed }) => [
              styles.iconBtn,
              {
                backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
              },
              nativePressStyle(pressed),
            ]}
          >
            <ThemeToggleIcon />
          </Pressable>
        ) : null}

        {!hideBell ? (
          <BellJournalBoundary
            fallback={
              <HeaderBellPressable
                topAlert={topAlert}
                hasIndicator={Boolean(topAlert)}
                onPress={handleBellPress}
              />
            }
          >
            <HeaderBellWithJournal topAlert={topAlert} onPress={handleBellPress} />
          </BellJournalBoundary>
        ) : null}
      </View>
    </View>
  );
}
