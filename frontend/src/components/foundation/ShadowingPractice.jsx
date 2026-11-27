import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, EyeOff, Mic, Play, RotateCcw, Snail, Square, Trophy } from 'lucide-react';
import { compareSentence } from '../../lib/dictation';
import { hasSpeechSynthesis, speak, stopSpeaking, useSpeechInput } from '../../lib/speech';

const PER_SET = 5;
const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];

/** Speech recognition writes small numbers as digits ("2 weeks"); the sentences spell them out. */
const spellNumbers = (text) => text.replace(/\b(\d{1,2})\b/g, (m, n) => NUMBER_WORDS[Number(n)] ?? m);

function pickSentences(pack, count = PER_SET) {
  const pool = pack.words.map(w => w.example);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}

const scoreColor = (value) => (value >= 90 ? 'var(--accent-success)' : value >= 70 ? 'var(--accent-warning)' : 'var(--accent-danger)');

/** The target sentence with the words the microphone caught in green and the missed ones marked. */
function HeardWords({ ops }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 17, lineHeight: 1.5 }}>
      {ops.filter(op => op.type !== 'extra').map((op, i) => {
        const heard = op.type === 'ok';
        const word = heard ? op.word : op.expected;
        return (
          <span key={i} title={heard ? 'Heard clearly' : 'Say this word more clearly'} style={{ padding: '1px 6px', borderRadius: 6, fontWeight: heard ? 500 : 700, color: heard ? 'var(--accent-success)' : 'var(--accent-warning)', background: heard ? 'transparent' : 'var(--mark-word)', borderBottom: heard ? 'none' : '2px solid var(--accent-warning)' }}>{word}</span>
        );
      })}
    </div>
  );
}

/**
 * Shadowing: hear a sentence, say it back, and see which words the microphone caught.
 * Words it missed are usually the ones to pronounce more clearly.
 */
export default function ShadowingPractice({ packs, fixedPack, count = PER_SET, onFinish }) {
  const [packSlug, setPackSlug] = useState(fixedPack ?? packs[0]?.slug);
  const pack = packs.find(p => p.slug === packSlug) ?? packs[0];
  const [sentences, setSentences] = useState(() => (pack ? pickSentences(pack, count) : []));
  const [index, setIndex] = useState(0);
  const [showText, setShowText] = useState(true);
  const [result, setResult] = useState(null);
  const [scores, setScores] = useState([]);
  const [finishing, setFinishing] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const transcript = useRef('');
  const speech = useSpeechInput(chunk => { transcript.current = `${transcript.current} ${chunk}`.trim(); });
  const sentence = sentences[index];
  // The summary waits for the learner, so the feedback on the last sentence is not skipped.
  const done = showSummary;

  useEffect(() => stopSpeaking, []);

  const choosePack = (slug) => {
    stopSpeaking();
    setPackSlug(slug);
    setSentences(pickSentences(packs.find(p => p.slug === slug), count));
    setIndex(0);
    setResult(null);
    setScores([]);
    setShowSummary(false);
  };

  const listen = (rate) => { if (hasSpeechSynthesis) speak(sentence, { rate }); };

  const record = () => {
    stopSpeaking();
    transcript.current = '';
    setResult(null);
    speech.start();
  };

  const stopAndCheck = async () => {
    setFinishing(true);
    await speech.finish();
    setFinishing(false);
    const heard = spellNumbers(transcript.current);
    const comparison = compareSentence(sentence, heard);
    // What counts is how many of the sentence's words were heard; extra words do not lower the score.
    const score = comparison.total ? Math.round((comparison.correct / comparison.total) * 100) : 0;
    setResult({ ...comparison, score, heard });
    setScores(s => { const next = [...s]; next[index] = score; return next; });
  };

  const next = () => { setIndex(i => i + 1); setResult(null); };
  const restart = () => choosePack(packSlug);
  const openSummary = () => { setShowSummary(true); onFinish?.(); };

  if (!pack) return null;

  return (
    <div>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 12 }}>
        Listen to a sentence, then say it out loud the same way. You will see which words were heard clearly, so you know what to practise.
      </p>

      {!speech.supported && (
        <div role="note" style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--mark-word)', fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6, marginBottom: 14 }}>
          This browser cannot listen to your voice, so your speaking will not be checked here. You can still listen and repeat out loud. For checking, open this page in Chrome (Android or computer) or Safari (iPhone).
        </div>
      )}

      {!fixedPack && <div className="chip-row" role="radiogroup" aria-label="Topic" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
        {packs.map(p => (
          <button key={p.slug} type="button" role="radio" data-compact aria-checked={p.slug === pack.slug} onClick={() => p.slug !== pack.slug && choosePack(p.slug)} style={{ padding: '6px 13px', borderRadius: 99, fontSize: 13, fontWeight: 700, cursor: 'pointer', border: `1px solid ${p.slug === pack.slug ? 'var(--accent-primary)' : 'var(--border)'}`, background: p.slug === pack.slug ? 'var(--accent-lime)' : 'var(--bg-card)', color: p.slug === pack.slug ? 'var(--on-accent)' : 'var(--text-secondary)' }}>{p.title}</button>
        ))}
      </div>}

      <section style={{ padding: 18, borderRadius: 20, background: 'var(--bg-card)', border: '1px solid var(--glass-edge)', boxShadow: 'var(--card-shadow)' }}>
        {done ? (
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <Trophy size={26} style={{ color: scoreColor(Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)) }} />
              <div>
                <div style={{ fontFamily: 'var(--font-score)', fontSize: 28, fontWeight: 700 }}>{Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}%</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>of words heard clearly across {scores.length} sentences</div>
              </div>
            </div>
            {!onFinish && <button type="button" className="btn-primary" onClick={restart} style={{ padding: '11px 20px', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 8 }}><RotateCcw size={15} /> Five more sentences</button>}
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)', letterSpacing: '0.05em' }}>SENTENCE {index + 1} OF {sentences.length}</span>
              <button type="button" data-compact onClick={() => setShowText(s => !s)} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
                {showText ? <><EyeOff size={13} /> Hide text</> : <><Eye size={13} /> Show text</>}
              </button>
            </div>

            <div style={{ padding: '14px 16px', borderRadius: 14, background: 'var(--bg-elevated)', fontSize: 18, lineHeight: 1.6, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 14, filter: showText || result ? 'none' : 'blur(6px)', userSelect: showText ? 'auto' : 'none', transition: 'filter 0.2s' }}>
              {sentence}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
              <button type="button" className="btn-secondary" onClick={() => listen(0.9)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 16px', fontSize: 14 }}><Play size={15} /> Listen</button>
              <button type="button" className="btn-secondary" onClick={() => listen(0.65)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 14px', fontSize: 14 }}><Snail size={15} /> Slower</button>
            </div>

            {speech.supported && (
              speech.listening || finishing ? (
                <button type="button" onClick={stopAndCheck} disabled={finishing} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '14px 22px', borderRadius: 16, border: 'none', cursor: 'pointer', fontSize: 15, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'white', background: 'var(--accent-danger)', boxShadow: '0 0 0 6px color-mix(in srgb, var(--accent-danger) 18%, transparent)' }}>
                  <Square size={15} fill="white" /> {finishing ? 'Checking…' : 'Listening… tap when you finish'}
                </button>
              ) : !result && (
                <button type="button" className="btn-primary" onClick={record} style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '14px 22px', fontSize: 15 }}>
                  <Mic size={17} /> Tap and say the sentence
                </button>
              )
            )}

            {!speech.supported && !result && (
              <button type="button" className="btn-primary" onClick={() => { setResult({ ops: [], score: null }); setScores(s => { const n = [...s]; n[index] = 100; return n; }); }} style={{ padding: '12px 20px', fontSize: 14 }}>I said it out loud</button>
            )}

            {result && (
              <div style={{ marginTop: 6 }}>
                {result.score !== null && (
                  <>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
                      <span style={{ fontFamily: 'var(--font-score)', fontSize: 26, fontWeight: 700, color: scoreColor(result.score) }}>{result.score}%</span>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{result.score >= 90 ? 'Clear and natural. Great job!' : result.score >= 70 ? 'Good! Practise the highlighted words.' : 'Try again more slowly, word by word.'}</span>
                    </div>
                    <div style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--bg-elevated)', marginBottom: 8 }}>
                      <HeardWords ops={result.ops} />
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
                      We heard: “{result.heard || '(nothing)'}”
                    </div>
                  </>
                )}
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {speech.supported && <button type="button" className="btn-secondary" onClick={record} style={{ padding: '10px 16px', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}><Mic size={14} /> Try again</button>}
                  {index + 1 < sentences.length ? (
                    <button type="button" className="btn-primary" onClick={next} style={{ padding: '11px 20px', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>Next sentence <ArrowRight size={15} /></button>
                  ) : (
                    <button type="button" className="btn-primary" onClick={openSummary} style={{ padding: '11px 20px', fontSize: 14 }}>See my results</button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
