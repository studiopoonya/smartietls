import { BookMarked, Headphones, Mic, SpellCheck } from 'lucide-react';
import { GRAMMAR_TOPICS } from './grammarTopics';

// The 30-day English Foundations programme: what each daily step is, and what it covers on a given day.

/** The day's grammar rule: one per day, so each rule comes round three times in 30 days. */
export const grammarTopicFor = (day) => GRAMMAR_TOPICS[(day - 1) % GRAMMAR_TOPICS.length];
/** Dictation gets harder every ten days. */
export const dictationLevelFor = (day) => (day <= 10 ? 'beginner' : day <= 20 ? 'intermediate' : 'advanced');

export const STEP_INFO = {
  words: { title: 'Words', icon: BookMarked, minutes: 5, describe: (s) => `Review due words and learn 4 new ones from ${s.pack.title}.` },
  listen: { title: 'Listen & write', icon: Headphones, minutes: 3, describe: () => 'Hear 3 sentences and type them. Every slip is marked.' },
  speak: { title: 'Say it', icon: Mic, minutes: 3, describe: (s) => `Say 3 sentences about ${s.pack.title.toLowerCase()} out loud.` },
  grammar: { title: 'Grammar', icon: SpellCheck, minutes: 4, describe: (s) => `One rule: ${grammarTopicFor(s.day).title}.` },
};
