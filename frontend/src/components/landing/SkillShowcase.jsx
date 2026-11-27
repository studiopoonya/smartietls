import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, BookOpen, Check, Headphones, Mic2, Minus, PenLine, Play, Plus } from 'lucide-react';
import { useIsMobile } from '../../hooks/useIsMobile';

/* ── Small drawing helpers for the app previews ── */
const Line = ({ w = '100%', h = 6, c = 'var(--border)', mb = 6 }) => <div style={{ width: w, height: h, borderRadius: 99, background: c, marginBottom: mb }} />;
const Chip = ({ children, active, color = 'var(--accent-primary)' }) => (
  <span style={{ display: 'inline-block', fontSize: 9, fontWeight: 700, padding: '3px 8px', borderRadius: 99, border: `1px solid ${active ? color : 'var(--border)'}`, background: active ? `color-mix(in srgb, ${color} 16%, transparent)` : 'var(--bg-card)', color: active ? color : 'var(--text-muted)' }}>{children}</span>
);

/** A small browser-style frame, so each preview reads as a screen from the app. */
function Frame({ title, right, children }) {
  return (
    <div style={{ borderRadius: 18, overflow: 'hidden', background: 'var(--bg-card)', border: '1px solid var(--glass-edge)', boxShadow: 'var(--card-shadow)', height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 12px', borderBottom: '1px solid var(--border)', background: 'var(--bg-elevated)' }}>
        <span style={{ display: 'flex', gap: 4 }}>{['#F87171', '#FBBF24', '#34D399'].map(c => <span key={c} style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />)}</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)', flex: 1 }}>{title}</span>
        {right}
      </div>
      <div style={{ flex: 1, padding: 12, minHeight: 0 }}>{children}</div>
    </div>
  );
}

const Timer = ({ t }) => <span style={{ fontFamily: 'var(--font-score)', fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', background: 'var(--bg-card)', padding: '2px 8px', borderRadius: 6 }}>{t}</span>;

function ReadingPreview() {
  return (
    <Frame title="Reading · Passage 1 of 3" right={<Timer t="18:42" />}>
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 12, height: '100%' }}>
        <div style={{ borderRight: '1px solid var(--border)', paddingRight: 12 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>The return of urban forests</div>
          <Line /><Line w="92%" />
          <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}><div style={{ width: '38%', height: 6, borderRadius: 99, background: 'var(--border)' }} /><div style={{ width: '44%', height: 8, borderRadius: 3, background: 'var(--highlight-bg)' }} /></div>
          <Line w="96%" /><Line w="80%" /><Line /><Line w="70%" />
          <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}><div style={{ width: '30%', height: 8, borderRadius: 3, background: 'var(--highlight-bg)' }} /><div style={{ width: '55%', height: 6, borderRadius: 99, background: 'var(--border)' }} /></div>
          <Line w="88%" /><Line w="60%" />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 9, fontWeight: 700, color: '#8A6A00', background: 'var(--highlight-bg)', padding: '3px 8px', borderRadius: 99, marginTop: 4 }}>✎ Highlight</span>
        </div>
        <div>
          {[['Trees cool city streets in summer.', 'TRUE'], ['Most new parks were privately funded.', 'NOT GIVEN'], ['Planting began before 1990.', null]].map(([q, a], i) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <div style={{ fontSize: 10, color: 'var(--text-primary)', marginBottom: 5, lineHeight: 1.35 }}><b style={{ color: 'var(--accent-primary)' }}>{i + 1}.</b> {q}</div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>{['TRUE', 'FALSE', 'NOT GIVEN'].map(o => <Chip key={o} active={o === a} color="#0A7F5C">{o}</Chip>)}</div>
            </div>
          ))}
        </div>
      </div>
    </Frame>
  );
}

function ListeningPreview() {
  return (
    <Frame title="Listening · Part 2" right={<Timer t="26:35" />}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 12, background: 'var(--bg-elevated)', marginBottom: 10 }}>
        <span style={{ width: 26, height: 26, borderRadius: '50%', background: '#AE5408', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Play size={12} color="white" fill="white" /></span>
        <div style={{ flex: 1 }}>
          <div style={{ height: 5, borderRadius: 99, background: 'var(--border)', overflow: 'hidden' }}><div style={{ width: '42%', height: '100%', background: '#AE5408' }} /></div>
        </div>
        <Chip active color="#AE5408">Plays once</Chip>
      </div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>{[1, 2, 3, 4].map(n => <Chip key={n} active={n === 2} color="#AE5408">Part {n}</Chip>)}</div>
      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>Harbour Museum: visitor information</div>
      {['The museum reopens on 18 ______', 'Lockers are on the ______ floor', 'Family room: ______ lab'].map((q, i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7 }}>
          <span style={{ width: 16, height: 16, borderRadius: '50%', background: 'color-mix(in srgb, #AE5408 16%, transparent)', color: '#AE5408', fontSize: 8, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{11 + i}</span>
          <span style={{ fontSize: 10, color: 'var(--text-secondary)', flex: 1 }}>{q}</span>
          <span style={{ width: 64, height: 16, borderRadius: 6, border: '1px solid var(--border)', background: 'var(--bg-input)', fontSize: 9, color: 'var(--text-primary)', paddingLeft: 5, lineHeight: '15px' }}>{i === 0 ? 'March' : ''}</span>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginTop: 8 }}>
        {Array.from({ length: 20 }, (_, i) => <span key={i} style={{ width: 13, height: 13, borderRadius: 4, fontSize: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', background: i < 11 ? 'var(--accent-lime)' : 'var(--bg-elevated)', color: i < 11 ? 'var(--on-accent)' : 'var(--text-muted)' }}>{i + 1}</span>)}
      </div>
    </Frame>
  );
}

function WritingPreview() {
  const mark = (text, kind) => <span style={{ background: kind === 'g' ? 'var(--mark-error)' : 'var(--mark-word)', borderBottom: `2px solid ${kind === 'g' ? 'var(--accent-danger)' : 'var(--accent-warning)'}`, borderRadius: 2 }}>{text}</span>;
  return (
    <Frame title="Writing · Task 1" right={<span style={{ fontFamily: 'var(--font-score)', fontSize: 11, fontWeight: 800, color: 'white', background: '#6A35E8', padding: '2px 8px', borderRadius: 6 }}>Band 6.5</span>}>
      <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: 12, height: '100%' }}>
        <div>
          <div style={{ fontSize: 10, color: 'var(--text-secondary)', lineHeight: 1.4, marginBottom: 8 }}>The chart shows car ownership in three cities, 2000–2020.</div>
          <svg viewBox="0 0 120 70" style={{ width: '100%', background: 'var(--bg-elevated)', borderRadius: 8 }}>
            {[15, 35, 55].map(y => <line key={y} x1="8" x2="116" y1={y} y2={y} stroke="var(--border)" strokeWidth="0.6" />)}
            <polyline points="10,55 35,48 60,40 85,30 112,18" fill="none" stroke="#6A35E8" strokeWidth="2" />
            <polyline points="10,40 35,42 60,38 85,40 112,36" fill="none" stroke="#0A7A9E" strokeWidth="2" />
            <polyline points="10,25 35,30 60,36 85,44 112,52" fill="none" stroke="#AE5408" strokeWidth="2" />
          </svg>
        </div>
        <div>
          <div style={{ fontSize: 10, lineHeight: 1.7, color: 'var(--text-primary)', padding: 8, borderRadius: 8, background: 'var(--bg-elevated)' }}>
            The number of cars {mark('have risen', 'g')} sharply in Dubai, while London {mark('stayed same', 'g')}. Sydney showed a {mark('big', 'w')} decline.
          </div>
          <div style={{ marginTop: 8, padding: '6px 8px', borderRadius: 8, border: '1px dashed var(--border)', fontSize: 9, lineHeight: 1.45 }}>
            <span style={{ color: 'var(--accent-danger)', textDecoration: 'line-through' }}>have risen</span> → <b style={{ color: 'var(--accent-success)' }}>has risen</b>
            <div style={{ color: 'var(--text-muted)' }}>"The number of" takes a singular verb.</div>
          </div>
        </div>
      </div>
    </Frame>
  );
}

function SpeakingPreview() {
  return (
    <Frame title="Speaking · Part 1" right={<Chip active color="#0A7A9E">Q1 / 4</Chip>}>
      <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-elevated)', fontSize: 11, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 10 }}>Do you enjoy travelling? Why or why not?</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <span style={{ width: 34, height: 34, borderRadius: '50%', background: 'linear-gradient(135deg,#0A7A9E,#6A35E8)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 5px color-mix(in srgb, #0A7A9E 18%, transparent)' }}><Mic2 size={15} color="white" /></span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, height: 24 }}>
          {[8, 16, 11, 22, 14, 19, 9, 17, 12, 20, 10, 15, 7].map((h, i) => <span key={i} style={{ width: 3, height: h, borderRadius: 2, background: '#0A7A9E', opacity: 0.75 }} />)}
        </div>
        <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>0:24</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 5, marginBottom: 10 }}>
        {[['Overall', '6.0'], ['Fluency', '6.5'], ['Vocab', '6.0'], ['Grammar', '5.5']].map(([l, v]) => (
          <div key={l} style={{ textAlign: 'center', padding: '5px 2px', borderRadius: 8, background: 'var(--bg-elevated)' }}>
            <div style={{ fontFamily: 'var(--font-score)', fontSize: 13, fontWeight: 800, color: '#0A7A9E' }}>{v}</div>
            <div style={{ fontSize: 8, color: 'var(--text-muted)' }}>{l}</div>
          </div>
        ))}
      </div>
      <div style={{ fontSize: 9, fontWeight: 800, color: 'var(--accent-primary)', marginBottom: 3 }}>BETTER PHRASING</div>
      <div style={{ fontSize: 10, fontStyle: 'italic', color: 'var(--text-secondary)', padding: '6px 8px', borderRadius: 8, background: 'var(--glow-purple)' }}>"Yes, I really enjoy travelling because it lets me experience new cultures."</div>
    </Frame>
  );
}

const SKILLS = [
  {
    id: 'reading', label: 'Reading', icon: BookOpen, color: '#0A7F5C', Preview: ReadingPreview,
    tagline: 'Read faster. Answer with confidence.',
    text: 'Academic passages with the real question types and an exam timer, so speed and accuracy grow together.',
    points: ['True / False / Not Given, headings and more', 'Highlight key words right in the passage', 'Every wrong answer explained'],
  },
  {
    id: 'listening', label: 'Listening', icon: Headphones, color: '#AE5408', Preview: ListeningPreview,
    tagline: 'Listen once. Catch every detail.',
    text: 'Practise like test day: the recording plays once, and you answer while it runs.',
    points: ['All four parts, from conversations to lectures', 'Practice mode to replay any sentence', 'Spot the traps speakers use'],
  },
  {
    id: 'writing', label: 'Writing', icon: PenLine, color: '#6A35E8', Preview: WritingPreview,
    tagline: 'Turn ideas into band-worthy writing.',
    text: 'Write Task 1 and Task 2, then see every mistake marked in your own text with a clear fix.',
    points: ['Band score on all four official criteria', 'Mistakes marked right in your essay', 'Explanations in English or Bahasa Indonesia'],
  },
  {
    id: 'speaking', label: 'Speaking', icon: Mic2, color: '#0A7A9E', Preview: SpeakingPreview,
    tagline: 'Speak clearly. Sound natural.',
    text: 'Answer real Part 1, 2 and 3 questions out loud and get feedback on what you actually said.',
    points: ['Fluency, vocabulary and grammar scores', 'A better way to say your answer', 'Practise anywhere, right on your phone'],
  },
];

const ROTATE_MS = 6000;

/**
 * Landing section: the four skills as an accordion, with a preview of the matching screen.
 * It cycles on its own until the visitor picks a skill, then stays on their choice.
 */
export default function SkillShowcase() {
  const isMobile = useIsMobile();
  const [active, setActive] = useState('reading');
  const [touched, setTouched] = useState(false);
  const current = SKILLS.find(s => s.id === active) ?? SKILLS[0];

  useEffect(() => {
    if (touched || isMobile) return undefined;
    const timer = setInterval(() => setActive(id => SKILLS[(SKILLS.findIndex(s => s.id === id) + 1) % SKILLS.length].id), ROTATE_MS);
    return () => clearInterval(timer);
  }, [touched, isMobile]);

  const choose = (id) => {
    setTouched(true);
    setActive(a => (isMobile && a === id ? null : id));
  };

  return (
    <section aria-labelledby="skills-heading" style={{ position: 'relative', zIndex: 1, padding: isMobile ? '40px 16px 60px' : '60px 40px 90px', maxWidth: 1180, margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: isMobile ? 24 : 40 }}>
        <h2 id="skills-heading" style={{ fontSize: isMobile ? 26 : 36, fontFamily: 'var(--font-display)', marginBottom: 8 }}>See how you’ll practise</h2>
        <p style={{ fontSize: isMobile ? 14 : 16, color: 'var(--text-secondary)', maxWidth: 560, margin: '0 auto' }}>Four skills, one place. Pick a skill to see the screen you’ll study on.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.15fr 1fr', gap: isMobile ? 0 : 36, alignItems: 'center' }}>
        {!isMobile && (
          <div aria-hidden style={{ height: 340, position: 'relative' }}>
            <AnimatePresence mode="wait">
              <motion.div key={current.id} initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} transition={{ duration: 0.3 }} style={{ position: 'absolute', inset: 0 }}>
                <current.Preview />
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {SKILLS.map(skill => {
            const open = active === skill.id;
            return (
              <div key={skill.id} style={{ borderRadius: 18, background: open ? `color-mix(in srgb, ${skill.color} 9%, var(--bg-card))` : 'var(--bg-card)', border: `1px solid ${open ? `color-mix(in srgb, ${skill.color} 45%, transparent)` : 'var(--glass-edge)'}`, boxShadow: open ? 'var(--card-shadow)' : 'none', transition: 'background 0.25s, border-color 0.25s' }}>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`skill-panel-${skill.id}`}
                  onClick={() => choose(skill.id)}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: isMobile ? '16px 16px' : '18px 22px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                  <span style={{ width: 36, height: 36, borderRadius: 11, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `color-mix(in srgb, ${skill.color} 16%, transparent)` }}>
                    <skill.icon size={18} style={{ color: skill.color }} />
                  </span>
                  <span style={{ flex: 1, fontSize: isMobile ? 18 : 21, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{skill.label}</span>
                  {open ? <Minus size={20} style={{ color: skill.color }} /> : <Plus size={20} style={{ color: 'var(--text-secondary)' }} />}
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div id={`skill-panel-${skill.id}`} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25 }} style={{ overflow: 'hidden' }}>
                      <div style={{ padding: isMobile ? '0 16px 16px' : '0 22px 20px' }}>
                        <div style={{ fontSize: isMobile ? 16 : 17, fontWeight: 700, color: skill.color, fontFamily: 'var(--font-display)', marginBottom: 6 }}>{skill.tagline}</div>
                        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: 10 }}>{skill.text}</p>
                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {skill.points.map(point => (
                            <li key={point} style={{ display: 'flex', gap: 8, fontSize: 13, color: 'var(--text-primary)' }}>
                              <Check size={15} style={{ color: skill.color, flexShrink: 0, marginTop: 2 }} /> {point}
                            </li>
                          ))}
                        </ul>
                        {isMobile && <div aria-hidden style={{ marginTop: 14 }}><skill.Preview /></div>}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ textAlign: 'center', marginTop: isMobile ? 26 : 40 }}>
        <Link to="/register" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 28px', fontSize: 16, textDecoration: 'none' }}>
          Start with a free placement test <ArrowRight size={18} />
        </Link>
      </div>
    </section>
  );
}
