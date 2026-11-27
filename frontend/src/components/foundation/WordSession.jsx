import { useMemo, useRef, useState } from 'react';
import { ArrowRight, CheckCircle, Eye, PartyPopper, Volume2, X, XCircle } from 'lucide-react';
import { playCorrect, playWrong } from '../../lib/sfx';
import { useAnswerWord } from '../../hooks/useFoundation';
import { hasSpeechSynthesis, speak } from '../../lib/speech';
import { normalizeWord } from '../../lib/dictation';

// British and American spellings both count, as in dictation.
const VARIANTS = { neighbour: 'neighbor', organised: 'organized' };
const sameAnswer = (typed, expected) => {
  const a = typed.trim().split(/\s+/).map(normalizeWord).join(' ');
  const b = expected.trim().split(/\s+/).map(normalizeWord).join(' ');
  return a === b || VARIANTS[b] === a || VARIANTS[a] === b;
};

/** The example sentence with the word cut out, and the exact text that was removed. */
function blankOut(example, word) {
  const match = example.match(new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'));
  if (!match) return { before: example, answer: word, after: '' };
  return { before: example.slice(0, match.index), answer: match[0], after: example.slice(match.index + match[0].length) };
}

const say = (text, rate = 0.9) => { if (hasSpeechSynthesis) speak(text, { rate }); };

function ListenButton({ text, label = 'Listen', rate }) {
  if (!hasSpeechSynthesis) return null;
  return (
    <button type="button" data-compact onClick={() => say(text, rate)} aria-label={`${label}: ${text}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 11px', borderRadius: 99, border: '1px solid var(--border)', background: 'var(--bg-card)', color: 'var(--accent-primary)', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
      <Volume2 size={13} /> {label}
    </button>
  );
}

function LearnCard({ word, position, total, onNext }) {
  const { before, answer, after } = blankOut(word.example, word.word);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)', letterSpacing: '0.05em', marginBottom: 12 }}>NEW WORD {position} OF {total}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 4 }}>
        <span style={{ fontSize: 32, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{word.word}</span>
        <ListenButton text={word.word} label="Say it" rate={0.8} />
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic', marginBottom: 12 }}>{word.pos}</div>
      <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--accent-secondary)', marginBottom: 14 }}>🇮🇩 {word.meaning}</div>
      <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-elevated)', fontSize: 15, lineHeight: 1.6, color: 'var(--text-primary)', marginBottom: 8 }}>
        {before}<mark style={{ background: 'var(--highlight-bg)', color: 'inherit', borderRadius: 4, padding: '0 3px', fontWeight: 700 }}>{answer}</mark>{after}
      </div>
      <div style={{ marginBottom: 18 }}><ListenButton text={word.example} label="Listen to the sentence" /></div>
      <button type="button" className="btn-primary" onClick={onNext} style={{ padding: '12px 22px', fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
        {position < total ? 'Next word' : 'Start the quiz'} <ArrowRight size={16} />
      </button>
    </div>
  );
}

/**
 * Type the missing word. A wrong answer does not give the word away: the learner tries again with
 * one more letter shown, or chooses to see it. Only the first try counts for spaced repetition.
 */
function GapQuiz({ word, position, total, onAnswered, onNext }) {
  const { before, answer, after } = useMemo(() => blankOut(word.example, word.word), [word]);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState(null);
  const [misses, setMisses] = useState(0);
  const [wrongNow, setWrongNow] = useState(false);
  const inputRef = useRef(null);

  const check = () => {
    // The same wrong answer again does not count as another try; the learner has to change it first.
    if (!typed.trim() || result || wrongNow) return;
    const correct = sameAnswer(typed, answer);
    if (misses === 0) onAnswered(correct);
    if (correct) {
      playCorrect();
      const exact = typed.trim().toLowerCase() === answer.toLowerCase();
      setResult({ correct: true, firstTry: misses === 0, otherSpelling: !exact && normalizeWord(typed.trim()) !== normalizeWord(answer) });
    } else {
      playWrong();
      setMisses(m => m + 1);
      setWrongNow(true);
      inputRef.current?.select();
    }
  };

  const showAnswer = () => {
    if (result) return;
    if (misses === 0) onAnswered(false);
    setResult({ correct: false });
  };

  // One more letter of the word for each wrong try, never the whole word.
  const shown = Math.min(1 + misses, Math.max(1, answer.length - 1));
  const hint = answer.split('').map((ch, i) => (i < shown || ch === ' ' ? ch : '_')).join(' ');

  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)', letterSpacing: '0.05em', marginBottom: 12 }}>QUIZ {position} OF {total}</div>
      <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 6 }}>Type the missing word. It means:</div>
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent-secondary)', marginBottom: 14 }}>🇮🇩 {word.meaning}</div>
      <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-elevated)', fontSize: 16, lineHeight: 1.7, color: 'var(--text-primary)', marginBottom: 6 }}>
        {before}
        <span style={{ display: 'inline-block', minWidth: 70, borderBottom: '2px solid var(--accent-primary)', textAlign: 'center', fontWeight: 700, color: result ? (result.correct ? 'var(--accent-success)' : 'var(--accent-warning)') : 'var(--text-muted)' }}>
          {result ? answer : hint}
        </span>
        {after}
      </div>
      <div style={{ marginBottom: 12 }}><ListenButton text={word.example} label="Listen for a clue" /></div>
      <input
        ref={inputRef}
        className="input-dark"
        aria-label="Missing word"
        value={typed}
        readOnly={!!result}
        autoFocus
        onChange={e => { setTyped(e.target.value); setWrongNow(false); }}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (result) onNext(); else check(); } }}
        placeholder="Type the word"
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="off"
        autoComplete="off"
        style={{ fontSize: 17, marginBottom: 12 }}
      />
      {!result ? (
        <div>
          {wrongNow && (
            <div role="status" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, fontWeight: 700, color: 'var(--accent-danger)', marginBottom: 12 }}>
              <XCircle size={17} /> Not quite. Look at the hint and try again.
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" className="btn-primary" disabled={!typed.trim() || wrongNow} onClick={check} style={{ padding: '12px 22px', fontSize: 15 }}>{misses ? 'Check again' : 'Check'}</button>
            {misses > 0 && (
              <button type="button" data-compact onClick={showAnswer} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600, color: 'var(--text-secondary)', textDecoration: 'underline' }}>Show the answer</button>
            )}
          </div>
        </div>
      ) : (
        <div>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 15, fontWeight: 700, marginBottom: 12, lineHeight: 1.5, color: result.correct ? 'var(--accent-success)' : 'var(--accent-warning)' }}>
            {result.correct ? <CheckCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} /> : <Eye size={18} style={{ flexShrink: 0, marginTop: 2 }} />}
            <span>
              {result.correct
                ? (result.firstTry ? 'Correct!' : 'Correct! You got it on another try, so it comes back tomorrow for one more practice.')
                : <>The word is <b style={{ fontFamily: 'var(--font-display)' }}>{answer}</b>. It comes back tomorrow.</>}
              {result.otherSpelling && <span style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)' }}>You used the American spelling. In British English it is “{answer}”. Both are accepted in IELTS.</span>}
            </span>
          </div>
          <button type="button" className="btn-primary" onClick={onNext} style={{ padding: '12px 22px', fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            {position < total ? 'Next' : 'Finish'} <ArrowRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * One practice session: learning cards for new words, then a typing quiz on every word.
 * Each first answer is saved, which schedules the word's next review.
 */
export default function WordSession({ session, title, onClose, onFinish, doneLabel = 'Done' }) {
  const answer = useAnswerWord();
  const learn = session.new;
  const quiz = useMemo(() => [...session.new, ...session.review], [session]);
  const [step, setStep] = useState(learn.length ? 'learn' : 'quiz');
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState({});

  const record = (word, correct) => {
    setResults(r => ({ ...r, [word.key]: correct }));
    answer.mutate({ key: word.key, correct });
  };

  const nextLearn = () => { if (index + 1 < learn.length) setIndex(index + 1); else { setStep('quiz'); setIndex(0); } };
  const nextQuiz = () => { if (index + 1 < quiz.length) setIndex(index + 1); else { setStep('done'); onFinish?.(); } };

  const right = Object.values(results).filter(Boolean).length;
  const missed = quiz.filter(w => results[w.key] === false);

  return (
    <section style={{ padding: '20px 18px', borderRadius: 20, background: 'var(--bg-card)', border: '1px solid var(--glass-edge)', boxShadow: 'var(--card-shadow)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 16 }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)', fontFamily: 'var(--font-display)' }}>{title}</span>
        <button type="button" aria-label="Close session" onClick={onClose} style={{ width: 34, height: 34, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-secondary)' }}><X size={16} /></button>
      </div>

      {quiz.length === 0 && (
        <div style={{ fontSize: 15, color: 'var(--text-secondary)' }}>Nothing to practise here right now. You have learned every word in this pack, and no reviews are due.</div>
      )}

      {step === 'learn' && learn[index] && <LearnCard key={learn[index].key} word={learn[index]} position={index + 1} total={learn.length} onNext={nextLearn} />}
      {step === 'quiz' && quiz[index] && <GapQuiz key={quiz[index].key} word={quiz[index]} position={index + 1} total={quiz.length} onAnswered={correct => record(quiz[index], correct)} onNext={nextQuiz} />}

      {step === 'done' && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <PartyPopper size={26} style={{ color: 'var(--accent-success)' }} />
            <div>
              <div style={{ fontFamily: 'var(--font-score)', fontSize: 26, fontWeight: 700, color: 'var(--text-primary)' }}>{right}/{quiz.length}</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>words right. Correct words come back later and later, until you know them for good.</div>
            </div>
          </div>
          {missed.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 6 }}>BACK TOMORROW</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {missed.map(w => <span key={w.key} style={{ fontSize: 13, padding: '4px 10px', borderRadius: 99, background: 'var(--bg-elevated)' }}><b>{w.word}</b> · {w.meaning}</span>)}
              </div>
            </div>
          )}
          <button type="button" className="btn-primary" onClick={onClose} style={{ padding: '12px 22px', fontSize: 15 }}>{doneLabel}</button>
        </div>
      )}
    </section>
  );
}
