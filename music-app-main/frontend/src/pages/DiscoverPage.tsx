import { useState } from 'react';
import { SongCard } from '../components/music/SongCard';
import { EmptyState } from '../components/common/EmptyState';
import { AlbumCard } from '../components/music/AlbumCard';
import { FeaturedPlaylistCard } from '../components/music/FeaturedPlaylistCard';
import type { Album, Playlist, Song } from '../features/music/musicTypes';
import { mediaUrl } from '../services/apiClient';

const covers = ['cover-amber', 'cover-blue', 'cover-lime', 'cover-pink', 'cover-lilac', 'cover-orange'];
const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
};

export function DiscoverPage({ songs, albums, featuredPlaylists, activeSongId, queue, likedSongIds, onPlay, onDownload, onQueue, onLike, onReport, onResumeQueue, onOpenAlbum, onOpenFeaturedPlaylist, admin = false }: { songs: Song[]; albums: Album[]; featuredPlaylists: Playlist[]; activeSongId?: string; queue: Song[]; likedSongIds: string[]; onPlay: (song: Song, collection?: Song[]) => void; onDownload: (song: Song) => void; onQueue: (song: Song) => void; onLike: (song: Song) => void; onReport: (song: Song) => void; onResumeQueue: () => void; onOpenAlbum: (album: Album) => void; onOpenFeaturedPlaylist: (playlist: Playlist) => void; admin?: boolean }) {
  const [genre, setGenre] = useState('All music');
  const genres = ['All music', ...Array.from(new Map(songs.map((song) => song.genre?.trim()).filter((value): value is string => Boolean(value)).map((value) => {
    const normalized = value.toLocaleLowerCase();
    const label = normalized === 'afrobeat' ? 'Afrobeat' : `${value[0].toLocaleUpperCase()}${value.slice(1)}`;
    return [normalized, label] as const;
  })).values())];
  const recentSongs = [...songs]
    .sort((first, second) => Date.parse(second.createdAt || '') - Date.parse(first.createdAt || ''))
    .slice(0, 50);
  const exploreSongs = recentSongs.filter((song) => genre === 'All music' || song.genre?.trim().toLocaleLowerCase() === genre.toLocaleLowerCase());
  return <div className="home-feed">
    <section className="welcome-section"><div><div className="eyebrow"><span className="live-dot" /> YOUR DAILY SOUNDTRACK</div><h1>{greeting()}</h1></div><div className="welcome-badge"><span>♫</span> New music, every day</div></section>
    {!activeSongId && queue.length > 0 && <section className="saved-queue-banner"><div><span className="section-eyebrow">SAVED QUEUE</span><strong>{queue.length} tracks ready to play</strong><small>Your queue is saved on this device.</small></div><button className="button button-dark" onClick={onResumeQueue}>Resume queue <span>▶</span></button></section>}
    <section className="quick-access" aria-label="Recently added songs">{recentSongs.slice(0, 6).map((song, index) => <button className="quick-tile" key={song._id} onClick={() => onPlay(song, recentSongs)}><span className={`quick-cover ${covers[index % covers.length]}`}>{song.coverUrl ? <img src={mediaUrl(song.coverUrl)} alt={`${song.title} cover`} /> : <span>{['◒', '✳', '◉', '⌁', '✺', '◍'][index % 6]}</span>}</span><span className="quick-title">{song.title}</span><span className="quick-play">▶</span></button>)}</section>
    {albums.length > 0 && <section className="album-feed"><div className="section-heading"><div><div className="eyebrow muted">FULL RELEASES</div><h2>Albums to get into</h2><p className="section-subtitle">Complete projects from Santan artists.</p></div></div><div className="album-grid">{albums.map((album, index) => <AlbumCard key={album._id} album={album} index={index} onOpen={onOpenAlbum} />)}</div></section>}
    {featuredPlaylists.length > 0 && <section className="featured-playlist-shelf"><div className="section-heading"><div><div className="eyebrow muted">SANTAN ORIGINALS</div><h2>Brought by Santan</h2><p className="section-subtitle">Handpicked playlists and the songs moving listeners right now.</p></div></div><div className="featured-playlist-grid">{featuredPlaylists.map((playlist) => <FeaturedPlaylistCard key={playlist._id} playlist={playlist} onOpen={onOpenFeaturedPlaylist} />)}</div></section>}
    <section className="feed-section"><div className="section-heading"><div><div className="eyebrow muted">RECENT TRACKS</div><h2>Explore</h2><p className="section-subtitle">Scroll through up to 50 of the latest songs.</p></div></div>
      <div className="filter-row" aria-label="Filter recent songs by genre">{genres.map((item) => <button key={item} className={genre === item ? 'filter-chip active' : 'filter-chip'} onClick={() => setGenre(item)}>{item === 'All music' ? 'Explore' : item}</button>)}</div>
      <div className="explore-song-rail">{exploreSongs.length ? exploreSongs.map((song, index) => <SongCard key={song._id} song={song} index={index} playing={activeSongId === song._id} liked={likedSongIds.includes(song._id)} onPlay={() => onPlay(song, exploreSongs)} onDownload={() => onDownload(song)} onQueue={() => onQueue(song)} onLike={() => onLike(song)} onReport={() => onReport(song)} admin={admin} />) : <EmptyState title="No tracks found" detail="Try another genre or check back soon for fresh releases." />}</div>
    </section>
  </div>;
}
