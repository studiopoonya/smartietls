import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle, Headphones, Play, RotateCcw, Snail, Trophy, Volume2 } from 'lucide-react';
import { DICTATION_LEVELS, SENTENCES_PER_SET } from '../../data/dictationSentences';
import { compareSentence } from '../../lib/dictation';
import { playCorrect, playWrong } from '../../lib/sfx';
import { hasSpeechSynthesis, speak, stopSpeaking, useIsSpeaking } from '../../lib/speech';

function pickSet(level, count = SENTENCES_PER_SET) {
  const pool = [...DICTATION_LEVELS.find(l => l.id === level).sentences];
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

const accuracyColor = (value) => (value >= 90 ? 'var(--accent-success)' : value >= 70 ? 'var(--accent-warning)' : 'var(--accent-danger)');

/** The learner's sentence with every difference from the original marked. */
function MarkedAnswer({ ops }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 6px', fontSize: 16, lineHeight: 1.5 }}>
      {ops.map((op, i) => {
        if (op.type === 'ok') return <span key={i} style={{ color: 'var(--text-primary)' }}>{op.word}</span>;
        if (op.type === 'missing') {
          return <span key={i} title="You missed this word" style={{ color: 'var(--accent-warning)', border: '1px dashed var(--accent-warning)', borderRadius: 6, padding: '0 5px', fontWeight: 600 }}>+ {op.expected}</span>;
        }
        if (op.type === 'extra') {
          return <span key={i} title="This word is not in the sentence" style={{ color: 'var(--text-muted)', textDecoration: 'line-through' }}>{op.got}</span>;
        }
        return (
          <span key={i} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', padding: '1px 6px', borderRadius: 8, background: 'var(--mark-error)' }}>
            <span style={{ color: 'var(--accent-danger)', textDecoration: 'line-through' }}>{op.got}</span>
            <span style={{ color: 'var(--accent-success)', fontWeight: 700 }}>{op.expected}</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{op.homophone ? 'sounds the same' : op.spelling ? 'spelling' : 'different word'}</span>
          </span>
        );
      })}
    </div>
  );
}

/**
 * Dictation: the app reads a sentence aloud, the learner types it, and every spelling slip,
 * wrong word, missing word and extra word is marked. It runs entirely in the browser.
 * Inside the daily programme it runs at a fixed level and size, and reports when it is finished.
 */
export default function DictationPractice({ fixedLevel, count = SENTENCES_PER_SET, onFinish }) {
  const [level, setLevel] = useState(fixedLevel ?? 'intermediate');
  const [set, setSet] = useState(() => pickSet(fixedLevel ?? 'intermediate', count));
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState('');
  const [plays, setPlays] = useState(0);
  const [results, setResults] = useState([]);
  const [showSummary, setShowSummary] = useState(false);
  const inputRef = useRef(null);
  const speaking = useIsSpeaking();

  const sentence = set[index];
  const result = results[index];
  // The summary waits for the learner, so the feedback on the last sentence is not skipped.
  const finished = showSummary && results.length === set.length && results.every(Boolean);

  useEffect(() => stopSpeaking, []);

  const restart = (nextLevel = level) => {
    stopSpeaking();
    setLevel(nextLevel);
    setSet(pickSet(nextLevel, count));
    setIndex(0);
    setTyped('');
    setPlays(0);
    setResults([]);
    setShowSummary(false);
  };

  const play = (rate) => {
    if (!hasSpeechSynthesis) return;
    setPlays(p => p + 1);
    speak(sentence, { rate });
    inputRef.current?.focus();
  };

  const check = () => {
    if (!typed.trim() || result) return;
    stopSpeaking();
    const comparison = compareSentence(sentence, typed);
    if (comparison.perfect) playCorrect(); else playWrong();
    setResults(r => { const next = [...r]; next[index] = { ...comparison, typed, plays }; return next; });
  };

  const next = () => {
    setIndex(i => i + 1);
    setTyped('');
    setPlays(0);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  const openSummary = () => { setShowSummary(true); onFinish?.(); };

  const summary = useMemo(() => {
    if (!finished) return null;
    const average = Math.round(results.reduce((sum, r) => sum + r.accuracy, 0) / results.length);
    const words = new Map();
    results.forEach(r => r.ops.forEach(op => {
      if (op.type === 'wrong' || op.type === 'missing') words.set(op.expected.replace(/[^\p{L}'-]/gu, ''), op.type === 'wrong' ? (op.homophone ? 'sounds the same' : op.spelling ? 'spelling' : 'different word') : 'missed');
    }));
    return { average, perfect: results.filter(r => r.perfect).length, words: [...words.entries()].filter(([w]) => w) };
  }, [finished, results]);

  if (!hasSpeechSynthesis) {
    return (
      <div style={{ padding: 18, borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--border)', fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
        Dictation needs your browser to read sentences aloud, and this browser cannot. Please open the page in Chrome, Edge or Safari.
        {onFinish && (
          <div style={{ marginTop: 12 }}>
            <button type="button" className="btn-secondary" onClick={onFinish} style={{ padding: '9px 16px', fontSize: 14 }}>Skip this step today</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 12 }}>
        Listen to a sentence, then type exactly what you hear. You will see every spelling mistake, wrong word and missing word.
      </p>

      {!fixedLevel && <div role="radiogroup" aria-label="Dictation level" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
        {DICTATION_LEVELS.map(l => (
          <button key={l.id} type="button" role="radio" aria-checked={level === l.id} onClick={() => level !== l.id && restart(l.id)} style={{ textAlign: 'left', padding: '10px 12px', borderRadius: 12, cursor: 'pointer', border: `1px solid ${level === l.id ? 'var(--accent-primary)' : 'var(--glass-edge)'}`, background: level === l.id ? 'var(--glow-purple)' : 'var(--bg-card)' }}>
            <div style={{ fontSize: 14, fontWeight: 700, fontFamily: 'var(--font-display)', color: level === l.id ? 'var(--accent-primary)' : 'var(--text-primary)' }}>{l.label}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.35 }}>{l.hint}</div>
          </button>
        ))}
      </div>}

      {summary ? (
        <section style={{ padding: '20px 18px', borderRadius: 18, background: 'var(--bg-card)', border: '1px solid var(--glass-edge)', boxShadow: 'var(--card-shadow)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
            <Trophy size={26} style={{ color: accuracyColor(summary.average) }} />
            <div>
              <div style={{ fontFamily: 'var(--font-score)', fontSize: 28, fontWeight: 700, color: accuracyColor(summary.average) }}>{summary.average}%</div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>average accuracy · {summary.perfect} of {results.length} sentences perfect</div>
            </div>
          </div>
          {summary.words.length > 0 ? (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>WORDS TO PRACTISE</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {summary.words.map(([word, why]) => (
                  <span key={word} style={{ fontSize: 13, padding: '4px 10px', borderRadius: 99, background: 'var(--bg-elevated)', color: 'var(--text-primary)' }}>
                    <b>{word}</b> <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>· {why}</span>
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <p style={{ fontSize: 14, color: 'var(--accent-success)', fontWeight: 600, marginBottom: 16 }}>Every sentence was spelled correctly. Try a harder level!</p>
          )}
          {!onFinish && (
            <button type="button" className="btn-primary" onClick={() => restart()} style={{ padding: '11px 20px', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
              <RotateCcw size={15} /> New set of sentences
            </button>
          )}
        </section>
      ) : (
        <section style={{ padding: '18px', borderRadius: 18, background: 'var(--bg-card)', border: '1px solid var(--glass-edge)', boxShadow: 'var(--card-shadow)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)', letterSpacing: '0.05em' }}>SENTENCE {index + 1} OF {set.length}</span>
            <span aria-hidden style={{ display: 'flex', gap: 4 }}>
              {set.map((_, i) => <span key={i} style={{ width: 22, height: 5, borderRadius: 99, background: results[i] ? accuracyColor(results[i].accuracy) : i === index ? 'var(--accent-primary)' : 'var(--border)' }} />)}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 14 }}>
            <button type="button" className="btn-primary" onClick={() => play(0.9)} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '11px 18px', fontSize: 14 }}>
              {speaking ? <Volume2 size={16} /> : <Play size={16} />} {plays ? 'Play again' : 'Play sentence'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => play(0.65)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 14px', fontSize: 14 }}>
              <Snail size={15} /> Slower
            </button>
            {plays > 0 && <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Played {plays}×</span>}
          </div>

          <label htmlFor="dictation-input" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
            <Headphones size={14} /> Type what you hear
          </label>
          <input
            id="dictation-input"
            ref={inputRef}
            className="input-dark"
            value={typed}
            readOnly={!!result}
            onChange={e => setTyped(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (!result) check(); else if (index + 1 < set.length) next(); else openSummary(); } }}
            placeholder={plays ? 'Type the sentence here…' : 'Press “Play sentence” first'}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            autoComplete="off"
            style={{ fontSize: 16, marginBottom: 12 }}
          />

          {!result ? (
            <button type="button" className="btn-primary" disabled={!typed.trim()} onClick={check} style={{ padding: '11px 22px', fontSize: 14 }}>Check my spelling</button>
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                {result.perfect
                  ? <><CheckCircle size={22} style={{ color: 'var(--accent-success)' }} /><span style={{ fontSize: 16, fontWeight: 700, color: 'var(--accent-success)', fontFamily: 'var(--font-display)' }}>Perfect!</span></>
                  : <span style={{ fontFamily: 'var(--font-score)', fontSize: 24, fontWeight: 700, color: accuracyColor(result.accuracy) }}>{result.accuracy}%</span>}
                {!result.perfect && <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{result.correct} of {result.total} words right</span>}
              </div>
              {!result.perfect && (
                <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-elevated)', marginBottom: 10 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 8 }}>YOUR ANSWER, MARKED</div>
                  <MarkedAnswer ops={result.ops} />
                </div>
              )}
              <div style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.6, marginBottom: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-success)' }}>CORRECT SENTENCE · </span>{sentence}
              </div>
              {result.notes.map(note => <div key={note} style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Tip: {note}</div>)}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
                {index + 1 < set.length
                  ? <button type="button" className="btn-primary" onClick={next} style={{ padding: '11px 22px', fontSize: 14 }}>Next sentence</button>
                  : <button type="button" className="btn-primary" onClick={openSummary} style={{ padding: '11px 22px', fontSize: 14 }}>See my results</button>}
                <button type="button" className="btn-secondary" onClick={() => play(0.9)} style={{ padding: '10px 16px', fontSize: 14 }}>Listen again</button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
