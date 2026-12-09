import { createPortal } from 'react-dom';
import type { Role } from '../../features/auth/authTypes';

export type View = 'discover' | 'artists' | 'artist' | 'album' | 'featured-playlist' | 'following' | 'history' | 'admin-albums' | 'admin-activity' | 'streams' | 'playlists' | 'likes' | 'studio' | 'admin-songs' | 'admin-users' | 'profile';

export function Sidebar({ role, view, onNavigate, onSearch, mobileMenuOpen }: { role?: Role; view: View; onNavigate: (view: View) => void; onSearch: () => void; mobileMenuOpen: boolean }) {
  const item = (target: View, icon: string, label: string) => <button key={target} className={view === target ? 'nav-item selected' : 'nav-item'} onClick={() => onNavigate(target)}><span>{icon}</span> {label}</button>;
  return <aside className="sidebar">
    <a className="brand" href="#home" onClick={() => onNavigate('discover')}><span className="brand-mark">S</span><span>santan</span></a>
    <div className="side-label">MENU</div>
    <nav className="side-nav">
      {item('discover', '⌂', 'Home')}{item('artists', '♬', 'Artists')}
      <button className="nav-item" onClick={onSearch}><span>⌕</span> Search</button>
    </nav>
    <div className="library-block"><div className="library-heading"><span>▤</span> Your Library <button onClick={() => onNavigate(role === 'admin' ? 'admin-songs' : role === 'musician' ? 'studio' : role === 'user' ? 'playlists' : 'discover')} aria-label="Open your library">＋</button></div>{(role === 'user' || role === 'musician') && item('playlists', '♫', 'Your playlists')}{(role === 'user' || role === 'musician') && item('likes', '♥', 'Liked songs')}{(role === 'user' || role === 'musician') && item('following', '◎', 'Following')}{(role === 'user' || role === 'musician') && item('history', '◴', 'Recently played')}{(role === 'user' || role === 'musician') && item('streams', '◷', role === 'musician' ? 'Your catalog streams' : 'Platform stream totals')}{role === 'musician' && item('studio', '♫', 'Artist studio')}{role === 'admin' && item('admin-songs', '▤', 'All songs')}{role === 'admin' && item('admin-albums', '▣', 'Albums')}{role === 'admin' && item('admin-users', '♙', 'People')}{role === 'admin' && item('admin-activity', '⚑', 'Reports & activity')}{role && item('profile', '◉', 'Account')}</div>
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {item('discover', '⌂', 'Home')}
      <button className="nav-item" onClick={onSearch}><span>⌕</span> Search</button>
      <button className={view === 'playlists' ? 'nav-item selected' : 'nav-item'} onClick={() => onNavigate('playlists')}><span>♫</span> Your playlists</button>
      <button className={view === 'likes' ? 'nav-item selected' : 'nav-item'} onClick={() => onNavigate('likes')}><span>♥</span> Liked songs</button>
    </nav>
    {mobileMenuOpen && createPortal(<nav className="mobile-extra-menu" aria-label="More navigation">
      <div className="mobile-extra-heading">SANTAN NAVIGATION</div>
      {item('discover', '⌂', 'Home')}
      {item('artists', '♬', 'Artists')}
      <button className="nav-item" onClick={onSearch}><span>⌕</span> Search</button>
      <button className={view === 'playlists' ? 'nav-item selected' : 'nav-item'} onClick={() => onNavigate('playlists')}><span>♫</span> Your playlists</button>
      <button className={view === 'likes' ? 'nav-item selected' : 'nav-item'} onClick={() => onNavigate('likes')}><span>♥</span> Liked songs</button>
      {(role === 'user' || role === 'musician') && item('following', '◎', 'Following')}
      {(role === 'user' || role === 'musician') && item('history', '◴', 'Recently played')}
      {(role === 'user' || role === 'musician') && item('streams', '◷', role === 'musician' ? 'Your catalog streams' : 'Platform stream totals')}
      {role === 'musician' && item('studio', '♫', 'Artist studio')}
      {role === 'admin' && item('admin-songs', '▤', 'All songs')}
      {role === 'admin' && item('admin-albums', '▣', 'Albums')}
      {role === 'admin' && item('admin-users', '♙', 'People')}
      {role === 'admin' && item('admin-activity', '⚑', 'Reports & activity')}
      {role && item('profile', '◉', 'Account')}
    </nav>, document.body)}
    <div className="sidebar-bottom"><div className="side-note"><span className="note-spark">✳</span><p>Find your next favorite. Your next favorite finds you.</p></div><div className="sidebar-footer"><span>Independent sounds.</span><span>Santan</span></div></div>
  </aside>;
}
