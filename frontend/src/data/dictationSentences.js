// Sentences for dictation practice, written in the style of IELTS Academic topics.
// They avoid numbers, so a learner is never marked wrong for writing "9" instead of "nine",
// and many include words that are commonly misspelled.
export const DICTATION_LEVELS = [
  {
    id: 'beginner',
    label: 'Beginner',
    hint: 'Short, everyday sentences',
    sentences: [
      'The library opens early every morning.',
      'My sister studies biology at university.',
      'We need to finish the report by Friday.',
      'The weather was cold, so we stayed inside.',
      'Many students live near the campus.',
      'He usually takes the bus to work.',
      'Please write your name on the form.',
      'The museum is closed on Mondays.',
      'They visited several countries last summer.',
      'Our teacher gave us a difficult question.',
      'I would like to book a table for my family.',
      'The new park has a small lake.',
    ],
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    hint: 'Longer sentences with common spelling traps',
    sentences: [
      'The government should invest more money in public transport.',
      'Many people believe that technology has improved our lives.',
      'The number of international students has increased significantly.',
      'It is necessary to reduce the amount of plastic we use.',
      'Their accommodation was close to the city centre.',
      'Children who read regularly develop a wider vocabulary.',
      'The environment is affected by both industry and agriculture.',
      'Although the course was expensive, it was worth the money.',
      'Researchers measured the temperature every hour for a week.',
      'Online learning gives students more flexibility than traditional classes.',
      'The committee will announce its decision next Tuesday.',
      'Unemployment fell steadily over the last decade.',
    ],
  },
  {
    id: 'advanced',
    label: 'Advanced',
    hint: 'Academic vocabulary and complex sentences',
    sentences: [
      'Consequently, the authorities introduced stricter regulations on emissions.',
      'The proportion of households owning a car rose considerably over the period.',
      'Critics argue that standardised testing does not reflect genuine ability.',
      "Nevertheless, the experiment's results were consistent with previous findings.",
      'Rapid urbanisation has placed enormous pressure on existing infrastructure.',
      'Governments must strike a balance between economic growth and sustainability.',
      'The questionnaire was distributed to several hundred participants.',
      'Persuading consumers to change their behaviour is notoriously difficult.',
      'Access to clean water remains a fundamental challenge in many regions.',
      'These figures suggest a significant correlation between income and life expectancy.',
      'The phenomenon has been thoroughly documented by independent researchers.',
      'Accommodating the needs of an ageing population requires careful planning.',
    ],
  },
];

export const SENTENCES_PER_SET = 5;
