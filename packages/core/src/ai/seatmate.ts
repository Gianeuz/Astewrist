import { z } from 'zod';
import { LocaleSchema, type Locale } from '../schemas/domain';

export const SeatmateToneSchema = z.enum([
  'friendly',
  'professional',
  'motivational',
  'casual',
]);
export type SeatmateTone = z.infer<typeof SeatmateToneSchema>;

export const SeatmateModelSchema = z.enum([
  'gemini-3.5-flash-lite',
  'gemini-helium',
]);
export type SeatmateModel = z.infer<typeof SeatmateModelSchema>;

export const SeatmateSourceSchema = z.enum(['byok', 'server', 'local']);
export type SeatmateSource = z.infer<typeof SeatmateSourceSchema>;

export const SeatmateKindSchema = z.enum([
  'checkin',
  'session_reaction',
  'quiz_reaction',
  'chat',
]);
export type SeatmateKind = z.infer<typeof SeatmateKindSchema>;

export const SeatmatePreferencesSchema = z.object({
  enabled: z.boolean().default(true),
  tone: SeatmateToneSchema.default('friendly'),
  nickname: z.string().max(32).default(''),
  studyGoal: z.string().max(120).default(''),
  byokSessionOnly: z.boolean().default(false),
  byokModel: SeatmateModelSchema.default('gemini-3.5-flash-lite'),
});
export type SeatmatePreferences = z.infer<typeof SeatmatePreferencesSchema>;

export const DEFAULT_SEATMATE_PREFERENCES: SeatmatePreferences = SeatmatePreferencesSchema.parse({});

export const SeatmateCardSchema = z.object({
  headline: z.string().min(1).max(72),
  message: z.string().min(1).max(360),
  highlight: z.string().min(1).max(120),
  suggestedAction: z.string().min(1).max(140),
  memoryNote: z.string().max(140).optional(),
});
export type SeatmateCard = z.infer<typeof SeatmateCardSchema>;

export const SeatmateChatMessageSchema = z.object({
  id: z.string().min(1),
  role: z.enum(['user', 'model']),
  text: z.string().min(1).max(1400),
  createdAt: z.number().int().nonnegative(),
  tone: SeatmateToneSchema.optional(),
  source: SeatmateSourceSchema.optional(),
});
export type SeatmateChatMessage = z.infer<typeof SeatmateChatMessageSchema>;

export const SeatmateMemoryNoteSchema = z.object({
  id: z.string().min(1),
  text: z.string().min(1).max(140),
  createdAt: z.number().int().nonnegative(),
});
export type SeatmateMemoryNote = z.infer<typeof SeatmateMemoryNoteSchema>;

export interface SeatmateFingerprintParams {
  dateKey: string;
  locale: Locale;
  tone: SeatmateTone;
  nickname?: string;
  studyGoal?: string;
  focusMinutesToday: number;
  focusGoalMinutes: number;
  sessionsCompletedToday: number;
  quizResultCount: number;
  pendingTasksCount: number;
  dueCount: number;
  missedCount: number;
  studyAvailable: boolean;
}

export function computeSeatmateFingerprint(params: SeatmateFingerprintParams): string {
  const focusBucket = Math.floor(Math.max(0, params.focusMinutesToday) / 5) * 5;
  const goal = Math.max(5, Math.round(params.focusGoalMinutes));
  const nick = (params.nickname ?? '').trim().toLowerCase().slice(0, 32);
  const studyGoal = (params.studyGoal ?? '').trim().toLowerCase().slice(0, 120);
  return [
    'v1',
    params.dateKey,
    params.locale,
    params.tone,
    `f${focusBucket}/${goal}`,
    `s${Math.max(0, Math.round(params.sessionsCompletedToday))}`,
    `q${Math.max(0, Math.round(params.quizResultCount))}`,
    `t${Math.max(0, Math.round(params.pendingTasksCount))}`,
    `d${Math.max(0, Math.round(params.dueCount))}`,
    `m${Math.max(0, Math.round(params.missedCount))}`,
    params.studyAvailable ? 'st1' : 'st0',
    `n:${nick}`,
    `g:${studyGoal}`,
  ].join('|');
}

function normalizeMemoryKey(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function compactSeatmateMemory(
  notes: readonly SeatmateMemoryNote[],
  nextText?: string | null,
  max = 6,
  now = Date.now(),
): SeatmateMemoryNote[] {
  const limit = Math.max(1, max);
  const cleanNext = (nextText ?? '').replace(/\s+/g, ' ').trim().slice(0, 140);
  const seen = new Set<string>();
  const merged: SeatmateMemoryNote[] = [];

  if (cleanNext) {
    const key = normalizeMemoryKey(cleanNext);
    if (key) {
      seen.add(key);
      merged.push({
        id: `mem-${now}-${key.slice(0, 12).replace(/\s+/g, '')}`,
        text: cleanNext,
        createdAt: now,
      });
    }
  }

  for (const note of notes) {
    const text = note.text.replace(/\s+/g, ' ').trim().slice(0, 140);
    if (!text) continue;
    const key = normalizeMemoryKey(text);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push({ ...note, text });
    if (merged.length >= limit) break;
  }

  return merged.slice(0, limit);
}

export interface LocalSeatmateSnapshot {
  dateKey: string;
  timeOfDay: 'morning' | 'afternoon' | 'evening';
  focusMinutesToday: number;
  focusGoalMinutes: number;
  focusMinutesYesterday: number;
  focusMinutes7d: number;
  streakDays: number;
  sessionsCompletedToday: number;
  sessionsCompleted7d: number;
  recentSessions: Array<{ title: string; mode?: string; minutes: number; completed: boolean }>;
  studyAvailable: boolean;
  quizAccuracyPct?: number | null;
  totalQuizTries?: number;
  xp?: number;
  level?: number;
  missedCount?: number;
  dueCount?: number;
  weakTopics?: Array<{ title: string; course?: string; accuracyPct: number; missedCount?: number }>;
  recentQuizzes?: Array<{ label: string; right: number; total: number }>;
  pendingTasksCount?: number;
  upcomingDeadlinesCount?: number;
  nearestDeadlineDays?: number | null;
}

export interface LocalSeatmateCardInput {
  kind: Exclude<SeatmateKind, 'chat'>;
  tone: SeatmateTone;
  locale: Locale;
  nickname?: string;
  studyGoal?: string;
  snapshot: LocalSeatmateSnapshot;
  sessionEvent?: {
    id: string;
    title: string;
    mode?: string;
    minutes: number;
    completed: boolean;
  };
  quizEvent?: {
    id: string;
    label: string;
    right: number;
    total: number;
    accuracyPct: number;
    missedTopics: string[];
    strengths: string[];
  };
}

export interface LocalSeatmateReplyInput {
  tone: SeatmateTone;
  locale: Locale;
  nickname?: string;
  studyGoal?: string;
  snapshot: LocalSeatmateSnapshot;
  userMessage: string;
}

function who(nickname: string | undefined, tone: SeatmateTone, fil: boolean): string {
  const clean = (nickname ?? '').trim().slice(0, 32);
  if (clean) return clean;
  if (fil) {
    if (tone === 'casual') return 'par';
    if (tone === 'professional') return '';
    return 'seatmate';
  }
  if (tone === 'casual') return 'mate';
  if (tone === 'professional') return '';
  return 'seatmate';
}

function withName(prefix: string, name: string): string {
  return name ? `${prefix}, ${name}` : prefix;
}

function formatHighlight(s: LocalSeatmateSnapshot, fil: boolean): string {
  const parts: string[] = [`${s.focusMinutesToday}/${s.focusGoalMinutes} min`];
  if (s.streakDays > 0) {
    parts.push(fil ? `${s.streakDays} araw na streak` : `${s.streakDays}-day streak`);
  }
  if (s.studyAvailable && (s.missedCount ?? 0) > 0) {
    parts.push(fil ? `${s.missedCount} maling tanong` : `${s.missedCount} missed to retry`);
  } else if (s.studyAvailable && (s.dueCount ?? 0) > 0) {
    parts.push(fil ? `${s.dueCount} card na due` : `${s.dueCount} due cards`);
  } else if (s.studyAvailable && s.quizAccuracyPct != null && (s.totalQuizTries ?? 0) > 0) {
    parts.push(fil ? `${s.quizAccuracyPct}% tama` : `${s.quizAccuracyPct}% quiz accuracy`);
  } else if (s.sessionsCompletedToday > 0) {
    parts.push(
      fil
        ? `${s.sessionsCompletedToday} natapos ngayon`
        : `${s.sessionsCompletedToday} session${s.sessionsCompletedToday === 1 ? '' : 's'} today`,
    );
  }
  return parts.join(' · ').slice(0, 120);
}

function buildSuggestedAction(s: LocalSeatmateSnapshot, fil: boolean, tone: SeatmateTone): string {
  const left = Math.max(0, s.focusGoalMinutes - s.focusMinutesToday);
  const weak = s.studyAvailable ? s.weakTopics?.[0] : undefined;

  if (s.studyAvailable && (s.missedCount ?? 0) > 0) {
    if (fil) {
      return tone === 'professional'
        ? `Balikan ang ${s.missedCount} maling tanong sa Reviewer upang tumibay ang mastery.`
        : `I-retry muna ang ${s.missedCount} maling tanong (mga 5–10 min lang) bago mag-new topic.`;
    }
    return tone === 'professional'
      ? `Review your ${s.missedCount} missed question${s.missedCount === 1 ? '' : 's'} to reinforce retention.`
      : `Retry those ${s.missedCount} missed question${s.missedCount === 1 ? '' : 's'} for a quick 5–10 min win.`;
  }

  if (s.studyAvailable && weak) {
    const label = weak.course ? `${weak.course}: ${weak.title}` : weak.title;
    if (fil) {
      return tone === 'professional'
        ? `Magsanay ng maikling quiz sa ${label} (${weak.accuracyPct}%).`
        : `Daanan sandali ang ${label} (${weak.accuracyPct}%) gamit ang flashcards o short quiz.`;
    }
    return tone === 'professional'
      ? `Schedule a short practice quiz on ${label} (${weak.accuracyPct}%).`
      : `Run a short flashcard or quiz pass on ${label} (${weak.accuracyPct}%).`;
  }

  if (s.studyAvailable && (s.pendingTasksCount ?? 0) > 0) {
    if (fil) {
      return `Pumili ng 1 sa ${s.pendingTasksCount} gawain mo sa Daily Insight at tapusin sa isang 25-min focus block.`;
    }
    return `Pick 1 of your ${s.pendingTasksCount} pending task${s.pendingTasksCount === 1 ? '' : 's'} and knock it out in a 25-min focus block.`;
  }

  if (left > 0) {
    const block = Math.min(25, Math.max(10, left));
    if (fil) {
      return tone === 'professional'
        ? `Magsimula ng ${block}-minutong Deep Work session (${left} min pa sa layunin ngayong araw).`
        : `Mag-quick ${block}-min Deep Work block para mabawasan ang natitirang ${left} min sa goal mo.`;
    }
    return tone === 'professional'
      ? `Start a ${block}-minute Deep Work session (${left} min remaining toward today's goal).`
      : `Start a quick ${block}-min Deep Work block to chip away at your remaining ${left} min.`;
  }

  if (fil) {
    return tone === 'professional'
      ? 'Magpahinga nang maayos o gumawa ng maikling 5-minutong recap bago tapusin ang araw.'
      : 'Naabot mo na ang goal mo — mag-stretch, uminom ng tubig, o mag-light 5-min recap na lang.';
  }
  return tone === 'professional'
    ? 'Take a recovery break or wrap up with a 5-minute consolidation review.'
    : 'You hit your goal — stretch, hydrate, or wrap up with a light 5-min recap.';
}

function buildSessionReaction(input: LocalSeatmateCardInput): SeatmateCard {
  const fil = input.locale === 'fil';
  const name = who(input.nickname, input.tone, fil);
  const ev = input.sessionEvent ?? {
    id: 'session',
    title: 'Focus session',
    minutes: Math.max(1, input.snapshot.focusMinutesToday),
    completed: true,
  };
  const mins = ev.minutes;
  const completed = ev.completed;
  const durLabel =
    mins > 0
      ? `${mins} min`
      : fil
        ? 'wala pang 1 min'
        : 'under 1 min';
  const highlight = `${ev.title.slice(0, 44)} · ${durLabel} · ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min`;
  const suggestedAction = completed
    ? fil
      ? 'Mag-5 min eye break at uminom ng tubig bago ang susunod mong block.'
      : 'Take a 5-min 20-20-20 eye break and hydrate before your next block.'
    : fil
      ? 'Ayos lang huminto nang maaga — mag-reset saglit at mag-15 min block kapag handa ka na.'
      : 'Stopping early still counts — reset briefly and try a 15-min block when ready.';

  if (fil) {
    const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
      friendly: {
        headline: completed ? 'Ang galing, tapos ang session!' : 'Magandang warm-up pa rin iyan',
        message: completed
          ? `${withName('Nice work', name)}! Natapos mo ang "${ev.title}" (${durLabel}). Umabot na sa ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min ang pokus mo ngayong araw.`
          : `${withName('Okay lang yan', name)} — naka-${durLabel} ka pa rin sa "${ev.title}". Magandang simula na para umusad ang ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min mo ngayon.`,
      },
      professional: {
        headline: completed ? 'Nakumpleto ang focus session' : 'Naitala ang bahagyang session',
        message: completed
          ? `Nakapagtala ka ng ${durLabel} sa "${ev.title}". Kabuuang pokus ngayon: ${input.snapshot.focusMinutesToday} sa ${input.snapshot.focusGoalMinutes} minuto.`
          : `Naitala ang ${durLabel} para sa "${ev.title}". Kasalukuyang kabuuan ngayon: ${input.snapshot.focusMinutesToday} sa ${input.snapshot.focusGoalMinutes} minuto.`,
      },
      motivational: {
        headline: completed ? 'Solid na tapos! Tuloy ang momentum' : 'Counted pa rin ang pagsisimula!',
        message: completed
          ? `${withName('Laban', name)}! ${durLabel} sa "${ev.title}" ang naidagdag mo. Nasa ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min ka na ngayon!`
          : `${withName('Tuloy lang', name)}! Kahit maaga natapos ang "${ev.title}" (${durLabel}), nasimulan mo na — mas malapit ka na sa ${input.snapshot.focusGoalMinutes} min goal mo.`,
      },
      casual: {
        headline: completed ? 'GG! Tapos isang block' : 'Goods pa rin, nasimulan mo na',
        message: completed
          ? `${withName('Solid', name)} — ${durLabel} sa "${ev.title}" done! ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min na total mo today.`
          : `${withName('Goods lang', name)}, ${durLabel} sa "${ev.title}" ay solid warm-up pa rin. Nasa ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min ka today.`,
      },
    };
    return { ...byTone[input.tone], highlight: highlight.slice(0, 120), suggestedAction };
  }

  const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
    friendly: {
      headline: completed ? 'Nice finish on your session!' : 'Good warm-up — every start counts',
      message: completed
        ? `${withName('Great job', name)}! You completed ${durLabel} on "${ev.title}", bringing today to ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min.`
        : `${withName('No worries', name)} — you logged ${durLabel} on "${ev.title}". Today is at ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min.`,
    },
    professional: {
      headline: completed ? 'Focus session completed' : 'Partial session recorded',
      message: completed
        ? `Logged ${durLabel} on "${ev.title}". Today's total stands at ${input.snapshot.focusMinutesToday} of ${input.snapshot.focusGoalMinutes} target minutes.`
        : `Recorded ${durLabel} on "${ev.title}" before stopping early. Daily total is ${input.snapshot.focusMinutesToday} of ${input.snapshot.focusGoalMinutes} minutes.`,
    },
    motivational: {
      headline: completed ? 'Strong finish — keep rolling!' : 'Breaking the friction counts!',
      message: completed
        ? `${withName('Way to lock in', name)}! ${durLabel} on "${ev.title}" just pushed you to ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min today.`
        : `${withName('Keep pushing', name)} — logging ${durLabel} on "${ev.title}" gets the ball rolling toward your ${input.snapshot.focusGoalMinutes}-min goal.`,
    },
    casual: {
      headline: completed ? 'Session done, nice lock-in' : 'Quick warm-up logged',
      message: completed
        ? `${withName('Clean run', name)} — ${durLabel} on "${ev.title}" in the bag. You're at ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min for the day.`
        : `${withName('All good', name)}, ${durLabel} on "${ev.title}" still breaks the ice. You're at ${input.snapshot.focusMinutesToday}/${input.snapshot.focusGoalMinutes} min today.`,
    },
  };
  return { ...byTone[input.tone], highlight: highlight.slice(0, 120), suggestedAction };
}

function buildQuizReaction(input: LocalSeatmateCardInput): SeatmateCard {
  const fil = input.locale === 'fil';
  const name = who(input.nickname, input.tone, fil);
  const ev = input.quizEvent ?? {
    id: 'quiz',
    label: 'Practice quiz',
    right: 0,
    total: 1,
    accuracyPct: 0,
    missedTopics: [],
    strengths: [],
  };
  const strong = ev.accuracyPct >= 80;
  const topMissed = ev.missedTopics[0];
  const topStrength = ev.strengths[0];
  const highlight = `${ev.right}/${ev.total} (${ev.accuracyPct}%)${topMissed ? ` · ${topMissed.slice(0, 48)}` : ''}`;
  const suggestedAction = topMissed
    ? fil
      ? `Ulitin muna ang mga namali sa ${topMissed} habang sariwa pa ang mga paliwanag.`
      : `Retry the missed items in ${topMissed} while the explanations are still fresh.`
    : fil
      ? 'Mag-move on sa susunod na aralin o i-test ang bilis sa maikling flashcards.'
      : 'Move to the next lesson or lock in recall with a quick spaced flashcard pass.';

  if (fil) {
    const detail = topMissed
      ? `Tutukan muna ang ${topMissed}.`
      : topStrength
        ? `Maganda ang hawak mo sa ${topStrength}.`
        : 'Tuloy-tuloy lang ang pagsasanay.';
    const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
      friendly: {
        headline: strong ? 'Ang husay sa quiz na ito!' : 'Magandang praktis — may natutunan ka',
        message: `${withName(strong ? 'Galing' : 'Ayos lang', name)}! Naka-${ev.right}/${ev.total} (${ev.accuracyPct}%) ka sa "${ev.label}". ${detail}`,
      },
      professional: {
        headline: strong ? 'Matatag na resulta sa pagsasanay' : 'Natukoy ang mga dapat balikan',
        message: `Iskor sa "${ev.label}": ${ev.right} sa ${ev.total} (${ev.accuracyPct}%). ${detail}`,
      },
      motivational: {
        headline: strong ? 'Solid na score! Level up ka na' : 'Bawat mali ay clue para tumaas!',
        message: `${withName('Nice push', name)}! ${ev.right}/${ev.total} (${ev.accuracyPct}%) sa "${ev.label}". ${detail}`,
      },
      casual: {
        headline: strong ? 'Clean score, solid recall!' : 'Warm-up done, alam na babalikan',
        message: `${withName(strong ? 'Nice one' : 'Goods lang', name)} — ${ev.right}/${ev.total} (${ev.accuracyPct}%) sa "${ev.label}". ${detail}`,
      },
    };
    return { ...byTone[input.tone], highlight: highlight.slice(0, 120), suggestedAction };
  }

  const detail = topMissed
    ? `Focus your retry on ${topMissed}.`
    : topStrength
      ? `You showed strong recall on ${topStrength}.`
      : 'Keep building recall one set at a time.';
  const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
    friendly: {
      headline: strong ? 'Strong quiz run!' : 'Good practice — clear next step',
      message: `${withName(strong ? 'Well done' : 'Good effort', name)}! You scored ${ev.right}/${ev.total} (${ev.accuracyPct}%) on "${ev.label}". ${detail}`,
    },
    professional: {
      headline: strong ? 'Strong practice result' : 'Target areas identified',
      message: `Score on "${ev.label}": ${ev.right} of ${ev.total} (${ev.accuracyPct}%). ${detail}`,
    },
    motivational: {
      headline: strong ? 'Crushed that set!' : 'Mistakes show the fastest path up!',
      message: `${withName('Great push', name)}! ${ev.right}/${ev.total} (${ev.accuracyPct}%) on "${ev.label}". ${detail}`,
    },
    casual: {
      headline: strong ? 'Clean quiz score!' : 'Solid warm-up, now you know what to hit',
      message: `${withName(strong ? 'Nice' : 'All good', name)} — ${ev.right}/${ev.total} (${ev.accuracyPct}%) on "${ev.label}". ${detail}`,
    },
  };
  return { ...byTone[input.tone], highlight: highlight.slice(0, 120), suggestedAction };
}

export function buildLocalSeatmateCard(input: LocalSeatmateCardInput): SeatmateCard {
  if (input.kind === 'session_reaction') return buildSessionReaction(input);
  if (input.kind === 'quiz_reaction') return buildQuizReaction(input);

  const fil = input.locale === 'fil';
  const s = input.snapshot;
  const name = who(input.nickname, input.tone, fil);
  const highlight = formatHighlight(s, fil);
  const suggestedAction = buildSuggestedAction(s, fil, input.tone);
  const goalLine = input.studyGoal?.trim()
    ? fil
      ? ` Nakatutok tayo sa goal mo: "${input.studyGoal.trim()}".`
      : ` Keeping your goal in sight: "${input.studyGoal.trim()}".`
    : '';
  const goalReached = s.focusMinutesToday >= s.focusGoalMinutes;
  const freshStart = s.focusMinutesToday === 0 && s.sessionsCompletedToday === 0;

  if (fil) {
    if (freshStart) {
      const yest =
        s.focusMinutesYesterday > 0
          ? ` Kahapon ay naka-${s.focusMinutesYesterday} min ka.`
          : '';
      const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
        friendly: {
          headline: 'Handa na para sa unang block ngayon?',
          message: `${withName('Kumusta', name)}! Wala ka pang naitalang focus minutes ngayon (${s.focusGoalMinutes} min ang goal).${yest}${goalLine} Kahit isang maikling block lang, magandang simula na.`,
        },
        professional: {
          headline: 'Panimulang check-in ngayong araw',
          message: `Kasalukuyang pokus ngayon: 0 sa ${s.focusGoalMinutes} minuto.${yest}${goalLine} Magsimula sa isang malinaw na 25-minutong block upang makabuo ng ritmo.`,
        },
        motivational: {
          headline: 'Oras na para buksan ang momentum!',
          message: `${withName('Kaya natin to', name)}! Fresh slate ngayong araw — 0/${s.focusGoalMinutes} min pa lang.${yest}${goalLine} Isang unang session lang ang kailangan para umandar ang streak mo.`,
        },
        casual: {
          headline: 'Tara, kahit isang quick session muna',
          message: `${withName('Uy', name)}, 0/${s.focusGoalMinutes} min pa tayo today.${yest}${goalLine} G tayo sa isang chill 25-min block para may headway agad.`,
        },
      };
      return { ...byTone[input.tone], highlight, suggestedAction };
    }

    if (goalReached) {
      const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
        friendly: {
          headline: 'Naabot mo ang focus goal mo ngayon!',
          message: `${withName('Ang galing', name)}! Naka-${s.focusMinutesToday} min ka na ngayong araw (lagpas o sakto sa ${s.focusGoalMinutes} min goal).${goalLine} Magpahinga rin para hindi ma-burnout.`,
        },
        professional: {
          headline: 'Naabot ang layunin sa pagpokus',
          message: `Nakapagtala ka ng ${s.focusMinutesToday} minuto ngayon laban sa target na ${s.focusGoalMinutes} minuto.${goalLine} Mainam na magpahinga o mag-light recap na lamang.`,
        },
        motivational: {
          headline: 'Goal achieved! Solid ang disiplina',
          message: `${withName('Panis', name)}! ${s.focusMinutesToday}/${s.focusGoalMinutes} min done today${s.streakDays > 0 ? ` at ${s.streakDays}-day streak` : ''}!${goalLine} Ipagmalaki ang progress mo.`,
        },
        casual: {
          headline: 'Quota hit! Puwede ka na mag-chill',
          message: `${withName('Solid', name)} — ${s.focusMinutesToday}/${s.focusGoalMinutes} min done today.${goalLine} Deserve mo na ng break o light review lang.`,
        },
      };
      return { ...byTone[input.tone], highlight, suggestedAction };
    }

    const left = Math.max(0, s.focusGoalMinutes - s.focusMinutesToday);
    const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
      friendly: {
        headline: 'Magandang usad ngayong araw!',
        message: `${withName('Tuloy lang', name)} — naka-${s.focusMinutesToday} min ka na ngayon, ${left} min na lang sa ${s.focusGoalMinutes} min goal mo.${goalLine}`,
      },
      professional: {
        headline: 'Maayos ang takbo ng pag-aaral',
        message: `Nakapagpokus ka na ng ${s.focusMinutesToday} sa ${s.focusGoalMinutes} minuto ngayon (${left} min natitira).${goalLine}`,
      },
      motivational: {
        headline: 'Umuusad ka na — malapit na sa goal!',
        message: `${withName('Galing', name)}! May ${s.focusMinutesToday} min ka nang naipon today — ${left} min na lang para ma-lock in ang ${s.focusGoalMinutes} min target!${goalLine}`,
      },
      casual: {
        headline: 'Steady lang, gumagalaw ang progress',
        message: `${withName('Nice', name)}, ${s.focusMinutesToday}/${s.focusGoalMinutes} min na today (${left} min na lang).${goalLine} Isang block pa, malapit na yan.`,
      },
    };
    return { ...byTone[input.tone], highlight, suggestedAction };
  }

  // English
  if (freshStart) {
    const yest =
      s.focusMinutesYesterday > 0
        ? ` You logged ${s.focusMinutesYesterday} min yesterday.`
        : '';
    const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
      friendly: {
        headline: 'Ready for your first focus block?',
        message: `${withName('Hey there', name)}! You're at 0/${s.focusGoalMinutes} min today.${yest}${goalLine} Starting with one short block is the easiest way to build rhythm.`,
      },
      professional: {
        headline: 'Daily focus check-in',
        message: `Daily focus logged so far: 0 of ${s.focusGoalMinutes} minutes.${yest}${goalLine} Begin with one structured 25-minute block to establish pacing.`,
      },
      motivational: {
        headline: 'Fresh day, ready to build momentum!',
        message: `${withName("Let's go", name)}! You're starting fresh at 0/${s.focusGoalMinutes} min today.${yest}${goalLine} One focused block kicks everything into motion.`,
      },
      casual: {
        headline: 'Clean slate — ready for a quick block?',
        message: `${withName('Hey', name)}, sitting at 0/${s.focusGoalMinutes} min so far today.${yest}${goalLine} Knock out one low-pressure block to get rolling.`,
      },
    };
    return { ...byTone[input.tone], highlight, suggestedAction };
  }

  if (goalReached) {
    const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
      friendly: {
        headline: 'You reached your focus goal today!',
        message: `${withName('Awesome work', name)}! You've logged ${s.focusMinutesToday} min today, hitting your ${s.focusGoalMinutes}-min goal.${goalLine} Give your eyes and brain a real break.`,
      },
      professional: {
        headline: 'Daily focus target met',
        message: `You have completed ${s.focusMinutesToday} of ${s.focusGoalMinutes} target minutes today.${goalLine} Consider stepping back for recovery or a brief recap.`,
      },
      motivational: {
        headline: 'Daily goal crushed!',
        message: `${withName('Huge win', name)}! ${s.focusMinutesToday}/${s.focusGoalMinutes} focused minutes done${s.streakDays > 0 ? ` on a ${s.streakDays}-day streak` : ''}.${goalLine} Consistency pays off.`,
      },
      casual: {
        headline: 'Daily goal done — nicely locked in',
        message: `${withName('Solid day', name)} — ${s.focusMinutesToday}/${s.focusGoalMinutes} min hit.${goalLine} Grab some water and take it easy.`,
      },
    };
    return { ...byTone[input.tone], highlight, suggestedAction };
  }

  const left = Math.max(0, s.focusGoalMinutes - s.focusMinutesToday);
  const byTone: Record<SeatmateTone, { headline: string; message: string }> = {
    friendly: {
      headline: 'Steady progress so far today',
      message: `${withName('Nice pace', name)}! You've logged ${s.focusMinutesToday} min today with ${left} min left toward your ${s.focusGoalMinutes}-min goal.${goalLine}`,
    },
    professional: {
      headline: 'On track for daily target',
      message: `Current focus progress: ${s.focusMinutesToday} of ${s.focusGoalMinutes} minutes (${left} min remaining).${goalLine}`,
    },
    motivational: {
      headline: 'Momentum is rolling — keep going!',
      message: `${withName('Strong work', name)}! ${s.focusMinutesToday} focused minutes banked already — just ${left} min left to lock in your ${s.focusGoalMinutes}-min goal.${goalLine}`,
    },
    casual: {
      headline: 'Good groove going today',
      message: `${withName('Nice', name)}, you're at ${s.focusMinutesToday}/${s.focusGoalMinutes} min today (${left} min to go).${goalLine} One more block gets you really close.`,
    },
  };
  return { ...byTone[input.tone], highlight, suggestedAction };
}

export function buildLocalSeatmateReply(input: LocalSeatmateReplyInput): { reply: string } {
  const fil = input.locale === 'fil';
  const s = input.snapshot;
  const name = who(input.nickname, input.tone, fil);
  const q = input.userMessage.toLowerCase();
  const left = Math.max(0, s.focusGoalMinutes - s.focusMinutesToday);
  const nextStep = buildSuggestedAction(s, fil, input.tone);

  const asksPlan = /plan|next|schedule|study|what should|ano.*sunod|plano|gawin/.test(q);
  const asksMotivate = /motivat|tired|burnout|pagod|tinatamad|encourage|kaya|boost/.test(q);
  const asksProgress = /progress|stat|how am i|score|kumusta|progreso|streak/.test(q);
  const asksTips = /tip|focus|distract|procrastin|pokus|payo/.test(q);

  const openerByTone: Record<SeatmateTone, string> = fil
    ? {
        friendly: withName('Nandito lang ako', name),
        professional: 'Batay sa kasalukuyan mong progreso',
        motivational: withName('Kayang-kaya mo ito', name),
        casual: withName('Tara', name),
      }
    : {
        friendly: withName("I've got your back", name),
        professional: 'Based on your current progress',
        motivational: withName("You've got this", name),
        casual: withName('Here is the move', name),
      };

  const opener = openerByTone[input.tone];

  if (asksPlan) {
    const planBlock = Math.min(25, Math.max(15, left || 25));
    if (fil) {
      return {
        reply: `${opener}: nasa ${s.focusMinutesToday}/${s.focusGoalMinutes} min ka ngayon. Subukan ito — 1) ${nextStep} 2) Mag-5 min pahinga ng mata at tubig. 3) Kung kaya pa, sundan ng ${planBlock}-min Deep Work block.`,
      };
    }
    return {
      reply: `${opener}: you're at ${s.focusMinutesToday}/${s.focusGoalMinutes} min today. Try this short plan — 1) ${nextStep} 2) Take a 5-min eye/water break. 3) Follow up with a ${planBlock}-min Deep Work block if you still have energy.`,
    };
  }

  if (asksMotivate) {
    if (fil) {
      const stat =
        s.focusMinutesToday > 0
          ? `Nakapag-ipon ka na ng ${s.focusMinutesToday} min ngayon${s.streakDays > 0 ? ` at may ${s.streakDays}-day streak ka` : ''}.`
          : `Hindi kailangang perpekto ang simula — kahit 10 minutong pokus lang ay panalo na.`;
      return {
        reply: `${opener}! ${stat} Huwag pilitin ang marathon; mag-set lang ng isang maliit na 10–15 min timer at tingnan kung gagaan ang loob mo pagkatapos.`,
      };
    }
    const stat =
      s.focusMinutesToday > 0
        ? `You already banked ${s.focusMinutesToday} focused minutes today${s.streakDays > 0 ? ` on a ${s.streakDays}-day streak` : ''}.`
        : `You don't need a massive session to start — even 10 focused minutes breaks the friction.`;
    return {
      reply: `${opener}! ${stat} Lower the bar to one short 10–15 min timer right now, then decide if you want to keep going.`,
    };
  }

  if (asksTips) {
    if (fil) {
      return {
        reply: `${opener}: itabi muna ang isang malinaw na task bago pindutin ang Start, i-on ang Deep Work para sa 20-20-20 eye break, at ihinto ang tab-switching sa unang 15 minuto. ${nextStep}`,
      };
    }
    return {
      reply: `${opener}: name one concrete task before pressing Start, let Deep Work handle your 20-20-20 eye breaks, and commit to just the first 15 minutes without switching tabs. ${nextStep}`,
    };
  }

  if (asksProgress) {
    const studyPart =
      s.studyAvailable && (s.totalQuizTries ?? 0) > 0 && s.quizAccuracyPct != null
        ? fil
          ? ` Sa Reviewer, nasa ${s.quizAccuracyPct}% ang accuracy mo (${s.missedCount ?? 0} maling tanong na puwedeng balikan).`
          : ` In Reviewer, your quiz accuracy is ${s.quizAccuracyPct}% (${s.missedCount ?? 0} missed items available to retry).`
        : '';
    if (fil) {
      return {
        reply: `${opener}: naka-${s.focusMinutesToday}/${s.focusGoalMinutes} min ka ngayon (${s.focusMinutes7d} min sa nakaraang 7 araw, ${s.streakDays}-day streak).${studyPart} ${nextStep}`,
      };
    }
    return {
      reply: `${opener}: you're at ${s.focusMinutesToday}/${s.focusGoalMinutes} focus min today (${s.focusMinutes7d} min over the last 7 days, ${s.streakDays}-day streak).${studyPart} ${nextStep}`,
    };
  }

  // General grounded fallback
  if (fil) {
    return {
      reply: `${opener}. Sa ngayon, nasa ${s.focusMinutesToday}/${s.focusGoalMinutes} focus min ka${s.streakDays > 0 ? ` (${s.streakDays}-day streak)` : ''}. ${nextStep}`,
    };
  }
  return {
    reply: `${opener}. Right now you're at ${s.focusMinutesToday}/${s.focusGoalMinutes} focus min today${s.streakDays > 0 ? ` (${s.streakDays}-day streak)` : ''}. ${nextStep}`,
  };
}

export const SeatmateLocaleSchema = LocaleSchema;
