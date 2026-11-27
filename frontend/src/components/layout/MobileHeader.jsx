import { Menu, Flame, Target, Sun, Moon } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import logo from '../../assets/logo-removebg-preview.png';

export default function MobileHeader({ onMenuOpen }) {
  const user = useAppStore(s => s.user);
  const theme = useAppStore(s => s.theme);
  const toggleTheme = useAppStore(s => s.toggleTheme);

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 50,
      background: 'var(--header-bg)', backdropFilter: 'blur(20px)',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '12px 16px',
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <img src={logo} alt="Smart IELTS" style={{ height: 30, objectFit: 'contain' }} />
      </div>

      {/* Stats + hamburger */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {user && (
          <>
            <div title={`${user.streak_days ?? 0}-day study streak`} aria-label={`${user.streak_days ?? 0}-day study streak`} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--tint-amber)', border: '1px solid var(--border)', borderRadius: 20, padding: '4px 10px' }}>
              <Flame size={13} style={{ color: 'var(--accent-warning)' }} />
              <span style={{ fontFamily: 'var(--font-score)', fontSize: 12, fontWeight: 700, color: 'var(--accent-warning)' }}>{user.streak_days ?? 0}</span>
            </div>
            <div title={`Target band ${user.target_band ?? 7}`} aria-label={`Target band ${user.target_band ?? 7}`} style={{ display: 'flex', alignItems: 'center', gap: 4, background: 'var(--glow-purple)', border: '1px solid var(--border-glow)', borderRadius: 20, padding: '4px 10px' }}>
              <Target size={12} style={{ color: 'var(--accent-lime-text)' }} />
              <span style={{ fontFamily: 'var(--font-score)', fontSize: 12, fontWeight: 700, color: 'var(--accent-lime-text)' }}>Goal {user.target_band ?? 7}</span>
            </div>
          </>
        )}
        <button type="button" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme} style={{
          width: 34, height: 34, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-secondary)',
        }}>
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button type="button" aria-label="Open menu" onClick={onMenuOpen} style={{
          width: 34, height: 34, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-secondary)',
        }}>
          <Menu size={18} />
        </button>
      </div>
    </header>
  );
}
