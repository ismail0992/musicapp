import { useMemo, useState, type FormEvent } from 'react';
import { AlbumManager } from '../components/music/AlbumManager';
import { MetricCard, MetricRow } from '../components/common/MetricCard';
import { PageIntro } from '../components/common/PageIntro';
import type { Album, Song } from '../features/music/musicTypes';
import { api, mediaUrl } from '../services/apiClient';
import { ArtistProfileForm, type ArtistProfileDetails } from '../components/forms/ArtistProfileForm';

export function StudioPage({ songs, albums, token, artistProfile, onSaveArtistProfile, onUploaded, onPlay, onEdit, onCoverChange, onDelete, onAlbumCreated, onAlbumUpdated, onAlbumDeleted, onAddSongToAlbum, onRemoveSongFromAlbum }: { songs: Song[]; albums: Album[]; token: string; artistProfile: ArtistProfileDetails; onSaveArtistProfile: (data: FormData) => Promise<void>; onUploaded: () => Promise<void>; onPlay: (song: Song, collection?: Song[]) => void; onEdit: (song: Song) => void; onCoverChange: (song: Song) => Promise<void>; onDelete: (id: string) => void; onAlbumCreated: (details: { title: string; description: string }, cover?: File) => Promise<void>; onAlbumUpdated: (id: string, details: { title: string; description: string }, cover?: File) => Promise<void>; onAlbumDeleted: (album: Album) => void; onAddSongToAlbum: (albumId: string, songId: string) => Promise<void>; onRemoveSongFromAlbum: (albumId: string, songId: string) => Promise<void> }) {
  const [title, setTitle] = useState('');
  const [album, setAlbum] = useState('');
  const [genre, setGenre] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState('');
  const [license, setLicense] = useState('All rights reserved');
  const [licenseUrl, setLicenseUrl] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [attribution, setAttribution] = useState('');
  const [uploading, setUploading] = useState(false);
  const [note, setNote] = useState('');
  const [catalogSort, setCatalogSort] = useState<'newest' | 'oldest' | 'plays-low' | 'plays-high' | 'title'>('newest');
  const sortedSongs = useMemo(() => [...songs].sort((first, second) => {
    if (catalogSort === 'plays-low') return first.streams - second.streams;
    if (catalogSort === 'plays-high') return second.streams - first.streams;
    if (catalogSort === 'title') return first.title.localeCompare(second.title);
    return catalogSort === 'oldest' ? Date.parse(first.createdAt || '') - Date.parse(second.createdAt || '') : Date.parse(second.createdAt || '') - Date.parse(first.createdAt || '');
  }), [songs, catalogSort]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) { setNote('Choose an audio file first.'); return; }
    setUploading(true);
    setNote('');
    try {
      const data = new FormData();
      data.append('title', title);
      data.append('album', album);
      data.append('genre', genre);
      data.append('audio', file);
      if (coverUrl.trim()) data.append('coverUrl', coverUrl.trim());
      data.append('license', license);
      if (licenseUrl.trim()) data.append('licenseUrl', licenseUrl.trim());
      if (sourceUrl.trim()) data.append('sourceUrl', sourceUrl.trim());
      if (attribution.trim()) data.append('attribution', attribution.trim());
      await api.upload(token, data);
      setTitle(''); setAlbum(''); setGenre(''); setFile(null); setCoverUrl(''); setLicense('All rights reserved'); setLicenseUrl(''); setSourceUrl(''); setAttribution('');
      const audioInput = document.getElementById('audio-file') as HTMLInputElement | null;
      if (audioInput) audioInput.value = '';
      setNote('Your track is live in the catalog.');
      await onUploaded();
    } catch (error) { setNote(error instanceof Error ? error.message : 'Upload failed.'); }
    finally { setUploading(false); }
  };

  return <section className="page-section"><PageIntro eyebrow="ARTIST TOOLS" title="Make room for your sound." description="Release music, build albums, and keep every track and cover looking the way you want." /><ArtistProfileForm profile={artistProfile} onSave={onSaveArtistProfile} /><MetricRow><MetricCard label="IN YOUR CATALOG" value={songs.length} /><MetricCard label="TOTAL PLAYS" value={songs.reduce((total, song) => total + song.streams, 0)} /><MetricCard label="ALBUMS" value={albums.length} /></MetricRow><div className="studio-layout"><form className="upload-panel" onSubmit={submit}><div className="panel-kicker">NEW RELEASE <span>01 / 01</span></div><h3>Upload a track</h3><label className="field-label">TRACK TITLE<input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give it a name" /></label><div className="form-pair"><label className="field-label">ALBUM TITLE<input value={album} onChange={(event) => setAlbum(event.target.value)} placeholder="Optional" /></label><label className="field-label">GENRE<input value={genre} onChange={(event) => setGenre(event.target.value)} placeholder="e.g. Alté" /></label></div><label className="file-drop" htmlFor="audio-file"><span className="upload-symbol">↑</span><strong>{file?.name || 'Choose an audio file'}</strong><small>MP3, WAV, AAC · up to 25 MB</small><input id="audio-file" type="file" accept="audio/*" onChange={(event) => setFile(event.target.files?.[0] || null)} /></label><label className="field-label">TRACK COVER IMAGE URL<input type="url" value={coverUrl} onChange={(event) => setCoverUrl(event.target.value)} placeholder="https://example.com/cover.jpg" /></label><label className="field-label">LICENSE<select value={license} onChange={(event) => setLicense(event.target.value)}><option>All rights reserved</option><option>CC0 1.0</option><option>CC BY 4.0</option><option>CC BY-SA 4.0</option><option>CC BY-NC 4.0</option><option>Custom</option></select></label><label className="field-label">LICENSE TERMS URL<input type="url" value={licenseUrl} onChange={(event) => setLicenseUrl(event.target.value)} placeholder="https://creativecommons.org/licenses/by/4.0/" /></label><label className="field-label">ORIGINAL SOURCE URL<input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://source-of-the-track.example" /></label><label className="field-label">REQUIRED ATTRIBUTION<input value={attribution} onChange={(event) => setAttribution(event.target.value)} placeholder="Creator and credit text required by the license" /></label>{note && <p className="form-note">{note}</p>}<button className="button button-dark submit-wide" disabled={uploading}>{uploading ? 'Uploading…' : 'Publish track'} <span>↗</span></button></form><div className="catalog-panel"><div className="catalog-panel-heading"><div className="panel-kicker">YOUR CATALOG <span>{String(songs.length).padStart(2, '0')} TRACKS</span></div><label className="field-label catalog-sort">SORT BY<select value={catalogSort} onChange={(event) => setCatalogSort(event.target.value as typeof catalogSort)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="plays-low">Lowest streams</option><option value="plays-high">Highest streams</option><option value="title">Alphabetical</option></select></label></div>{sortedSongs.length ? sortedSongs.map((song) => <div className="catalog-row" key={song._id}>{song.coverUrl ? <img className="catalog-cover" src={mediaUrl(song.coverUrl)} alt="" /> : <div className="table-play cover-lime">♫</div>}<div className="catalog-song"><strong>{song.title}</strong><span>{song.album || 'No album'} · {song.genre || 'No genre'} · {song.streams.toLocaleString()} plays</span></div><button className="icon-action" onClick={() => onPlay(song, songs)} aria-label={`Play ${song.title}`}>▶</button><button className="icon-action" onClick={() => onEdit(song)} aria-label={`Edit ${song.title}`}>✎</button><button className="icon-action" onClick={() => void onCoverChange(song)} aria-label={`Change cover link for ${song.title}`}>▧</button><button className="icon-action danger-text" onClick={() => onDelete(song._id)} aria-label={`Delete ${song.title}`}>×</button></div>) : <div className="catalog-empty"><span>♫</span><strong>Your songs live here.</strong><p>Upload your first track to get started.</p></div>}</div></div><AlbumManager albums={albums} songs={songs} onCreate={onAlbumCreated} onUpdate={onAlbumUpdated} onDelete={onAlbumDeleted} onAddSong={onAddSongToAlbum} onRemoveSong={onRemoveSongFromAlbum} /></section>;
}
