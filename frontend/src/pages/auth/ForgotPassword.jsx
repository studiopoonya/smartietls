import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { ArrowLeft, Mail, MailCheck } from 'lucide-react';
import api from '../../lib/axios';

/** Asks for the account email and sends a link to choose a new password. */
export default function ForgotPassword() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email ?? '');
  const send = useMutation({ mutationFn: (value) => api.post('/forgot-password', { email: value }).then(r => r.data) });
  const error = send.error?.response?.status === 429
    ? 'Too many requests. Please wait a minute and try again.'
    : send.error?.response?.data?.errors?.email?.[0] ?? send.error?.response?.data?.message ?? (send.error ? 'Something went wrong. Please try again.' : null);

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <h1 style={{ fontSize: 30, marginBottom: 8 }}>Forgot your password?</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>Enter your email and we will send you a link to choose a new one.</p>
      </div>

      <div className="glow-card" style={{ padding: 32 }}>
        {send.isSuccess ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <span style={{ width: 52, height: 52, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--accent-lime)', color: 'var(--on-lime)' }}><MailCheck size={24} /></span>
            </div>
            <h2 style={{ fontSize: 18, marginBottom: 8 }}>Check your email</h2>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 6 }}>
              If an account exists for <b style={{ color: 'var(--text-primary)' }}>{email}</b>, we have sent a link to reset the password. The link works for 60 minutes.
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 18 }}>No email after a few minutes? Check your spam folder, or try again.</p>
            <button type="button" className="btn-secondary" onClick={() => send.reset()} style={{ padding: '10px 18px', fontSize: 14 }}>Use a different email</button>
          </div>
        ) : (
          <form onSubmit={e => { e.preventDefault(); send.mutate(email.trim()); }}>
            {error && (
              <div role="alert" style={{ background: 'var(--mark-error)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: 14, color: 'var(--accent-danger)' }}>{error}</div>
            )}
            <label htmlFor="forgot-email" style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>Email</label>
            <div style={{ position: 'relative', marginBottom: 24 }}>
              <Mail size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input id="forgot-email" className="input-dark" type="email" placeholder="Enter your email" value={email} onChange={e => setEmail(e.target.value)} style={{ paddingLeft: 42 }} required autoFocus />
            </div>
            <button className="btn-primary" type="submit" disabled={send.isPending} style={{ width: '100%', padding: '13px', fontSize: 15 }}>
              {send.isPending ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        )}
      </div>

      <p style={{ textAlign: 'center', marginTop: 24, fontSize: 14 }}>
        <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: 600 }}><ArrowLeft size={14} /> Back to log in</Link>
      </p>
    </div>
  );
}
