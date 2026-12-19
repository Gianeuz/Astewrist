import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ActionButton, Card, useAppTheme } from './ui';
import { webDataSet } from '../theme/responsive';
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
      'Open Reviewer from Home. Pick a subject and a lesson, then choose Lesson walkthrough to study in page order.',
      'Try Flashcards. Reveal an answer, then swipe right for Got it or left for Study again. You can also tap the buttons.',
      'Tap Save lesson to bookmark it. Use Continue studying on Home to resume your last activity. Starting another activity replaces that spot.',
    ],
    action: 'Open Reviewer',
    route: '/reviewer',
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
    title: 'Try gear protection',
    icon: 'pricetag-outline',
    steps: [
      'My Gear uses simulated tags. Tap Add Tag, choose an item and give it a name.',
      'Choose Leave-Behind Mode to simulate walking away or Nap / Away Mode to simulate someone moving the item. Tap Pair this tag.',
      'In Settings, scroll to Open Demo Mode to try a simulated alert. Check Activity Log to see what happened.',
    ],
    action: 'Open My Gear',
    route: '/(tabs)/gear',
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

function GuideTopic({ topic, setup }: { topic: (typeof topics)[number]; setup: boolean }) {
  const [expanded, setExpanded] = useState(topic === topics[0]);
  const { colors } = useAppTheme();
  const router = useRouter();
  return (
    <Card style={{ padding: 0 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={topic.title}
        accessibilityState={{ expanded }}
        aria-expanded={expanded}
        onPress={() => setExpanded(!expanded)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }}
      >
        <View style={{ padding: 9, borderRadius: 12, backgroundColor: colors.primarySoft }}>
          <Ionicons name={topic.icon} size={20} color={colors.focusRing} />
        </View>
        <Text style={[TYPE.h4, { color: colors.text, flex: 1 }]}>{topic.title}</Text>
        <Ionicons
          name={expanded ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textSecondary}
        />
      </Pressable>
      {expanded && (
        <View
          {...webDataSet({ motion: 'step' })}
          style={{ paddingHorizontal: 16, paddingBottom: 16, gap: 14 }}
        >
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
      )}
    </Card>
  );
}

export function AppGuide({ setup, onBack }: { setup: boolean; onBack: () => void }) {
  const { colors } = useAppTheme();
  return (
    <>
      <Text style={[TYPE.h2, { color: colors.text }]}>How to use Astewrist</Text>
      <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
        Tap a topic for step-by-step instructions.
      </Text>
      {topics.map((topic) => (
        <GuideTopic key={topic.title} topic={topic} setup={setup} />
      ))}
      <ActionButton label={setup ? 'Back to setup' : 'Done'} onPress={onBack} />
    </>
  );
}
