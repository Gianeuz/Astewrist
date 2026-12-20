import React, { useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActionButton, Card, useAppTheme } from './ui';
import Animated, {
  Easing, FadeIn, FadeOut, LinearTransition, useReducedMotion,
} from 'react-native-reanimated';
import { TYPE } from '../theme/tokens';

const topics = [
  {
    title: 'Start a focus session',
    icon: 'timer-outline',
    steps: [
      'Open Start Session and give your session a name, like “Review algorithms”.',
      'Choose Deep Work for studying, Quiz/Exam for silent reminders, Overnight for check-ins, or Build to monitor a paired laptop.',
      'Pick a duration and tap Start Session. Open Reviewer to study while the timer runs. Tap the mini timer to return to your session.',
    ],
    action: 'Set up a session',
    route: '/(tabs)/session',
  },
  {
    title: 'Review a lesson',
    icon: 'book-outline',
    steps: [
      'Tap Reviewer in the bottom bar. Pick a subject and a lesson, then choose Lesson walkthrough to study in page order.',
      'Try Flashcards. Reveal an answer, then swipe right for Got it or left for Study again. You can also tap the buttons.',
      'Tap Save lesson to bookmark it. Use Continue studying on Home to resume your last activity. Starting another activity replaces that spot.',
    ],
    action: 'Open Reviewer',
    route: '/(tabs)/study',
  },
  {
    title: 'Prepare for an exam',
    icon: 'calendar-outline',
    steps: [
      'In Study tools, open Study plan. Choose a daily goal, add an exam name and date, select a subject and tap Add deadline.',
      'In Reviewer, tap Build an exam. Choose a preset, hand-pick prompts or try visual problems. Preview the questions to edit them, set the timer and save your exam.',
      'After submitting, compare written responses with the marking guide. Check your results and retry the questions you missed.',
      'In Mock exam, choose Mixed, Subject or Lesson. Select a question count and tap Start mock exam. The clock keeps running if you leave.',
      'Open Mistake bank to retry missed questions or Due for review to revisit older material.',
    ],
    action: 'Open Study tools',
    route: '/learning',
  },
  {
    title: 'Set up alerts',
    icon: 'notifications-outline',
    steps: [
      'In Settings, open Alert Output & Wristband. Choose phone vibration, earbuds or a wristband.',
      'Use the test button for your chosen output. For a real band, tap Pair Bluetooth band if available and select your device.',
      'Keep Astewrist open during a session. Tap the bell on Home to check alerts and notifications.',
    ],
    action: 'Choose alert output',
    route: '/wristband-settings',
  },
  {
    title: 'Check your progress',
    icon: 'stats-chart-outline',
    steps: [
      'Look at Home for today’s focus goal. Finish a session to add your study time.',
      'Open Study tools and choose Your progress to check your streak, scores and subject mastery.',
      'Use Activity Log to find past events and filter them by category.',
    ],
    action: 'View progress',
    route: '/learning?page=stats',
  },
  {
    title: 'Save work and open PDFs',
    icon: 'person-circle-outline',
    steps: [
      'Guest progress is temporary. To save future study progress on this device, log in from Settings before practicing.',
      'For a new account, use your @cvsu.edu.ph email, follow the confirmation link and log in.',
      'With a verified CvSU account, open a lesson in Reviewer and tap Request PDF access. Once the admin approves, tap Check status to open PDFs online.',
    ],
    action: 'Open Settings',
    route: '/(tabs)/settings',
  },
] as const;

const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
const topicLayout = LinearTransition.duration(200).easing(easeOut);
const reveal = FadeIn.duration(200).easing(easeOut);
const hide = FadeOut.duration(150).easing(easeOut);

function Instructions({ expanded, children }: React.PropsWithChildren<{ expanded: boolean }>) {
  const reduced = useReducedMotion();
  if (Platform.OS === 'web') {
    // Let the grid track follow wrapped text. Inert keeps hidden actions out of tab order.
    return (
      <div className="guide-steps" inert={!expanded}>
        <div style={{ overflow: 'hidden', minHeight: 0 }}>{children}</div>
      </div>
    );
  }
  return (
    <Animated.View layout={reduced ? undefined : topicLayout} style={{ overflow: 'hidden' }}>
      {expanded && (
        <Animated.View entering={reduced ? undefined : reveal} exiting={reduced ? undefined : hide}>
          {children}
        </Animated.View>
      )}
    </Animated.View>
  );
}

function GuideTopic({ topic, setup }: { topic: (typeof topics)[number]; setup: boolean }) {
  const [expanded, setExpanded] = useState(topic === topics[0]);
  const { colors } = useAppTheme();
  const router = useRouter();
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  return (
    <Card style={{ padding: 0 }}>
      <Animated.View
        style={{
          transitionProperty: 'transform',
          transitionDuration: reduced ? 0 : 120,
          transform: [{ scale: pressed && !reduced ? 0.98 : 1 }],
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={topic.title}
          accessibilityState={{ expanded }}
          aria-expanded={expanded}
          onPressIn={() => setPressed(true)}
          onPressOut={() => setPressed(false)}
          onPress={() => setExpanded((open) => !open)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}
        >
          <View style={{ padding: 9, borderRadius: 12, backgroundColor: colors.primarySoft }}>
            <Ionicons name={topic.icon} size={20} color={colors.focusRing} />
          </View>
          <Text style={[TYPE.h4, { color: colors.text, flex: 1 }]}>{topic.title}</Text>
          <Animated.View
            style={{
              transitionProperty: 'transform',
              transitionDuration: reduced ? 0 : 200,
              transform: [{ rotate: expanded ? '180deg' : '0deg' }],
            }}
          >
            <Ionicons name="chevron-down" size={18} color={colors.textSecondary} />
          </Animated.View>
        </Pressable>
      </Animated.View>
      <Instructions expanded={expanded}>
        <View style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 14 }}>
          {topic.steps.map((step, i) => (
            <View key={step} style={{ flexDirection: 'row', gap: 10 }}>
              <Text style={[TYPE.h4, { color: colors.focusRing }]}>{i + 1}.</Text>
              <Text style={[TYPE.bodyM, { color: colors.textSecondary, flex: 1 }]}>{step}</Text>
            </View>
          ))}
          {!setup && (
            <ActionButton
              compact
              variant="secondary"
              label={topic.action}
              icon="arrow-forward"
              onPress={() => router.push(topic.route)}
            />
          )}
        </View>
      </Instructions>
    </Card>
  );
}

export function AppGuide({ setup, onBack }: { setup: boolean; onBack: () => void }) {
  const { colors } = useAppTheme();
  const layout = useReducedMotion() || Platform.OS === 'web' ? undefined : topicLayout;
  return (
    <>
      <Text style={[TYPE.h2, { color: colors.text }]}>How to use Astewrist</Text>
      <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
        Tap a topic for step-by-step instructions.
      </Text>
      {topics.map((topic) => (
        <Animated.View key={topic.title} layout={layout}>
          <GuideTopic topic={topic} setup={setup} />
        </Animated.View>
      ))}
      <Animated.View layout={layout}>
        <ActionButton label={setup ? 'Back to setup' : 'Done'} onPress={onBack} />
      </Animated.View>
    </>
  );
}
