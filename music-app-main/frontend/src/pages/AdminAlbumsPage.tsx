import type { Album } from '../features/music/musicTypes';
import { EmptyState } from '../components/common/EmptyState';
import { PageIntro } from '../components/common/PageIntro';
import { mediaUrl } from '../services/apiClient';

export function AdminAlbumsPage({ albums, onStatus }: { albums: Album[]; onStatus: (album: Album) => void }) {
  return <section className="page-section"><PageIntro eyebrow="ADMINISTRATION" title="Album review" description="Review releases across the platform and hide albums that need moderation." /><div className="admin-album-list">{albums.length ? albums.map((album) => <article className="admin-album-row" key={album._id}><img src={album.coverUrl ? mediaUrl(album.coverUrl) : ''} alt="" /><div><strong>{album.title}</strong><span>{typeof album.artist === 'string' ? 'Artist' : album.artist.name} · {album.songs.length} tracks</span></div><button className={album.status === 'suspended' ? 'status-badge suspended' : 'status-badge'} onClick={() => onStatus(album)}>{album.status}</button></article>) : <EmptyState title="No albums yet" detail="Artist releases will appear here for admin review." />}</div></section>;
}
