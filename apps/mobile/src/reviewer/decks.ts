import { lessonData } from './lessons';
import catalog from './catalog.json';

export const subjects = [
  ['COSC 90', 'Design and Analysis of Algorithms', 'git-network-outline'],
  ['COSC 95', 'Programming Languages and Compilers', 'code-slash-outline'],
  ['COSC 106', 'Game Development', 'game-controller-outline'],
  ['DCIT 60', 'Methods of Research', 'search-outline'],
  ['GNED 09', 'Buhay at mga Akda ni Rizal', 'book-outline'],
  ['ITEC 85', 'Information Security', 'shield-checkmark-outline'],
  ['MATH 4', 'Statistics', 'stats-chart-outline'],
] as const;

export type Subject = (typeof subjects)[number][0];
export const lectures = catalog;
export type Lecture = (typeof lectures)[number];

function card(
  source: number,
  question: string,
  answer: string,
  distractor: string,
  other: string,
  why: string,
) {
  const lecture = lectures.find((item) => item.id === source);
  if (!lecture) throw new Error('Missing lecture ' + source);
  return { lecture, question, answer, choices: [answer, distractor, other], why };
}

const practice = [
  card(
    4,
    'What property ensures an algorithm eventually stops?',
    'Finiteness',
    'Definiteness',
    'Optimality',
    'A finite algorithm terminates after a limited number of steps on each valid input.',
  ),
  card(
    5,
    'An unsorted array has 80 elements. How many comparisons does linear search make if the target is absent?',
    '80',
    '40',
    '7',
    'Every element must be ruled out. The worst-case cost grows linearly.',
  ),
  card(
    7,
    'What connects a pair of vertices in a graph?',
    'An edge',
    'A degree',
    'A weight',
    'An edge represents a relationship. A weight can describe its cost.',
  ),
  card(
    8,
    'Which traversal visits all immediate neighbors before moving to the next level?',
    'Breadth-first search',
    'Depth-first search',
    'Binary search',
    'A first-in, first-out queue lets BFS explore one distance level at a time.',
  ),
  card(
    9,
    'Which structure stores the path of a recursive depth-first search?',
    'A call stack',
    'A FIFO queue',
    'A sorted array',
    'The most recent unfinished call resumes first when the search backtracks.',
  ),
  card(
    10,
    'A coin algorithm always takes the largest coin that fits. Which design strategy is this?',
    'Greedy',
    'Exhaustive search',
    'Divide and conquer',
    'It makes the best immediate choice, which need not minimize the total number of coins.',
  ),
  card(
    11,
    'Which algorithm builds a minimum spanning tree by sorting edges and skipping those that form a cycle?',
    'Kruskal’s',
    'Prim’s',
    'Dijkstra’s',
    'Kruskal considers edges globally. Prim grows a connected tree from a starting vertex.',
  ),
  card(
    6,
    'What restriction does standard Dijkstra require on edge weights?',
    'All are nonnegative',
    'All are equal',
    'All are strictly negative',
    'A negative edge could lower a distance after the algorithm has finalized it.',
  ),

  card(
    18,
    'Which tool usually executes source instructions without first producing a standalone target program?',
    'Interpreter',
    'Linker',
    'Assembler',
    'An interpreter evaluates the program during execution.',
  ),
  card(
    19,
    'Which compiler phase groups characters into tokens?',
    'Lexical analysis',
    'Syntax analysis',
    'Code generation',
    'The lexer recognizes identifiers, keywords, operators and other token classes.',
  ),
  card(
    19,
    'For the identifier count, what do we call the actual sequence of characters in the source?',
    'Lexeme',
    'Parse tree',
    'Grammar',
    'A lexeme is the concrete text matched by a token pattern.',
  ),
  card(
    20,
    'Which phase checks whether a token sequence follows the grammar?',
    'Syntax analysis',
    'Optimization',
    'Linking',
    'The parser organizes tokens according to production rules.',
  ),
  card(
    14,
    'An assignment is grammatical but uses an incompatible type. Which phase should report it?',
    'Semantic analysis',
    'Lexical analysis',
    'Code emission',
    'Type checking tests meaning beyond the grammatical structure.',
  ),
  card(
    15,
    'What stores the local state of one active function call?',
    'Activation record',
    'Token stream',
    'Source file',
    'Each invocation has a stack frame for call-specific data and return information.',
  ),
  card(
    16,
    'How many arithmetic operations normally appear in one three-address instruction such as t = a + b?',
    'One',
    'Two',
    'Three',
    'The three addresses name two operands and one result. The instruction performs one addition.',
  ),
  card(
    17,
    'Which stage translates intermediate instructions into target instructions?',
    'Code generation',
    'Tokenization',
    'Parsing',
    'The generator selects instructions suitable for the target machine.',
  ),

  card(
    0,
    'Which early arcade game simulated table tennis?',
    'Pong',
    'Space Invaders',
    'Pac-Man',
    'Pong used two paddles and a ball to create a simple competitive match.',
  ),
  card(
    0,
    'Which home console developed from the Brown Box prototype?',
    'Magnavox Odyssey',
    'Atari 2600',
    'Nintendo Entertainment System',
    'The prototype led to the commercial Odyssey console.',
  ),
  card(
    1,
    'Which timing model divides play into discrete opportunities to act?',
    'Turn-based',
    'Real-time',
    'Split-screen',
    'A player acts during a defined turn before control advances.',
  ),
  card(
    1,
    'What describes the delay before network data reaches a player?',
    'Latency',
    'Resolution',
    'Frame rate',
    'Network delay can make an online action feel late even at a high frame rate.',
  ),
  card(
    2,
    'A game models the daily operation of a realistic hospital. Which genre best fits that goal?',
    'Simulation',
    'Rhythm',
    'Platformer',
    'Simulation games model activities and systems from real life.',
  ),
  card(
    2,
    'What does a game genre primarily help a player anticipate?',
    'Gameplay and interactions',
    'The required screen size',
    'The publisher’s location',
    'Genre groups games by recognizable patterns of play.',
  ),
  card(
    3,
    'Which character archetype gives the hero guidance for a journey?',
    'Mentor',
    'Shadow',
    'Trickster',
    'The mentor offers useful knowledge or training.',
  ),
  card(
    3,
    'A messenger brings news that starts the hero’s quest. Which archetype is this?',
    'Herald',
    'Guardian',
    'Shadow',
    'The herald signals a change and points the story in a new direction.',
  ),

  card(
    24,
    'Which wording avoids a contraction in formal writing?',
    'The results do not support it.',
    'The results don’t support it.',
    'They’re against it.',
    'The full form of do not follows the formal style in the lecture.',
  ),
  card(
    25,
    'What is a tentative explanation that a study can test?',
    'Hypothesis',
    'Bibliography',
    'Appendix',
    'A hypothesis makes a claim that can be evaluated with evidence.',
  ),
  card(
    26,
    'Which criterion asks whether the project can be finished with the available time and resources?',
    'Feasibility',
    'Novelty',
    'Citation style',
    'A feasible project fits the available budget, skills, data and schedule.',
  ),
  card(
    28,
    'Which margin is 1.5 inches in the manuscript guide?',
    'Left',
    'Right',
    'Top',
    'The guide sets the other three margins to one inch.',
  ),
  card(
    31,
    'What instrument collects structured written responses from many participants?',
    'Questionnaire',
    'Reference list',
    'Concept map',
    'A questionnaire gives respondents a common set of prompts.',
  ),
  card(
    31,
    'Which method gives each population member an equal chance in a random draw?',
    'Simple random sampling',
    'Convenience sampling',
    'Purposive sampling',
    'Selection is by chance from the full sampling frame.',
  ),
  card(
    32,
    'Where should a thesis compare findings from earlier research?',
    'Review of related literature',
    'Acknowledgments',
    'Title page',
    'Grouping related findings shows what is known and where gaps remain.',
  ),
  card(
    33,
    'Which chapter describes how participants, instruments and procedures were chosen?',
    'Methodology',
    'Introduction',
    'References',
    'The methods explain how the research questions were investigated.',
  ),

  card(
    35,
    'Anong batas ang kilala bilang Batas Rizal?',
    'RA 1425',
    'RA 9163',
    'RA 10173',
    'Itinatakda ng RA 1425 ang pag-aaral ng buhay at mga akda ni Rizal.',
  ),
  card(
    36,
    'Sino ang unang guro ni José Rizal sa tahanan?',
    'Teodora Alonso',
    'Paciano Rizal',
    'Justiniano Aquino Cruz',
    'Ang kanyang ina ang unang nagturo sa kanya bago ang pormal na pag-aaral.',
  ),
  card(
    37,
    'Saan nagtapos si Rizal ng sekundaryang edukasyon?',
    'Ateneo Municipal',
    'Unibersidad ng Santo Tomas',
    'Universidad Central de Madrid',
    'Sa Ateneo Municipal siya nag-aral bago tumuloy sa UST.',
  ),
  card(
    37,
    'Ano ang unang kursong kinuha ni Rizal sa UST?',
    'Pilosopiya at Sulat',
    'Medisina',
    'Abogasya',
    'Nauna ang Pilosopiya at Sulat bago siya nag-aral ng Medisina.',
  ),
  card(
    39,
    'Anong artikulo tungkol sa pag-ibig sa bayan ang isinulat ni Rizal sa Barcelona?',
    'Amor Patrio',
    'Mi Último Adiós',
    'El Filibusterismo',
    'Ang paksa ng Amor Patrio ay pagmamahal sa sariling bayan.',
  ),
  card(
    40,
    'Sino ang tumulong sa gastusin sa pagpapalimbag ng Noli Me Tangere?',
    'Máximo Viola',
    'Marcelo H. del Pilar',
    'Antonio Luna',
    'Tumulong si Viola upang maipalimbag ang nobela sa Berlin.',
  ),
  card(
    40,
    'Saang lungsod unang nalimbag ang Noli Me Tangere?',
    'Berlin',
    'Madrid',
    'Hong Kong',
    'Sa Berlin, Alemanya nalimbag ang unang edisyon noong 1887.',
  ),
  card(
    41,
    'Ano ang palayaw ni Seiko Usui sa aralin tungkol sa Japan?',
    'O-Sei-San',
    'Leonor',
    'Josephine',
    'Nakilala ni Rizal si O-Sei-San sa kanyang pagbisita sa Japan noong 1888.',
  ),

  card(
    43,
    'Which security objective limits who can read student records?',
    'Confidentiality',
    'Availability',
    'Integrity',
    'Confidentiality protects information from unauthorized disclosure.',
  ),
  card(
    43,
    'Which objective is affected when a grade is changed without permission?',
    'Integrity',
    'Availability',
    'Confidentiality',
    'Integrity protects accuracy and guards against unauthorized changes.',
  ),
  card(
    43,
    'Which objective is affected when authorized users cannot reach a service?',
    'Availability',
    'Confidentiality',
    'Integrity',
    'Availability means people can use resources when they need them.',
  ),
  card(
    44,
    'What is a deceptive email that asks a student to reveal a password an example of?',
    'Phishing',
    'Encryption',
    'Redundancy',
    'Phishing uses a misleading request to obtain sensitive information.',
  ),
  card(
    46,
    'Which risk response shares financial exposure with an insurance provider?',
    'Transference',
    'Acceptance',
    'Avoidance',
    'Transference shifts some consequences to another party.',
  ),
  card(
    47,
    'What sets an organization’s broad expectations for protecting information?',
    'Security policy',
    'Event log',
    'Asset inventory',
    'A policy states rules and responsibilities. Procedures explain how to carry them out.',
  ),
  card(
    50,
    'Which system brings security logs together for correlation and analysis?',
    'SIEM',
    'VPN',
    'DNS',
    'Security information and event management combines events from multiple sources.',
  ),
  card(
    51,
    'Which process uses a key to convert plaintext into ciphertext?',
    'Encryption',
    'Encoding',
    'Compression',
    'Encryption protects confidentiality. Encoding changes representation for compatibility.',
  ),

  card(
    55,
    'What is the entire group a study aims to describe?',
    'Population',
    'Sample',
    'Statistic',
    'A sample is the subset observed to learn about the population.',
  ),
  card(
    56,
    'After a random start, a researcher selects every tenth student. Which method is this?',
    'Systematic sampling',
    'Cluster sampling',
    'Convenience sampling',
    'Systematic sampling uses a fixed interval after a random start.',
  ),
  card(
    56,
    'A researcher draws a random sample from every year level. Which method is this?',
    'Stratified sampling',
    'Cluster sampling',
    'Snowball sampling',
    'Each year level is a stratum represented in the sample.',
  ),
  card(
    58,
    'Which coefficient measures linear association between two quantitative variables?',
    'Pearson r',
    'Paired t',
    'F statistic',
    'The sign of r indicates direction and its magnitude describes the strength of linear association.',
  ),
  card(
    58,
    'Which coefficient uses ranks to measure a monotonic relationship?',
    'Spearman rho',
    'Pearson r',
    'Sample variance',
    'Spearman compares ranks and can be used with ordinal observations.',
  ),
  card(
    59,
    'Which test compares mean scores before and after training for the same students?',
    'Paired t-test',
    'Independent t-test',
    'Chi-square test',
    'Each student supplies a pair, so the analysis uses within-student differences.',
  ),
  card(
    60,
    'The same students take three tests over time. Which ANOVA accounts for the repeated observations?',
    'Repeated measures ANOVA',
    'One-way independent ANOVA',
    'Two-sample t-test',
    'The three scores from a student are related observations.',
  ),
  card(
    60,
    'Which analysis can examine both teaching method and year level, including their interaction?',
    'Two-way ANOVA',
    'Paired t-test',
    'Simple correlation',
    'A two-factor model can test whether the effect of one factor varies with the other.',
  ),
];

export type ReviewCard = (typeof practice)[number] & { pages?: string };

export function shuffled<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Bundled lectures and alternate editions share the primary lesson's activities.
const supplements: Record<number, number[]> = {
  22: [18, 19, 20, 21],
  12: [14, 15, 16, 17],
  38: [39, 40, 41],
  52: [51],
  54: [53],
};

export const lessons = lessonData.map(({ id, number, title, topics }) => {
  const source = lectures.find((l) => l.id === id)!;
  const files = lectures.filter((l) => l.id === id || supplements[l.id]?.includes(id));
  const checks: ReviewCard[] = topics.map(([page, answer, question, why], i) => {
    const end = (topics.find(([start]) => start > page)?.[0] ?? source.pages + 1) - 1;
    const other = (offset: number) => topics[(i + offset) % topics.length][1];
    return {
      ...card(id, question, answer, other(1), other(2), why),
      pages: page === end ? String(page) : page + '–' + end,
    };
  });
  return {
    id,
    number,
    title,
    source,
    files,
    checks,
    cards: [...checks, ...practice.filter((c) => c.lecture.id === id)],
  };
});
export type Lesson = (typeof lessons)[number];
export const cards = lessons.flatMap((l) => l.cards);

export const lessonsBySubject: Record<Subject, Lesson[]> = subjects.reduce(
  (acc, [code]) => {
    acc[code] = lessons.filter((l) => l.source.code === code);
    return acc;
  },
  {} as Record<Subject, Lesson[]>,
);

export const cardsBySubject: Record<Subject, ReviewCard[]> = subjects.reduce(
  (acc, [code]) => {
    acc[code] = lessonsBySubject[code].flatMap((l) => l.cards);
    return acc;
  },
  {} as Record<Subject, ReviewCard[]>,
);

export const activities = [
  ['guide', 'book-outline'],
  ['cards', 'albums-outline'],
  ['quiz', 'checkmark-circle-outline'],
  ['recall', 'create-outline'],
  ['match', 'grid-outline'],
  ['truth', 'swap-horizontal-outline'],
] as const;
export type Activity = (typeof activities)[number][0];

export const accepted: Readonly<Record<string, readonly string[]>> = {
  'Breadth-first search':['BFS'],
  'DAG':['directed acyclic graph'],
  'AST':['abstract syntax tree'],
  'IR':['intermediate representation'],
  'FIFO':['first in first out'],
  'LIFO':['last in first out'],
  'Binary search':['binary chop'],
  'Linear search':['sequential search'],
  'Queue':['FIFO queue'],
  'Union-find':['disjoint set','disjoint set union','DSU'],
  'VPN':['virtual private network'],
  'IDS':['intrusion detection system'],
  'IPS':['intrusion prevention system'],
  'TLS':['transport layer security'],
  'PKI':['public key infrastructure'],
  'SLE':['single loss expectancy'],
  'ALE':['annualized loss expectancy'],
  'ARO':['annualized rate of occurrence'],
  'UPS':['uninterruptible power supply'],
  'Cronbach’s alpha':['Cronbach alpha'],
  'Et al.':['et alii','et alia'],
  'Depth-first search': ['DFS'],
  'Context-free grammar': ['CFG'],
  'Three-address code': ['TAC'],
  'Minimum spanning tree': ['MST'],
  'Mobile device management': ['MDM'],
  'Role-playing game': ['RPG'],
  'First-person shooter': ['FPS'],
  'Real-time strategy': ['RTS'],
  'Big Omega': ['Ω', 'Big Ω'],
  'Big Theta': ['Θ', 'Big Θ'],
  'Big O': ['O'],
  'V − 1': ['V-1', 'V minus 1'],
  Dijkstra: ["Dijkstra's algorithm", 'Dijkstra algorithm'],
  Prim: ["Prim's algorithm", 'Prim algorithm'],
  'Teodora Alonso': ['Teodora Alonzo'],
  'Consuelo Ortiga': ['Consuelo Ortiga y Perez'],
  'Kendall’s tau-b': ['Kendall tau b'],
  'Somers’ D': ['Somers delta'],
  'Chi-square': ['Chi-square test', 'Chi-square test of association'],
  'Mann-Whitney U': ['Mann-Whitney U test'],
  'Kruskal-Wallis': ['Kruskal-Wallis test'],
  'Greenhouse-Geisser': ['Greenhouse-Geisser correction'],
  'ISO 27001': ['ISO/IEC 27001'],
  'ISO 27002': ['ISO/IEC 27002'],
  Epsilon: ['ε'],
};
export function matches(input: string, answer: string) {
  const normalize = (v: string) =>
    v
      .normalize('NFD')
      .toLowerCase()
      .replace(/[\u0300-\u036f’'.,\s]/g, '')
      .replace(/−/g, '-')
      .replace(/-(?![0-9])/g, '');
  const value = normalize(input);
  return !!value && [answer, ...(accepted[answer] ?? [])].some((a) => normalize(a) === value);
}

export function matchGroups(items: ReviewCard[]) {
  // Keep terms within the same lesson to avoid duplicate answers across subjects.
  const groups: ReviewCard[][] = [];
  for (const id of new Set(items.map((c) => c.lecture.id))) {
    const pool = shuffled(items.filter((c) => c.lecture.id === id));
    while (pool.length) groups.push(pool.splice(0, pool.length === 4 ? 2 : 3));
  }
  return groups;
}
