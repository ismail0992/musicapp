import { useEffect, useState, type FormEvent } from 'react';
import type { Song } from '../../features/music/musicTypes';
import { mediaUrl } from '../../services/apiClient';

// Keep the editable metadata in one strongly typed form payload.
export interface SongEditDetails {
  title: string;
  album: string;
  genre: string;
  coverUrl: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  attribution: string;
}

// Render the song editor as a branded dialog above the musician studio.
export function EditSongModal({ song, busy, onClose, onSave }: {
  song: Song;
  busy: boolean;
  onClose: () => void;
  onSave: (details: SongEditDetails) => Promise<void>;
}) {
  // Initialize each field from the selected catalog track.
  const [title, setTitle] = useState(song.title);
  const [album, setAlbum] = useState(song.album || '');
  const [genre, setGenre] = useState(song.genre || '');
  const [coverUrl, setCoverUrl] = useState(song.coverUrl || '');
  const [license, setLicense] = useState(song.license || 'All rights reserved');
  const [licenseUrl, setLicenseUrl] = useState(song.licenseUrl || '');
  const [sourceUrl, setSourceUrl] = useState(song.sourceUrl || '');
  const [attribution, setAttribution] = useState(song.attribution || '');

  // Let musicians dismiss the editor with Escape and lock background scrolling.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [busy, onClose]);

  // Submit all edited fields together so the catalog update stays consistent.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSave({ title, album, genre, coverUrl, license, licenseUrl, sourceUrl, attribution });
  };

  // Display the selected track's artwork when its cover URL is valid.
  const normalizedCoverUrl = coverUrl.trim();

  return (
    <div className="modal-backdrop edit-song-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !busy) onClose();
    }}>
      <section className="edit-song-modal" role="dialog" aria-modal="true" aria-labelledby="edit-song-title">
        <header className="edit-song-header">
          <div>
            <div className="eyebrow muted">ARTIST TOOLS / TRACK DETAILS</div>
            <h2 id="edit-song-title">Edit your song</h2>
            <p>Update the information listeners see in your catalog.</p>
          </div>
          <button className="edit-song-close" type="button" onClick={onClose} disabled={busy} aria-label="Close song editor">×</button>
        </header>

        <form className="edit-song-form" onSubmit={submit}>
          <div className="edit-song-cover-preview">
            {normalizedCoverUrl ? <img src={mediaUrl(normalizedCoverUrl)} alt={`${title || 'Track'} cover preview`} /> : <span>♫</span>}
            <div><strong>{title || 'Untitled track'}</strong><small>{song.streams.toLocaleString()} plays · Audio file stays the same</small></div>
          </div>

          <label className="field-label">TRACK TITLE<input required maxLength={120} autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give it a name" /></label>
          <div className="form-pair">
            <label className="field-label">ALBUM TITLE<input maxLength={120} value={album} onChange={(event) => setAlbum(event.target.value)} placeholder="Optional" /></label>
            <label className="field-label">GENRE<input maxLength={60} value={genre} onChange={(event) => setGenre(event.target.value)} placeholder="e.g. Afrobeat" /></label>
          </div>
          <label className="field-label">TRACK COVER IMAGE URL<input type="url" value={coverUrl} onChange={(event) => setCoverUrl(event.target.value)} placeholder="https://example.com/cover.jpg" /></label>
          <div className="form-pair">
            <label className="field-label">LICENSE<select value={license} onChange={(event) => setLicense(event.target.value)}>
              <option>All rights reserved</option>
              <option>CC0 1.0</option>
              <option>CC BY 4.0</option>
              <option>CC BY-SA 4.0</option>
              <option>CC BY-NC 4.0</option>
              <option>Custom</option>
            </select></label>
            <label className="field-label">LICENSE TERMS URL<input type="url" value={licenseUrl} onChange={(event) => setLicenseUrl(event.target.value)} placeholder="https://creativecommons.org/licenses/by/4.0/" /></label>
          </div>
          <label className="field-label">ORIGINAL SOURCE URL<input type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://source-of-the-track.example" /></label>
          <label className="field-label">REQUIRED ATTRIBUTION<input maxLength={500} value={attribution} onChange={(event) => setAttribution(event.target.value)} placeholder="Creator and credit text required by the license" /></label>

          <footer className="edit-song-actions">
            <button className="button button-dark" type="button" onClick={onClose} disabled={busy}>Cancel</button>
            <button className="button button-lime" type="submit" disabled={busy || !title.trim()}>{busy ? 'Saving…' : 'Save changes'} <span>↗</span></button>
          </footer>
        </form>
      </section>
    </div>
  );
}
