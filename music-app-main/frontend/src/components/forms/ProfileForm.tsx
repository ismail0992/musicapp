import { useState, type FormEvent } from 'react';
import type { Session } from '../../features/auth/authTypes';

const initialsOf = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

export function ProfileForm({ session, onSave, onSignOut }: { session: Session; onSave: (details: { name?: string; email?: string; password?: string }) => Promise<void>; onSignOut: () => void }) {
  const [name, setName] = useState(session.user.name);
  const [email, setEmail] = useState(session.user.email);
  const [password, setPassword] = useState('');
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    await onSave({ name, email, ...(password ? { password } : {}) });
    setPassword('');
  };

  return <form className="profile-panel" onSubmit={submit}><div className="profile-avatar">{initialsOf(session.user.name)}</div><div className="profile-role">{session.user.role.toUpperCase()} ACCOUNT</div><label className="field-label">DISPLAY NAME<input value={name} onChange={(event) => setName(event.target.value)} /></label><label className="field-label">EMAIL ADDRESS<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label className="field-label">NEW PASSWORD<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Leave blank to keep your password" /></label><div className="profile-actions"><button className="button button-dark">Save changes <span>↗</span></button><button className="text-button" type="button" onClick={onSignOut}>Sign out</button></div></form>;
}
