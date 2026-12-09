import { MetricCard, MetricRow } from '../components/common/MetricCard';
import { PageIntro } from '../components/common/PageIntro';
import { SongTable } from '../components/music/SongTable';
import type { Song } from '../features/music/musicTypes';

export function StreamsPage({ songs, onPlay, onDownload, activeSongId, musician = false }: { songs: Song[]; onPlay: (song: Song, collection?: Song[]) => void; onDownload: (song: Song) => void; activeSongId?: string; musician?: boolean }) {
  const total = songs.reduce((sum, song) => sum + song.streams, 0);
  return <section className="page-section"><PageIntro eyebrow={musician ? 'YOUR ARTIST CATALOG' : 'PLATFORM LISTENING'} title={musician ? 'Your catalog streams.' : 'Platform stream totals.'} description={musician ? 'See stream counts for songs in your own catalog. Listener play history stays private to each listener.' : 'These are platform-wide play counts for active tracks. Your personal recent plays are listed separately.'} /><MetricRow><MetricCard label={musician ? 'YOUR CATALOG STREAMS' : 'PLATFORM STREAMS'} value={total} /><MetricCard label={musician ? 'YOUR TRACKS' : 'ACTIVE TRACKS'} value={songs.length} /><MetricCard label="COUNT SCOPE" value={musician ? 'Your catalog' : 'Platform-wide'} /></MetricRow><SongTable songs={songs} onPlay={(song) => onPlay(song, songs)} onDownload={onDownload} activeSongId={activeSongId} /></section>;
}
