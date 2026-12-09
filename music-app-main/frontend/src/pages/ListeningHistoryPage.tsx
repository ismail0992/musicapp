import { MetricCard, MetricRow } from '../components/common/MetricCard';
import { EmptyState } from '../components/common/EmptyState';
import { PageIntro } from '../components/common/PageIntro';
import type { ListeningEvent, Song } from '../features/music/musicTypes';
import { mediaUrl } from '../services/apiClient';

const artistOf = (song: Song) => typeof song.artist === 'string' ? 'Independent artist' : song.artist?.name || 'Independent artist';

export function ListeningHistoryPage({ history, onPlay }: { history: ListeningEvent[]; onPlay: (song: Song, collection?: Song[]) => void }) {
  const songs = history.map((event) => event.song);
  const uniqueTracks = new Set(songs.map((song) => song._id)).size;
  return <section className="page-section"><PageIntro eyebrow="YOUR LIBRARY" title="Recently played" description="Your personal play history, separate from platform-wide stream counts." /><MetricRow><MetricCard label="RECENT PLAYS" value={history.length} /><MetricCard label="UNIQUE TRACKS" value={uniqueTracks} /><MetricCard label="HISTORY WINDOW" value="100 plays" /></MetricRow><div className="history-list">{history.map((event, index) => <article className="history-row" key={event._id}><span className="track-rank">{String(index + 1).padStart(2, '0')}</span><button className="history-cover" onClick={() => onPlay(event.song, songs)} aria-label={`Play ${event.song.title}`}>{event.song.coverUrl ? <img src={mediaUrl(event.song.coverUrl)} alt="" /> : <span>♫</span>}</button><div className="history-track"><strong>{event.song.title}</strong><small>{artistOf(event.song)} · {event.song.album || event.song.genre || 'Single'}</small></div><time dateTime={event.playedAt}>{new Date(event.playedAt).toLocaleString()}</time><button className="icon-action" onClick={() => onPlay(event.song, songs)} aria-label={`Play ${event.song.title}`}>▶</button></article>)}{history.length === 0 && <EmptyState title="Your recent plays will appear here" detail="Start listening and your personal history will build automatically." />}</div></section>;
}
