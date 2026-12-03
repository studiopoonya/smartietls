import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, BookOpen, BookmarkCheck, BookmarkPlus, CheckCircle, Clock, Headphones, Loader2, Snail, Sparkles, Square, Volume2, X } from 'lucide-react';
import api from '../../lib/axios';
import { useFinishStory, useStories, useStory } from '../../hooks/useFoundation';
import { useIsMobile } from '../../hooks/useIsMobile';
import { hasSpeechSynthesis, speak, speakSequence, stopSpeaking, useIsSpeaking } from '../../lib/speech';
import { normalizeWord, sentences, tokenize } from '../../lib/storyText';
import { toast } from '../common/Toast';

const LEVELS = [
  { id: 'beginner', label: 'Beginner', hint: 'Short, simple sentences', tint: 'var(--tint-olive)' },
  { id: 'intermediate', label: 'Intermediate', hint: 'Longer stories, past tenses', tint: 'var(--tint-blue)' },
  { id: 'advanced', label: 'Advanced', hint: 'Rich vocabulary, complex sentences', tint: 'var(--tint-amber)' },
];
const levelInfo = (id) => LEVELS.find(l => l.id === id) ?? LEVELS[0];

const chip = { display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 11px', borderRadius: 99, fontSize: 12, fontWeight: 700, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)' };

/** All stories, grouped by level. */
export function StoryList({ onOpen }) {
  const { data: stories, isLoading } = useStories();
  const isMobile = useIsMobile();
  if (isLoading || !stories) return <div className="skeleton" style={{ height: 260, borderRadius: 18 }} />;

  const done = stories.filter(s => s.finished).length;
  return (
    <div>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 6 }}>
        Short stories at your level. <b style={{ color: 'var(--text-primary)' }}>Tap any word</b> to see what it means in Bahasa Indonesia, listen to it, and save it to your word list.
      </p>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>{done} of {stories.length} stories read</p>

      {LEVELS.map(level => (
        <section key={level.id} style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 8 }}>
            <h2 style={{ fontSize: 16 }}>{level.label}</h2>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{level.hint}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0,1fr))', gap: 10 }}>
            {stories.filter(s => s.level === level.id).map(story => (
              <button key={story.slug} type="button" onClick={() => onOpen(story.slug)} className="glow-card" style={{ textAlign: 'left', padding: 0, cursor: 'pointer', border: '1px solid var(--glass-edge)', display: 'flex', flexDirection: 'column' }}>
                <span style={{ display: 'block', padding: '16px 16px 14px', background: level.tint }}>
                  <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', color: 'var(--text-secondary)' }}>{story.topic.toUpperCase()}</span>
                    {story.finished && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 99, background: 'var(--accent-lime)', color: 'var(--on-lime)' }}><CheckCircle size={11} /> READ</span>}
                  </span>
                  <span style={{ display: 'block', fontSize: 17, fontWeight: 800, letterSpacing: '-0.01em', color: 'var(--text-primary)', lineHeight: 1.25 }}>{story.title}</span>
                  <span style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{story.titleId}</span>
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', fontSize: 12, color: 'var(--text-muted)' }}>
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{story.author}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}><Clock size={12} /> {story.minutes} min</span>
                </span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/** The meaning of a tapped word, with listen and save. */
function WordCard({ slug, selection, onClose }) {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['story-word', slug, selection.norm],
    queryFn: () => api.post(`/foundation/stories/${slug}/lookup`, { word: selection.word }).then(r => r.data),
    staleTime: Infinity,
    retry: false,
  });

  const save = async () => {
    if (!data || saved || saving) return;
    setSaving(true);
    try {
      await api.post('/vocabulary', {
        word: data.word,
        definition_data: { word: data.word, partOfSpeech: data.partOfSpeech, definition: data.definition, meaningId: data.meaningId, examples: [selection.sentence], synonyms: [], source: 'story' },
      });
      setSaved(true);
      queryClient.invalidateQueries({ queryKey: ['vocabulary'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    } catch (err) {
      toast(err.response?.data?.message ?? 'Could not save the word.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div role="dialog" aria-label={`Meaning of ${selection.word}`} style={{
      position: 'fixed', zIndex: 150, bottom: isMobile ? 'calc(84px + env(safe-area-inset-bottom, 0px))' : 24,
      left: isMobile ? 12 : 'calc(50% + 118px)', right: isMobile ? 12 : 'auto', transform: isMobile ? 'none' : 'translateX(-50%)',
      width: isMobile ? 'auto' : 460, padding: '16px 18px', borderRadius: 20,
      background: 'var(--bg-secondary)', border: '1px solid var(--glass-edge)', boxShadow: '0 18px 50px rgba(0,0,0,0.35)',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)' }}>{data?.word ?? selection.word}</span>
            {data?.partOfSpeech && <span style={{ fontSize: 13, fontStyle: 'italic', color: 'var(--text-muted)' }}>{data.partOfSpeech}</span>}
          </div>
        </div>
        {hasSpeechSynthesis && (
          <button type="button" data-compact aria-label="Listen to the word" onClick={() => speak(data?.word ?? selection.word, { rate: 0.8 })} style={{ width: 34, height: 34, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}><Volume2 size={16} /></button>
        )}
        <button type="button" data-compact aria-label="Close" onClick={onClose} style={{ width: 34, height: 34, borderRadius: 10, border: '1px solid var(--border)', background: 'var(--bg-elevated)', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}><X size={16} /></button>
      </div>

      {isLoading && <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14, color: 'var(--text-secondary)', padding: '6px 0 4px' }}><Loader2 size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> Finding the meaning…</div>}
      {isError && (
        <div style={{ fontSize: 14, color: 'var(--accent-danger)', padding: '4px 0' }}>
          {error?.response?.data?.message ?? 'Could not find the meaning.'}{' '}
          <button type="button" data-compact onClick={() => refetch()} style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', fontWeight: 700, cursor: 'pointer', fontSize: 14 }}>Try again</button>
        </div>
      )}
      {data && (
        <>
          <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 4 }}>🇮🇩 {data.meaningId}</div>
          {data.definition && <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 12 }}>{data.definition}</div>}
          <button type="button" onClick={save} disabled={saved || saving} className={saved ? 'btn-secondary' : 'btn-primary'} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '9px 16px', fontSize: 14, borderRadius: 99 }}>
            {saved ? <><BookmarkCheck size={15} /> Saved to Vocabulary</> : <><BookmarkPlus size={15} /> {saving ? 'Saving…' : 'Save word'}</>}
          </button>
        </>
      )}
    </div>
  );
}

/** One story: tap a word for its meaning, or listen with the sentence and word highlighted. */
export function StoryReader({ slug, onBack, onOpen }) {
  const { data: story, isLoading } = useStory(slug);
  const { data: stories } = useStories();
  const finish = useFinishStory(slug);
  const isMobile = useIsMobile();
  const speaking = useIsSpeaking();
  const [selection, setSelection] = useState(null);
  const [reading, setReading] = useState(null);
  const [slow, setSlow] = useState(false);

  const bold = useMemo(() => new Set((story?.boldWords ?? []).map(normalizeWord)), [story]);
  const paragraphs = useMemo(() => (story?.paragraphs ?? []).map(text => ({ text, tokens: tokenize(text), sentences: sentences(text) })), [story]);
  const flatSentences = useMemo(() => paragraphs.flatMap((p, pi) => p.sentences.map(s => ({ ...s, pi }))), [paragraphs]);

  useEffect(() => () => stopSpeaking(), []);
  useEffect(() => { if (!speaking) setReading(null); }, [speaking]);

  if (isLoading || !story) return <div className="skeleton" style={{ height: 360, borderRadius: 18 }} />;

  const level = levelInfo(story.level);
  const listen = () => {
    if (speaking) { stopSpeaking(); return; }
    setSelection(null);
    speakSequence(flatSentences.map(s => s.text), {
      rate: slow ? 0.7 : 0.9,
      onItem: (index) => setReading({ sentence: index, char: null }),
      onBoundary: (index, char) => setReading({ sentence: index, char }),
    });
  };

  const pick = (pi, token) => {
    const norm = normalizeWord(token.word);
    if (!norm) return;
    const sentence = paragraphs[pi].sentences.find(s => token.start >= s.start && token.start < s.end)?.text ?? paragraphs[pi].text;
    setSelection({ pi, start: token.start, word: token.word, norm, sentence });
  };

  const currentSentence = reading ? flatSentences[reading.sentence] : null;
  const currentStory = stories?.findIndex(s => s.slug === slug) ?? -1;
  const nextStory = currentStory >= 0 ? stories[currentStory + 1] : null;

  return (
    <div style={{ paddingBottom: selection ? 200 : 0 }}>
      <button type="button" onClick={() => { stopSpeaking(); onBack(); }} data-compact style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', padding: 0, marginBottom: 12 }}>
        <ArrowLeft size={14} /> All stories
      </button>

      <header style={{ padding: isMobile ? '18px 16px' : '22px 24px', borderRadius: 22, background: level.tint, border: '1px solid var(--glass-edge)', marginBottom: 14 }}>
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.07em', color: 'var(--text-secondary)', marginBottom: 6 }}>{level.label.toUpperCase()} · {story.topic.toUpperCase()}</div>
        <h1 style={{ fontSize: isMobile ? 24 : 30, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.15 }}>{story.title}</h1>
        <div style={{ fontSize: 15, color: 'var(--text-secondary)', marginTop: 4 }}>{story.titleId} · {story.author}</div>
      </header>

      <div className="chip-row" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {hasSpeechSynthesis && (
          <>
            <button type="button" onClick={listen} className={speaking ? 'btn-secondary' : 'btn-primary'} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 16px', fontSize: 14, borderRadius: 99 }}>
              {speaking ? <><Square size={13} fill="currentColor" /> Stop</> : <><Headphones size={15} /> Listen</>}
            </button>
            <button type="button" role="switch" aria-checked={slow} data-compact disabled={speaking} onClick={() => setSlow(s => !s)} style={{ ...chip, cursor: 'pointer', borderColor: slow ? 'var(--accent-primary)' : 'var(--border)', color: slow ? 'var(--accent-primary)' : 'var(--text-secondary)' }}><Snail size={13} /> Slow</button>
          </>
        )}
        <span style={chip}><Clock size={12} /> {story.minutes} min</span>
        <span style={chip}><Sparkles size={12} /> +{story.boldWords.length} key words</span>
      </div>

      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}><BookOpen size={13} /> Tap any word to see its meaning. Words in <b style={{ color: 'var(--text-primary)' }}>bold</b> are the key words of this story.</p>

      <article className="glow-card" style={{ padding: isMobile ? '18px 16px' : '26px 30px', marginBottom: 18 }}>
        {paragraphs.map((p, pi) => (
          <p key={pi} style={{ fontSize: isMobile ? 17 : 18, lineHeight: 1.85, color: 'var(--text-primary)', marginBottom: pi < paragraphs.length - 1 ? 16 : 0 }}>
            {p.tokens.map((token, ti) => {
              if (token.space || !token.word) return <span key={ti}>{token.text}</span>;
              const isBold = bold.has(normalizeWord(token.word));
              const selected = selection && selection.pi === pi && selection.start === token.start;
              const inSentence = currentSentence && currentSentence.pi === pi && token.start >= currentSentence.start && token.start < currentSentence.end;
              const spoken = inSentence && reading.char != null && token.start <= currentSentence.start + reading.char && currentSentence.start + reading.char < token.start + token.text.length;
              return (
                <span key={ti}>
                  {token.lead}
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={() => pick(pi, token)}
                    onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(pi, token); } }}
                    style={{
                      cursor: 'pointer', borderRadius: 5, padding: '1px 1px',
                      fontWeight: isBold ? 800 : 'inherit',
                      background: selected ? 'var(--mark-word)' : spoken ? 'var(--accent-lime)' : inSentence ? 'var(--glow-purple)' : 'transparent',
                      color: spoken ? 'var(--on-lime)' : 'inherit',
                      boxShadow: selected ? 'inset 0 -2px 0 var(--accent-warning)' : 'none',
                      transition: 'background 0.12s',
                    }}
                  >{token.word}</span>
                  {token.trail}
                </span>
              );
            })}
          </p>
        ))}
      </article>

      <section className="glow-card" style={{ padding: 18, display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        {story.finished ? (
          <>
            <CheckCircle size={20} style={{ color: 'var(--accent-success)' }} />
            <span style={{ flex: 1, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>You have read this story.</span>
          </>
        ) : (
          <>
            <span style={{ flex: 1, fontSize: 14, color: 'var(--text-secondary)' }}>Finished reading?</span>
            <button type="button" className="btn-primary" disabled={finish.isPending} onClick={() => finish.mutate()} style={{ padding: '10px 18px', fontSize: 14 }}>{finish.isPending ? 'Saving…' : 'Mark as read'}</button>
          </>
        )}
        {nextStory && (
          <button type="button" className="btn-secondary" onClick={() => { stopSpeaking(); setSelection(null); onOpen(nextStory.slug); window.scrollTo({ top: 0 }); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', fontSize: 14 }}>
            Next: {nextStory.title} <ArrowRight size={14} />
          </button>
        )}
      </section>

      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>
        Saved words appear in your <Link to="/vocabulary" style={{ color: 'var(--accent-primary)', fontWeight: 700 }}>Vocabulary</Link> list.
      </p>

      {selection && <WordCard key={`${selection.pi}-${selection.start}`} slug={slug} selection={selection} onClose={() => setSelection(null)} />}
    </div>
  );
}
