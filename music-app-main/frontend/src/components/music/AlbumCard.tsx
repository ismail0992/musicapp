import type { Album } from '../../features/music/musicTypes';
import { mediaUrl } from '../../services/apiClient';

const artistOf = (album: Album) => typeof album.artist === 'string' ? 'Independent artist' : album.artist?.name || 'Independent artist';
const covers = ['cover-amber', 'cover-blue', 'cover-lime', 'cover-pink', 'cover-lilac', 'cover-orange'];

export function AlbumCard({ album, index, onOpen }: { album: Album; index: number; onOpen: (album: Album) => void }) {
  return <article className="album-card"><button className="album-card-cover" onClick={() => onOpen(album)} aria-label={`Open ${album.title}`}><span className={`album-cover-fallback ${covers[index % covers.length]}`}>♫</span>{album.coverUrl && <img src={mediaUrl(album.coverUrl)} alt={`${album.title} cover`} />}<span className="album-play album-open">↗</span></button><button className="album-card-title" onClick={() => onOpen(album)}>{album.title}</button><p>{artistOf(album)} · Album</p><small>{album.songs.length} tracks</small></article>;
}
