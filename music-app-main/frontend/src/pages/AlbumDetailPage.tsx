import type { Album, Song } from '../features/music/musicTypes';
import { mediaUrl } from '../services/apiClient';
import { SongTable } from '../components/music/SongTable';
import { EmptyState } from '../components/common/EmptyState';

const artistOf = (album: Album) => typeof album.artist === 'string' ? 'Independent artist' : album.artist?.name || 'Independent artist';

export function AlbumDetailPage({ album, onBack, onPlay, onDownload, onReport, onReportAlbum }: { album: Album; onBack: () => void; onPlay: (song: Song, collection?: Song[]) => void; onDownload: (song: Song) => void; onReport: (song: Song) => void; onReportAlbum: (album: Album) => void }) {
  const tracks = album.songs || [];

  return <section className="page-section album-detail-page">
    <button className="artist-back" onClick={onBack}>← Back</button>
    <header className="album-detail-hero">
      {album.coverUrl ? <img className="album-detail-cover" src={mediaUrl(album.coverUrl)} alt={`${album.title} album cover`} /> : <div className="album-detail-cover album-detail-cover-empty">♫</div>}
      <div className="album-detail-copy">
        <span className="section-eyebrow">ALBUM</span>
        <h1>{album.title}</h1>
        <p className="album-detail-artist">{artistOf(album)}</p>
        {album.description && <p>{album.description}</p>}
        <span className="album-detail-count">{tracks.length} {tracks.length === 1 ? 'song' : 'songs'}</span>
        {tracks.length > 0 && <button className="button button-dark" onClick={() => onPlay(tracks[0], tracks)}>▶ Play album</button>}
        <button className="text-button" onClick={() => onReportAlbum(album)}>⚑ Report album</button>
      </div>
    </header>
    <section className="artist-catalog-section">
      <div className="section-heading"><div><span className="section-eyebrow">TRACKLIST</span><h2>Songs on this album</h2></div></div>
      {tracks.length ? <SongTable songs={tracks} onPlay={(song) => onPlay(song, tracks)} onDownload={onDownload} onReport={onReport} fallbackCoverUrl={album.coverUrl} /> : <EmptyState title="No songs on this album yet" detail="Tracks will appear here when the artist adds them." />}
    </section>
  </section>;
}
