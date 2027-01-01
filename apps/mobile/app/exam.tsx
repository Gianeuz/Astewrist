import { ReviewerGate } from '../src/reviewer/ReviewerAccess';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppHeader, Card, ScreenScrollView, useAppTheme } from '../src/components/ui';
import { useJournalSelector, useJournalUpdate, useRemoteVersion } from '../src/learning/Journal';
import { cards } from '../src/reviewer/decks';
import { useAstewristStore } from '../src/store/useAstewristStore';
import { defaults, finish, start, submit, type Attempt, type Paper } from '../src/exam/model';
import { Draw, EditItem, PaperEditor } from '../src/exam/Builder';
import { Player, Results } from '../src/exam/Player';
import { Chip, Copy, styles as s } from '../src/exam/Widgets';

export default function Exam() {
  return <ReviewerGate><ExamContent /></ReviewerGate>;
}

function ExamContent() {
  const { course, lesson } = useLocalSearchParams<{ course?: string; lesson?: string }>();
  const update = useJournalUpdate();
  const { colors } = useAppTheme();
  const router = useRouter();
  const guest = useAstewristStore((x) => x.guestMode);
  const saved = useJournalSelector((j) => j.papers) ?? [];
  const examVersion = useRemoteVersion('examVersion');
  const run = useJournalSelector((j) => j.examAttempt);
  const [paper, setPaper] = useState<Paper | null>(null);
  const [index, setIndex] = useState(-1);
  const [editing, edit] = useState(-1);
  const [deleting, remove] = useState(-1);
  const [notice, setNotice] = useState('');
  const [result, setResult] = useState<Attempt | null>(null);
  const [dirty, setDirty] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const home = () => (router.canGoBack() ? router.back() : router.replace('/reviewer'));
  const open = (next: Paper | null, which = -1) => {
    setPaper(next);
    setIndex(which);
    setResult(null);
    edit(-1);
    setNotice('');
    remove(-1);
    setDirty(false);
    setConfirm(false);
  };
  const close = () => {
    if (run || result || !paper) return home();
    if (editing >= 0) return edit(-1);
    if (dirty && !confirm) return setConfirm(true);
    open(null);
  };
  const play = (p: Paper) => {
    setResult(null);
    setPaper(p);
    setDirty(false);
    setConfirm(false);
    const examAttempt = start(p);
    update(() => ({ examAttempt }));
  };
  const saveAttempt = (a: Attempt | 'submit') =>
    update((old) => {
      const current = old.examAttempt;
      if (!current || !run) return {};
      // A last keystroke can reach the journal just before React commits its render.
      // Submit the latest responses only if this is still the same attempt.
      if (current.paper !== run.paper || current.end !== run.end) return {};
      if (current !== run && a !== 'submit') return {};
      if (a === 'submit' || (!current.submitted && current.end && Date.now() >= current.end))
        return current.submitted ? {} : { examAttempt: submit(current) };
      return { examAttempt: a };
    });
  const store = () => {
    if (!paper) return;
    const next = [...saved];
    next[index < 0 ? saved.length : index] = paper;
    update(() => ({ papers: next }));
    setIndex(index < 0 ? saved.length : index);
    setDirty(false);
    setConfirm(false);
    setNotice(guest ? 'Saved for this guest session.' : 'Saved on this device.');
  };
  const dirtyPaper = (p: Paper) => {
    setDirty(true);
    setConfirm(false);
    setNotice('');
    setPaper(p);
  };
  const title = run
    ? run.paper.name
    : result
      ? 'Exam results'
      : editing >= 0
        ? 'Question editor'
        : paper
          ? 'Exam preview'
          : 'Exam builder';
  const screen = run
    ? run.submitted
      ? 'submitted' + run.grades.indexOf(null)
      : 'item' + run.index
    : result
      ? 'result'
      : editing >= 0
        ? 'edit'
        : paper
          ? 'paper'
          : 'builder';
  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <AppHeader title={title} showBack hideBell onBack={close} />
      {confirm && (
        <Card tone="warm" style={s.group}>
          <Copy>Close without saving your edits?</Copy>
          <View style={s.row}>
            <Chip label="Keep editing" onPress={() => setConfirm(false)} />
            <Chip label="Discard edits" onPress={() => open(null)} />
          </View>
        </Card>
      )}
      <ScreenScrollView
        bottomSafeArea
        animateStep
        key={screen}
        contentContainerStyle={{ padding: 18, gap: 14 }}
      >
        {run ? (
          <Player
            key={examVersion}
            attempt={run}
            save={saveAttempt}
            complete={(a) => {
              update((old) =>
                old.examAttempt === a ? finish(old, a, [...cards, ...old.custom]) : {},
              );
              setResult(a);
            }}
            leave={() => {
              update((old) => old.examAttempt === run ? { examAttempt: undefined } : {});
              open(null);
            }}
          />
        ) : result ? (
          <Results
            attempt={result}
            retry={(missed) =>
              play({
                ...result.paper,
                items: result.paper.items.filter((_, i) => !missed || !result.grades[i]),
              })
            }
            edit={() => open(result.paper)}
            home={home}
          />
        ) : paper ? (
          editing >= 0 ? (
            <EditItem
              item={paper.items[editing]}
              cancel={() => edit(-1)}
              save={(item) => {
                const items = [...paper.items];
                items[editing] = item;
                dirtyPaper({ ...paper, items });
                edit(-1);
              }}
            />
          ) : (
            <PaperEditor
              paper={paper}
              setPaper={dirtyPaper}
              edit={edit}
              save={store}
              play={() => play(paper)}
              notice={notice}
              remove={close}
            />
          )
        ) : (
          <>
            {guest && (
              <Copy muted>Guest exams and attempts last until you leave guest mode or reload.</Copy>
            )}
            {saved.length > 0 && (
              <>
                <Copy kind="h2">Saved exams</Copy>
                {saved.map((p, i) => (
                  <Card key={i} style={s.group}>
                    <Copy kind="h3">{p.name}</Copy>
                    <Copy muted>
                      {p.items.length} questions · {p.minutes ? p.minutes + ' min' : 'Untimed'} ·{' '}
                      {p.target}% goal
                    </Copy>
                    <View style={s.row}>
                      <Chip label="Play" active icon="play" onPress={() => play(p)} />
                      <Chip label="Edit" onPress={() => open(p, i)} />
                      <Chip label="Copy" onPress={() => open({ ...p, name: p.name + ' copy' })} />
                      <Chip
                        label={deleting === i ? 'Confirm delete' : 'Delete'}
                        onPress={() => {
                          if (deleting !== i) return remove(i);
                          update(() => ({ papers: saved.filter((_, n) => n !== i) }));
                          remove(-1);
                        }}
                      />
                    </View>
                  </Card>
                ))}
              </>
            )}
            <Draw
              course={course}
              lesson={lesson}
              create={(items, preset) => open({ ...defaults, ...preset, items })}
              cancel={home}
            />
          </>
        )}
      </ScreenScrollView>
    </KeyboardAvoidingView>
  );
}
