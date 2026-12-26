import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { Easing, FadeInDown, useReducedMotion } from 'react-native-reanimated';
import { ActionButton, Card, useAppTheme } from '../components/ui';
import { nativePressStyle } from '../theme/responsive';
import { SwipeCard } from './SwipeCard';
import { TYPE } from '../theme/tokens';
import { shuffled, type ReviewCard } from './decks';
import { letterBoard, starsFor, tiles, type Turn } from './games';
import { percent } from '../learning/model';

type Finish = (ok: boolean, attempt?: string) => void;

const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
const stars = [0, 1, 2].map((i) =>
  FadeInDown.withInitialValues({ opacity: 0, transform: [{ translateY: 7 }] })
    .duration(250)
    .easing(easeOut)
    .delay(i * 70),
);
export function Stars({ right, total }: { right: number; total: number }) {
  const reduced = useReducedMotion();
  const { colors } = useAppTheme();
  const count = starsFor(percent(right, total));
  return (
    <View
      accessible
      accessibilityLabel={count + ' of 3 stars'}
      style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}
    >
      {stars.map((animation, i) => (
        <Animated.View key={i} entering={reduced ? undefined : animation}>
          <Ionicons
            name={i < count ? 'star' : 'star-outline'}
            size={i === 1 ? 42 : 32}
            color={i < count ? colors.amber : colors.textMuted}
          />
        </Animated.View>
      ))}
    </View>
  );
}

function Tile({
  label,
  onPress,
  selected,
  disabled,
  wide,
  hint,
  mark,
}: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  disabled?: boolean;
  wide?: boolean;
  hint?: string;
  mark?: 'right' | 'wrong';
}) {
  const { colors } = useAppTheme();
  const ink = mark
    ? mark === 'right'
      ? colors.successText
      : colors.dangerText
    : selected
      ? colors.primaryTextOn
      : colors.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hint ?? label}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: 44,
          minWidth: 44,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: mark
            ? mark === 'right'
              ? colors.successBorder
              : colors.dangerBorder
            : selected
              ? colors.primary
              : colors.borderStrong,
          backgroundColor: mark
            ? mark === 'right'
              ? colors.successBg
              : colors.dangerBg
            : selected
              ? colors.primary
              : colors.primarySoft,
          paddingVertical: 10,
          paddingHorizontal: 9,
          justifyContent: 'center',
          flexBasis: wide ? '45%' : undefined,
          flexGrow: wide ? 1 : 0,
          maxWidth: '100%',
          opacity: disabled && !mark ? 0.35 : pressed ? 0.7 : 1,
        },
        nativePressStyle(pressed),
      ]}
    >
      <Text
        style={[
          TYPE.bodyM,
          {
            textAlign: 'center',
            color: ink,
            textDecorationLine: mark === 'wrong' ? 'line-through' : 'none',
          },
        ]}
      >
        {mark === 'right' && wide ? '✓ ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

function Clue({ instruction, children }: React.PropsWithChildren<{ instruction: string }>) {
  const { colors } = useAppTheme();
  return (
    <Card style={{ gap: 10 }}>
      <Text style={[TYPE.bodyS, { color: colors.focusRing }]}>{instruction}</Text>
      <Text style={[TYPE.h3, { color: colors.text }]}>{children}</Text>
    </Card>
  );
}

const wrap = { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } as const;

export function Assemble({
  card,
  sentence,
  finish,
}: {
  card: ReviewCard;
  sentence: boolean;
  finish: Finish;
}) {
  const { colors } = useAppTheme();
  const target = sentence ? card.why.trim().replace(/\s+/g, ' ') : card.answer;
  const [parts] = useState(() => tiles(target, sentence));
  const [used, setUsed] = useState<number[]>([]);
  const [correction, setCorrection] = useState<string>();
  const built = used.map((i) => parts[i]).join(sentence ? ' ' : '');
  const showSpaces = (s: string) => (sentence ? s : s.replace(/ /g, '␣'));
  function check() {
    if (built === target || correction) return finish(built === target, built);
    // Preserve the longest correct prefix, including repeated tiles and spaces.
    const mismatch = used.findIndex(
      (_, i) =>
        !target.startsWith(
          used
            .slice(0, i + 1)
            .map((n) => parts[n])
            .join(sentence ? ' ' : ''),
        ),
    );
    const keep = Math.max(0, mismatch);
    setUsed(used.slice(0, keep));
    setCorrection(
      keep
        ? 'You got the first ' + keep + ' right. Fix the rest for a second chance.'
        : 'Try a different first tile. You have one more chance.',
    );
  }
  return (
    <>
      <Clue
        instruction={
          sentence
            ? 'Put the explanation in order. Tap a piece again to remove it.'
            : 'Spell the answer. Tap a tile again to remove it.'
        }
      >
        {card.question}
        {sentence ? '\n' + card.answer : ''}
      </Clue>
      {correction && (
        <Text accessibilityLiveRegion="polite" style={[TYPE.bodyM, { color: colors.warningText }]}>
          {correction}
        </Text>
      )}
      <View style={{ gap: 8, padding: 14, borderRadius: 14, backgroundColor: colors.surfaceMuted }}>
        <Text
          accessibilityLiveRegion="polite"
          style={[TYPE.h3, { color: built ? colors.text : colors.textSecondary }]}
        >
          {built || (sentence ? 'Your explanation' : 'Your answer')}
        </Text>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {parts.map((_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                backgroundColor: i < used.length ? colors.primary : colors.borderStrong,
              }}
            />
          ))}
        </View>
      </View>
      {!sentence && target.includes(' ') && (
        <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
          ␣ marks a space between words.
        </Text>
      )}
      <View style={sentence ? { gap: 8 } : wrap}>
        {parts.map((part, i) => (
          <Tile
            key={i}
            label={showSpaces(part)}
            selected={used.includes(i)}
            hint={
              used.includes(i)
                ? 'Remove tile ' + (used.indexOf(i) + 1) + ', ' + part
                : 'Add ' + part
            }
            onPress={() => setUsed(used.includes(i) ? used.filter((n) => n !== i) : [...used, i])}
          />
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <ActionButton
          variant="secondary"
          icon="arrow-undo-outline"
          label="Undo"
          disabled={!used.length}
          onPress={() => setUsed(used.slice(0, -1))}
        />
        <ActionButton
          style={{ flex: 1 }}
          label="Check"
          disabled={used.length !== parts.length}
          onPress={check}
        />
      </View>
    </>
  );
}

function Rescue({ card, finish }: { card: ReviewCard; finish: Finish }) {
  const { colors } = useAppTheme();
  const [{ letters, keys }] = useState(() => letterBoard(card.answer));
  const [picks, setPicks] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(false);
  const lives = 4 - picks.filter((k) => !letters.includes(k)).length - Number(revealed);
  const missing = letters.filter((k) => !picks.includes(k));
  const mask = Array.from(card.answer)
    .map((ch) =>
      letters.includes(ch.toUpperCase()) && !picks.includes(ch.toUpperCase()) ? '_' : ch,
    )
    .join('');
  function guess(k: string) {
    const next = [...picks, k];
    setPicks(next);
    if (letters.every((ch) => next.includes(ch))) finish(true);
    else if (!letters.includes(k) && lives === 1) finish(false);
  }
  return (
    <>
      <Clue instruction="Reveal the answer before you lose four hearts.">{card.question}</Clue>
      <View style={{ alignItems: 'center', gap: 14, padding: 8 }}>
        <View
          accessible
          accessibilityLabel={lives + ' hearts left'}
          style={{ flexDirection: 'row', gap: 6 }}
        >
          {[0, 1, 2, 3].map((i) => (
            <Ionicons
              key={i}
              name={i < lives ? 'heart' : 'heart-outline'}
              size={23}
              color={i < lives ? colors.dangerText : colors.textMuted}
            />
          ))}
        </View>
        <Text
          accessibilityLiveRegion="polite"
          style={[TYPE.h2, { letterSpacing: 3, textAlign: 'center', color: colors.text }]}
        >
          {mask}
        </Text>
        <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>
          {missing.length} {missing.length === 1 ? 'character' : 'characters'} left to find
        </Text>
      </View>
      <View style={[wrap, { justifyContent: 'center' }]}>
        {keys.map((k) => (
          <Tile
            key={k}
            label={k}
            mark={picks.includes(k) ? (letters.includes(k) ? 'right' : 'wrong') : undefined}
            disabled={picks.includes(k)}
            onPress={() => guess(k)}
          />
        ))}
      </View>
      {!revealed && lives > 1 && missing.length > 1 && (
        <ActionButton
          compact
          variant="outline"
          icon="heart-outline"
          label="Trade 1 heart to reveal a character"
          onPress={() => {
            setRevealed(true);
            guess(missing[0]);
          }}
        />
      )}
    </>
  );
}

function Swap({ group, finish }: { group: ReviewCard[]; finish: Finish }) {
  const { colors } = useAppTheme();
  const [[a, b]] = useState(() => shuffled(group.map((_, i) => i)));
  const [selected, setSelected] = useState<number[]>([]);
  return (
    <>
      <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
        Two answers traded places. Select two rows to preview the swap, then check the new pairs.
      </Text>
      {group.map((c, i) => {
        const active = selected.includes(i);
        const from = active && selected.length === 2 ? selected[1 - selected.indexOf(i)] : i;
        const answer = group[from === a ? b : from === b ? a : from].answer;
        return (
          <Pressable
            key={i}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: active }}
            onPress={() =>
              setSelected(active ? selected.filter((n) => n !== i) : [...selected.slice(-1), i])
            }
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              padding: 12,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: active ? colors.primary : colors.border,
              backgroundColor: active ? colors.primarySoft : colors.surface,
            }}
          >
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[TYPE.bodyM, { color: colors.text }]}>
                {i + 1}. {c.question}
              </Text>
              <Text style={[TYPE.h3, { color: colors.focusRing }]}>{answer}</Text>
            </View>
            <Ionicons
              name={
                active
                  ? selected.length === 2
                    ? 'swap-vertical'
                    : 'checkmark-circle'
                  : 'ellipse-outline'
              }
              color={active ? colors.primary : colors.textMuted}
              size={22}
            />
          </Pressable>
        );
      })}
      <ActionButton
        label={selected.length === 2 ? 'Check swapped pairs' : 'Select two rows'}
        icon="swap-vertical-outline"
        disabled={selected.length !== 2}
        onPress={() =>
          finish(
            selected.includes(a) && selected.includes(b),
            [a, b]
              .sort()
              .map((i) => i + 1)
              .join(' & '),
          )
        }
      />
    </>
  );
}

export function Hint({ turn }: { turn: Turn }) {
  const { colors } = useAppTheme();
  const [shown, setShown] = useState(false);
  if (!shown)
    return (
      <ActionButton
        compact
        variant="secondary"
        icon="bulb-outline"
        label="Get a hint"
        onPress={() => setShown(true)}
      />
    );
  const clue =
    turn.kind === 'sort'
      ? turn.why
      : turn.kind === 'swap'
        ? 'First pair · ' + turn.group[0].why
        : turn.kind === 'reason'
          ? 'Start with “' + turn.card.why.split(' ').slice(0, 2).join(' ') + '…”'
          : turn.card.why;
  return (
    <Card tone="warm">
      <Text accessibilityLiveRegion="polite" style={[TYPE.bodyM, { color: colors.warningText }]}>
        {clue}
      </Text>
    </Card>
  );
}

export function GameBoard({
  turn,
  finish,
  found,
}: {
  turn: Turn;
  finish: Finish;
  found: ReviewCard[];
}) {
  switch (turn.kind) {
    case 'forge':
    case 'reason':
      return <Assemble card={turn.card} sentence={turn.kind === 'reason'} finish={finish} />;
    case 'rescue':
      return <Rescue card={turn.card} finish={finish} />;
    case 'swap':
      return <Swap group={turn.group} finish={finish} />;
    case 'sort':
      return (
        <>
          <SwipeCard
            sorting
            revealed
            onSwipe={(left) => {
              const choice = turn.bins[left ? 0 : 1];
              finish(choice === turn.answer, choice);
            }}
          >
            <Clue instruction="Swipe left or right, or tap a category.">{turn.prompt}</Clue>
          </SwipeCard>
          <View style={wrap}>
            {turn.bins.map((label, i) => (
              <Tile
                key={label}
                wide
                label={i === 0 ? '← ' + label : label + ' →'}
                hint={label}
                onPress={() => finish(label === turn.answer, label)}
              />
            ))}
          </View>
        </>
      );
    case 'hunt':
      return (
        <>
          <Clue instruction={'Find the matching term · ' + found.length + ' collected'}>
            {turn.card.question}
          </Clue>
          <View style={wrap}>
            {turn.board.map((c) => (
              <Tile
                key={c.question}
                wide
                label={c.answer}
                disabled={found.includes(c)}
                mark={found.includes(c) ? 'right' : undefined}
                onPress={() => finish(c.answer === turn.card.answer, c.answer)}
              />
            ))}
          </View>
        </>
      );
  }
}

export function Explanation({
  turn,
  ok,
  attempt,
  streak,
}: {
  turn: Turn;
  ok: boolean;
  attempt?: string;
  streak: number;
}) {
  const { colors } = useAppTheme();
  const items = turn.kind === 'swap' ? turn.group : turn.kind === 'sort' ? [turn] : [turn.card];
  return (
    <>
      <View
        accessibilityLiveRegion="polite"
        style={{
          padding: 14,
          borderRadius: 14,
          gap: 6,
          backgroundColor: ok ? colors.successBg : colors.warmSurface,
        }}
      >
        <Text style={[TYPE.h3, { color: ok ? colors.successText : colors.warningText }]}>
          {ok ? (streak >= 3 ? streak + ' in a row!' : 'Correct!') : 'Let’s review'}
        </Text>
        {turn.kind === 'swap' && attempt ? (
          <Text style={[TYPE.bodyM, { color: colors.text }]}>
            Rows {attempt} were swapped. Here are the correct pairs.
          </Text>
        ) : !ok && attempt ? (
          <Text style={[TYPE.bodyM, { color: colors.text }]}>Your answer · {attempt}</Text>
        ) : null}
      </View>
      {items.map((item, i) => (
        <Card key={i} style={{ gap: 8 }}>
          <Text style={[TYPE.bodyM, { color: colors.textSecondary }]}>
            {'prompt' in item ? item.prompt : item.question}
          </Text>
          <Text style={[TYPE.h3, { color: colors.focusRing }]}>{item.answer}</Text>
          <Text style={[TYPE.bodyM, { color: colors.text }]}>{item.why}</Text>
          {'pages' in item && item.pages && (
            <Text style={[TYPE.bodyS, { color: colors.textSecondary }]}>PDF · p. {item.pages}</Text>
          )}
        </Card>
      ))}
    </>
  );
}
