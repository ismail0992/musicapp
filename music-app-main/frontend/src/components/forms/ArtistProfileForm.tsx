import { useState, type FormEvent } from 'react';

export interface ArtistProfileDetails { artistBio?: string; artistImageUrl?: string; artistBannerUrl?: string }

export function ArtistProfileForm({ profile, onSave }: { profile: ArtistProfileDetails; onSave: (data: FormData) => Promise<void> }) {
  const [bio, setBio] = useState(profile.artistBio || '');
  const [image, setImage] = useState<File | null>(null);
  const [banner, setBanner] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const data = new FormData();
    data.append('artistBio', bio);
    if (image) data.append('image', image);
    if (banner) data.append('banner', banner);
    setSaving(true);
    try { await onSave(data); setImage(null); setBanner(null); }
    finally { setSaving(false); }
  };
  return <form className="artist-profile-form" onSubmit={(event) => void submit(event)}><div><strong>Your artist profile</strong><small>Add your bio, profile photo, and banner. Image uploads use Cloudinary once configured.</small></div><label className="field-label">ARTIST BIO<textarea maxLength={1000} rows={3} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Introduce yourself to listeners" /></label><div className="form-pair"><label className="field-label">PROFILE PHOTO<input type="file" accept="image/*" onChange={(event) => setImage(event.target.files?.[0] || null)} />{image?.name || (profile.artistImageUrl ? 'Current photo saved' : 'No profile photo yet')}</label><label className="field-label">BANNER IMAGE<input type="file" accept="image/*" onChange={(event) => setBanner(event.target.files?.[0] || null)} />{banner?.name || (profile.artistBannerUrl ? 'Current banner saved' : 'No banner yet')}</label></div><button className="button button-dark button-small" disabled={saving}>{saving ? 'Saving…' : 'Save artist profile'}</button></form>;
}
