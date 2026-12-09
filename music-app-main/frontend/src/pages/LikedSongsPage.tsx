import { EmptyState } from '../components/common/EmptyState';
import { PageIntro } from '../components/common/PageIntro';
import { SongTable } from '../components/music/SongTable';
import type { Song } from '../features/music/musicTypes';

export function LikedSongsPage({ songs, onPlay, onDownload, onRemove, activeSongId }: { songs: Song[]; onPlay: (song: Song) => void; onDownload: (song: Song) => void; onRemove: (song: Song) => void; activeSongId?: string }) {
  return <section className="page-section"><PageIntro eyebrow="YOUR LIBRARY" title="Songs you love." description="Your liked music, collected in one place." />{songs.length ? <SongTable songs={songs} onPlay={onPlay} onDownload={onDownload} onUnlike={onRemove} activeSongId={activeSongId} /> : <EmptyState title="No liked songs yet" detail="Tap the heart on a song to keep it here." />}</section>;
}
