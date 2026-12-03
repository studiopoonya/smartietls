// Splits story text into tappable words, and matches words the same way the server does
// (App\Services\FoundationStories::normalize), so a tapped word is always found.

/** Lowercase, straight apostrophes, no surrounding punctuation, no possessive "'s". */
export function normalizeWord(word) {
  return word
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '')
    .replace(/'s?$/u, '');
}

/**
 * A paragraph as tokens: { text, start, word } where word is the tappable part (letters, inner
 * apostrophes and hyphens) and text is the whole token including punctuation and spaces.
 */
export function tokenize(paragraph) {
  const tokens = [];
  const re = /\S+|\s+/g;
  let match;
  while ((match = re.exec(paragraph))) {
    const text = match[0];
    if (/^\s+$/.test(text)) { tokens.push({ text, start: match.index, space: true }); continue; }
    const parts = text.match(/^([^\p{L}]*)(.*?)([^\p{L}]*)$/u);
    tokens.push({ text, start: match.index, lead: parts[1], word: parts[2], trail: parts[3] });
  }
  return tokens;
}

/** Sentence ranges in a paragraph, split like the server does: after . ! or ? (and a closing quote). */
export function sentences(paragraph) {
  const ranges = [];
  const re = /[^.!?]*[.!?]+["”]?|[^.!?]+$/g;
  let match;
  while ((match = re.exec(paragraph))) {
    if (!match[0].trim()) continue;
    const lead = match[0].length - match[0].trimStart().length;
    ranges.push({ start: match.index + lead, end: match.index + match[0].trimEnd().length, text: match[0].trim() });
  }
  return ranges;
}
