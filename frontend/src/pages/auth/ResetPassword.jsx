import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Eye, EyeOff, Lock } from 'lucide-react';
import api from '../../lib/axios';
import { toast } from '../../components/common/Toast';

function PasswordField({ id, label, value, onChange, placeholder, show, onToggle }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <label htmlFor={id} style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-secondary)', marginBottom: 8 }}>{label}</label>
      <div style={{ position: 'relative' }}>
        <Lock size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
        <input id={id} className="input-dark" type={show ? 'text' : 'password'} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} style={{ paddingLeft: 42, paddingRight: 42 }} minLength={8} required autoComplete="new-password" />
        <button type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={onToggle} style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

/** Opened from the emailed link: sets a new password, then sends the learner to log in. */
export default function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') ?? '';
  const email = params.get('email') ?? '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);

  const reset = useMutation({
    mutationFn: () => api.post('/reset-password', { token, email, password, password_confirmation: confirm }).then(r => r.data),
    onSuccess: (data) => {
      toast(data.message ?? 'Your password has been changed.', 'success');
      navigate('/login', { replace: true });
    },
  });

  const mismatch = confirm.length > 0 && password !== confirm;
  const errors = reset.error?.response?.data?.errors;
  const error = reset.error?.response?.status === 429
    ? 'Too many attempts. Please wait a minute and try again.'
    : errors?.email?.[0] ?? errors?.password?.[0] ?? errors?.token?.[0] ?? (reset.error ? 'Something went wrong. Please try again.' : null);

  if (!token || !email) {
    return (
      <div className="glow-card" style={{ padding: 32, textAlign: 'center' }}>
        <h1 style={{ fontSize: 22, marginBottom: 8 }}>This link is incomplete</h1>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 18 }}>Open the link from your email again, or ask for a new one.</p>
        <Link to="/forgot-password" className="btn-primary" style={{ display: 'inline-block', padding: '11px 20px', fontSize: 14, textDecoration: 'none' }}>Get a new link</Link>
      </div>
    );
  }

  return (
    <div>
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <h1 style={{ fontSize: 30, marginBottom: 8 }}>Choose a new password</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: 15 }}>For <b style={{ color: 'var(--text-primary)' }}>{email}</b></p>
      </div>

      <div className="glow-card" style={{ padding: 32 }}>
        {error && (
          <div role="alert" style={{ background: 'var(--mark-error)', borderRadius: 10, padding: '12px 16px', marginBottom: 20, fontSize: 14, color: 'var(--accent-danger)' }}>
            {error}{' '}
            {errors?.email && <Link to="/forgot-password" style={{ color: 'var(--accent-danger)', fontWeight: 700 }}>Get a new link</Link>}
          </div>
        )}
        <form onSubmit={e => { e.preventDefault(); if (!mismatch) reset.mutate(); }}>
          <PasswordField id="new-password" label="New password" value={password} onChange={setPassword} placeholder="At least 8 characters" show={show} onToggle={() => setShow(s => !s)} />
          <PasswordField id="confirm-password" label="Confirm new password" value={confirm} onChange={setConfirm} placeholder="Type it again" show={show} onToggle={() => setShow(s => !s)} />
          {mismatch && <div style={{ fontSize: 13, color: 'var(--accent-danger)', marginTop: -8, marginBottom: 12 }}>The passwords do not match.</div>}
          <button className="btn-primary" type="submit" disabled={reset.isPending || mismatch || password.length < 8} style={{ width: '100%', padding: '13px', fontSize: 15, marginTop: 8 }}>
            {reset.isPending ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      </div>

      <p style={{ textAlign: 'center', marginTop: 24, fontSize: 14 }}>
        <Link to="/login" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: 600 }}>Back to log in</Link>
      </p>
    </div>
  );
}
