import React, { useEffect, useState } from 'react';
import { View, Pressable, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ActionButton, Card, formatDuration, useAppTheme } from '../components/ui';
import { Diagram } from './Diagram';
import { Ring } from '../learning/Dashboard';
import { percent } from '../learning/model';
import { TYPE } from '../theme/tokens';
import { Bar, Chip, Copy, Field, styles as s } from './Widgets';
import { formats, grade, submit, type Attempt, type Item } from './model';

function Response({
  item,
  options,
  values,
  change,
}: {
  item: Item;
  options: string[];
  values: string[];
  change: (v: string[]) => void;
}) {
  const { colors: c } = useAppTheme();
  const [pair, setPair] = useState(0);
  const kind = item.kind;
  if (kind === 'match') {
    return (
      <>
        {item.clues.map((clue, n) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            onPress={() => setPair(n)}
            style={{
              padding: 12,
              gap: 6,
              borderWidth: 1,
              borderRadius: 12,
              borderColor: n === pair ? c.primary : c.borderStrong,
              backgroundColor: n === pair ? c.primarySoft : c.canvas,
            }}
          >
            <Copy>
              {n + 1}. {clue}
            </Copy>
            <Copy kind="h4" color={c.focusRing}>
              {values[n] || 'Choose a match'}
            </Copy>
          </Pressable>
        ))}
        <Copy muted>Tap a clue, then its matching term.</Copy>
        <View style={s.row}>
          {options.map((v) => (
            <Chip
              label={v}
              key={v}
              active={values[pair] === v}
              onPress={() => {
                const next = item.clues.map((_, i) =>
                  i === pair ? v : values[i] === v ? '' : (values[i] ?? ''),
                );
                change(next);
                const first = next.indexOf('');
                if (first >= 0) setPair(first);
              }}
            />
          ))}
        </View>
      </>
    );
  }
  if (kind === 'order')
    return (
      <>
        <Card tone="tinted">
          <Copy kind="h3">{values.length ? values.join(' → ') : 'Tap the tiles in order'}</Copy>
        </Card>
        <View style={s.row}>
          {options.map((v) => (
            <Chip
              key={v}
              label={v}
              disabled={values.includes(v)}
              onPress={() => change([...values, v])}
            />
          ))}
        </View>
        <View style={s.row}>
          <Chip
            label="Undo"
            icon="arrow-undo"
            disabled={!values.length}
            onPress={() => change(values.slice(0, -1))}
          />
          <Chip label="Reset" onPress={() => change([])} />
        </View>
      </>
    );
  if (kind === 'list')
    return (
      <>
        {item.answers.map((_, n) => (
          <Field
            key={n}
            label={'Answer ' + (n + 1)}
            value={values[n] ?? ''}
            onChange={(v) => change(item.answers.map((_, j) => (j === n ? v : (values[j] ?? ''))))}
          />
        ))}
      </>
    );
  if (['essay', 'recall', 'blank', 'numeric'].includes(kind))
    return (
      <>
        {kind === 'blank' && (
          <Copy kind="h2" color={c.focusRing}>
            {item.answers[0]
              .split(/\s+/)
              .map((w) => (w.length > 2 ? w[0] + '＿'.repeat(w.length - 1) : '＿'.repeat(w.length)))
              .join(' ')}
          </Copy>
        )}
        <Field
          label={
            kind === 'numeric'
              ? 'Numerical answer'
              : kind === 'essay'
                ? 'Your reasoning'
                : kind === 'blank'
                  ? 'Complete the term'
                  : 'Your answer'
          }
          multi={kind === 'essay'}
          value={values[0] ?? ''}
          onChange={(v) => change([v])}
        />
        {kind === 'essay' && (
          <Copy muted>Compare your work with the marking guide after submission.</Copy>
        )}
      </>
    );
  return (
    <>
      {kind === 'multiple' && <Copy muted>Choose all that apply.</Copy>}
      {options.map((v, n) => {
        const on = values.includes(v);
        return (
          <Pressable
            key={v}
            accessibilityRole={kind === 'multiple' ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: on }}
            onPress={() =>
              change(
                kind === 'multiple' ? (on ? values.filter((x) => x !== v) : [...values, v]) : [v],
              )
            }
            style={({ pressed }) => [
              s.row,
              {
                flexWrap: 'nowrap',
                borderRadius: 16,
                minHeight: 58,
                borderWidth: 1,
                padding: 12,
                borderColor: on ? c.primary : c.borderStrong,
                backgroundColor: on || pressed ? c.primarySoft : c.surface,
              },
            ]}
          >
            <View
              style={{
                width: 30,
                height: 30,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: kind === 'multiple' ? 8 : 15,
                backgroundColor: on ? c.primary : c.surfaceElevated,
              }}
            >
              {on ? (
                <Ionicons name="checkmark" color={c.primaryTextOn} size={20} />
              ) : (
                <Copy kind="h4">{String.fromCharCode(65 + n)}</Copy>
              )}
            </View>
            <Copy kind="h3">{v}</Copy>
          </Pressable>
        );
      })}
    </>
  );
}
function Solution({ item, values, ok }: { item: Item; values: string[]; ok: boolean | null }) {
  const { colors: c } = useAppTheme();
  return (
    <Card tone={ok === null ? 'tinted' : ok ? 'default' : 'danger'} style={{ gap: 8 }}>
      <Text
        accessibilityLiveRegion="polite"
        style={[TYPE.h3, { color: ok === null ? c.text : ok ? c.successText : c.dangerText }]}
      >
        {ok === null ? 'Self-check' : ok ? 'Correct!' : 'Review this one'}
      </Text>
      {item.kind === 'match' &&
        item.clues.map((q, index) => (
          <Copy key={q + index}>
            {q} → {item.answers[index]}
          </Copy>
        ))}
      <Copy muted>Your response</Copy>
      <Copy>{values.some(Boolean) ? values.map((v) => v || '—').join(' · ') : 'Skipped'}</Copy>
      <Copy muted>{item.kind === 'essay' ? 'Marking guide' : 'Answer'}</Copy>
      <Copy kind="h3">{item.answers.join(item.kind === 'order' ? ' → ' : ' · ')}</Copy>
      {!!item.why && <Copy>{item.why}</Copy>}
    </Card>
  );
}
function Prompt({ item }: { item: Item }) {
  return (
    <>
      <Copy kind="h5" muted>
        {item.course} · {formats[item.kind]}
      </Copy>
      <Copy kind="h2">{item.prompt}</Copy>
      {item.visual && <Diagram visual={item.visual} />}
      {item.kind !== 'match' &&
        item.clues.map((v, i) => (
          <Copy key={i}>
            {i + 1}. {v}
          </Copy>
        ))}
    </>
  );
}
function replace<T>(arr: T[], n: number, v: T) {
  return arr.map((x, i) => (i === n ? v : x));
}
function answered(i: Item, v: string[]) {
  return (
    v.length ===
      (['list', 'match', 'order'].includes(i.kind)
        ? i.answers.length
        : i.kind === 'multiple'
          ? v.length
          : 1) &&
    v.length > 0 &&
    v.every((x) => x.trim())
  );
}

export function Player({
  attempt: a,
  save,
  complete,
  leave,
}: {
  attempt: Attempt;
  save: (a: Attempt) => void;
  complete: (a: Attempt) => void;
  leave: () => void;
}) {
  const { colors: c } = useAppTheme();
  const { paper, index: n } = a;
  const total = paper.items.length;
  const item = paper.items[n],
    values = a.responses[n],
    locked = a.checked[n];
  const [now, setNow] = useState(Date.now);
  const [review, setReview] = useState(false);
  const [exit, setExit] = useState(false);
  const [map, setMap] = useState(false);
  const done = paper.items.filter((x, i) => answered(x, a.responses[i])).length;
  const time = a.end ? Math.max(0, Math.ceil((a.end - now) / 1000)) : 0;
  useEffect(() => {
    if (!a.end || a.submitted) return;
    const timer = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(timer);
  }, [a.end, a.submitted]);
  useEffect(() => {
    if (!a.submitted && a.end && now >= a.end) save(submit(a));
  }, [now, a, save]);
  const navigate = (index: number) => {
    setMap(false);
    setReview(false);
    save({ ...a, index });
  };
  if (a.submitted) {
    const index = a.grades.indexOf(null);
    if (index < 0)
      return (
        <>
          <Copy kind="h2">{a.end && now >= a.end ? 'Time’s up' : 'Exam submitted'}</Copy>
          <Copy>
            {done} of {total} answered. Unanswered items count as missed.
          </Copy>
          <ActionButton
            label="See results"
            icon="stats-chart-outline"
            onPress={() => complete(a)}
          />
        </>
      );
    const q = paper.items[index];
    return (
      <>
        <Copy kind="h3">Written review · {a.grades.filter((x) => x === null).length} left</Copy>
        <Prompt item={q} />
        <Solution item={q} values={a.responses[index]} ok={null} />
        <ActionButton
          label="I covered the key points"
          onPress={() => save({ ...a, grades: replace(a.grades, index, true) })}
        />
        <ActionButton
          label="Needs review"
          variant="secondary"
          onPress={() => save({ ...a, grades: replace(a.grades, index, false) })}
        />
      </>
    );
  }
  const check = paper.instant && !locked && item.kind !== 'essay';
  const checkNow = () =>
    save({
      ...a,
      checked: replace(a.checked, n, true),
      grades: replace(a.grades, n, grade(item, values)),
    });
  let streak = 0;
  for (let j = locked ? n : n - 1; j >= 0 && a.grades[j]; j--) streak++;
  return (
    <>
      <View style={s.spaced}>
        <Copy kind="h4">
          Question {n + 1} of {total}
        </Copy>
        {!!a.end && (
          <Copy kind="h3" color={time < 30 ? c.dangerText : c.text}>
            {formatDuration(time)}
          </Copy>
        )}
        {streak > 1 && (
          <Copy kind="h4" color={c.amber}>
            {streak} in a row!
          </Copy>
        )}
      </View>
      <Bar value={percent(done, total)} />
      <View style={s.row}>
        <Chip
          icon="grid-outline"
          label={done + '/' + total + ' answered'}
          active={map}
          onPress={() => setMap(!map)}
        />
        <Chip
          icon={a.flags[n] ? 'flag' : 'flag-outline'}
          label={a.flags[n] ? 'Flagged' : 'Flag'}
          active={a.flags[n]}
          onPress={() => save({ ...a, flags: replace(a.flags, n, !a.flags[n]) })}
        />
      </View>
      {map && (
        <Card style={s.group}>
          <Copy muted>Filled questions are answered. Jump to any number.</Copy>
          <View style={s.row}>
            {paper.items.map((i, j) => (
              <Chip
                key={j}
                label={String(j + 1)}
                icon={a.flags[j] ? 'flag' : undefined}
                active={answered(i, a.responses[j])}
                onPress={() => navigate(j)}
              />
            ))}
          </View>
        </Card>
      )}
      <Prompt item={item} />
      {locked ? (
        <Solution item={item} values={values} ok={a.grades[n]} />
      ) : (
        <Response
          key={n}
          item={item}
          options={a.options[n]}
          values={values}
          change={(v) => save({ ...a, responses: replace(a.responses, n, v) })}
        />
      )}
      {check && (
        <ActionButton label="Check answer" disabled={!answered(item, values)} onPress={checkNow} />
      )}
      <View style={s.row}>
        <ActionButton
          style={{ flex: 1 }}
          label="Previous"
          disabled={!n}
          variant="outline"
          onPress={() => navigate(n - 1)}
        />
        <ActionButton
          style={{ flex: 1 }}
          variant={check ? 'secondary' : 'primary'}
          label={n === total - 1 ? 'Finish' : !values.some(Boolean) ? 'Skip' : 'Next'}
          onPress={() => (n === total - 1 ? setReview(true) : navigate(n + 1))}
        />
      </View>
      {review ? (
        <Card tone="tinted" style={s.group}>
          <Copy kind="h3">Submit exam?</Copy>
          <Copy>
            {total - done} unanswered · {a.flags.filter(Boolean).length} flagged. Unanswered
            questions count as missed.
          </Copy>
          <ActionButton label="Submit exam" onPress={() => save(submit(a))} />
          <ActionButton variant="outline" label="Keep working" onPress={() => setReview(false)} />
        </Card>
      ) : (
        n < total - 1 && (
          <ActionButton variant="ghost" label="Finish early" onPress={() => setReview(true)} />
        )
      )}
      {exit ? (
        <Card style={s.group}>
          <Copy>Discard this attempt? Your answers will be lost.</Copy>
          <ActionButton label="Discard attempt" variant="danger" onPress={leave} />
          <ActionButton label="Cancel" variant="ghost" onPress={() => setExit(false)} />
        </Card>
      ) : (
        <ActionButton
          label="Discard attempt"
          variant="ghost"
          compact
          onPress={() => setExit(true)}
        />
      )}
    </>
  );
}

export function Results({
  attempt: a,
  retry,
  edit,
  home,
}: {
  attempt: Attempt;
  retry: (missed: boolean) => void;
  edit: () => void;
  home: () => void;
}) {
  const { colors: c } = useAppTheme();
  const [all, setAll] = useState(false);
  const [limit, setLimit] = useState(10);
  const total = a.grades.length,
    right = a.grades.filter(Boolean).length;
  const score = percent(right, total),
    passed = right * 100 >= a.paper.target * total;
  const entries = a.paper.items.map((item, index) => ({ item, index, ok: a.grades[index] }));
  const visible = entries.filter((x) => all || !x.ok);
  return (
    <>
      <Card tone="tinted" style={[s.row, { flexWrap: 'nowrap', gap: 16 }]}>
        <Ring value={score} />
        <View style={{ flex: 1, gap: 5 }}>
          <Copy kind="h2">
            {right === total ? 'Perfect round!' : passed ? 'Target reached!' : 'Keep practicing'}
          </Copy>
          <Copy>
            {right} of {total} correct · {a.paper.target}% goal
          </Copy>
        </View>
      </Card>
      <Card style={s.group}>
        <Copy kind="h3">Accuracy by format</Copy>
        {[...new Set(a.paper.items.map((i) => i.kind))].map((k) => {
          const group = entries.filter((e) => e.item.kind === k),
            n = group.filter((e) => e.ok).length;
          return (
            <View key={k} style={{ gap: 5 }}>
              <View style={s.spaced}>
                <Copy>{formats[k]}</Copy>
                <Copy kind="h4">
                  {n}/{group.length}
                </Copy>
              </View>
              <Bar
                value={percent(n, group.length)}
                color={n === group.length ? c.success : c.primary}
              />
            </View>
          );
        })}
      </Card>
      {right < total && (
        <ActionButton
          label={'Retry missed · ' + (total - right)}
          icon="refresh"
          onPress={() => retry(true)}
        />
      )}
      <View style={s.row}>
        <Chip wide label="Play again" onPress={() => retry(false)} />
        <Chip wide label="Edit exam" onPress={edit} />
      </View>
      <ActionButton label="Back to Reviewer" variant="secondary" onPress={home} />
      <View style={s.spaced}>
        <Copy kind="h2">Answer review</Copy>
        <Chip active={all} label="Show all" onPress={() => setAll(!all)} />
      </View>
      {!visible.length && <Copy muted>Nothing missed. Show all to review your answers.</Copy>}
      {visible.slice(0, limit).map(({ item, index, ok }) => (
        <View key={index} style={s.group}>
          <Prompt item={item} />
          <Solution item={item} values={a.responses[index]} ok={ok} />
        </View>
      ))}
      {visible.length > limit && (
        <ActionButton label="Show more" onPress={() => setLimit(limit + 10)} />
      )}
    </>
  );
}
