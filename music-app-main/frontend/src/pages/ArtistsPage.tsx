import { useEffect, useState } from 'react';
import { EmptyState } from '../components/common/EmptyState';
import { PageIntro } from '../components/common/PageIntro';
import type { Artist } from '../features/music/musicTypes';
import { api, mediaUrl } from '../services/apiClient';

const EMPTY_ARTISTS: Artist[] = [];

export function ArtistsPage({ search, followingIds, onOpenArtist, onFollow, followedOnly = false, followedArtists = EMPTY_ARTISTS }: { search: string; followingIds: string[]; onOpenArtist: (artist: Artist) => void; onFollow: (artist: Artist) => void; followedOnly?: boolean; followedArtists?: Artist[] }) {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    if (followedOnly) { setArtists(followedArtists); setError(''); setLoading(false); return; }
    let active = true;
    setLoading(true);
    setError('');
    const timer = window.setTimeout(() => void api.artists(search.trim()).then((result) => { if (active) setArtists(result.artists); }).catch((requestError) => { if (active) { setArtists([]); setError(requestError instanceof Error ? requestError.message : 'Check the API connection and try again.'); } }).finally(() => { if (active) setLoading(false); }), 180);
    return () => { active = false; window.clearTimeout(timer); };
  }, [search, followedOnly, followedArtists]);
  return <section className="page-section artists-page">
    <PageIntro eyebrow={followedOnly ? 'YOUR LIBRARY' : 'ARTIST RADIO'} title={followedOnly ? 'Artists you follow' : search.trim() ? `Artists matching “${search.trim()}”` : 'Meet the artists'} description={followedOnly ? 'Keep up with the artists you follow and explore their latest catalog.' : 'Explore musician profiles, follow their latest releases, and open the full catalog.'} />
    {loading ? <p className="artist-loading">Finding artists…</p> : error ? <EmptyState title="Artist directory could not load" detail={`${error} Check that the backend is running and VITE_API_URL points to it.`} /> : artists.length ? <div className="artist-grid">{artists.map((artist) => <article className="artist-card" key={artist._id}>
      <button className="artist-card-main" onClick={() => onOpenArtist(artist)}>
        {artist.artistImageUrl ? <img className="artist-card-image" src={mediaUrl(artist.artistImageUrl)} alt={`${artist.name} profile`} loading="lazy" /> : <div className="artist-card-image artist-card-placeholder" aria-label={`${artist.name} profile placeholder`}>{artist.name.slice(0, 1).toUpperCase()}</div>}
        <span className="artist-card-text"><strong>{artist.name}</strong><small>Artist · {artist.songCount || 0} songs · {(artist.totalStreams || 0).toLocaleString()} plays</small></span>
      </button>
      <button className={followingIds.includes(artist._id) ? 'artist-follow is-following' : 'artist-follow'} onClick={() => onFollow(artist)} aria-pressed={followingIds.includes(artist._id)} title={followingIds.includes(artist._id) ? `Unfollow ${artist.name}` : `Follow ${artist.name}`}>{followingIds.includes(artist._id) ? 'Following' : '＋ Follow'}</button>
    </article>)}</div> : <EmptyState title="No artists found" detail="Try another artist name or clear your search." />}
  </section>;
}
