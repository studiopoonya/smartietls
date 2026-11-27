import { NavLink } from 'react-router-dom';
import { LogOut, Flame, Moon, Lock } from 'lucide-react';
import PlacementNavItem from './PlacementNavItem';
import { usePlacementStatus } from '../../hooks/useCurriculum';
import { NAV_ITEMS } from './navItems';
import { useAppStore } from '../../store/useAppStore';
import { useLogout } from '../../hooks/useAuth';
import logo from '../../assets/logo-removebg-preview.png';

/** A small on/off switch in the lime accent, used for dark mode. */
export function ThemeSwitch({ dark, onToggle }) {
  return (
    <button type="button" role="switch" aria-checked={dark} aria-label="Dark mode" onClick={onToggle} data-compact style={{ width: 40, height: 22, borderRadius: 99, border: 'none', padding: 0, cursor: 'pointer', position: 'relative', flexShrink: 0, background: dark ? 'var(--accent-lime)' : 'var(--track-empty)', transition: 'background 0.2s' }}>
      <span style={{ position: 'absolute', top: 3, left: dark ? 21 : 3, width: 16, height: 16, borderRadius: '50%', background: dark ? 'var(--on-lime)' : 'white', boxShadow: '0 1px 3px rgba(0,0,0,0.25)', transition: 'left 0.2s' }} />
    </button>
  );
}

export default function Sidebar() {
  const user = useAppStore(s => s.user);
  const theme = useAppStore(s => s.theme);
  const toggleTheme = useAppStore(s => s.toggleTheme);
  const { mutate: logout } = useLogout();
  const placement = usePlacementStatus();

  return (
    <aside style={{
      width: 236, minHeight: '100vh', background: 'var(--bg-sidebar)', borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column', position: 'sticky', top: 0, height: '100vh', overflow: 'hidden',
    }}>
      <div style={{ padding: '20px 18px 10px' }}>
        <img src={logo} alt="Smart IELTS" style={{ height: 36, objectFit: 'contain', display: 'block' }} />
      </div>

      <nav style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '4px 12px 12px' }}>
        {NAV_ITEMS.map((item, i) => {
          if (item.isHeader) return (
            <div key={i}>
              <div style={{ padding: '16px 10px 6px', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>{item.label}</div>
              {item.label === 'LEARN' && <PlacementNavItem status={placement} />}
            </div>
          );
          const locked = item.needsPlacement && placement.loaded && !placement.complete;
          return (
            <NavLink key={item.to} to={item.to} end={item.end} style={({ isActive }) => ({
              display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 10,
              marginBottom: 2, textDecoration: 'none', fontSize: 14, fontWeight: isActive ? 700 : 500,
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: isActive ? 'var(--bg-elevated)' : 'transparent',
              boxShadow: isActive ? 'inset 0 0 0 1px var(--border)' : 'none',
              transition: 'background 0.15s ease, color 0.15s ease',
            })}>
              {({ isActive }) => (
                <>
                  <item.icon size={16} style={{ color: isActive ? 'var(--accent-lime-text)' : 'currentColor', flexShrink: 0 }} />
                  <span style={{ flex: 1 }}>{item.label}</span>
                  {locked && <Lock size={12} aria-label="Locked until the placement test is done" style={{ color: 'var(--text-muted)' }} />}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div style={{ padding: '12px 12px 16px', borderTop: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', marginBottom: 6, fontSize: 14, color: 'var(--text-secondary)' }}>
          <Moon size={16} />
          <span style={{ flex: 1 }}>Dark mode</span>
          <ThemeSwitch dark={theme === 'dark'} onToggle={toggleTheme} />
        </div>
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, borderRadius: 14, background: 'var(--bg-elevated)' }}>
            <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, color: 'var(--on-accent)', flexShrink: 0 }}>
              {user.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user.name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <Flame size={11} style={{ color: 'var(--accent-warning)' }} />
                {user.streak_days ?? 0}d · Band {user.target_band ?? 7}
              </div>
            </div>
            <button type="button" onClick={() => logout()} aria-label="Log out" title="Log out" data-compact style={{ width: 30, height: 30, borderRadius: 8, border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
