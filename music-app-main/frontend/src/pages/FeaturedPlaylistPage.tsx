import type { Playlist, Song } from '../features/music/musicTypes';
import { mediaUrl } from '../services/apiClient';
import { SongTable } from '../components/music/SongTable';
import { EmptyState } from '../components/common/EmptyState';

export function FeaturedPlaylistPage({ playlist, onBack, onPlay, onDownload }: { playlist: Playlist; onBack: () => void; onPlay: (song: Song, collection?: Song[]) => void; onDownload: (song: Song) => void }) {
  const songs = playlist.songs || [];
  const cover = playlist.coverUrl || songs[0]?.coverUrl;

  return <section className="page-section album-detail-page featured-playlist-page">
    <button className="artist-back" onClick={onBack}>← Back to home</button>
    <header className="album-detail-hero">
      {cover ? <img className="album-detail-cover" src={mediaUrl(cover)} alt={`${playlist.name} cover`} /> : <div className="album-detail-cover album-detail-cover-empty">♫</div>}
      <div className="album-detail-copy">
        <span className="section-eyebrow">SANTAN PLAYLIST</span>
        <h1>{playlist.name}</h1>
        <p className="album-detail-artist">Brought by {playlist.curatorName || 'Santan'}</p>
        {playlist.description && <p>{playlist.description}</p>}
        <span className="album-detail-count">{songs.length} {songs.length === 1 ? 'song' : 'songs'}</span>
        {songs.length > 0 && <button className="button button-dark" onClick={() => onPlay(songs[0], songs)}>▶ Play playlist</button>}
      </div>
    </header>
    <section className="artist-catalog-section">
      <div className="section-heading"><div><span className="section-eyebrow">{playlist.name === 'Top 50' ? 'RANKED BY STREAMS' : 'PLAYLIST TRACKS'}</span><h2>Tracklist</h2></div></div>
      {songs.length ? <SongTable songs={songs} onPlay={(song) => onPlay(song, songs)} onDownload={onDownload} fallbackCoverUrl={cover} ranked /> : <EmptyState title="This playlist is being prepared" detail="Santan will add matching songs as they become available." />}
    </section>
  </section>;
}
