import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, CheckCircle, Clock, PartyPopper, Trophy, XCircle } from 'lucide-react';
import { useCompleteStep, useDayWords } from '../../hooks/useFoundation';
import { useFeedbackLanguage } from '../common/FeedbackLanguage';
import { STEP_INFO, dictationLevelFor, grammarTopicFor } from '../../data/foundationProgram';
import WordSession from './WordSession';
import ShadowingPractice from './ShadowingPractice';
import DictationPractice from '../drills/DictationPractice';
import SentenceBuilder from '../drills/SentenceBuilder';

function DayStrip({ program }) {
  return (
    <div aria-label={`${program.completedDays} of ${program.totalDays} days done`} style={{ display: 'grid', gridTemplateColumns: 'repeat(15, 1fr)', gap: 4 }}>
      {program.days.map(d => {
        const today = d.day === program.day && program.status !== 'finished';
        return (
          <span key={d.day} title={`Day ${d.day}${d.done ? ' · done' : ''}`} style={{
            height: 14, borderRadius: 4,
            background: d.done ? 'var(--accent-lime)' : today ? 'transparent' : 'var(--track-empty)',
            border: today && !d.done ? '1.5px solid var(--accent-lime)' : 'none',
          }} />
        );
      })}
    </div>
  );
}

function ProgrammeHeader({ program }) {
  const minutesLeft = program.steps.filter(s => !s.done).reduce((sum, s) => sum + STEP_INFO[s.id].minutes, 0);
  return (
    <section className="glow-card" style={{ padding: 18, marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', color: 'var(--text-muted)' }}>30-DAY PROGRAMME · {program.pack.title.toUpperCase()}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <span style={{ fontFamily: 'var(--font-score)', fontSize: 34, fontWeight: 700, color: 'var(--text-primary)' }}>Day {program.day}</span>
            <span style={{ fontSize: 15, color: 'var(--text-muted)' }}>of {program.totalDays}</span>
          </div>
        </div>
        {program.status === 'active' && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', padding: '6px 12px', borderRadius: 99, background: 'var(--bg-elevated)' }}>
            <Clock size={14} /> About {minutesLeft} min left today
          </span>
        )}
      </div>
      <DayStrip program={program} />
    </section>
  );
}

function StepList({ program, onOpen }) {
  const firstOpen = program.steps.find(s => !s.done)?.id;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {program.steps.map((step, i) => {
        const info = STEP_INFO[step.id];
        const next = step.id === firstOpen;
        return (
          <button key={step.id} type="button" onClick={() => onOpen(step.id)} className="glow-card" style={{
            display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px', textAlign: 'left', cursor: 'pointer', width: '100%',
            border: next ? '1.5px solid var(--accent-lime)' : '1px solid var(--glass-edge)',
          }}>
            <span style={{ width: 42, height: 42, borderRadius: 13, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: step.done ? 'var(--accent-lime)' : 'var(--bg-elevated)', color: step.done ? 'var(--on-lime)' : 'var(--text-primary)' }}>
              {step.done ? <Check size={20} strokeWidth={3} /> : <info.icon size={19} />}
            </span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>STEP {i + 1} · {info.minutes} MIN</span>
              <span style={{ display: 'block', fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text-primary)', textDecoration: step.done ? 'line-through' : 'none', textDecorationColor: 'var(--text-muted)' }}>{info.title}</span>
              <span style={{ display: 'block', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.45 }}>{info.describe(program)}</span>
            </span>
            {next ? (
              <span style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 4, padding: '7px 12px', borderRadius: 99, fontSize: 13, fontWeight: 700, background: 'var(--accent-lime)', color: 'var(--on-lime)' }}>Start <ArrowRight size={14} /></span>
            ) : (
              <span style={{ flexShrink: 0, fontSize: 12, fontWeight: 700, color: step.done ? 'var(--accent-success)' : 'var(--text-muted)' }}>{step.done ? 'Done' : 'Open'}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function GrammarStep({ day, onFinish }) {
  const topic = grammarTopicFor(day);
  const [language] = useFeedbackLanguage();
  return (
    <div>
      <h2 style={{ fontSize: 19, fontFamily: 'var(--font-display)', marginBottom: 8 }}>{topic.title}</h2>
      <section style={{ padding: '14px 16px', borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--border)', marginBottom: 14 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 6 }}>THE RULE</div>
        <p style={{ fontSize: 15, lineHeight: 1.7, color: 'var(--text-primary)' }}>{language === 'id' ? topic.ruleId : topic.rule}</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
          {topic.examples.map(([wrong, right, note], i) => (
            <div key={i} style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--bg-elevated)', fontSize: 14, lineHeight: 1.6 }}>
              <div style={{ display: 'flex', gap: 7, color: 'var(--accent-danger)' }}><XCircle size={15} style={{ flexShrink: 0, marginTop: 3 }} /><span style={{ textDecoration: 'line-through' }}>{wrong}</span></div>
              <div style={{ display: 'flex', gap: 7, color: 'var(--accent-success)', fontWeight: 600 }}><CheckCircle size={15} style={{ flexShrink: 0, marginTop: 3 }} /><span>{right}</span></div>
              {note && <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2, paddingLeft: 22 }}>{note}</div>}
            </div>
          ))}
        </div>
      </section>
      <section style={{ padding: '14px 16px', borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--border)', marginBottom: 10 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-primary)', marginBottom: 6 }}>BUILD THE SENTENCES</div>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 10 }}>Put the words in the right order. Finish every sentence to complete this step.</p>
        <SentenceBuilder key={topic.id} sentences={topic.builder} onAllCorrect={onFinish} />
      </section>
      <Link to={`/grammar?tab=practice&topic=${topic.id}`} style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-primary)' }}>Want more? Practise this rule in Grammar Lab →</Link>
    </div>
  );
}

function WordsStep({ onFinish, onContinue }) {
  const { data: session, isError, refetch } = useDayWords();
  const empty = session && !session.new.length && !session.review.length;

  // Nothing new and nothing due: the step is already done for today.
  useEffect(() => { if (empty) onFinish(); }, [empty, onFinish]);

  if (isError) return <button type="button" className="btn-secondary" onClick={() => refetch()}>Could not load today's words. Try again</button>;
  if (!session) return <div className="skeleton" style={{ height: 260, borderRadius: 18 }} />;
  return <WordSession session={session} title="Today's words" onClose={onContinue} onFinish={onFinish} doneLabel="Continue" />;
}

function StepView({ step, program, packs, onBack, onNext }) {
  const complete = useCompleteStep();
  const [finished, setFinished] = useState(false);
  const info = STEP_INFO[step];
  const index = program.steps.findIndex(s => s.id === step);
  const alreadyDone = program.steps[index].done;
  const { mutate } = complete;
  const reported = useRef(false);
  const finish = useCallback(() => {
    setFinished(true);
    if (reported.current || alreadyDone) return;
    reported.current = true;
    mutate(step);
  }, [alreadyDone, mutate, step]);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
        <button type="button" onClick={onBack} data-compact style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', padding: 0 }}>
          <ArrowLeft size={14} /> Today
        </button>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>STEP {index + 1} OF {program.steps.length} · {info.title.toUpperCase()}</span>
      </div>

      {step === 'words' && <WordsStep onFinish={finish} onContinue={onNext} />}
      {step === 'listen' && <DictationPractice fixedLevel={dictationLevelFor(program.day)} count={3} onFinish={finish} />}
      {step === 'speak' && <ShadowingPractice packs={packs} fixedPack={program.pack.slug} count={3} onFinish={finish} />}
      {step === 'grammar' && <GrammarStep day={program.day} onFinish={finish} />}

      {finished && step !== 'words' && (
        <div style={{ position: 'sticky', bottom: 'calc(84px + env(safe-area-inset-bottom, 0px))', marginTop: 16, display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 16, background: 'var(--bg-secondary)', border: '1px solid var(--glass-edge)', boxShadow: 'var(--card-shadow)' }}>
          <CheckCircle size={20} style={{ color: 'var(--accent-success)', flexShrink: 0 }} />
          <span style={{ flex: 1, fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{info.title} done!</span>
          <button type="button" className="btn-primary" onClick={onNext} disabled={complete.isPending} style={{ padding: '10px 18px', fontSize: 14, display: 'inline-flex', alignItems: 'center', gap: 6 }}>Continue <ArrowRight size={15} /></button>
        </div>
      )}
    </div>
  );
}

function DayDone({ program }) {
  const finishedAll = program.status === 'finished';
  return (
    <section className="glow-card" style={{ padding: 20, marginBottom: 14, textAlign: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8, color: 'var(--accent-lime-text)' }}>
        {finishedAll ? <Trophy size={34} /> : <PartyPopper size={34} />}
      </div>
      <h2 style={{ fontSize: 20, fontFamily: 'var(--font-display)', marginBottom: 6 }}>
        {finishedAll ? 'You finished all 30 days!' : `Day ${program.day} done. Great work!`}
      </h2>
      <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, maxWidth: 460, margin: '0 auto 14px' }}>
        {finishedAll
          ? 'Your basics are much stronger now. Keep reviewing words when they are due, and move on to the IELTS skill tracks.'
          : `Day ${program.day + 1} opens tomorrow. Small daily steps beat long sessions once a week. Want more today? Review words or practise speaking below.`}
      </p>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        {finishedAll && <Link to="/learn" className="btn-primary" style={{ padding: '11px 20px', fontSize: 14, textDecoration: 'none' }}>Go to the Learning Path</Link>}
        <Link to="/foundation?tab=words" className="btn-secondary" style={{ padding: '10px 18px', fontSize: 14, textDecoration: 'none' }}>Word packs</Link>
        <Link to="/foundation?tab=speak" className="btn-secondary" style={{ padding: '10px 18px', fontSize: 14, textDecoration: 'none' }}>Say it</Link>
      </div>
    </section>
  );
}

/** Today's 15 minutes: the day's steps, done in order or in any order the learner likes. */
export default function DailySession({ program, packs }) {
  const [open, setOpen] = useState(null);

  // A step stays open after the last one finishes the day, so its feedback is not cut off.
  if (open) {
    const goNext = () => {
      const next = program.steps.find(s => !s.done && s.id !== open);
      setOpen(next ? next.id : null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    return <StepView key={open} step={open} program={program} packs={packs} onBack={() => setOpen(null)} onNext={goNext} />;
  }

  return (
    <div>
      <ProgrammeHeader program={program} />
      {program.status === 'active' ? <StepList program={program} onOpen={setOpen} /> : <DayDone program={program} />}
    </div>
  );
}
