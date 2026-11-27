// Compares what a learner typed with the sentence they heard, word by word.

// British and American spellings of the same word both count as correct.
const SPELLING_VARIANTS = {
  centre: 'center', standardised: 'standardized', urbanisation: 'urbanization', behaviour: 'behavior',
  ageing: 'aging', programme: 'program', organisation: 'organization', colour: 'color', favour: 'favor',
  analyse: 'analyze', realise: 'realize', recognise: 'recognize', travelling: 'traveling', labour: 'labor',
};

/** Lower case, curly quotes straightened, and every character except letters, digits and apostrophes removed. */
export function normalizeWord(word) {
  return word
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^\p{L}\p{N}']/gu, '')
    .replace(/^'+|'+$/g, '');
}

function sameWord(a, b) {
  return a === b || SPELLING_VARIANTS[a] === b || SPELLING_VARIANTS[b] === a;
}

export function levenshtein(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}

// Words that sound the same but are spelled differently: the classic dictation trap.
const HOMOPHONES = [
  ['their', 'there', "they're"], ['its', "it's"], ['your', "you're"], ['to', 'too', 'two'], ['whose', "who's"],
  ['weather', 'whether'], ['which', 'witch'], ['affect', 'effect'], ['accept', 'except'], ['than', 'then'],
  ['hear', 'here'], ['know', 'no'], ['right', 'write'], ['piece', 'peace'], ['principal', 'principle'],
];

function isHomophone(expected, got) {
  const a = normalizeWord(expected);
  const b = normalizeWord(got);
  return a !== b && HOMOPHONES.some(group => group.includes(a) && group.includes(b));
}

/** A typed word close enough to the expected one to be a spelling slip rather than a different word. */
function isSpellingSlip(expected, got) {
  const a = normalizeWord(expected);
  const b = normalizeWord(got);
  if (!a || !b) return false;
  return levenshtein(a, b) <= Math.max(1, Math.floor(a.length / 4));
}

/**
 * Aligns the two sentences with a longest-common-subsequence match, then pairs each run of
 * missing words with the extra words typed in the same place, so "goverment" shows as a
 * misspelling of "government" rather than one word missing and another added.
 *
 * Returns ops in sentence order:
 *   { type: 'ok', word }                       typed correctly
 *   { type: 'wrong', expected, got, spelling, homophone }
 *                                             a different, misspelled or same-sounding word in its place
 *   { type: 'missing', expected }              not typed at all
 *   { type: 'extra', got }                     typed but not in the sentence
 */
export function compareSentence(target, typed) {
  const expected = target.split(/\s+/).filter(Boolean);
  const given = typed.trim().split(/\s+/).filter(word => normalizeWord(word) !== '');
  const a = expected.map(normalizeWord);
  const b = given.map(normalizeWord);

  // lcs[i][j] is the length of the longest common subsequence of a[i..] and b[j..].
  const lcs = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      lcs[i][j] = sameWord(a[i], b[j]) ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);
    }
  }

  const ops = [];
  let missing = [];
  let extra = [];
  const flush = () => {
    const pairs = Math.min(missing.length, extra.length);
    for (let k = 0; k < pairs; k += 1) {
      const homophone = isHomophone(missing[k], extra[k]);
      ops.push({ type: 'wrong', expected: missing[k], got: extra[k], homophone, spelling: !homophone && isSpellingSlip(missing[k], extra[k]) });
    }
    missing.slice(pairs).forEach(word => ops.push({ type: 'missing', expected: word }));
    extra.slice(pairs).forEach(word => ops.push({ type: 'extra', got: word }));
    missing = [];
    extra = [];
  };

  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && sameWord(a[i], b[j])) {
      flush();
      ops.push({ type: 'ok', word: expected[i] });
      i += 1;
      j += 1;
    } else if (j >= b.length || (i < a.length && lcs[i + 1][j] >= lcs[i][j + 1])) {
      missing.push(expected[i]);
      i += 1;
    } else {
      extra.push(given[j]);
      j += 1;
    }
  }
  flush();

  const correct = ops.filter(op => op.type === 'ok').length;
  // Extra words lower the score too, so typing every word you can think of never pays off.
  const extras = ops.filter(op => op.type === 'extra').length;
  const accuracy = expected.length ? Math.max(0, Math.round(((correct - extras * 0.5) / expected.length) * 100)) : 0;

  // Gentle writing reminders; they do not change the score.
  const notes = [];
  const trimmed = typed.trim();
  if (trimmed && /^[a-z]/.test(trimmed) && /^[A-Z]/.test(target)) notes.push('Start the sentence with a capital letter.');
  if (trimmed && /[.!?]$/.test(target) && !/[.!?]$/.test(trimmed)) notes.push('End the sentence with a full stop.');

  return { ops, correct, total: expected.length, accuracy, perfect: correct === expected.length && extras === 0, notes };
}
