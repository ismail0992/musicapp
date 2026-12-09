import { useState, type FormEvent } from 'react';
import { mediaUrl } from '../../services/apiClient';
import type { Album, Song } from '../../features/music/musicTypes';

export function AlbumManager({ albums, songs, onCreate, onUpdate, onDelete, onAddSong, onRemoveSong }: { albums: Album[]; songs: Song[]; onCreate: (details: { title: string; description: string }, cover?: File) => Promise<void>; onUpdate: (id: string, details: { title: string; description: string }, cover?: File) => Promise<void>; onDelete: (album: Album) => void; onAddSong: (albumId: string, songId: string) => Promise<void>; onRemoveSong: (albumId: string, songId: string) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [cover, setCover] = useState<File | undefined>();
  const [songSelections, setSongSelections] = useState<Record<string, string>>({});

  const create = async (event: FormEvent) => {
    event.preventDefault();
    await onCreate({ title, description }, cover);
    setTitle('');
    setDescription('');
    setCover(undefined);
    const coverInput = document.getElementById('album-cover-new') as HTMLInputElement | null;
    if (coverInput) coverInput.value = '';
  };

  const update = async (event: FormEvent<HTMLFormElement>, album: Album) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const nextTitle = String(formData.get('title') || album.title);
    const nextDescription = String(formData.get('description') || '');
    const nextCover = formData.get('cover');
    await onUpdate(album._id, { title: nextTitle, description: nextDescription }, nextCover instanceof File && nextCover.size ? nextCover : undefined);
  };

  return <section className="album-manager"><div className="album-manager-heading"><div><div className="eyebrow muted">RELEASES</div><h3>Your albums</h3></div><span>{albums.length} albums</span></div><form className="album-create-form" onSubmit={create}><label className="field-label">ALBUM TITLE<input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Name your album" /></label><label className="field-label">DESCRIPTION<input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Optional release notes" /></label><label className="cover-picker">{cover ? cover.name : '＋ Add album cover'}<input id="album-cover-new" type="file" accept="image/*" onChange={(event) => setCover(event.target.files?.[0])} /></label><button className="button button-dark">Create album <span>＋</span></button></form><div className="artist-albums">{albums.map((album) => <article className="artist-album" key={album._id}><div className="artist-album-top">{album.coverUrl ? <img className="artist-album-cover" src={mediaUrl(album.coverUrl)} alt={`${album.title} cover`} /> : <div className="artist-album-cover album-cover-empty">♫</div>}<div className="artist-album-info"><span className="album-track-count">{album.songs.length} TRACKS</span><strong>{album.title}</strong><small>{album.description || 'No release description yet.'}</small></div><button className="icon-action danger-text" aria-label={`Delete ${album.title}`} onClick={() => onDelete(album)}>×</button></div><form className="album-edit-form" onSubmit={(event) => void update(event, album)}><input name="title" aria-label="Album title" defaultValue={album.title} required /><input name="description" aria-label="Album description" defaultValue={album.description} placeholder="Description" /><label className="cover-picker compact">Change cover<input name="cover" type="file" accept="image/*" /></label><button className="text-button">Save</button></form><div className="album-add-song"><select aria-label={`Add a song to ${album.title}`} value={songSelections[album._id] || ''} onChange={(event) => setSongSelections((current) => ({ ...current, [album._id]: event.target.value }))}><option value="">Add a song from your catalog</option>{songs.filter((song) => !album.songs.some((albumSong) => albumSong._id === song._id)).map((song) => <option key={song._id} value={song._id}>{song.title}</option>)}</select><button className="icon-action" disabled={!songSelections[album._id]} onClick={async () => { const selectedSong = songSelections[album._id]; if (selectedSong) { await onAddSong(album._id, selectedSong); setSongSelections((current) => ({ ...current, [album._id]: '' })); } }}>＋</button></div>{album.songs.map((song) => <div className="album-song-row" key={song._id}><span>♫</span><span>{song.title}</span><button className="icon-action danger-text" aria-label={`Remove ${song.title} from ${album.title}`} onClick={() => void onRemoveSong(album._id, song._id)}>×</button></div>)}</article>)}{albums.length === 0 && <div className="album-empty"><span>▧</span><strong>Your releases go here.</strong><p>Create an album and add songs from your catalog.</p></div>}</div></section>;
}
