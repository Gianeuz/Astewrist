import '../reviewer/libraryFixture';
import { makePuzzle } from './visual';
import { describe, it, expect } from 'vitest';
import { cards } from '../reviewer/decks';
import { empty, imported, key } from '../learning/model';
import {
  buildItems,
  defaults,
  finish,
  formats,
  grade,
  kinds,
  start,
  submit,
  validate,
} from './model';
describe('exam builder', () => {
  it('creates valid questions in every supported format', () => {
    for (const k of kinds) {
      const items = buildItems(cards, [k], 10, false);
      expect(items.length, formats[k]).toBeGreaterThan(0);
      for (const i of items) {
        expect(validate(i)).toEqual('');
        expect(grade(i, i.answers)).toBe(true);
        expect(grade(i, [])).toBe(false);
      }
    }
  });
  it('draws without mutating notes or inventing wrong answers for them', () => {
    const bank = imported('Q1|X\nQ2|Y', 'test', -1);
    expect(buildItems(bank, ['choice'], 4, true)).toHaveLength(0);
    expect(buildItems(bank, ['recall'], 4, true)).toHaveLength(2);
    expect(bank[0].answer).toBe('X');
  });
  it('checks every selected option, accepts lists in any order and enforces sequence', () => {
    for (const k of ['multiple', 'match', 'list', 'order'] as const) {
      const i = buildItems(cards, [k], 1, false)[0];
      expect(grade(i, i.answers.slice(1))).toBe(false);
      expect(grade(i, [...i.answers].reverse())).toBe(k === 'multiple' || k === 'list');
      expect(
        grade(
          i,
          i.answers.map(() => i.answers[0]),
        ),
      ).toBe(false);
    }
  });
  it('distinguishes decimals and preserves a timed attempt across serialization', () => {
    const items = buildItems(cards, ['numeric'], 1, false);
    items[0].answers = ['1.5'];
    expect(grade(items[0], ['15'])).toBe(false);
    expect(grade(items[0], ['1.50'])).toBe(true);
    const a = start({ ...defaults, items, minutes: 2 }, 1000);
    expect(a.end).toBe(121000);
    expect(JSON.parse(JSON.stringify(a))).toEqual(a);
  });
  it('holds written work for self grading and records only attempted source cards', () => {
    const items = buildItems(cards, ['recall', 'essay', 'truth'], 3, false);
    const a = start({ ...defaults, items, shuffle: false });
    a.responses = [items[0].answers, ['explanation'], []];
    const b = submit(a);
    expect(b.grades).toEqual([true, null, false]);
    expect(finish(empty(), b, cards).results).toHaveLength(0);
    b.grades[1] = false;
    const j = finish(empty(), b, cards);
    expect(j.results[0]).toMatchObject({ right: 1, total: 3 });
    expect(j.marks[key(cards[0])].last).toBe(true);
    expect(j.marks[key(cards[2])]).toBeUndefined();
  });
});

describe('saved papers', () => {
  it('keeps distinct question options and board state after reload', () => {
    const items = buildItems(cards, ['match', 'order'], 10, false);
    const a = start({ ...defaults, items, shuffle: false });
    items.forEach((item, i) => {
      expect(a.options[i]).not.toEqual(item.answers);
      expect(new Set(a.options[i])).toEqual(new Set(item.answers));
    });
    const restored = JSON.parse(JSON.stringify(a));
    expect(restored.options).toEqual(a.options);
  });
  it('refuses duplicate choices and mismatched clue counts', () => {
    const item = buildItems(cards, ['choice'], 1, false)[0];
    expect(validate({ ...item, wrong: [item.answers[0].toUpperCase()] })).toBeTruthy();
    expect(
      validate({ ...item, kind: 'match', answers: ['A', 'B'], clues: ['only one'] }),
    ).toBeTruthy();
  });
});
describe('visual problems', () => {
  it('uses the displayed numbers for every score and explanation', () => {
    const bars = [8, 4, 12, 6, 10];
    expect(makePuzzle('mean', bars).answers).toEqual(['8']);
    expect(makePuzzle('median', bars).answers).toEqual(['8']);
    expect(makePuzzle('range', bars).answers).toEqual(['8']);
    expect(makePuzzle('total', bars).answers).toEqual(['40']);
    expect(makePuzzle('shortest', [7, 2, 1, 4]).answers).toEqual(['5']);
    expect(makePuzzle('tree', [7, 2, 1, 4]).answers).toEqual(['7']);
    expect(() => makePuzzle('tree', bars)).toThrow();
  });
});
