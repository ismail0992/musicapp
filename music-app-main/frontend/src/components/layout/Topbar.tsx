import type { Account } from '../../features/auth/authTypes';

const initialsOf = (name: string) => name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

export function Topbar({ title, user, search, onSearch, onLogin, onRegister, onProfile }: { title: string; user?: Account; search: string; onSearch: (value: string) => void; onLogin: () => void; onRegister: () => void; onProfile: () => void }) {
  return <header className="topbar">
    <div className="top-navigation"><div className="crumb"><strong>{title}</strong></div></div>
    <div className="top-actions">
      <label className="search-box"><span>⌕</span><input className="global-search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="What do you want to play?" />{search && <button className="clear-search" onClick={() => onSearch('')} aria-label="Clear search">×</button>}</label>
      {user ? <button className="account-pill" onClick={onProfile}><span className="avatar">{initialsOf(user.name)}</span><span className="account-name">{user.name}</span><span className="chevron">⌄</span></button> : <div className="auth-actions"><button className="text-button" onClick={onLogin}>Log in</button><button className="button button-dark button-small" onClick={onRegister}>Sign up <span>↗</span></button></div>}
    </div>
  </header>;
}
