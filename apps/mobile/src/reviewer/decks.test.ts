import '../reviewer/libraryFixture';
import { describe, it, expect } from 'vitest';
import { cards, lectures, subjects, shuffled, lessons, matches, matchGroups } from './decks';

describe('semester reviewer', () => {
  it('maps 61 lectures to unique private PDF objects', () => {
    expect(lectures).toHaveLength(61);
    expect(new Set(lectures.map((l) => l.id)).size).toBe(61);
    const files = lectures.flatMap((l) => l.files);
    expect(new Set(files).size).toBe(62);
    expect(files.every((file) => /^[a-z0-9-]+\.pdf$/.test(file))).toBe(true);
    expect(lectures.reduce((sum, l) => sum + l.pages, 0)).toBe(941);
  });
  it.each(subjects.map(([code]) => [code]))('has a complete deck for %s', (code) => {
    const deck = cards.filter((c) => c.lecture.code === code);
    expect(deck.length).toBeGreaterThan(8);
    expect(new Set(deck.map((c) => c.question)).size).toBe(deck.length);
    for (const c of deck) {
      expect(new Set(c.choices).size).toBe(3);
      expect(c.choices).toContain(c.answer);
      expect(c.lecture.files.length).toBeGreaterThan(0);
      expect(c.why).toBeTruthy();
    }
  });
  it('keeps the original order intact when shuffling', () => {
    const copy = [...cards];
    expect(new Set(shuffled(cards))).toEqual(new Set(copy));
    expect(cards).toEqual(copy);
  });
});

describe('lesson activities', () => {
  it('covers every source and keeps page sections in order', () => {
    expect(lessons).toHaveLength(56);
    expect(new Set(lessons.flatMap((l) => l.files))).toEqual(new Set(lectures));
    for (const l of lessons) {
      expect(l.files.every((f) => f.code === l.source.code)).toBe(true);
      expect(l.checks.length).toBeGreaterThanOrEqual(6);
      const pages = new Set<number>();
      for (const c of l.checks) {
        expect(c.lecture).toBe(l.source);
        const [first, last = first] = c.pages!.split('–').map(Number);
        for (let n = first; n <= last; n++) pages.add(n);
      }
      expect([...pages]).toEqual(Array.from({ length: l.source.pages }, (_, i) => i + 1));
    }
  });
  it('keeps all matching terms unique in playable groups', () => {
    const items = lessons.flatMap((l) => l.checks);
    const groups = matchGroups(items);
    expect(groups.flat().length).toBe(items.length);
    expect(new Set(groups.flat())).toEqual(new Set(items));
    for (const group of groups) {
      expect([2, 3]).toContain(group.length);
      expect(new Set(group.map((c) => c.answer)).size).toBe(group.length);
    }
  });
  it('accepts common spelling formats without accepting blanks', () => {
    expect(matches('  Binan ', 'Biñan')).toBe(true);
    expect(matches('ra1425', 'RA 1425')).toBe(true);
    expect(matches('', 'IR')).toBe(false);
    expect(matches('DFS', 'DAG')).toBe(false);
    expect(matches('DFS', 'Depth-first search')).toBe(true);
    expect(matches('V-1', 'V − 1')).toBe(true);
    expect(matches('V1', 'V − 1')).toBe(false);
  });
});
