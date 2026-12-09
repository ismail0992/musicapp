import type { Playlist } from '../../features/music/musicTypes';
import { mediaUrl } from '../../services/apiClient';

export function FeaturedPlaylistCard({ playlist, onOpen }: { playlist: Playlist; onOpen: (playlist: Playlist) => void }) {
  const cover = playlist.coverUrl || playlist.songs[0]?.coverUrl;

  return <button className="featured-playlist-card" onClick={() => onOpen(playlist)} aria-label={`Open ${playlist.name} playlist`}>
    <span className="featured-playlist-cover">
      {cover ? <img src={mediaUrl(cover)} alt={`${playlist.name} cover`} /> : <span>♫</span>}
      <span className="featured-playlist-play">▶</span>
    </span>
    <strong>{playlist.name}</strong>
    <small>Brought by {playlist.curatorName || 'Santan'} · {playlist.songs.length} songs</small>
  </button>;
}
