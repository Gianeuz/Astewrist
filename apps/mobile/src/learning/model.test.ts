import { describe, expect, it } from 'vitest';
import { cards, lessons } from '../reviewer/decks';
import { stats, day, dailyCards, coverage, empty, record, key, imported } from './model';

describe('study journal', () => {
  it('advances intervals by confidence and clears mistakes on recall', () => {
    const j = empty(),
      c = cards[0];
    const missed = record(j, c, false, 'Hard', 0);
    expect(missed.marks[key(c)]).toMatchObject({ last: false, due: 600000 });
    const correct = record(missed, c, true, 'Easy', 600000);
    expect(correct.marks[key(c)]).toMatchObject({ last: true, interval: 4, right: 1, tries: 2 });
    expect(stats(correct).accuracy).toBe(50);
    expect(coverage(correct, [c, cards[1]])).toBe(50);
    expect(j.marks).toEqual({});
  });
  it('draws ten unique daily cards consistently', () => {
    const today = dailyCards('2026-12-17');
    expect(new Set(today.map(key)).size).toBe(10);
    expect(today).toEqual(dailyCards('2026-12-17'));
    expect(today).not.toEqual(dailyCards('2026-12-18'));
    expect(new Set(cards.map(key)).size).toBe(cards.length);
  });
  it('counts consecutive active dates and prioritizes weak lessons and deadlines', () => {
    const now = new Date(2026, 11, 17, 12).getTime();
    const j = record(empty(), cards[0], false, 'Hard', now);
    j.days[day(now, -1)] = 1;
    j.days[day(now, -3)] = 1;
    expect(stats(j, now).streak).toBe(2);
    expect(stats(j, now).topics[0].l.id).toBe(cards[0].lecture.id);
    j.deadlines = [{ date: day(now, 1), title: 'Exam', course: 'MATH 4' }];
    expect(stats(j, now).topics[0].l.source.code).toBe('MATH 4');
    expect(stats(j, now).topics.length).toBe(lessons.length);
  });
  it('validates locally imported cards and excludes PDF links', () => {
    expect(imported('Q | A | why', 'Lesson', -1)[0]).toMatchObject({
      question: 'Q',
      answer: 'A',
      why: 'why',
      lecture: { files: [] },
    });
    expect(() => imported('bad line', 'Test', -2)).toThrow();
    expect(() => imported('q|a\nq|b', 'Test', -2)).toThrow();
  });
});
