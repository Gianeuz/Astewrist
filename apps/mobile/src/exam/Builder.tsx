import React, { useState } from 'react';
import { View } from 'react-native';
import { ActionButton, Card, useAppTheme } from '../components/ui';
import { useJournalSelector } from '../learning/Journal';
import { key } from '../learning/model';
import { lessons, subjects } from '../reviewer/decks';
import {
  buildItems,
  defaults,
  formats,
  kinds,
  validate,
  type Item,
  type Kind,
  type Paper,
} from './model';
import { Diagram } from './Diagram';
import { isGraph, makePuzzle, puzzles, randomPuzzle, type Puzzle } from './visual';
import { Bar, Chip, Copy, Field, styles as s } from './Widgets';

const presets: { label: string; types: Kind[]; size: number; minutes: number; instant: boolean }[] =
  [
    {
      label: 'Mixed practice',
      types: ['choice', 'truth', 'recall', 'blank', 'match', 'order'],
      size: 10,
      minutes: 0,
      instant: true,
    },
    { label: 'Speed round', types: ['choice', 'truth'], size: 5, minutes: 2, instant: true },
    {
      label: 'Mock exam',
      types: ['choice', 'truth', 'match', 'multiple', 'list', 'recall'],
      size: 30,
      minutes: 30,
      instant: false,
    },
    { label: 'Written', types: ['essay', 'recall', 'blank'], size: 6, minutes: 0, instant: false },
  ];
function toggle<T>(list: T[], value: T) {
  return list.includes(value) ? list.filter((x) => x !== value) : [...list, value];
}
const lines = (s: string) =>
  s
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);

export function EditItem({
  item,
  save,
  cancel,
}: {
  item?: Item;
  save: (i: Item) => void;
  cancel: () => void;
}) {
  const { colors } = useAppTheme();
  const [kind, setKind] = useState<Kind>(item?.kind ?? 'choice');
  const [prompt, setPrompt] = useState(item?.prompt ?? '');
  const [answers, setAnswers] = useState(item?.answers.join('\n') ?? '');
  const [wrong, setWrong] = useState(item?.wrong.join('\n') ?? '');
  const [clues, setClues] = useState(item?.clues.join('\n') ?? '');
  const [why, setWhy] = useState(item?.why ?? '');
  const [puzzle, setPuzzle] = useState<Puzzle | undefined>(item?.visual?.type);
  const [numbers, setNumbers] = useState(item?.visual?.values.join(', ') ?? '');
  const [error, setError] = useState('');
  if (puzzle) {
    const values = numbers.split(/[ ,]+/).map(Number);
    const valid =
      values.length === (isGraph(puzzle) ? 4 : 5) &&
      values.every((n) => Number.isInteger(n) && n > 0 && n < 100);
    const preview = valid ? makePuzzle(puzzle, values) : null;
    return (
      <>
        <Copy kind="h2">Visual question</Copy>
        <View style={s.row}>
          {(Object.keys(puzzles) as Puzzle[]).map((k) => (
            <Chip
              key={k}
              label={puzzles[k]}
              active={puzzle === k}
              onPress={() => {
                if (isGraph(puzzle) !== isGraph(k))
                  setNumbers(randomPuzzle(k).visual!.values.join(', '));
                setPuzzle(k);
              }}
            />
          ))}
        </View>
        <Field
          label={isGraph(puzzle) ? 'Weights · AB, BD, AC, CD' : 'Bar heights · A, B, C, D, E'}
          value={numbers}
          onChange={setNumbers}
        />
        <Chip
          label="Randomize values"
          icon="dice-outline"
          onPress={() => setNumbers(randomPuzzle(puzzle).visual!.values.join(', '))}
        />
        {preview && preview.visual ? (
          <Card style={s.group}>
            <Copy kind="h3">{preview.prompt}</Copy>
            <Diagram visual={preview.visual} />
            <Copy kind="h4">Answer · {preview.answers[0]}</Copy>
            <Copy muted>{preview.why}</Copy>
          </Card>
        ) : (
          <Copy color={colors.warningText}>
            Enter {isGraph(puzzle) ? 4 : 5} whole numbers from 1 to 99, separated by commas.
          </Copy>
        )}
        <ActionButton
          label="Save question"
          disabled={!preview}
          onPress={() => preview && save(preview)}
        />
        <ActionButton
          label="Use a text question"
          variant="outline"
          onPress={() => setPuzzle(undefined)}
        />
        <ActionButton label="Cancel" variant="ghost" onPress={cancel} />
      </>
    );
  }
  const many = ['match', 'list', 'multiple', 'order'].includes(kind);
  const needsOptions = kind === 'choice' || kind === 'multiple';
  const submit = () => {
    const next: Item = {
      kind,
      prompt: prompt.trim(),
      answers: many ? lines(answers) : [answers.trim()],
      wrong: needsOptions ? lines(wrong) : [],
      clues: ['match', 'list', 'multiple'].includes(kind) ? lines(clues) : [],
      why: why.trim(),
      course: item?.course ?? 'My questions',
    };
    const issue = validate(next);
    if (issue) return setError(issue);
    save(next);
  };
  return (
    <>
      <Copy kind="h2">{item ? 'Edit question' : 'New question'}</Copy>
      <View style={s.row}>
        {kinds.map((k) => (
          <Chip
            key={k}
            label={formats[k]}
            active={k === kind}
            onPress={() => {
              setKind(k);
              setError('');
              if (k === 'truth') setAnswers('True');
            }}
          />
        ))}
      </View>
      <Chip
        label="Make a chart or graph problem"
        icon="bar-chart-outline"
        onPress={() => {
          setPuzzle('mean');
          setNumbers('8, 4, 12, 6, 10');
        }}
      />
      <Field
        label={kind === 'truth' ? 'Statement' : 'Question'}
        value={prompt}
        onChange={setPrompt}
        multi
      />
      {['match', 'list', 'multiple'].includes(kind) && (
        <Field
          label={
            kind === 'match'
              ? 'Clues · one per line in answer order'
              : 'Clues · optional, one per line'
          }
          value={clues}
          onChange={setClues}
          multi
        />
      )}
      {kind === 'truth' ? (
        <View style={s.row}>
          {['True', 'False'].map((v) => (
            <Chip key={v} label={v} active={answers === v} onPress={() => setAnswers(v)} />
          ))}
        </View>
      ) : (
        <Field
          label={
            kind === 'order'
              ? 'Steps in order · one per line'
              : many
                ? 'Correct answers · one per line'
                : kind === 'essay'
                  ? 'Model answer or marking guide'
                  : 'Correct answer'
          }
          multi={many || kind === 'essay'}
          value={answers}
          onChange={setAnswers}
        />
      )}
      {needsOptions && (
        <Field label="Incorrect options · one per line" value={wrong} onChange={setWrong} multi />
      )}
      <Field label="Explanation · optional" value={why} onChange={setWhy} multi />
      {!!error && <Copy color={colors.dangerText}>{error}</Copy>}
      <ActionButton label="Save question" onPress={submit} />
      <ActionButton label="Cancel" variant="ghost" onPress={cancel} />
    </>
  );
}

export function Draw({
  course,
  lesson,
  create,
  cancel,
}: {
  course?: string;
  lesson?: string;
  create: (items: Item[], preset: Partial<Paper>) => void;
  cancel: () => void;
}) {
  const custom = useJournalSelector((j) => j.custom);
  const marks = useJournalSelector((j) => j.marks);
  const stars = useJournalSelector((j) => j.stars);
  const { colors } = useAppTheme();
  const sources = [
    ...subjects.map((x) => String(x[0])),
    ...(custom.length ? ['My notes'] : []),
  ];
  const [courses, setCourses] = useState<string[]>(
    course && sources.includes(course) ? [course] : sources,
  );
  const [omit, setOmit] = useState<number[]>(() =>
    lesson && lesson !== 'all'
      ? lessons.filter((l) => l.source.code === course && String(l.id) !== lesson).map((l) => l.id)
      : [],
  );
  const [expanded, setExpanded] = useState(false);
  const [filter, setFilter] = useState('All');
  const [preset, setPreset] = useState(presets[0]);
  const [types, setTypes] = useState<Kind[]>(preset.types);
  const [count, setCount] = useState(
    String(
      Math.min(
        preset.size,
        lessons.find((l) => String(l.id) === lesson)?.cards.length ?? preset.size,
      ),
    ),
  );
  const [random, setRandom] = useState(true);
  const pools = [
    ...lessons.map((l) => ({ id: l.id, course: l.source.code, title: l.title, items: l.cards })),
    ...Array.from(new Set(custom.map((c) => c.lecture.id))).map((id) => {
      const items = custom.filter((c) => c.lecture.id === id);
      return { id, course: 'My notes', title: items[0].lecture.title, items };
    }),
  ].filter((l) => courses.includes(l.course));
  const [manual, setManual] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [show, setShow] = useState(8);
  const available = pools
    .filter((l) => !omit.includes(l.id))
    .flatMap((l) => l.items)
    .filter((c) => {
      const id = key(c),
        mark = marks[id];
      return (
        filter === 'All' ||
        (filter === 'Missed' && mark?.last === false) ||
        (filter === 'New' && !mark) ||
        (filter === 'Bookmarked' && stars.includes(id)) ||
        (filter === 'Due' && mark?.due <= Date.now())
      );
    });
  const found = available.filter((c) =>
    (c.lecture.code + ' ' + c.question).toLowerCase().includes(query.toLowerCase().trim()),
  );
  const pool = manual ? available.filter((c) => picked.includes(key(c))) : available;
  const amount = manual ? pool.length : Number(count);
  const valid = Number.isInteger(amount) && amount > 0 && amount <= pool.length && types.length > 0;
  const [notice, setNotice] = useState('');
  const draw = () => {
    const items = buildItems(pool, types, amount, random);
    if (manual && items.length !== pool.length)
      return setNotice(
        'Some picks need another format. Include Identification to use every prompt.',
      );
    if (!items.length)
      return setNotice('No compatible questions. Try another format or a larger question bank.');
    create(items, {
      name: preset.label,
      instant: preset.instant,
      minutes: preset.minutes,
      shuffle: random,
    });
  };
  return (
    <>
      <Card tone="tinted" style={s.group}>
        <Copy kind="h3">Visual challenge</Copy>
        <Copy>
          Read bar charts and find the cheapest paths through a network. Six fresh problems each
          round.
        </Copy>
        <ActionButton
          icon="analytics-outline"
          label="Try visual problems"
          onPress={() =>
            create((Object.keys(puzzles) as Puzzle[]).map(randomPuzzle), {
              name: 'Visual challenge',
              shuffle: false,
            })
          }
        />
      </Card>
      <Copy kind="h2">Pick a starting point</Copy>
      <View style={s.row}>
        {presets.map((p) => (
          <Chip
            key={p.label}
            active={p === preset}
            label={p.label}
            onPress={() => {
              setPreset(p);
              setTypes(p.types);
              setCount(String(p.size));
              setNotice('');
            }}
          />
        ))}
      </View>
      <Copy muted>
        {preset.instant ? 'Feedback after each question' : 'Answers after submission'} ·{' '}
        {preset.minutes ? preset.minutes + ' min' : 'Untimed'} · Edit on the next screen
      </Copy>
      <Card style={s.group}>
        <View style={s.spaced}>
          <Copy kind="h3">Subjects</Copy>
          <Chip
            label={courses.length === sources.length ? 'Clear all' : 'Select all'}
            onPress={() => {
              setCourses(courses.length === sources.length ? [] : sources);
              setOmit([]);
            }}
          />
        </View>
        <View style={s.row}>
          {sources.map((code) => (
            <Chip
              key={code}
              label={code}
              active={courses.includes(code)}
              onPress={() => setCourses(toggle(courses, code))}
            />
          ))}
        </View>
        <ActionButton
          variant="outline"
          compact
          label={
            pools.filter((l) => !omit.includes(l.id)).length + ' of ' + pools.length + ' lessons'
          }
          icon={expanded ? 'chevron-up' : 'chevron-down'}
          onPress={() => setExpanded(!expanded)}
        />
        {expanded && (
          <>
            <View style={s.row}>
              <Chip label="All lessons" onPress={() => setOmit([])} />
              <Chip label="Clear lessons" onPress={() => setOmit(pools.map((l) => l.id))} />
            </View>
            {pools.map((l) => (
              <Chip
                key={l.id}
                label={l.course + ' · ' + l.title}
                active={!omit.includes(l.id)}
                onPress={() => setOmit(toggle(omit, l.id))}
              />
            ))}
          </>
        )}
        <Copy kind="h3">Question bank</Copy>
        <View style={s.row}>
          {['All', 'New', 'Missed', 'Bookmarked', 'Due'].map((f) => (
            <Chip key={f} label={f} active={filter === f} onPress={() => setFilter(f)} />
          ))}
        </View>
        <Copy muted>{available.length} available prompts</Copy>
        <Chip
          label="Hand-pick questions"
          icon="list-outline"
          active={manual}
          onPress={() => setManual(!manual)}
        />
        {manual && (
          <>
            <Field
              label="Search prompts"
              placeholder="Try binary search"
              value={query}
              onChange={(v) => {
                setQuery(v);
                setShow(8);
              }}
            />
            <View style={s.row}>
              <Chip
                label={'Pick all ' + found.length}
                disabled={!found.length}
                onPress={() => setPicked([...new Set([...picked, ...found.map(key)])])}
              />
              <Chip label="Clear picks" onPress={() => setPicked([])} />
            </View>
            <Copy kind="h4">{pool.length} picked in the current bank</Copy>
            {found.slice(0, show).map((c) => (
              <Chip
                key={key(c)}
                label={c.lecture.code + ' · ' + c.question}
                active={picked.includes(key(c))}
                icon={picked.includes(key(c)) ? 'checkbox' : 'square-outline'}
                onPress={() => setPicked(toggle(picked, key(c)))}
              />
            ))}
            {show < found.length && (
              <Chip label="Show more prompts" onPress={() => setShow(show + 8)} />
            )}
          </>
        )}
      </Card>
      <Card style={s.group}>
        <Copy kind="h3">Mix formats</Copy>
        <View style={s.row}>
          {kinds.map((k) => (
            <Chip
              key={k}
              label={formats[k]}
              active={types.includes(k)}
              onPress={() => setTypes(toggle(types, k))}
            />
          ))}
        </View>
        <View style={s.row}>
          <Chip label="All formats" onPress={() => setTypes(kinds)} />
          <Chip label="Clear formats" onPress={() => setTypes([])} />
        </View>
        <Copy muted>
          Only compatible prompts are used. Written responses are self-graded. Sequencing uses word
          puzzles or steps you write.
        </Copy>
        {manual ? (
          <Copy kind="h4">{pool.length} selected prompts</Copy>
        ) : (
          <>
            <Field label="Number of questions" number limit={4} value={count} onChange={setCount} />
            <View style={s.row}>
              {[5, 10, 20, 50]
                .filter((n) => n <= pool.length)
                .map((n) => (
                  <Chip
                    key={n}
                    label={String(n)}
                    active={amount === n}
                    onPress={() => setCount(String(n))}
                  />
                ))}
              <Chip label={'Max · ' + pool.length} onPress={() => setCount(String(pool.length))} />
            </View>
          </>
        )}
        <Chip
          label="Shuffle questions"
          icon="shuffle"
          active={random}
          onPress={() => setRandom(!random)}
        />
      </Card>
      {!valid && (
        <Copy color={colors.warningText}>
          {!pool.length
            ? manual
              ? 'Pick at least one prompt.'
              : 'Choose lessons with available prompts.'
            : !types.length
              ? 'Select a format.'
              : 'Choose 1 to ' + pool.length + ' questions.'}
        </Copy>
      )}
      {!!notice && <Copy color={colors.warningText}>{notice}</Copy>}
      <ActionButton
        label="Preview and edit"
        icon="options-outline"
        disabled={!valid}
        onPress={draw}
      />
      <ActionButton
        label="Start with a blank exam"
        variant="outline"
        onPress={() => create([], defaults)}
      />
      <ActionButton label="Cancel" variant="ghost" onPress={cancel} />
    </>
  );
}

export function PaperEditor({
  paper,
  setPaper,
  edit,
  save,
  play,
  notice,
  remove,
}: {
  paper: Paper;
  setPaper: (p: Paper) => void;
  edit: (i: number) => void;
  save: () => void;
  play: () => void;
  notice: string;
  remove: () => void;
}) {
  const [limit, setLimit] = useState(10);
  const { colors } = useAppTheme();
  const patch = (p: Partial<Paper>) => setPaper({ ...paper, ...p });
  const items = paper.items;
  const valid =
    !!paper.name.trim() &&
    items.length > 0 &&
    Number.isInteger(paper.target) &&
    paper.target > 0 &&
    paper.target <= 100 &&
    Number.isInteger(paper.minutes) &&
    paper.minutes >= 0 &&
    paper.minutes <= 999;
  const [confirm, setConfirm] = useState(-1);
  const move = (n: number, step: number) => {
    const list = [...items];
    [list[n + step], list[n]] = [list[n], list[n + step]];
    patch({ items: list, shuffle: false });
    setConfirm(-1);
  };
  return (
    <>
      <Field label="Exam name" value={paper.name} limit={80} onChange={(name) => patch({ name })} />
      <Card style={s.group}>
        <Copy kind="h3">{items.length} questions</Copy>
        {kinds.map((kind) => {
          const n = items.filter((i) => i.kind === kind).length;
          return n ? (
            <View key={kind} style={{ gap: 4 }}>
              <View style={s.spaced}>
                <Copy>{formats[kind]}</Copy>
                <Copy kind="h4">{n}</Copy>
              </View>
              <Bar value={(100 * n) / items.length} />
            </View>
          ) : null;
        })}
        <View style={s.row}>
          <View style={{ flex: 1 }}>
            <Field
              label="Minutes · 0 = off"
              number
              limit={3}
              value={String(paper.minutes || '')}
              placeholder="0"
              onChange={(v) => patch({ minutes: Number(v.replace(/\D/g, '')) })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label="Pass mark %"
              number
              limit={3}
              value={String(paper.target || '')}
              onChange={(v) => patch({ target: Number(v.replace(/\D/g, '')) })}
            />
          </View>
        </View>
        <View style={s.row}>
          <Chip
            label="Instant feedback"
            active={paper.instant}
            onPress={() => patch({ instant: !paper.instant })}
          />
          <Chip
            label="Shuffle questions"
            active={paper.shuffle}
            onPress={() => patch({ shuffle: !paper.shuffle })}
          />
        </View>
        <Copy muted>
          {paper.instant ? 'Check answers as you go.' : 'Revise answers until submission.'} Each
          question is worth one point.{' '}
          {paper.minutes > 0 ? 'The clock continues when you leave.' : ''}
        </Copy>
      </Card>
      {!valid && (
        <Copy color={colors.warningText}>
          Enter a name, a pass mark of 1–100% and at least one question.
        </Copy>
      )}
      {!!notice && <Copy color={colors.successText}>{notice}</Copy>}
      <ActionButton label="Start exam" icon="play" disabled={!valid} onPress={play} />
      <ActionButton
        label="Save exam"
        icon="save-outline"
        variant="secondary"
        disabled={!valid}
        onPress={save}
      />
      <View style={s.spaced}>
        <Copy kind="h2">Questions</Copy>
        <Chip label="Add question" icon="add" onPress={() => edit(items.length)} />
      </View>
      {items.slice(0, limit).map((i, n) => (
        <Card key={n} style={s.group}>
          <Copy kind="h5" color={colors.focusRing}>
            {n + 1} · {formats[i.kind]} · {i.course}
          </Copy>
          <Copy kind="h4">{i.prompt}</Copy>
          {i.visual && <Diagram visual={i.visual} />}
          {i.clues.length > 0 && <Copy muted>{i.clues.join(' · ')}</Copy>}
          <View style={s.row}>
            {i.visual && (
              <Chip
                label="Remix"
                icon="dice-outline"
                onPress={() =>
                  patch({
                    items: items.map((x, j) => (n === j ? randomPuzzle(i.visual!.type) : x)),
                  })
                }
              />
            )}
            <Chip label="Edit" icon="pencil" onPress={() => edit(n)} />
            {n > 0 && <Chip label="Move up" onPress={() => move(n, -1)} />}
            {n < items.length - 1 && <Chip label="Move down" onPress={() => move(n, 1)} />}
            <Chip
              label={confirm === n ? 'Confirm removal' : 'Remove'}
              onPress={() => {
                if (confirm !== n) return setConfirm(n);
                patch({ items: items.filter((_, j) => j !== n) });
                setConfirm(-1);
              }}
            />
          </View>
        </Card>
      ))}
      {items.length > limit && (
        <ActionButton label="Show more" variant="outline" onPress={() => setLimit(limit + 10)} />
      )}
      <ActionButton
        label="Add question"
        icon="add"
        variant="secondary"
        onPress={() => edit(items.length)}
      />
      <ActionButton label="Close editor" variant="ghost" onPress={remove} />
    </>
  );
}
