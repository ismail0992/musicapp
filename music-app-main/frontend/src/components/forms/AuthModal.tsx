import { useState, type FormEvent } from 'react';
import type { Role } from '../../features/auth/authTypes';

export interface AuthForm {
  mode: 'login' | 'register';
  name: string;
  email: string;
  password: string;
  role: Role;
}

export function AuthModal({ mode, busy, notice, onClose, onMode, onSubmit }: { mode: 'login' | 'register'; busy: boolean; notice?: string; onClose: () => void; onMode: (mode: 'login' | 'register') => void; onSubmit: (form: AuthForm) => Promise<void> }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('user');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onSubmit({ mode, name, email, password, role });
  };

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="auth-modal"><button className="modal-close" onClick={onClose}>×</button><div className="eyebrow muted">WELCOME TO SANTAN</div><h2>{mode === 'login' ? 'Good to have you back.' : 'Your next chapter starts here.'}</h2><p>{notice || (mode === 'login' ? 'Sign in and pick up where the music left off.' : 'Join listeners and artists making their own sound.')}</p><form onSubmit={submit}>
    {mode === 'register' && <><label className="field-label">YOUR NAME<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="What should we call you?" /></label><label className="field-label">I AM HERE AS<select value={role} onChange={(event) => setRole(event.target.value as Role)}><option value="user">A listener</option><option value="musician">An artist / musician</option></select></label></>}
    <label className="field-label">EMAIL ADDRESS<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label><label className="field-label">PASSWORD<input required type="password" minLength={6} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" /></label><button className="button button-dark submit-wide" disabled={busy}>{busy ? 'One moment…' : mode === 'login' ? 'Log in' : 'Create account'} <span>↗</span></button></form><div className="modal-switch">{mode === 'login' ? 'New around here?' : 'Already have an account?'} <button onClick={() => onMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Log in'}</button></div></section></div>;
}
