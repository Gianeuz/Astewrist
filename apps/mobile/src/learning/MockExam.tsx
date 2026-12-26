import React, { useState } from 'react';
import { Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import {
  ActionButton,
  Card,
  ListRow,
  SectionHeader,
  SegmentedControl,
  useAppTheme,
} from '../components/ui';
import { lessons, shuffled, subjects, type Lesson, type ReviewCard } from '../reviewer/decks';
import { TYPE } from '../theme/tokens';

type Scope = 'mixed' | 'subject' | 'lesson';
const scopes: { value: Scope; label: string }[] = [
  { value: 'mixed', label: 'Mixed' },
  { value: 'subject', label: 'Subject' },
  { value: 'lesson', label: 'Lesson' },
];

export function mockScope(code?: string, lessonId?: string) {
  const scope = lessons.filter(
    (l) =>
      (code === undefined || l.source.code === code) &&
      (lessonId === undefined || String(l.id) === lessonId),
  );
  const count = scope.reduce((sum, l) => sum + l.cards.length, 0);
  const sizes = lessonId !== undefined ? [5, count] : code ? [10, 20, 50, count] : [20, 50, 100];
  const label =
    lessonId !== undefined && scope.length
      ? scope[0].source.code + ' · ' + scope[0].title
      : (code ?? 'Mixed');
  return { scope, count, label, sizes: [...new Set(sizes.filter((n) => n > 0 && n <= count))] };
}

export function mockQuestions(exam: ReturnType<typeof mockScope>, size?: string) {
  const amount = exam.sizes.includes(Number(size)) ? Number(size) : exam.sizes[0];
  if (!amount) return [];
  // Draw evenly across subjects in mixed mode and across lessons in a single subject.
  // Study shuffles the final order and stores it for resume.
  const codes = [...new Set(exam.scope.map((l) => l.source.code))];
  const groups =
    codes.length === 1
      ? exam.scope.map((l) => l.cards)
      : codes.map((code) =>
          exam.scope.filter((l) => l.source.code === code).flatMap((l) => l.cards),
        );
  const decks = shuffled(groups).map((group) => shuffled(group));
  const items: ReviewCard[] = [];
  const longest = Math.max(...decks.map((deck) => deck.length));
  for (let i = 0; i < longest; i++) {
    for (const deck of decks) {
      if (deck[i]) items.push(deck[i]);
      if (items.length === amount) return items;
    }
  }
  return items;
}

export function MockExam() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const [mode, setMode] = useState<Scope>('mixed');
  const [code, setCode] = useState<string>();
  const [lesson, setLesson] = useState<Lesson>();
  const [size, setSize] = useState(20);
  const subject = subjects.find((s) => s[0] === code);
  const examSubject = mode === 'mixed' ? undefined : code;
  const examLesson = mode === 'lesson' && lesson ? String(lesson.id) : undefined;
  const exam = mockScope(examSubject, examLesson);
  const amount = exam.sizes.includes(size) ? size : exam.sizes[exam.sizes.length - 1];
  const ready = mode === 'mixed' || (subject && (mode === 'subject' || !!lesson));
  const options = subjects.filter((s) => !subject || subject === s);
  const courseLessons = lessons.filter((l) => l.source.code === code && (!lesson || lesson === l));
  const description = [TYPE.bodyS, { color: colors.textSecondary }];

  return (
    <>
      <SectionHeader title="What do you want to review?" />
      <SegmentedControl
        options={scopes}
        value={mode}
        onChange={(next) => {
          if (next === mode) return;
          setMode(next);
          setSize(20);
        }}
      />
      {mode === 'mixed' ? (
        <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
          Questions from all {subjects.length} subjects, split as evenly as possible.
        </Text>
      ) : (
        <>
          <SectionHeader title={subject ? 'Subject' : 'Choose a subject'} />
          <Card style={{ paddingVertical: 0 }}>
            {options.map(([id, title, icon]) => (
              <ListRow
                key={id}
                title={id}
                subtitle={title}
                leading={<Ionicons name={icon} size={20} color={colors.focusRing} />}
                trailing={
                  <Ionicons
                    name={subject ? 'chevron-down' : 'chevron-forward'}
                    size={16}
                    color={colors.textMuted}
                  />
                }
                onPress={() => {
                  setCode(subject ? undefined : id);
                  setLesson(undefined);
                  setSize(20);
                }}
              />
            ))}
          </Card>
          {mode === 'lesson' && subject && (
            <>
              <SectionHeader title={lesson ? 'Lesson' : 'Choose a lesson'} />
              <Card style={{ paddingVertical: 0 }}>
                {courseLessons.map((l) => (
                  <ListRow
                    key={l.id}
                    title={l.number + ' · ' + l.title}
                    subtitle={l.cards.length + ' questions'}
                    trailing={
                      <Ionicons
                        name={lesson ? 'chevron-down' : 'chevron-forward'}
                        size={16}
                        color={colors.textMuted}
                      />
                    }
                    onPress={() => {
                      setLesson(lesson ? undefined : l);
                      setSize(l.cards.length);
                    }}
                  />
                ))}
              </Card>
            </>
          )}
        </>
      )}
      {ready && (
        <>
          <SectionHeader title="Number of questions" />
          <SegmentedControl
            options={exam.sizes.map((n) => ({
              value: String(n),
              label: n === exam.count ? 'All ' + n : String(n),
            }))}
            value={String(amount)}
            onChange={(value) => setSize(Number(value))}
          />
          <Text style={description}>
            One minute per question. The timer keeps running if you leave. Unanswered questions
            count as missed.
          </Text>
          <ActionButton
            icon="play"
            label={'Start mock exam · ' + amount + ' min'}
            onPress={() =>
              router.push({
                pathname: '/learning',
                params: {
                  page: 'timed',
                  size: String(amount),
                  ...(examSubject ? { examSubject } : {}),
                  ...(examLesson ? { examLesson } : {}),
                },
              })
            }
          />
        </>
      )}
      <ActionButton
        label="Build a custom exam"
        icon="options-outline"
        variant="secondary"
        onPress={() =>
          router.push({
            pathname: '/exam',
            params: {
              ...(examSubject ? { course: examSubject } : {}),
              ...(examLesson ? { lesson: examLesson } : {}),
            },
          })
        }
      />
    </>
  );
}
