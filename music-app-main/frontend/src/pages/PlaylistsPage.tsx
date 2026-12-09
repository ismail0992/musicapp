import { useEffect, useState, type FormEvent } from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { PageIntro } from '../components/common/PageIntro';
import type { Playlist, Song } from '../features/music/musicTypes';
import { mediaUrl } from '../services/apiClient';

const artistOf = (song: Song) => typeof song.artist === 'string' ? 'Independent artist' : song.artist?.name || 'Independent artist';
const covers = ['cover-amber', 'cover-blue', 'cover-lime', 'cover-pink', 'cover-lilac', 'cover-orange'];

export function PlaylistsPage({ playlists, catalog, onCreate, onUpdate, onDelete, onAddSong, onRemoveSong, onPlay }: { playlists: Playlist[]; catalog: Song[]; onCreate: (details: { name: string; description: string }) => Promise<void>; onUpdate: (id: string, details: { name: string; description: string }) => Promise<void>; onDelete: (id: string) => Promise<void>; onAddSong: (playlistId: string, songId: string) => Promise<void>; onRemoveSong: (playlistId: string, songId: string) => Promise<void>; onPlay: (song: Song, collection?: Song[]) => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [songId, setSongId] = useState('');
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const selected = playlists.find((playlist) => playlist._id === selectedId) || playlists[0];

  useEffect(() => {
    if (selected) {
      setEditName(selected.name);
      setEditDescription(selected.description || '');
    }
  }, [selected?._id, selected?.name, selected?.description]);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    await onCreate({ name, description });
    setName('');
    setDescription('');
  };

  const update = async (event: FormEvent) => {
    event.preventDefault();
    if (selected) await onUpdate(selected._id, { name: editName, description: editDescription });
  };

  return <section className="page-section"><PageIntro eyebrow="YOUR LIBRARY" title="Make it yours." description="Build playlists for every mood, moment, and long way home." /><div className="playlist-layout"><aside className="playlist-rail"><form className="playlist-create" onSubmit={create}><div className="panel-kicker">NEW PLAYLIST</div><label className="field-label">PLAYLIST NAME<input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Late night drive" /></label><label className="field-label">DESCRIPTION<input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Optional" /></label><button className="button button-dark submit-wide">Create playlist <span>＋</span></button></form><div className="playlist-list-heading">YOUR PLAYLISTS <span>{playlists.length}</span></div>{playlists.map((playlist, index) => <button key={playlist._id} className={selected?._id === playlist._id ? 'playlist-nav selected' : 'playlist-nav'} onClick={() => { setSelectedId(playlist._id); setEditName(playlist.name); setEditDescription(playlist.description || ''); }}><span className={`playlist-thumb ${covers[index % covers.length]}`}>♫</span><span>{playlist.name}<small>{playlist.songs.length} tracks</small></span></button>)}{playlists.length === 0 && <p className="playlist-hint">Your playlists will show up here.</p>}</aside><div className="playlist-detail">{selected ? <><div className="playlist-hero"><div className="playlist-art">♫</div><div><div className="eyebrow">PLAYLIST</div><h2>{selected.name}</h2><p>{selected.description || 'A collection made by you.'}</p><span>{selected.songs.length} songs · yours to shape</span></div></div><form className="playlist-edit" onSubmit={update}><input aria-label="Playlist name" required value={editName} onChange={(event) => setEditName(event.target.value)} /><input aria-label="Playlist description" value={editDescription} onChange={(event) => setEditDescription(event.target.value)} placeholder="Add a description" /><button className="text-button">Save details</button><button className="text-button danger-text" type="button" onClick={() => void onDelete(selected._id)}>Delete playlist</button></form><div className="add-song-row"><select aria-label="Choose a song" value={songId} onChange={(event) => setSongId(event.target.value)}><option value="">Choose a song to add</option>{catalog.map((song) => <option key={song._id} value={song._id}>{song.title} — {artistOf(song)}</option>)}</select><button className="button button-dark" disabled={!songId} onClick={async () => { if (songId) { await onAddSong(selected._id, songId); setSongId(''); } }}>Add song <span>＋</span></button></div><div className="playlist-tracks">{selected.songs.map((song, index) => <div className="playlist-track" key={song._id}><span className="track-index">{String(index + 1).padStart(2, '0')}</span><button className="track-play" onClick={() => onPlay(song, selected.songs)}>▶</button>{song.coverUrl ? <img className="track-cover" src={mediaUrl(song.coverUrl)} alt="" /> : <span className={`track-cover ${covers[index % covers.length]}`}>♫</span>}<span className="track-copy"><strong>{song.title}</strong><small>{artistOf(song)}</small></span><span className="track-album">{song.album || 'Single'}</span><span className="track-streams">{song.streams.toLocaleString()}</span><button className="icon-action danger-text" aria-label={`Remove ${song.title}`} onClick={() => void onRemoveSong(selected._id, song._id)}>×</button></div>)}{selected.songs.length === 0 && <EmptyState title="Your playlist is ready" detail="Add a track from the catalog to get started." />}</div></> : <div className="playlist-empty"><EmptyState title="Start your first playlist" detail="Create a playlist and build a collection that is yours." /></div>}</div></div></section>;
}
