import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, LogOut, Settings, Lock } from 'lucide-react';
import PlacementNavItem from './PlacementNavItem';
import { usePlacementStatus } from '../../hooks/useCurriculum';
import { NAV_ITEMS } from './navItems';
import { useAppStore } from '../../store/useAppStore';
import { useLogout } from '../../hooks/useAuth';
import logo from '../../assets/logo-removebg-preview.png';

// Same order as the desktop sidebar, plus the admin-only settings link.
const navItems = [
  ...NAV_ITEMS,
  { to: '/setup', icon: Settings, label: 'API Key Settings', adminOnly: true },
];

export default function MobileDrawer({ open, onClose }) {
  const user = useAppStore(s => s.user);
  const { mutate: logout } = useLogout();
  const placement = usePlacementStatus();

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }} />

          {/* Drawer */}
          <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            style={{
              position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 201,
              width: 280, background: 'var(--bg-secondary)',
              borderRight: '1px solid var(--border)',
              display: 'flex', flexDirection: 'column', overflowY: 'auto',
            }}>
            {/* Header */}
            <div style={{ padding: '20px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <img src={logo} alt="Smart IELTS" style={{ height: 32, objectFit: 'contain' }} />
              </div>
              <button onClick={onClose} style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-muted)' }}>
                <X size={16} />
              </button>
            </div>

            {/* User pill */}
            {user && (
              <div style={{ margin: '12px 12px 4px', padding: '12px', background: 'var(--bg-elevated)', borderRadius: 12, border: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--grad-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: 'var(--on-accent)', flexShrink: 0 }}>
                  {user.name?.[0]?.toUpperCase()}
                </div>
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Target: Band {user.target_band ?? 7}</div>
                </div>
              </div>
            )}

            {/* Nav */}
            <nav style={{ flex: 1, padding: '8px 12px' }}>
              {navItems.filter(item => !item.adminOnly || user?.is_admin).map((item, i) => {
                if (item.isHeader) return (
                  <div key={i}>
                    <div style={{ padding: '16px 8px 6px', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>{item.label}</div>
                    {item.label === 'LEARN' && <PlacementNavItem status={placement} onNavigate={onClose} large />}
                  </div>
                );
                const locked = item.needsPlacement && placement.loaded && !placement.complete;
                return (
                  <NavLink key={item.to} to={item.to} end={item.end} onClick={onClose} style={({ isActive }) => ({
                    display: 'flex', alignItems: 'center', gap: 12, padding: '11px 12px', borderRadius: 10,
                    marginBottom: 2, textDecoration: 'none', fontSize: 15, fontWeight: isActive ? 700 : 500,
                    color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
                    background: isActive ? 'var(--bg-elevated)' : 'transparent',
                    boxShadow: isActive ? 'inset 0 0 0 1px var(--border)' : 'none',
                  })}>
                    {({ isActive }) => (
                      <>
                        <item.icon size={18} style={{ color: isActive ? 'var(--accent-lime-text)' : 'currentColor' }} />
                        <span style={{ flex: 1 }}>{item.label}</span>
                        {locked && <Lock size={13} aria-label="Locked until the placement test is done" style={{ color: 'var(--text-muted)' }} />}
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            {/* Logout */}
            <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
              <button onClick={() => { logout(); onClose(); }} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', color: 'var(--accent-danger)', cursor: 'pointer', fontSize: 14, fontWeight: 500, width: '100%' }}>
                <LogOut size={16} /> Log out
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
