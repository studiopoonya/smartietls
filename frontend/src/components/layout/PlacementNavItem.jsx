import { NavLink } from 'react-router-dom';
import { Compass, ArrowRight } from 'lucide-react';

/**
 * The first thing a new learner should do, pinned in the menu until it is done: the placement
 * test that unlocks the skill tracks. It opens the next test in the series.
 */
export default function PlacementNavItem({ status, onNavigate, large = false }) {
  if (!status.loaded || status.complete || !status.nextLesson) return null;

  const started = status.done > 0;

  return (
    <NavLink
      to={`/learn/foundation/lesson/${status.nextLesson.slug}`}
      onClick={onNavigate}
      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: large ? '12px 12px' : '10px 12px', margin: '2px 0 8px', borderRadius: 14, textDecoration: 'none', color: 'var(--on-accent)', background: 'var(--grad-primary)', boxShadow: 'var(--button-shadow)' }}
    >
      <span style={{ width: 30, height: 30, borderRadius: 10, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.2)' }}>
        <Compass size={large ? 17 : 16} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: large ? 15 : 14, fontWeight: 700, fontFamily: 'var(--font-display)' }}>Placement test</span>
        <span style={{ display: 'block', fontSize: 12, opacity: 0.9 }}>
          {started ? `${status.done} of ${status.total} done · continue` : `Start here · ${status.minutesLeft || 45} min`}
        </span>
      </span>
      <ArrowRight size={15} style={{ flexShrink: 0 }} />
    </NavLink>
  );
}
