import { NavigationTourProvider, TourTabButton, useNavigationTour } from '../../src/components/tour/NavigationTourProvider';
import { SlidingTabBar } from '../../src/components/SlidingTabBar';
import { TabLoading } from '../../src/components/TabLoading';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONTS } from '../../src/theme/tokens';
import { useAppTheme, useT } from '../../src/components/ui';
import { useResponsiveLayout } from '../../src/components/MobileFrame';

export default function TabsLayout() {
  return (
    <NavigationTourProvider>
      <MainTabs />
    </NavigationTourProvider>
  );
}

function MainTabs() {
  const { active: touring } = useNavigationTour();
  const [warmTabs, setWarmTabs] = React.useState(false);
  const theme = useAppTheme();
  const tr = useT();
  const insets = useSafeAreaInsets();
  const { isCompactWidth, isUltraNarrow } = useResponsiveLayout();

  const nativeBottomInset = Math.max(8, insets.bottom);
  const dark = theme.mode === 'dark';
  const active = Platform.OS === 'web' ? theme.colors.text : dark ? '#92CCFF' : '#0053BC';
  const inactive = Platform.OS === 'web' ? theme.colors.textSecondary : dark ? '#BDCCE6' : '#475771';

  return (
    <Tabs
      tabBar={(props) => <SlidingTabBar {...props} />}
      screenLayout={
        Platform.OS === 'web'
          ? ({ route, children }) => (
              <TabLoading name={route.name} onReady={setWarmTabs}>
                {children}
              </TabLoading>
            )
          : undefined
      }
      screenOptions={({ route }) => ({
        tabBarButton: touring
          ? (button) => <TourTabButton name={route.name} button={button} />
          : undefined,
        sceneStyle: { backgroundColor: theme.colors.canvas },
        headerShown: false,
        // Defer the other tab bundles until the initial screen has painted.
        lazy: !warmTabs,
        tabBarLabelPosition: 'below-icon',
        tabBarActiveTintColor: active,
        tabBarInactiveTintColor: inactive,
        tabBarHideOnKeyboard: true,
        tabBarStyle:
          Platform.OS === 'web'
            ? {
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: 'auto',
                paddingBottom: 0,
                paddingHorizontal: 0,
                backgroundColor: 'transparent',
                borderTopWidth: 0,
              }
            : {
                backgroundColor: theme.colors.tabBarBg,
                borderTopColor: theme.colors.tabBarBorder,
                borderTopWidth: Math.max(StyleSheet.hairlineWidth, 1),
                height: 58 + nativeBottomInset,
                paddingBottom: nativeBottomInset,
                paddingTop: 8,
                elevation: 0,
              },
        tabBarItemStyle: {
          paddingHorizontal: 0,
          minHeight: 48,
        },
        tabBarLabelStyle: {
          fontFamily: FONTS.semibold,
          fontSize: isUltraNarrow ? 10 : isCompactWidth ? 10.5 : 11,
          lineHeight: 13,
          marginTop: 2,
        },
      })}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: tr('tabs.home'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={20}
              color={focused ? active : inactive}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="session"
        options={{
          title: tr('tabs.session'),
          tabBarLabel: tr('tabs.sessionShort'),
          tabBarAccessibilityLabel: tr('tabs.session'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'play-circle' : 'play-circle-outline'}
              size={21}
              color={focused ? active : inactive}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="study"
        options={{
          title: tr('review.title'),
          tabBarLabel: tr('review.title'),
          tabBarAccessibilityLabel: tr('review.title'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'book' : 'book-outline'}
              size={19}
              color={focused ? active : inactive}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="log"
        options={{
          title: tr('tabs.log'),
          tabBarLabel: tr('tabs.logShort'),
          tabBarAccessibilityLabel: tr('tabs.log'),
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'list' : 'list-outline'}
              size={20}
              color={focused ? active : inactive}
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
              color={focused ? active : inactive}
            />
          ),
        }}
      />
    </Tabs>
  );
}
