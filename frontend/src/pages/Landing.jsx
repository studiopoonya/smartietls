import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import SkillShowcase from '../components/landing/SkillShowcase';
import logo from '../assets/logo-removebg-preview.png';

export default function Landing() {
  return (
    <div style={{ minHeight: '100vh', background: 'transparent', overflowX: 'hidden' }}>
      {/* Ambient bg */}
      <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
        background: 'radial-gradient(ellipse 80% 50% at 50% -20%, color-mix(in srgb, var(--accent-primary) 20%, transparent) 0%, transparent 60%), radial-gradient(ellipse 40% 40% at 90% 80%, color-mix(in srgb, var(--accent-primary) 10%, transparent) 0%, transparent 50%)' }} />

      {/* Navbar */}
      <nav style={{ position: 'relative', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '20px 40px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <img src={logo} alt="Smart IELTS" style={{ height: 38, objectFit: 'contain' }} />
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <Link to="/register" style={{ padding: '9px 20px', borderRadius: 10, background: 'var(--grad-primary)', color: 'var(--on-accent)', textDecoration: 'none', fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-display)', boxShadow: '0 0 20px color-mix(in srgb, var(--accent-primary) 30%, transparent)' }}>Get Started</Link>
          <Link to="/login" style={{ padding: '9px 20px', borderRadius: 10, border: '1px solid var(--border)', background: 'transparent', color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 14, fontWeight: 500, fontFamily: 'var(--font-display)', transition: 'all 0.2s' }}>Log in</Link>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ position: 'relative', zIndex: 1, textAlign: 'center', padding: '100px 40px 80px' }}>
        <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <h1 style={{ fontSize: 'clamp(40px, 7vw, 76px)', fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1, marginBottom: 24, maxWidth: 800, margin: '0 auto 24px' }}>
            Score Band 7+ with
            <span style={{ display: 'block', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>AI-Powered IELTS Prep</span>
          </h1>
          <p style={{ fontSize: 18, color: 'var(--text-secondary)', maxWidth: 560, margin: '0 auto 40px', lineHeight: 1.7 }}>
            Get real-time feedback from an AI examiner trained on official IELTS band descriptors. Writing, Speaking, Reading, Listening — all four skills in one platform.
          </p>
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/register" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 28px', borderRadius: 12, background: 'var(--grad-primary)', color: 'var(--on-accent)', textDecoration: 'none', fontSize: 16, fontWeight: 700, fontFamily: 'var(--font-display)', boxShadow: '0 0 40px color-mix(in srgb, var(--accent-primary) 40%, transparent)' }}>
              Start for free <ArrowRight size={18} />
            </Link>
            <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '14px 28px', borderRadius: 12, border: '1px solid var(--border)', color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 16, fontWeight: 500, background: 'var(--bg-elevated)' }}>
              Log in
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Skills: accordion with a preview of each practice screen */}
      <SkillShowcase />

      {/* Stats */}
      <section style={{ position: 'relative', zIndex: 1, borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '60px 40px', textAlign: 'center' }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 60, flexWrap: 'wrap' }}>
          {[['Free', 'Placement test to find your level'], ['4 Skills', 'Writing, Speaking, Reading, Listening'], ['Instant', 'AI feedback on every attempt']].map(([stat, label]) => (
            <div key={stat}>
              <div style={{ fontFamily: 'var(--font-score)', fontSize: 32, fontWeight: 700, background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>{stat}</div>
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 4 }}>{label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section style={{ position: 'relative', zIndex: 1, textAlign: 'center', padding: '80px 40px' }}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} whileInView={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}>
          <h2 style={{ fontSize: 40, fontFamily: 'var(--font-display)', marginBottom: 16 }}>Ready to level up?</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 32, fontSize: 16 }}>Start practicing with your personal AI IELTS tutor today.</p>
          <Link to="/register" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '16px 36px', borderRadius: 14, background: 'var(--grad-primary)', color: 'var(--on-accent)', textDecoration: 'none', fontSize: 17, fontWeight: 700, fontFamily: 'var(--font-display)', boxShadow: '0 0 60px color-mix(in srgb, var(--accent-primary) 50%, transparent)' }}>
            Get started for free <ArrowRight size={20} />
          </Link>
        </motion.div>
      </section>

      <footer style={{ position: 'relative', zIndex: 1, borderTop: '1px solid var(--border)', padding: '24px 40px', textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
        © {new Date().getFullYear()} Smart IELTS. Smart Way to Your Target Score.
      </footer>
    </div>
  );
}
