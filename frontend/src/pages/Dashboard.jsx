import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PenLine, Mic2, BookOpen, Headphones, FlaskConical, AlertCircle, CalendarDays, CheckCircle, ArrowRight, RotateCcw, SpellCheck, Lock, Check, Sprout, TrendingUp } from 'lucide-react';
import { useDashboard } from '../hooks/useProgress';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAppStore } from '../store/useAppStore';
import api from '../lib/axios';
import { useIsMobile } from '../hooks/useIsMobile';
import GlowCard from '../components/common/GlowCard';
import { getBandColor, formatDate } from '../lib/utils';
import { useCurriculum, useErrorBank } from '../hooks/useCurriculum';
import { useFoundationPacks, useFoundationProgram } from '../hooks/useFoundation';
import { nextAvailableLesson, SKILLS, BASELINE_SKILLS } from '../data/skills';
import { STEP_INFO } from '../data/foundationProgram';
import ReminderSettings from '../components/common/ReminderSettings';
import { toast } from '../components/common/Toast';

const practice = [
  { to: '/learn/writing/practice', icon: PenLine, label: 'Writing', color: 'var(--accent-primary)', desc: 'Full Task 1 & 2 essays' },
  { to: '/learn/speaking/practice', icon: Mic2, label: 'Speaking', color: 'var(--accent-primary)', desc: 'Parts 1, 2 & 3' },
  { to: '/learn/reading/practice', icon: BookOpen, label: 'Reading', color: 'var(--accent-primary)', desc: 'Academic passages' },
  { to: '/learn/listening/practice', icon: Headphones, label: 'Listening', color: 'var(--accent-primary)', desc: 'Recordings & questions' },
];

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 11 ? 'Good morning' : hour < 15 ? 'Good afternoon' : hour < 19 ? 'Good evening' : 'Good night';
};

const cardTitle = { fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' };
const cardSub = { fontSize: 12, color: 'var(--text-muted)' };

/** The next IELTS lesson (or what blocks it), as the one lime card on the page. */
function nextLessonTarget(curriculum) {
  const rewrite = curriculum?.gates.pendingRewrite;
  const next = nextAvailableLesson(curriculum);
  const placementDone = curriculum?.gates.placementComplete;
  if (rewrite) return { to: '/error-bank', eyebrow: 'ONE STEP BEFORE YOU CONTINUE', title: 'Complete your Rewrite Challenge', meta: rewrite.moduleTitle, cta: 'Open Rewrite Challenge' };
  if (next) return { to: `/learn/${next.skill}/lesson/${next.slug}`, skill: next.skill, eyebrow: placementDone ? 'NEXT IELTS LESSON' : 'START HERE', title: next.title, meta: `${next.moduleTitle}${next.duration ? ` · ${next.duration} min` : ''}`, cta: placementDone ? 'Start lesson' : 'Start your placement test' };
  return { to: '/mock-test', eyebrow: 'ALL LESSONS DONE', title: 'Test yourself in a full exam simulation', meta: 'Listening, Reading and Writing under real timing', cta: 'Go to Exam Simulation' };
}

function StatCard({ label, value, sub, tint, progress, to }) {
  const body = (
    <div className="glow-card" style={{ padding: '16px 18px', height: '100%', background: tint, border: '1px solid var(--glass-edge)' }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>{label}</div>
      <div style={{ fontFamily: 'var(--font-score)', fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)', lineHeight: 1.1 }}>{value}</div>
      {progress != null && (
        <div style={{ height: 5, borderRadius: 99, background: 'var(--track-empty)', overflow: 'hidden', margin: '10px 0 6px' }}>
          <div style={{ width: `${Math.min(100, Math.round(progress * 100))}%`, height: '100%', borderRadius: 99, background: 'var(--accent-lime)' }} />
        </div>
      )}
      <div style={{ ...cardSub, marginTop: progress != null ? 0 : 6 }}>{sub}</div>
    </div>
  );
  return to ? <Link to={to} style={{ textDecoration: 'none', display: 'block' }}>{body}</Link> : body;
}

/** Study activity for the last 14 days: one bar per day, today in lime. */
function ActivityChart({ activity }) {
  const [hover, setHover] = useState(null);
  const max = Math.max(4, ...activity.map(d => d.count));
  const total = activity.reduce((sum, d) => sum + d.count, 0);
  const activeDays = activity.filter(d => d.count > 0).length;
  const label = (date) => new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

  return (
    <section className="glow-card" style={{ padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10, marginBottom: 14 }}>
        <div>
          <div style={cardTitle}>Study activity</div>
          <div style={cardSub}>Lessons, practice and daily steps finished · last 14 days</div>
        </div>
        <div style={{ textAlign: 'right', flexShrink: 0, whiteSpace: 'nowrap' }}>
          <div style={{ fontFamily: 'var(--font-score)', fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>{activeDays}<span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>/14 days</span></div>
          <div style={cardSub}>{total} activities</div>
        </div>
      </div>

      <div style={{ position: 'relative' }}>
        <div aria-hidden style={{ display: 'grid', gridTemplateColumns: `repeat(${activity.length}, 1fr)`, gap: 2, alignItems: 'end', height: 160, borderBottom: '1px solid var(--border)' }}>
          {activity.map((d, i) => {
            const today = i === activity.length - 1;
            const height = d.count ? Math.max(6, (d.count / max) * 100) : 2;
            return (
              <div key={d.date} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} style={{ height: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', cursor: 'default', padding: '0 2px' }}>
                <div style={{
                  width: '100%', maxWidth: 34, height: `${height}%`, borderRadius: '4px 4px 0 0',
                  background: today ? 'var(--accent-lime)' : d.count ? 'var(--bar-blue)' : 'var(--track-empty)',
                  opacity: hover === null || hover === i ? 1 : 0.55, transition: 'opacity 0.15s',
                }} />
              </div>
            );
          })}
        </div>
        {hover !== null && (
          <div role="tooltip" style={{ position: 'absolute', bottom: `calc(${Math.max(6, (activity[hover].count / max) * 100)}% + 8px)`, left: `${((hover + 0.5) / activity.length) * 100}%`, transform: 'translateX(-50%)', padding: '6px 10px', borderRadius: 8, background: 'var(--bg-secondary)', border: '1px solid var(--border)', boxShadow: 'var(--card-shadow)', fontSize: 12, whiteSpace: 'nowrap', pointerEvents: 'none', color: 'var(--text-primary)' }}>
            <b>{activity[hover].count}</b> {activity[hover].count === 1 ? 'activity' : 'activities'} · {label(activity[hover].date)}
          </div>
        )}
        <div aria-hidden style={{ display: 'grid', gridTemplateColumns: `repeat(${activity.length}, 1fr)`, gap: 2, marginTop: 6 }}>
          {activity.map((d, i) => (
            <span key={d.date} style={{ fontSize: 11, textAlign: 'center', color: i === activity.length - 1 ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: i === activity.length - 1 ? 700 : 500 }}>
              {i === activity.length - 1 ? 'Today' : i % 2 === 1 ? '' : new Date(`${d.date}T00:00:00`).getDate()}
            </span>
          ))}
        </div>
        <table style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
          <caption>Study activity per day, last 14 days</caption>
          <tbody>{activity.map(d => <tr key={d.date}><th scope="row">{label(d.date)}</th><td>{d.count}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
}

/** Each skill's placement band against the target, as horizontal bars. */
function SkillsCard({ baseline }) {
  const target = baseline?.targetBand ?? 7;
  const bands = baseline?.bands ?? {};
  const hasBands = BASELINE_SKILLS.some(skill => bands[skill] != null);
  return (
    <section className="glow-card" style={{ padding: 18, height: '100%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 14 }}>
        <div>
          <div style={cardTitle}>Skills vs target</div>
          <div style={cardSub}>Placement bands · target {target.toFixed(1)}</div>
        </div>
        <Link to="/learn" style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textDecoration: 'none', padding: '4px 10px', borderRadius: 99, border: '1px solid var(--border)' }}>Edit target</Link>
      </div>
      {!hasBands && <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 10 }}>Take the placement test to see your band in each skill.</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {BASELINE_SKILLS.map(skill => {
          const band = bands[skill];
          const Icon = SKILLS[skill].icon;
          return (
            <div key={skill}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Icon size={14} style={{ color: 'var(--text-muted)' }} />
                <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{SKILLS[skill].label}</span>
                <span style={{ fontFamily: 'var(--font-score)', fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>{band ?? '—'}</span>
              </div>
              <div style={{ position: 'relative', height: 6, borderRadius: 99, background: 'var(--track-empty)' }}>
                {band != null && <div style={{ width: `${(band / 9) * 100}%`, height: '100%', borderRadius: 99, background: band >= target ? 'var(--accent-lime)' : 'var(--bar-blue)' }} />}
                <span title={`Target ${target}`} style={{ position: 'absolute', top: -3, left: `calc(${(target / 9) * 100}% - 1px)`, width: 2, height: 12, borderRadius: 2, background: 'var(--text-secondary)' }} />
              </div>
            </div>
          );
        })}
      </div>
      {hasBands && <div style={{ ...cardSub, marginTop: 14 }}>The small line marks your target. Lime bars have reached it.</div>}
    </section>
  );
}

/** The lime card: the next IELTS lesson. */
function NextLessonCard({ curriculum, plan }) {
  const target = nextLessonTarget(curriculum);
  const skill = target.skill ? SKILLS[target.skill] : null;
  return (
    <Link to={target.to} style={{ textDecoration: 'none', display: 'block', height: '100%' }}>
      <div style={{ height: '100%', borderRadius: 22, padding: 18, background: 'var(--accent-lime)', color: 'var(--on-lime)', display: 'flex', flexDirection: 'column', boxShadow: 'var(--button-shadow)' }}>
        <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', opacity: 0.75, marginBottom: 8 }}>{target.eyebrow}</div>
        <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.25, letterSpacing: '-0.02em', marginBottom: 6 }}>{target.title}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, opacity: 0.8, marginBottom: 16 }}>
          {skill && <skill.icon size={14} />}{target.meta}
        </div>
        {plan && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600, opacity: 0.8, marginBottom: 5 }}>
              <span>Course progress</span><span>{plan.completed_lessons}/{plan.total_lessons}</span>
            </div>
            <div style={{ height: 5, borderRadius: 99, background: 'rgba(21,24,13,0.15)', overflow: 'hidden' }}>
              <div style={{ width: `${Math.round((plan.completed_lessons / Math.max(1, plan.total_lessons)) * 100)}%`, height: '100%', background: 'var(--on-lime)', borderRadius: 99 }} />
            </div>
          </div>
        )}
        <span style={{ marginTop: 'auto', alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--on-lime)', color: 'var(--accent-lime)', fontWeight: 700, fontSize: 14, padding: '9px 16px', borderRadius: 99 }}>
          {target.cta} <ArrowRight size={15} />
        </span>
      </div>
    </Link>
  );
}

/** Today's 15 minutes of English Foundations, as a checklist. */
function DailyCard({ program }) {
  if (!program) return <div className="skeleton" style={{ height: 230, borderRadius: 22 }} />;
  const done = program.steps.filter(s => s.done).length;
  const finishedToday = program.status !== 'active';
  return (
    <section className="glow-card" style={{ padding: 18, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
        <div>
          <div style={cardTitle}>Today&rsquo;s 15 minutes</div>
          <div style={cardSub}>English Foundations · day {program.day} of {program.totalDays}</div>
        </div>
        <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 9px', borderRadius: 99, background: finishedToday ? 'var(--accent-lime)' : 'var(--bg-elevated)', color: finishedToday ? 'var(--on-lime)' : 'var(--text-secondary)' }}>
          {program.status === 'finished' ? 'Finished' : finishedToday ? 'Done' : `${done}/${program.steps.length}`}
        </span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
        {program.steps.map(step => {
          const info = STEP_INFO[step.id];
          return (
            <div key={step.id} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
              <span style={{ width: 20, height: 20, borderRadius: 6, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: step.done ? 'var(--accent-lime)' : 'transparent', border: step.done ? 'none' : '1.5px solid var(--border)', color: 'var(--on-lime)' }}>
                {step.done && <Check size={13} strokeWidth={3} />}
              </span>
              <span style={{ flex: 1, color: step.done ? 'var(--text-muted)' : 'var(--text-primary)', fontWeight: 600, textDecoration: step.done ? 'line-through' : 'none' }}>{info.title}</span>
              <span style={cardSub}>{info.minutes} min</span>
            </div>
          );
        })}
      </div>
      <Link to="/foundation" className={finishedToday ? 'btn-secondary' : 'btn-primary'} style={{ marginTop: 'auto', textAlign: 'center', textDecoration: 'none', padding: '10px 16px', fontSize: 14, borderRadius: 99 }}>
        {program.status === 'finished' ? 'Review words' : finishedToday ? 'See you tomorrow · extra practice' : done ? 'Continue today' : 'Start today'}
      </Link>
    </section>
  );
}

function QuickRow({ to, icon: Icon, title, hint, badge }) {
  return (
    <Link to={to} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 4px', textDecoration: 'none', borderTop: '1px solid var(--border)' }}>
      <span style={{ width: 34, height: 34, borderRadius: 10, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-elevated)' }}>
        <Icon size={16} style={{ color: 'var(--text-secondary)' }} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>{title}</span>
        <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.4 }}>{hint}</span>
      </span>
      {badge != null && <span style={{ fontFamily: 'var(--font-score)', fontSize: 12, fontWeight: 800, color: 'var(--on-lime)', background: 'var(--accent-lime)', borderRadius: 99, padding: '2px 9px', flexShrink: 0 }}>{badge}</span>}
      <ArrowRight size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
    </Link>
  );
}

/** Shows the days left until the exam, and lets the learner add or change the date in place. */
function ExamDateCard({ examDate }) {
  const updateUser = useAppStore(s => s.updateUser);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(examDate ?? '');
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const daysToExam = examDate ? Math.ceil((new Date(examDate) - new Date()) / 86400000) : null;

  const save = useMutation({
    mutationFn: (date) => api.put('/user/profile', { exam_date: date || null }).then(() => date || null),
    onSuccess: (date) => {
      updateUser({ exam_date: date });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setEditing(false);
    },
    onError: (err) => toast(err.response?.data?.message ?? 'Could not save the date. Please try again.', 'error'),
  });

  if (editing) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '12px 16px', marginBottom: 18, borderRadius: 14, background: 'var(--bg-card)', border: '1px solid var(--glass-edge)' }}>
        <label htmlFor="exam-date" style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>IELTS exam date</label>
        <input id="exam-date" type="date" className="input-dark" min={tomorrow} value={value} onChange={e => setValue(e.target.value)} style={{ width: 170, padding: '8px 10px' }} />
        <button type="button" className="btn-primary" data-compact disabled={save.isPending || !value} onClick={() => save.mutate(value)} style={{ padding: '8px 16px', fontSize: 13 }}>{save.isPending ? 'Saving…' : 'Save'}</button>
        {examDate && <button type="button" data-compact disabled={save.isPending} onClick={() => save.mutate('')} style={{ background: 'none', border: 'none', fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer', textDecoration: 'underline' }}>Remove date</button>}
        <button type="button" data-compact onClick={() => setEditing(false)} style={{ background: 'none', border: 'none', fontSize: 13, color: 'var(--text-muted)', cursor: 'pointer' }}>Cancel</button>
      </div>
    );
  }

  if (daysToExam === null || daysToExam <= 0) {
    return (
      <button type="button" data-compact onClick={() => { setValue(''); setEditing(true); }} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 18, background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: 13, fontWeight: 600, color: 'var(--accent-primary)' }}>
        <CalendarDays size={15} /> {daysToExam !== null ? 'Your exam date has passed. Set a new one' : 'Booked your IELTS? Add your exam date'}
      </button>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', marginBottom: 18, borderRadius: 14, background: daysToExam <= 14 ? 'rgba(239,68,68,0.08)' : 'var(--glow-purple)' }}>
      <CalendarDays size={20} style={{ color: daysToExam <= 14 ? 'var(--accent-danger)' : 'var(--accent-primary)', flexShrink: 0 }} />
      <div style={{ flex: 1, fontSize: 13, color: 'var(--text-primary)', fontWeight: 600 }}>
        <span style={{ fontFamily: 'var(--font-score)', fontSize: 18 }}>{daysToExam}</span> day{daysToExam === 1 ? '' : 's'} until your IELTS exam
      </div>
      <button type="button" data-compact onClick={() => { setValue(examDate); setEditing(true); }} style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '5px 10px', cursor: 'pointer', flexShrink: 0 }}>Change</button>
    </div>
  );
}

export default function Dashboard() {
  const { data, isLoading } = useDashboard();
  const storeUser = useAppStore(s => s.user);
  const updateUser = useAppStore(s => s.updateUser);
  const isMobile = useIsMobile();
  const { data: planData } = useQuery({
    queryKey: ['study-plan'],
    queryFn: () => api.get('/study-plan').then(r => r.data.plan),
    enabled: !!storeUser?.study_weeks,
  });
  const { data: curriculum } = useCurriculum();
  const { data: errorBank } = useErrorBank();
  const { data: program } = useFoundationProgram();
  const { data: words } = useFoundationPacks();
  const pad = isMobile ? '20px 16px' : '30px 36px';

  // The header and sidebar read the saved user, so refresh it with the live streak and target here.
  const liveStreak = data?.user?.streak_days;
  const liveTarget = data?.user?.target_band;
  useEffect(() => {
    if (liveStreak != null) updateUser({ streak_days: liveStreak, target_band: liveTarget });
  }, [liveStreak, liveTarget, updateUser]);

  if (isLoading) return (
    <div style={{ padding: pad, maxWidth: 1180, margin: '0 auto' }}>
      <div className="skeleton" style={{ height: 60, marginBottom: 18, borderRadius: 12 }} />
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: 12, marginBottom: 14 }}>
        {[...Array(4)].map((_, i) => <div key={i} className="skeleton" style={{ height: 110, borderRadius: 22 }} />)}
      </div>
      <div className="skeleton" style={{ height: 260, borderRadius: 22 }} />
    </div>
  );

  const { user, stats, recent_sessions, activity } = data ?? {};
  const streak = user?.streak_days ?? 0;
  const firstName = user?.name?.split(' ')[0];
  const dueToday = errorBank?.daily?.length ?? 0;
  const examGate = curriculum?.gates;
  const examDate = storeUser?.exam_date ?? user?.exam_date;
  const stepsDone = program?.steps.filter(s => s.done).length ?? 0;
  const dailyOpen = program?.status === 'active';

  return (
    <div style={{ padding: pad, maxWidth: 1180, margin: '0 auto' }}>
      {/* Greeting and the two main actions */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Overview</div>
          <h1 style={{ fontSize: isMobile ? 26 : 34, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: 8 }}>{greeting()}, {firstName}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 13, color: 'var(--text-secondary)' }}>
            {program && <span style={{ fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>Day {program.day} of {program.totalDays}</span>}
            <span>{streak >= 2 ? `${streak}-day streak · keep it going` : `Target band ${user?.target_band ?? 7}`}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/progress" className="btn-secondary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px', fontSize: 14, borderRadius: 99, textDecoration: 'none' }}><TrendingUp size={15} /> Progress</Link>
          <Link to={dailyOpen ? '/foundation' : nextLessonTarget(curriculum).to} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 18px', fontSize: 14, borderRadius: 99, textDecoration: 'none' }}>
            {dailyOpen ? <><Sprout size={15} /> {stepsDone ? 'Continue today' : 'Start today'}</> : <>Next lesson <ArrowRight size={15} /></>}
          </Link>
        </div>
      </motion.div>

      {/* No API key warning — admin only */}
      {storeUser?.is_admin && user && user.ai_ready === false && (
        <div style={{ display: 'flex', gap: 10, background: 'var(--tint-amber)', border: '1px solid var(--border)', borderRadius: 14, padding: '14px 16px', marginBottom: 18 }}>
          <AlertCircle size={16} style={{ color: 'var(--accent-warning)', flexShrink: 0, marginTop: 1 }} />
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-warning)', marginBottom: 3 }}>API key not configured</div>
            <Link to="/setup" style={{ fontSize: 12, color: 'var(--accent-secondary)', textDecoration: 'none', fontWeight: 600 }}>Set up your Anthropic API key →</Link>
          </div>
        </div>
      )}

      {/* Headline numbers */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: 12, marginBottom: 14 }}>
        <StatCard to="/foundation" label="Today's 15 minutes" tint="var(--tint-blue)"
          value={!program ? '—' : program.status === 'finished' ? 'Finished' : dailyOpen ? `${stepsDone}/${program.steps.length} steps` : 'Done ✓'}
          progress={program ? (dailyOpen ? stepsDone / program.steps.length : 1) : 0}
          sub={program ? `Day ${program.day} of ${program.totalDays}` : 'English Foundations'} />
        <StatCard to="/learn" label="IELTS lessons" tint="var(--tint-olive)" value={`${stats?.lessons_completed ?? 0}/${stats?.lessons_total ?? 0}`}
          progress={(stats?.lessons_completed ?? 0) / Math.max(1, stats?.lessons_total ?? 1)} sub="Learning path" />
        <StatCard to="/foundation?tab=words" label="Words learned" tint="var(--tint-amber)" value={words ? `${words.learned}/${words.total}` : '—'}
          sub={words?.due ? `${words.due} due for review today` : `${words?.mastered ?? 0} mastered`} />
        <StatCard label="Day streak" tint="var(--tint-neutral)" value={`${streak} day${streak === 1 ? '' : 's'}`} sub={`${stats?.total_sessions ?? 0} practice sessions in total`} />
      </div>

      {/* Activity and skills */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(0,1.75fr) minmax(0,1fr)', gap: 12, marginBottom: 14 }}>
        {activity?.length ? <ActivityChart activity={activity} /> : <div className="skeleton" style={{ height: 240, borderRadius: 22 }} />}
        <SkillsCard baseline={curriculum?.baseline} />
      </div>

      {/* What to do next */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0,1fr))', gap: 12, marginBottom: 18 }}>
        {curriculum ? <NextLessonCard curriculum={curriculum} plan={planData} /> : <div className="skeleton" style={{ height: 230, borderRadius: 22 }} />}
        <DailyCard program={program} />
        <section className="glow-card" style={{ padding: '18px 18px 8px' }}>
          <div style={{ ...cardTitle, marginBottom: 2 }}>Practice</div>
          <div style={{ ...cardSub, marginBottom: 10 }}>Fix mistakes, check grammar, test yourself</div>
          <QuickRow to="/error-bank" icon={RotateCcw} title="Error Bank" hint={dueToday ? 'Mistakes to fix from memory today' : 'No mistakes due today'} badge={dueToday || null} />
          <QuickRow to="/grammar" icon={SpellCheck} title="Grammar Lab" hint="Check your sentences or practise a rule" />
          <QuickRow
            to="/mock-test"
            icon={examGate?.examUnlocked ? FlaskConical : Lock}
            title="Exam Simulation"
            hint={examGate?.examUnlocked ? 'Unlocked. Take a full test'
              : examGate?.pendingRewrite ? 'Finish your Rewrite Challenge first'
              : `Unlocks at 70% · you're at ${examGate?.components.percent ?? 0}%`}
          />
        </section>
      </div>

      {/* Exam date: optional, and editable by every learner */}
      <ExamDateCard examDate={examDate} />

      {/* Free practice outside the path */}
      <h2 style={{ fontSize: isMobile ? 16 : 18, marginBottom: 4 }}>Free practice</h2>
      <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>Extra practice on any skill, outside your learning path.</p>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: 12, marginBottom: 26 }}>
        {practice.map(m => (
          <Link key={m.to} to={m.to} className="glow-card" style={{ textDecoration: 'none', padding: isMobile ? '14px' : '18px' }}>
            <div style={{ width: 36, height: 36, borderRadius: 11, background: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
              <m.icon size={17} style={{ color: 'var(--text-secondary)' }} />
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>{m.label}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{m.desc}</div>
            {stats?.avg_bands?.[m.label.toLowerCase()] && (
              <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                avg <span style={{ fontFamily: 'var(--font-score)', fontWeight: 700, color: getBandColor(stats.avg_bands[m.label.toLowerCase()]) }}>{stats.avg_bands[m.label.toLowerCase()]}</span>
              </div>
            )}
          </Link>
        ))}
      </div>

      {/* Settings and history */}
      {planData && <ReminderSettings key={`${planData.reminder_enabled}-${planData.reminder_time}`} plan={planData} />}

      {recent_sessions?.length > 0 && (
        <div>
          <h2 style={{ fontSize: isMobile ? 16 : 18, marginBottom: 12 }}>Recent practice</h2>
          <GlowCard hover={false}>
            {recent_sessions.map((s, i) => (
              <div key={s.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 4px', borderTop: i ? '1px solid var(--border)' : 'none' }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }}>{s.module.replace('_', ' ')}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <span style={{ fontFamily: 'var(--font-score)', fontSize: 14, fontWeight: 700, color: s.band_score != null ? getBandColor(s.band_score) : 'var(--text-muted)' }}>{s.band_score != null ? `Band ${s.band_score}` : '—'}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDate(s.created_at)}</span>
                </span>
              </div>
            ))}
          </GlowCard>
        </div>
      )}

      {stats?.lessons_completed > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--text-muted)', marginTop: 18 }}>
          <CheckCircle size={13} style={{ color: 'var(--accent-success)' }} />
          See every score and trend on your <Link to="/progress" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>Progress</Link> page.
        </div>
      )}
    </div>
  );
}
