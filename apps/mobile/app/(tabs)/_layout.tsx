import { TabLoading } from '../../src/components/TabLoading';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONTS } from '../../src/theme/tokens';
import { useAppTheme, useT } from '../../src/components/ui';
import { useResponsiveLayout } from '../../src/components/MobileFrame';

export default function TabsLayout() {
  const theme = useAppTheme();
  const tr = useT();
  const insets = useSafeAreaInsets();
  const { isCompactWidth, isUltraNarrow } = useResponsiveLayout();

  const nativeBottomInset = Platform.OS === 'web' ? 8 : Math.max(8, insets.bottom);
  const tabBarHeight = Platform.OS === 'web' ? 66 : 58 + nativeBottomInset;

  return (
    <Tabs
      screenLayout={
        Platform.OS === 'web'
          ? ({ route, children }) => <TabLoading name={route.name}>{children}</TabLoading>
          : undefined
      }
      screenOptions={{
        sceneStyle: { backgroundColor: theme.colors.canvas },
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: theme.colors.tabBarBg,
          borderTopColor: theme.colors.tabBarBorder,
          borderTopWidth: Math.max(StyleSheet.hairlineWidth, 1),
          height: tabBarHeight,
          paddingBottom: nativeBottomInset,
          paddingTop: 8,
          elevation: 0,
        },
        tabBarItemStyle: {
          paddingHorizontal: 2,
          minHeight: 48,
        },
        tabBarLabelStyle: {
          fontFamily: FONTS.semibold,
          fontSize: isUltraNarrow ? 9 : isCompactWidth ? 9.5 : 10,
          lineHeight: 13,
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: tr('tabs.home'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={20}
              color={focused ? theme.colors.primary : theme.colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="session"
        options={{
          title: tr('tabs.session'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'play-circle' : 'play-circle-outline'}
              size={21}
              color={focused ? theme.colors.primary : theme.colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="gear"
        options={{
          title: tr('tabs.gear'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'pricetag' : 'pricetag-outline'}
              size={19}
              color={focused ? theme.colors.primary : theme.colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: tr('tabs.log'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'list' : 'list-outline'}
              size={20}
              color={focused ? theme.colors.primary : theme.colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: tr('tabs.settings'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'settings' : 'settings-outline'}
              size={20}
              color={focused ? theme.colors.primary : theme.colors.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
