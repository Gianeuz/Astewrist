import {
  accepted,
  lessons,
  subjects,
  type Lesson,
  type ReviewCard,
  type Subject,
} from './decks';

export interface LessonSearchHit {
  lesson: Lesson;
  course: Subject;
  matchCount: number;
  matchedTerms: string[];
  previewQuestion?: string; // Question snippet ONLY — NEVER expose quiz answers!
  rank: number;
  practiceParams: { course: string; lesson: string; mode: 'quiz' | 'cards' };
}

export interface StudySearchResults {
  subjects: Array<(typeof subjects)[number]>;
  lessons: LessonSearchHit[];
}

interface IndexedTerm {
  display: string;
  norm: string;
  compact: string;
}

interface IndexedCard {
  card: ReviewCard;
  questionNorm: string;
  questionWords: Set<string>;
  terms: IndexedTerm[];
}

interface IndexedLesson {
  lesson: Lesson;
  course: Subject;
  subjectName: string;
  codeNorm: string;
  codeCompact: string;
  subjectNameNorm: string;
  titleNorm: string;
  numberNorm: string;
  fileNorms: string[];
  cards: IndexedCard[];
  allWords: Set<string>;
}

interface IndexedSubject {
  tuple: (typeof subjects)[number];
  code: Subject;
  codeNorm: string;
  codeCompact: string;
  nameNorm: string;
}

interface SearchIndex {
  subjects: IndexedSubject[];
  lessons: IndexedLesson[];
  lessonIndexById: Map<number, number>;
  subjectSet: Set<string>;
}

function normalizeText(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function compactText(norm: string): string {
  return norm.replace(/\s+/g, '');
}

function splitWords(norm: string): string[] {
  return norm ? norm.split(' ') : [];
}

function hasWordBoundaryMatch(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  return (
    haystack === needle ||
    haystack.startsWith(needle + ' ') ||
    haystack.endsWith(' ' + needle) ||
    haystack.includes(' ' + needle + ' ')
  );
}

function hasWordPrefixMatch(haystack: string, needle: string): boolean {
  if (!haystack || !needle) return false;
  return haystack.startsWith(needle) || haystack.includes(' ' + needle);
}

function indexCard(card: ReviewCard): IndexedCard {
  const questionNorm = normalizeText(card.question);
  const questionWords = new Set(splitWords(questionNorm));
  const rawTerms: string[] = [card.answer, ...(accepted[card.answer] ?? [])];
  const seen = new Set<string>();
  const terms: IndexedTerm[] = [];
  for (const display of rawTerms) {
    const norm = normalizeText(display);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    terms.push({ display, norm, compact: compactText(norm) });
  }
  return { card, questionNorm, questionWords, terms };
}

let cachedIndex: SearchIndex | null = null;
const customCardCache = new WeakMap<ReviewCard[], Map<number, IndexedCard[]>>();

function getSearchIndex(): SearchIndex {
  if (cachedIndex) return cachedIndex;

  const subjectByCode = new Map<Subject, string>();
  const indexedSubjects: IndexedSubject[] = subjects.map((tuple) => {
    const [code, name] = tuple;
    subjectByCode.set(code, name);
    const codeNorm = normalizeText(code);
    return {
      tuple,
      code,
      codeNorm,
      codeCompact: compactText(codeNorm),
      nameNorm: normalizeText(name),
    };
  });

  const lessonIndexById = new Map<number, number>();
  const indexedLessons: IndexedLesson[] = lessons.map((lesson, idx) => {
    lessonIndexById.set(lesson.id, idx);
    const course = lesson.source.code as Subject;
    const subjectName = subjectByCode.get(course) ?? '';
    const codeNorm = normalizeText(course);
    const codeCompact = compactText(codeNorm);
    const subjectNameNorm = normalizeText(subjectName);
    const titleNorm = normalizeText(lesson.title);
    const numberNorm = normalizeText(lesson.number);

    const fileNorms: string[] = [];
    for (const file of lesson.files) {
      const fTitle = normalizeText(file.title);
      if (fTitle) fileNorms.push(fTitle);
      for (const fname of file.files) {
        const fNorm = normalizeText(fname);
        if (fNorm) fileNorms.push(fNorm);
      }
    }

    const indexedCards = lesson.cards.map(indexCard);
    const allWords = new Set<string>([
      ...splitWords(codeNorm),
      ...splitWords(subjectNameNorm),
      ...splitWords(titleNorm),
      ...splitWords(numberNorm),
    ]);
    for (const fn of fileNorms) {
      for (const w of splitWords(fn)) allWords.add(w);
    }
    for (const ic of indexedCards) {
      for (const w of ic.questionWords) allWords.add(w);
      for (const t of ic.terms) {
        for (const w of splitWords(t.norm)) allWords.add(w);
      }
    }

    return {
      lesson,
      course,
      subjectName,
      codeNorm,
      codeCompact,
      subjectNameNorm,
      titleNorm,
      numberNorm,
      fileNorms,
      cards: indexedCards,
      allWords,
    };
  });

  cachedIndex = {
    subjects: indexedSubjects,
    lessons: indexedLessons,
    lessonIndexById,
    subjectSet: new Set(subjects.map(([c]) => c)),
  };
  return cachedIndex;
}

function getIndexedCustomCards(
  customCards: ReviewCard[] | undefined,
): Map<number, IndexedCard[]> | null {
  if (!customCards || customCards.length === 0) return null;
  let cached = customCardCache.get(customCards);
  if (cached) return cached;
  cached = new Map<number, IndexedCard[]>();
  for (const card of customCards) {
    const lid = card.lecture.id;
    let bucket = cached.get(lid);
    if (!bucket) {
      bucket = [];
      cached.set(lid, bucket);
    }
    bucket.push(indexCard(card));
  }
  customCardCache.set(customCards, cached);
  return cached;
}

function pushUnique(list: string[], value: string) {
  if (!value) return;
  const norm = normalizeText(value);
  if (!list.some((item) => normalizeText(item) === norm)) {
    list.push(value);
  }
}

export function searchStudyLibrary(
  query: string,
  customCards?: ReviewCard[],
  courseFilter?: Subject,
): StudySearchResults {
  const q = normalizeText(query);
  if (!q) {
    return {
      subjects: courseFilter
        ? subjects.filter(([code]) => code === courseFilter)
        : [...subjects],
      lessons: [],
    };
  }

  const index = getSearchIndex();
  const qCompact = compactText(q);
  const qTokens = splitWords(q);
  const extraByLesson = getIndexedCustomCards(customCards);

  const hits: LessonSearchHit[] = [];
  const topLessonRankBySubject = new Map<Subject, number>();

  for (const entry of index.lessons) {
    if (courseFilter && entry.course !== courseFilter) continue;

    let bestRank = 0;
    let cardMatches = 0;
    let bestCardRank = -1;
    let previewQuestion: string | undefined;
    const matchedTerms: string[] = [];

    // 1. Subject code & subject title
    if (entry.codeNorm === q || (qCompact.length >= 3 && entry.codeCompact === qCompact)) {
      bestRank = Math.max(bestRank, 96);
      pushUnique(matchedTerms, entry.course);
    } else if (
      hasWordBoundaryMatch(entry.codeNorm, q) ||
      hasWordPrefixMatch(entry.codeNorm, q) ||
      (qCompact.length >= 3 && entry.codeCompact.startsWith(qCompact))
    ) {
      bestRank = Math.max(bestRank, 76);
      pushUnique(matchedTerms, entry.course);
    }

    if (entry.subjectNameNorm === q) {
      bestRank = Math.max(bestRank, 94);
      pushUnique(matchedTerms, entry.subjectName);
    } else if (hasWordBoundaryMatch(entry.subjectNameNorm, q)) {
      bestRank = Math.max(bestRank, 74);
      pushUnique(matchedTerms, entry.subjectName);
    } else if (hasWordPrefixMatch(entry.subjectNameNorm, q)) {
      bestRank = Math.max(bestRank, 68);
      pushUnique(matchedTerms, entry.subjectName);
    } else if (q.length >= 2 && entry.subjectNameNorm.includes(q)) {
      bestRank = Math.max(bestRank, 48);
    }

    // 2. Lesson title, lesson number & lecture filenames
    if (entry.titleNorm === q) {
      bestRank = Math.max(bestRank, 100);
      pushUnique(matchedTerms, entry.lesson.title);
    } else if (hasWordBoundaryMatch(entry.titleNorm, q)) {
      bestRank = Math.max(bestRank, 84);
      pushUnique(matchedTerms, entry.lesson.title);
    } else if (hasWordPrefixMatch(entry.titleNorm, q)) {
      bestRank = Math.max(bestRank, 78);
      pushUnique(matchedTerms, entry.lesson.title);
    } else if (q.length >= 2 && entry.titleNorm.includes(q)) {
      bestRank = Math.max(bestRank, 58);
      pushUnique(matchedTerms, entry.lesson.title);
    }

    if (
      q === `lesson ${entry.numberNorm}` ||
      q === `l${entry.numberNorm}` ||
      q === `l ${entry.numberNorm}`
    ) {
      bestRank = Math.max(bestRank, 82);
      pushUnique(matchedTerms, `Lesson ${entry.lesson.number}`);
    } else if (q === entry.numberNorm) {
      bestRank = Math.max(bestRank, 70);
      pushUnique(matchedTerms, `Lesson ${entry.lesson.number}`);
    }

    for (const fileNorm of entry.fileNorms) {
      if (fileNorm === q) {
        bestRank = Math.max(bestRank, 90);
      } else if (hasWordBoundaryMatch(fileNorm, q) || hasWordPrefixMatch(fileNorm, q)) {
        bestRank = Math.max(bestRank, 70);
      } else if (q.length >= 2 && fileNorm.includes(q)) {
        bestRank = Math.max(bestRank, 48);
      }
    }

    // 3. Flashcard terms (answer + aliases) & question text
    // SECURITY / STUDY INTEGRITY:
    // - previewQuestion ONLY ever holds card.question (never card.answer or card.why).
    // - matchedTerms ONLY echoes a card term/alias when the user actually typed all words of that term.
    const extraCards = extraByLesson?.get(entry.lesson.id);
    const allCards = extraCards ? [...entry.cards, ...extraCards] : entry.cards;

    for (const ic of allCards) {
      let cardRank = 0;

      for (const term of ic.terms) {
        if (term.norm === q || (qCompact.length >= 3 && term.compact === qCompact)) {
          cardRank = Math.max(cardRank, 100);
          pushUnique(matchedTerms, term.display);
        } else if (term.norm.length >= 2 && hasWordBoundaryMatch(q, term.norm)) {
          // User typed the entire term inside a longer query (e.g. "big o notation")
          cardRank = Math.max(cardRank, 88);
          pushUnique(matchedTerms, term.display);
        } else if (hasWordBoundaryMatch(term.norm, q)) {
          cardRank = Math.max(cardRank, 82);
        } else if (hasWordPrefixMatch(term.norm, q)) {
          cardRank = Math.max(cardRank, 74);
        } else if (q.length >= 2 && term.norm.includes(q)) {
          cardRank = Math.max(cardRank, 56);
        }
      }

      if (ic.questionNorm === q) {
        cardRank = Math.max(cardRank, 65);
      } else if (hasWordBoundaryMatch(ic.questionNorm, q)) {
        cardRank = Math.max(cardRank, 42);
      } else if (hasWordPrefixMatch(ic.questionNorm, q)) {
        cardRank = Math.max(cardRank, 36);
      } else if (q.length >= 2 && ic.questionNorm.includes(q)) {
        cardRank = Math.max(cardRank, 24);
      } else if (
        qTokens.length >= 2 &&
        qTokens.every(
          (tok) =>
            ic.questionWords.has(tok) || (tok.length >= 2 && ic.questionNorm.includes(tok)),
        )
      ) {
        cardRank = Math.max(cardRank, 32);
      }

      if (cardRank > 0) {
        cardMatches += 1;
        bestRank = Math.max(bestRank, cardRank);
        if (cardRank > bestCardRank) {
          bestCardRank = cardRank;
          previewQuestion = ic.card.question;
        }
      }
    }

    // 4. Multi-token cross-field fallback (e.g. "cosc 90 big o")
    if (bestRank === 0 && qTokens.length >= 2) {
      const tokenMatchesLesson = qTokens.every((tok) => {
        if (entry.allWords.has(tok)) return true;
        if (tok.length < 2) return false;
        if (entry.titleNorm.includes(tok) || entry.codeNorm.includes(tok)) return true;
        return allCards.some(
          (ic) =>
            ic.questionNorm.includes(tok) || ic.terms.some((t) => t.norm.includes(tok)),
        );
      });
      if (tokenMatchesLesson) {
        bestRank = 44;
        const subjectTokens = new Set([
          ...splitWords(entry.codeNorm),
          ...splitWords(entry.subjectNameNorm),
        ]);
        const contentTokens = qTokens.filter((tok) => !subjectTokens.has(tok));
        if (contentTokens.length > 0) {
          for (const ic of allCards) {
            const matchedCard = contentTokens.some(
              (tok) =>
                ic.questionWords.has(tok) ||
                ic.terms.some((t) => hasWordBoundaryMatch(t.norm, tok)),
            );
            if (matchedCard) {
              cardMatches += 1;
              if (!previewQuestion) previewQuestion = ic.card.question;
            }
          }
        }
      }
    }

    if (bestRank === 0) continue;

    const matchCount = Math.max(1, cardMatches);
    const rank = bestRank + Math.min(9, matchCount - 1) * 0.5;

    hits.push({
      lesson: entry.lesson,
      course: entry.course,
      matchCount,
      matchedTerms: matchedTerms.slice(0, 4),
      previewQuestion,
      rank,
      practiceParams: {
        course: entry.lesson.source.code,
        lesson: String(entry.lesson.id),
        mode: 'quiz',
      },
    });

    const prevTop = topLessonRankBySubject.get(entry.course) ?? 0;
    if (rank > prevTop) topLessonRankBySubject.set(entry.course, rank);
  }

  hits.sort((a, b) => {
    if (b.rank !== a.rank) return b.rank - a.rank;
    if (b.matchCount !== a.matchCount) return b.matchCount - a.matchCount;
    return a.lesson.id - b.lesson.id;
  });

  // Rank matching subjects (direct subject match or has matching lessons)
  const scoredSubjects: Array<{ tuple: (typeof subjects)[number]; rank: number }> = [];
  for (const subj of index.subjects) {
    if (courseFilter && subj.code !== courseFilter) continue;

    let rank = 0;
    if (subj.codeNorm === q || (qCompact.length >= 3 && subj.codeCompact === qCompact)) {
      rank = 100;
    } else if (
      hasWordBoundaryMatch(subj.codeNorm, q) ||
      hasWordPrefixMatch(subj.codeNorm, q) ||
      (qCompact.length >= 3 && subj.codeCompact.startsWith(qCompact))
    ) {
      rank = 85;
    } else if (subj.nameNorm === q) {
      rank = 95;
    } else if (hasWordBoundaryMatch(subj.nameNorm, q)) {
      rank = 80;
    } else if (hasWordPrefixMatch(subj.nameNorm, q)) {
      rank = 72;
    } else if (q.length >= 2 && subj.nameNorm.includes(q)) {
      rank = 55;
    }

    const lessonRank = topLessonRankBySubject.get(subj.code) ?? 0;
    const combinedRank = Math.max(rank, lessonRank * 0.9);
    if (combinedRank > 0) {
      scoredSubjects.push({ tuple: subj.tuple, rank: combinedRank });
    }
  }

  scoredSubjects.sort((a, b) => b.rank - a.rank);

  return {
    subjects: scoredSubjects.map((item) => item.tuple),
    lessons: hits,
  };
}
