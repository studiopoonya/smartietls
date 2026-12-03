import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Briefcase, GraduationCap, HeartPulse, Home, Leaf, Mic, BookMarked, BookOpen, RotateCcw, Sprout, Cpu, CheckCircle, CalendarCheck } from 'lucide-react';
import { useFoundationPacks, useFoundationProgram, useRefreshFoundation, useStartWordSession } from '../hooks/useFoundation';
import { useIsMobile } from '../hooks/useIsMobile';
import WordSession from '../components/foundation/WordSession';
import ShadowingPractice from '../components/foundation/ShadowingPractice';
import DailySession from '../components/foundation/DailySession';
import { StoryList, StoryReader } from '../components/foundation/Stories';

const PACK_STYLE = {
  everyday: { icon: Home, color: 'var(--accent-primary)' },
  education: { icon: GraduationCap, color: 'var(--accent-primary)' },
  technology: { icon: Cpu, color: 'var(--accent-primary)' },
  environment: { icon: Leaf, color: 'var(--accent-primary)' },
  health: { icon: HeartPulse, color: '#D5301F' },
  work: { icon: Briefcase, color: 'var(--accent-primary)' },
};

function Tabs({ value, onChange }) {
  return (
    <div role="tablist" aria-label="English Foundations" style={{ display: 'inline-flex', padding: 3, borderRadius: 12, background: 'var(--bg-elevated)', border: '1px solid var(--border)', marginBottom: 18 }}>
      {[['today', 'Today', CalendarCheck], ['words', 'Words', BookMarked], ['read', 'Read', BookOpen], ['speak', 'Say it', Mic]].map(([id, label, Icon]) => (
        <button key={id} type="button" role="tab" data-compact aria-selected={value === id} onClick={() => onChange(id)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 12px', borderRadius: 9, fontSize: 14, fontWeight: 700, cursor: 'pointer', border: 'none', background: value === id ? 'var(--accent-lime)' : 'transparent', color: value === id ? 'var(--on-lime)' : 'var(--text-secondary)' }}>
          <Icon size={15} /> {label}
        </button>
      ))}
    </div>
  );
}

function PackCard({ pack, onStart, starting }) {
  const style = PACK_STYLE[pack.slug] ?? PACK_STYLE.everyday;
  const allLearned = pack.learned === pack.total;
  return (
    <button type="button" onClick={onStart} disabled={starting} className="glow-card" style={{ textAlign: 'left', padding: 16, cursor: 'pointer', border: '1px solid var(--glass-edge)', display: 'block', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
        <span style={{ width: 40, height: 40, borderRadius: 12, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `color-mix(in srgb, ${style.color} 10%, transparent)` }}>
          <style.icon size={19} style={{ color: style.color }} />
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>{pack.title}</span>
          <span style={{ display: 'block', fontSize: 12, color: 'var(--text-muted)' }}>{pack.description}</span>
        </span>
        {pack.due > 0 && <span title="Words due for review" style={{ fontFamily: 'var(--font-score)', fontSize: 12, fontWeight: 700, color: 'var(--on-lime)', background: 'var(--accent-lime)', borderRadius: 99, padding: '2px 9px', flexShrink: 0 }}>{pack.due}</span>}
      </div>
      <div style={{ height: 7, borderRadius: 99, background: 'var(--border)', overflow: 'hidden', display: 'flex' }}>
        <div style={{ width: `${(pack.mastered / pack.total) * 100}%`, background: style.color }} />
        <div style={{ width: `${((pack.learned - pack.mastered) / pack.total) * 100}%`, background: `color-mix(in srgb, ${style.color} 40%, transparent)` }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>
        <span>{pack.learned}/{pack.total} learned · {pack.mastered} mastered</span>
        <span style={{ fontWeight: 700, color: style.color }}>{allLearned ? (pack.due ? 'Review →' : 'All learned ✓') : 'Learn 5 words →'}</span>
      </div>
    </button>
  );
}

function WordsTab({ data }) {
  const start = useStartWordSession();
  const refresh = useRefreshFoundation();
  const isMobile = useIsMobile();
  const [active, setActive] = useState(null);

  const open = (pack) => start.mutate(pack?.slug, {
    onSuccess: (session) => setActive({ session, title: pack ? pack.title : 'Review due words' }),
  });
  const close = () => { setActive(null); refresh(); };

  if (active) return <WordSession session={active.session} title={active.title} onClose={close} />;

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(3,1fr)' : 'repeat(3, 1fr)', gap: 10, marginBottom: 16 }}>
        {[['Learned', `${data.learned}/${data.total}`, 'var(--accent-primary)'], ['Mastered', data.mastered, 'var(--accent-success)'], ['Due today', data.due, 'var(--accent-warning)']].map(([label, value, color]) => (
          <div key={label} className="glow-card" style={{ padding: isMobile ? '12px' : '14px 16px' }}>
            <div style={{ fontFamily: 'var(--font-score)', fontSize: isMobile ? 20 : 24, fontWeight: 700, color }}>{value}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</div>
          </div>
        ))}
      </div>

      {data.due > 0 ? (
        <button type="button" onClick={() => open(null)} disabled={start.isPending} style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px', marginBottom: 18, borderRadius: 16, border: 'none', cursor: 'pointer', textAlign: 'left', color: 'var(--on-accent)', background: 'var(--grad-primary)', boxShadow: 'var(--button-shadow)' }}>
          <RotateCcw size={20} />
          <span style={{ flex: 1 }}>
            <span style={{ display: 'block', fontSize: 15, fontWeight: 700, fontFamily: 'var(--font-display)' }}>Review {data.due} word{data.due === 1 ? '' : 's'} due today</span>
            <span style={{ display: 'block', fontSize: 12, opacity: 0.9 }}>Short reviews at the right time move words into long-term memory.</span>
          </span>
          <span style={{ fontWeight: 700 }}>{start.isPending ? '…' : 'Start →'}</span>
        </button>
      ) : data.learned > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 14px', marginBottom: 18, borderRadius: 14, background: 'var(--bg-card)', fontSize: 13, color: 'var(--text-secondary)' }}>
          <CheckCircle size={16} style={{ color: 'var(--accent-success)' }} /> No reviews due today. Learn some new words below.
        </div>
      )}

      <h2 style={{ fontSize: 16, fontFamily: 'var(--font-display)', marginBottom: 10 }}>Word packs</h2>
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: 10 }}>
        {data.packs.map(pack => <PackCard key={pack.slug} pack={pack} starting={start.isPending} onStart={() => open(pack)} />)}
      </div>
    </div>
  );
}

/** English Foundations: everyday vocabulary with spaced repetition and speaking practice. */
export default function FoundationEnglish() {
  const isMobile = useIsMobile();
  const [params, setParams] = useSearchParams();
  const tab = ['words', 'read', 'speak'].includes(params.get('tab')) ? params.get('tab') : 'today';
  const storySlug = tab === 'read' ? params.get('story') : null;
  const { data, isLoading } = useFoundationPacks();
  const { data: program, isLoading: programLoading } = useFoundationProgram();

  return (
    <div style={{ padding: isMobile ? '20px 16px' : '36px 40px', maxWidth: 820, margin: '0 auto' }}>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <Sprout size={22} style={{ color: 'var(--accent-success)' }} />
          <h1 style={{ fontSize: isMobile ? 22 : 26, fontFamily: 'var(--font-display)' }}>English Foundations</h1>
        </div>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>Build your basic English in 30 days, 15 minutes a day: words, listening, speaking and grammar, one small step at a time.</p>
      </motion.div>

      <Tabs value={tab} onChange={value => setParams(value === 'today' ? {} : { tab: value })} />

      {tab === 'read' ? (
        storySlug
          ? <StoryReader key={storySlug} slug={storySlug} onBack={() => setParams({ tab: 'read' })} onOpen={slug => setParams({ tab: 'read', story: slug })} />
          : <StoryList onOpen={slug => { setParams({ tab: 'read', story: slug }); window.scrollTo({ top: 0 }); }} />
      ) : isLoading || !data || (tab === 'today' && (programLoading || !program)) ? (
        <div className="skeleton" style={{ height: 260, borderRadius: 18 }} />
      ) : tab === 'today' ? <DailySession program={program} packs={data.packs} />
        : tab === 'words' ? <WordsTab data={data} /> : <ShadowingPractice packs={data.packs} />}
    </div>
  );
}
