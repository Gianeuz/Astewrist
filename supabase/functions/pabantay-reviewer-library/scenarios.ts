// Each category has two examples. Keep IDs aligned with lessonData, including alternate numbering.
type Bin = [label: string, first: string, second: string];
type Case = [left: Bin, right: Bin, principle: string];

export const scenarios: Record<number, Case> = {
  // Algorithms
  4: [
    [
      'Linear search',
      'Stop when the first matching ID appears.',
      'Check every entry before reporting “missing”.',
    ],
    [
      'Selection sort',
      'Swap the smallest remaining item into place.',
      'Grow a sorted prefix one minimum at a time.',
    ],
    'Search locates a target. Selection sort puts items in order.',
  ],
  5: [
    ['Linear', 'Visit n students once each.', 'Read a list twice from start to finish.'],
    ['Exponential', 'List every subset of n students.', 'Generate every n-bit string.'],
    'Two passes cost 2n. Two independent choices at each of n positions give 2ⁿ outcomes.',
  ],
  7: [
    ['Directed', 'A follows B without B following A.', 'A road allows traffic only from X to Y.'],
    [
      'Undirected',
      'A handshake links two people equally.',
      'A single edge represents a two-way trail.',
    ],
    'A directed edge encodes an ordered pair. An undirected edge works both ways.',
  ],
  8: [
    [
      'Enqueue',
      'Put the starting vertex into the empty queue.',
      'Add a newly discovered neighbor at the back.',
    ],
    [
      'Dequeue',
      'Take the oldest waiting vertex out for processing.',
      'Remove the front item before scanning its neighbors.',
    ],
    'BFS adds at the back and removes from the front, so vertices at the same depth are processed together.',
  ],
  9: [
    [
      'Go deeper',
      'The current vertex has one unvisited child. Follow it.',
      'Push a newly discovered neighbor onto the DFS path.',
    ],
    [
      'Backtrack',
      'All neighbors are visited. Return to the parent.',
      'Pop a finished leaf from the path.',
    ],
    'DFS follows one branch until it runs out of unvisited neighbors, then retraces the path.',
  ],
  10: [
    [
      'Take A',
      'Which has higher value per kg? A gives 12 for 2 kg. B gives 15 for 5 kg.',
      'Which has higher value per kg? A gives 10 for 5 kg. B gives 9 for 9 kg.',
    ],
    [
      'Take B',
      'Which has higher value per kg? A gives 20 for 10 kg. B gives 12 for 3 kg.',
      'Which has higher value per kg? A gives 8 for 4 kg. B gives 8 for 2 kg.',
    ],
    'For fractional knapsack, take the higher value per kilogram first. Divide value by weight.',
  ],
  11: [
    [
      'Prim',
      'Start with one vertex and expand its tree.',
      'Pick the cheapest edge from the tree to an outside vertex.',
    ],
    [
      'Kruskal',
      'Sort all edges by weight before merging components.',
      'Use union-find to skip edges inside the same component.',
    ],
    'Prim grows one tree. Kruskal merges separate trees using the cheapest eligible edges.',
  ],
  6: [
    [
      'Update distance',
      'Current 9. New path costs 4 + 3.',
      'Current ∞. A route of cost 12 appears.',
    ],
    ['Keep distance', 'Current 5. New path costs 2 + 6.', 'Current 6. New path costs 4 + 2.'],
    'Relax an edge only if the new path has a smaller cost. An equal cost leaves the distance unchanged.',
  ],
  // Compilers
  18: [
    [
      'Compiler',
      'Translate C source into assembly.',
      'Optimize a source program before generating object code.',
    ],
    [
      'Linker',
      'Combine two object files into an executable.',
      'Resolve an external reference to a library function.',
    ],
    'Compilation translates source. Linking joins compiled pieces and resolves references.',
  ],
  19: [
    ['Identifier', 'count2', '_total'],
    ['Integer literal', '42', '1000'],
    'In C, a name can start with a letter or underscore. A plain sequence of decimal digits can represent an integer.',
  ],
  20: [
    ['Top-down', 'Start at the grammar root.', 'Expand a nonterminal to predict incoming tokens.'],
    [
      'Bottom-up',
      'Reduce matched tokens to a nonterminal.',
      'Work from leaves toward the start symbol.',
    ],
    'Top-down parsing predicts expansions. Bottom-up parsing recognizes and reduces them.',
  ],
  13: [
    ['Terminal', 'In S → aB, classify a.', 'In B → b, classify b.'],
    ['Nonterminal', 'In S → aB, classify S.', 'In B → b, classify B.'],
    'For this grammar S → aB and B → b, S and B can be expanded. The output symbols a and b remain.',
  ],
  21: [
    [
      'Type checking',
      'Verify that both operands support subtraction.',
      'Check a return value against a declared type.',
    ],
    [
      'Type inference',
      'Deduce a variable type from its initializer.',
      'Derive the missing return type from the function body.',
    ],
    'Checking verifies a constraint. Inference fills in a type that was omitted.',
  ],
  14: [
    [
      'Scope',
      'Where is a local variable visible?',
      'Does the loop variable remain accessible outside the loop?',
    ],
    [
      'Arity',
      'How many arguments does sum(x,y) take?',
      'A two-parameter function receives three arguments.',
    ],
    'Scope concerns visibility. Arity counts the arguments of a function.',
  ],
  15: [
    [
      'Stack',
      'Save the return address for this call in its frame.',
      'Pop the current activation record on return.',
    ],
    [
      'Heap',
      'Allocate a shared object with a lifetime beyond this call.',
      'Garbage-collect an unreachable dynamic list.',
    ],
    'Call frames follow last-in, first-out order. Dynamic objects can outlive the function that created them.',
  ],
  16: [
    ['Constant folding', 'Replace 3 × 4 with 12.', 'Replace 10 − 2 with 8.'],
    [
      'Copy propagation',
      'After x = y, change print(x) to print(y).',
      'After t = a, rewrite z = t + 1 as z = a + 1.',
    ],
    'Folding evaluates constants. Propagation substitutes a known copy while the values remain unchanged.',
  ],
  17: [
    [
      'Register allocation',
      'Assign a live temporary to R2.',
      'Choose a value to spill when registers run out.',
    ],
    [
      'Instruction selection',
      'Choose the target opcode for addition.',
      'Translate a comparison into a machine branch instruction.',
    ],
    'Allocation decides where values live. Selection decides which operations the processor runs.',
  ],
  // Game development
  0: [
    ['Before 1980', 'OXO', 'Space Invaders'],
    ['1980 or later', 'Donkey Kong', 'Street Fighter II'],
    'OXO dates to 1952 and Space Invaders to 1978. Donkey Kong arrived in 1981 and Street Fighter II in 1991.',
  ],
  1: [
    [
      'Turn-based',
      'One team waits while the other moves.',
      'The board freezes until you submit a move.',
    ],
    [
      'Real-time',
      'The race continues while you choose a route.',
      'Enemies advance even if you stand still.',
    ],
    'Look at whether the game world waits for the player to take a turn.',
  ],
  2: [
    [
      'Edutainment',
      'Solve fractions to unlock a door.',
      'Learn vocabulary by trading words with villagers.',
    ],
    [
      'Exergaming',
      'Score points by stepping to a beat.',
      'Use tracked squats to power a spaceship.',
    ],
    'Edutainment builds knowledge through play. Exergaming makes physical movement part of the controls.',
  ],
  3: [
    [
      'Mentor',
      'A retired pilot teaches the hero to fly.',
      'A guide trains the hero to read a map.',
    ],
    [
      'Guardian',
      'A gatekeeper demands proof of courage.',
      'A sentinel blocks the path until a riddle is solved.',
    ],
    'A mentor prepares the hero. A guardian tests readiness at a threshold.',
  ],
  // Research
  23: [
    [
      'Adviser',
      'Guide the project through weekly consultations.',
      'Help the team refine its scope over the semester.',
    ],
    [
      'Technical critic',
      'Independently assess the technical design at a defense.',
      'Provide a technical critique as a panel reviewer.',
    ],
    'The adviser guides ongoing work. The critic evaluates its technical quality.',
  ],
  24: [
    ['Active voice', 'The team collected the data.', 'Students completed the survey.'],
    [
      'Passive voice',
      'The data were collected by the team.',
      'The survey was completed yesterday.',
    ],
    'In active voice the subject performs the action. In passive voice the subject receives it.',
  ],
  25: [
    [
      'Descriptive',
      'Report the current distribution of commute times.',
      'Summarize students’ existing study habits.',
    ],
    [
      'Experimental',
      'Randomly assign two study methods and compare scores.',
      'Vary screen brightness under controlled conditions and measure errors.',
    ],
    'An experiment manipulates a factor to study its effect. Description summarizes what is observed.',
  ],
  26: [
    [
      'Scope',
      'Include only students at one campus.',
      'Study submissions from the second semester.',
    ],
    [
      'Research gap',
      'Prior studies overlooked students with intermittent access.',
      'Existing reports leave long-term effects unexplored.',
    ],
    'Scope sets the limits of your study. A gap identifies what existing research has yet to explain.',
  ],
  27: [
    [
      'Zero hunger',
      'Reduce childhood malnutrition.',
      'Improve year-round access to nutritious meals.',
    ],
    [
      'Clean energy',
      'Expand affordable solar electricity.',
      'Replace kerosene lamps with renewable lighting.',
    ],
    'Match the intended outcome to SDG 2 for food security or SDG 7 for energy access.',
  ],
  28: [
    [
      'Table',
      'Present exact scores in labeled rows and columns.',
      'List participant counts in a grid by year level.',
    ],
    ['Figure', 'Draw a flowchart of the study.', 'Plot the trend in a line graph.'],
    'Tables organize values into cells. Charts and diagrams are figures.',
  ],
  29: [
    [
      'Gender equality',
      'Close a gender gap in technology scholarships.',
      'Remove barriers to women in leadership.',
    ],
    [
      'Responsible consumption',
      'Track food waste in the cafeteria.',
      'Extend device lifetimes through repair.',
    ],
    'SDG 5 addresses gender equality. SDG 12 addresses how goods are produced, consumed and discarded.',
  ],
  34: [
    ['Correct SI spacing', '12 kg', '25 m'],
    ['Needs a space', '8km', '40s'],
    'Separate the numerical value and the SI unit symbol with a space, as in 8 km and 40 s.',
  ],
  30: [
    [
      'Conceptual',
      'Engagement means involvement in learning.',
      'Stress is a response to perceived demands.',
    ],
    [
      'Operational',
      'Count weekly discussion posts as engagement.',
      'Measure stress with a ten-item scale.',
    ],
    'Conceptual definitions describe meaning. Operational definitions specify what you will observe or measure.',
  ],
  31: [
    ['Open-ended', 'How did you choose your major?', 'Describe your first week on campus.'],
    [
      'Closed-ended',
      'Did you attend orientation, yes or no?',
      'Select your year level from the list.',
    ],
    'Open questions invite answers in the participant’s own words. Closed questions restrict the choices.',
  ],
  32: [
    [
      'Quotation',
      'Copy a sentence exactly inside quotation marks with a citation.',
      'Reproduce an author’s exact passage as a cited block quote.',
    ],
    [
      'Paraphrase',
      'Restate a cited finding in your own words.',
      'Explain a cited claim using new phrasing and sentence structure.',
    ],
    'Both need attribution. A quotation preserves the wording, while a paraphrase preserves the idea.',
  ],
  33: [
    [
      'Requirements',
      'Specify that a student must be able to reset a password.',
      'Define a maximum response time of two seconds.',
    ],
    [
      'Testing',
      'Run the reset flow with a test account.',
      'Measure actual response times against the limit.',
    ],
    'Requirements define expected behavior. Testing checks the implementation against those expectations.',
  ],
  // Buhay at mga Akda ni Rizal
  35: [
    [
      'Claro M. Recto',
      'Pangunahing may-akda ng panukalang Batas Rizal',
      'Naghain ng panukala para sa pag-aaral ng mga akda ni Rizal',
    ],
    ['Jose P. Laurel', 'Sponsor ng panukala sa Senado', 'Nagtaguyod ng panukala bilang sponsor'],
    'Si Recto ang pangunahing may-akda ng panukala at si Laurel ang sponsor nito sa Senado.',
  ],
  36: [
    ['Buhay ni Jose', 'Pag-aaral sa Biñan', 'Pag-uwi sakay ng Talim'],
    ['Lipunan at politika', 'Kawalan ng kinatawan sa Cortes', 'Diskriminasyon batay sa pinagmulan'],
    'Ihiwalay ang personal na karanasan ni Jose sa mga kalagayang panlipunan noong ika-19 na dantaon.',
  ],
  37: [
    [
      'Ateneo',
      'Pamamahala ng mga Heswita sa sekundarya',
      'Paggamit ng apelyidong Rizal sa pagpasok sa sekundarya',
    ],
    [
      'UST',
      'Pagkuha ng Pilosopiya at Sulat sa kolehiyo',
      'Paglipat sa kursong Medisina sa Maynila',
    ],
    'Sa Ateneo nagtapos ng sekundarya si Rizal bago nag-aral sa UST.',
  ],
  39: [
    [
      'Espanya',
      'Barcelona, kung saan isinulat ang Amor Patrio',
      'Madrid, kung saan nakilala si Consuelo Ortiga',
    ],
    [
      'Ibang bansa sa Europa',
      'Paris, kung saan nagsanay sa optalmolohiya',
      'Berlin, kung saan naranasan ang matinding taglamig',
    ],
    'Nasa Espanya ang Barcelona at Madrid. Nasa Pransiya ang Paris at nasa Alemanya ang Berlin.',
  ],
  40: [
    ['Bago ang 1888', 'Pagsisimula ng Noli sa Madrid', 'Unang pagkalimbag ng Noli sa Berlin'],
    ['Noong 1888', 'Pagdating sa Hongkong noong Pebrero 8', 'Pagbisita sa Macao mula sa Hongkong'],
    'Sinimulan ang nobela noong 1884 at inilimbag noong 1887, bago ang paglalakbay sa Hongkong at Macao.',
  ],
  41: [
    ['Asya', 'Pagdating sa Yokohama', 'Pagpunta sa Tokyo'],
    ['Europa', 'Pagsasaliksik sa British Museum sa London', 'Pagdalo sa eksposisyon sa Paris'],
    'Nasa Japan ang Yokohama at Tokyo. Nasa Inglatera ang London at nasa Pransiya ang Paris.',
  ],
  // Information security
  43: [
    [
      'Confidentiality',
      'A class list is shown to strangers.',
      'An unauthorized visitor reads private messages.',
    ],
    [
      'Integrity',
      'A grade is altered without permission.',
      'A transfer amount changes in transit.',
    ],
    'Disclosure affects confidentiality. Unauthorized modification affects integrity.',
  ],
  44: [
    ['Threat', 'A storm approaching the data center', 'A thief targeting unattended devices'],
    [
      'Vulnerability',
      'An unprotected ground-floor server room',
      'A broken lock on a laptop cabinet',
    ],
    'A threat can cause harm. A vulnerability is a weakness that makes harm more likely.',
  ],
  45: [
    [
      'Within permission',
      'Review the records explicitly assigned to you.',
      'Audit the approved lab machine during the agreed window.',
    ],
    [
      'Outside permission',
      'Read an unrelated student’s private file out of curiosity.',
      'Extend an approved audit to an excluded system.',
    ],
    'Authorization has a scope. Technical access alone does not grant permission.',
  ],
  46: [
    [
      '₱2,000 per year',
      '₱1,000 per incident, twice a year',
      '₱10,000 per incident, once every five years',
    ],
    [
      '₱5,000 per year',
      '₱2,500 per incident, twice a year',
      '₱20,000 per incident, once every four years',
    ],
    'Annual loss expectancy equals the loss per incident times the expected incidents per year.',
  ],
  47: [
    [
      'Policy',
      'All staff must report lost devices.',
      'Only approved staff may access student files.',
    ],
    [
      'Procedure',
      'Open the incident form, enter the serial number, then submit.',
      'Select a role, attach approval, then submit the request.',
    ],
    'A policy sets expectations. A procedure specifies how to carry them out.',
  ],
  48: [
    [
      'Respond',
      'Isolate an affected workstation during an incident.',
      'Notify the incident team about a confirmed breach.',
    ],
    [
      'Recover',
      'Restore a clean backup after containment.',
      'Bring repaired services back online.',
    ],
    'Response contains and manages the incident. Recovery restores normal operations.',
  ],
  49: [
    ['Authentication', 'Verify a sign-in code.', 'Confirm identity with a fingerprint.'],
    [
      'Authorization',
      'Check if the signed-in user can edit grades.',
      'Grant read-only access to a course.',
    ],
    'Authentication verifies identity. Authorization determines what that identity can do.',
  ],
  50: [
    [
      'IDS',
      'Monitor and alert without blocking traffic.',
      'Passively detect a suspicious packet and notify staff.',
    ],
    [
      'IPS',
      'Detect and automatically drop a suspicious packet.',
      'Block a detected threat inline.',
    ],
    'An IDS reports suspicious activity. An IPS can actively stop traffic.',
  ],
  51: [
    [
      'Encoding',
      'Represent binary data as printable characters.',
      'Convert bytes to Base64 for transport.',
    ],
    [
      'Encryption',
      'Protect a private message with a secret key.',
      'Use AES to keep a stored file confidential.',
    ],
    'Encoding changes representation. Encryption protects confidentiality using a key.',
  ],
  53: [
    ['Digest', 'A fixed-length hash result', 'A fingerprint used to compare file contents'],
    [
      'Certificate',
      'A signed binding between an identity and a public key',
      'A document issued by a certificate authority for a website',
    ],
    'A digest summarizes data. A certificate associates a public key with an identity.',
  ],
  42: [
    ['Physical security', 'Install a controlled entry vestibule.', 'Lock the server cabinet.'],
    [
      'Endpoint hardening',
      'Remove unnecessary laptop services.',
      'Apply security patches to a workstation.',
    ],
    'Physical controls protect spaces and hardware. Hardening reduces exposure on a device.',
  ],
  // Statistics
  55: [
    ['Nominal', 'Blood group', 'Degree program'],
    ['Ordinal', 'First, second or third place', 'Low, medium or high satisfaction'],
    'Nominal categories have no inherent order. Ordinal categories can be ranked.',
  ],
  56: [
    [
      'Stratified',
      'Randomly sample students from every year level.',
      'Draw ten names at random from each department.',
    ],
    [
      'Cluster',
      'Randomly select three sections and survey everyone in them.',
      'Choose two dorms at random and interview all their residents.',
    ],
    'Stratified sampling draws from each stratum. One-stage cluster sampling takes everyone in selected groups.',
  ],
  57: [
    [
      'Validity',
      'Does the exam measure the skill it claims to assess?',
      'Do the items cover the intended learning objectives?',
    ],
    [
      'Reliability',
      'Are scores consistent across repeated measurements?',
      'Do independent raters agree on the same work?',
    ],
    'Consistency supports reliability. Validity concerns whether the evidence supports the intended interpretation.',
  ],
  58: [
    [
      'Positive correlation',
      'Higher x tends to accompany higher y.',
      'A scatterplot slopes upward from left to right.',
    ],
    [
      'Negative correlation',
      'As x increases, y tends to decrease.',
      'A scatterplot slopes downward from left to right.',
    ],
    'The sign describes the direction of association. It does not establish causation.',
  ],
  59: [
    [
      'Paired t-test',
      'Compare mean scores before and after tutoring for the same class.',
      'Compare average times for the same runners wearing two shoe types.',
    ],
    [
      'Independent t-test',
      'Compare mean scores of two unrelated classes.',
      'Compare average times for two separate groups of runners.',
    ],
    'For two means under t-test assumptions, use paired differences for linked observations and independent samples for unrelated groups.',
  ],
  60: [
    [
      'Main effect',
      'Compare methods averaged over all year levels.',
      'Compare year levels averaged over both methods.',
    ],
    [
      'Interaction',
      'A method helps first years but hurts seniors.',
      'The difference between methods changes by year level.',
    ],
    'A main effect averages over the other factor. An interaction means one factor’s effect depends on the other.',
  ],
};
