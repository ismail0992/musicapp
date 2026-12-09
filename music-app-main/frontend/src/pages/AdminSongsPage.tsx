import { useMemo, useState } from 'react';
import { MetricCard, MetricRow } from '../components/common/MetricCard';
import { PageIntro } from '../components/common/PageIntro';
import { SongTable } from '../components/music/SongTable';
import type { Song } from '../features/music/musicTypes';

interface AdminStats { musicCount: number; userCount: number; musicianCount: number; totalStreams: number }

export function AdminSongsPage({ songs, stats, onStatus, onDelete }: { songs: Song[]; stats: AdminStats; onStatus: (song: Song) => void; onDelete: (song: Song) => void }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const filteredSongs = useMemo(() => songs.filter((song) => {
    const artistName = typeof song.artist === 'string' ? song.artist : song.artist?.name || '';
    const matchesQuery = `${song.title} ${song.album || ''} ${song.genre || ''} ${artistName} ${song.creatorName || ''}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesQuery && (status === 'all' || song.status === status);
  }), [songs, query, status]);

  return <section className="page-section"><PageIntro eyebrow="ADMIN / CATALOG" title="Every track, in one place." description="Search songs and filter by availability, including tracks suspended from listening." /><MetricRow><MetricCard label="TOTAL SONGS" value={stats.musicCount} /><MetricCard label="TOTAL STREAMS" value={stats.totalStreams} /><MetricCard label="MUSICIANS" value={stats.musicianCount} /></MetricRow><div className="admin-filters"><label className="field-label">SEARCH CATALOG<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Track, album, artist, or genre" /></label><label className="field-label">STATUS<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="suspended">Suspended</option></select></label><span className="admin-result-count">{filteredSongs.length} of {songs.length} tracks</span></div><SongTable songs={filteredSongs} onPlay={() => undefined} onDownload={() => undefined} admin onStatus={onStatus} onDelete={onDelete} /></section>;
}
