import { NavLink } from 'react-router-dom';
import { LayoutDashboard, PenLine, Sprout, Map, Menu } from 'lucide-react';

const mainItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
  { to: '/foundation', icon: Sprout, label: 'Daily' },
  { to: '/learn', end: true, icon: Map, label: 'Path' },
  { to: '/learn/writing', icon: PenLine, label: 'Writing' },
];

export default function BottomNav({ onMenuOpen }) {
  return (
    <nav style={{
      position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 100,
      background: 'var(--header-bg)', backdropFilter: 'blur(20px)',
      borderTop: '1px solid var(--border)',
      display: 'flex', alignItems: 'center',
      paddingBottom: 'env(safe-area-inset-bottom, 0px)',
    }}>
      {mainItems.map(item => (
        <NavLink key={item.to} to={item.to} end={item.end} style={({ isActive }) => ({
          flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 3, padding: '8px 0 7px',
          textDecoration: 'none', color: isActive ? 'var(--text-primary)' : 'var(--text-muted)',
          fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-display)',
          transition: 'color 0.2s',
          position: 'relative',
        })}>
          {({ isActive }) => (
            <>
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 26, borderRadius: 99, background: isActive ? 'var(--accent-lime)' : 'transparent', color: isActive ? 'var(--on-lime)' : 'currentColor', transition: 'background 0.2s' }}>
                <item.icon size={19} />
              </span>
              {item.label}
            </>
          )}
        </NavLink>
      ))}
      {/* More button */}
      <button onClick={onMenuOpen} style={{
        flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', gap: 3, padding: '8px 0 7px',
        background: 'none', border: 'none', cursor: 'pointer',
        color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-display)',
      }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 44, height: 26 }}><Menu size={19} /></span>
        More
      </button>
    </nav>
  );
}
