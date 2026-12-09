import type { Account, Role } from '../features/auth/authTypes';
import type { Album, AdminAuditEvent, ApiSongsResponse, Artist, ListeningEvent, ModerationReport, Playlist, Song } from '../features/music/musicTypes';

const API_ROOT = (import.meta.env.VITE_API_URL || 'http://localhost:7070/api').replace(/\/$/, '');
const API_ORIGIN = API_ROOT.replace(/\/api$/, '');

interface RequestOptions extends RequestInit {
  token?: string | null;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !(options.body instanceof FormData)) headers.set('Content-Type', 'application/json');
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`);

  const response = await fetch(`${API_ROOT}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 401 && options.token) {
    window.dispatchEvent(new CustomEvent('santan:session-expired', { detail: { message: payload.message || '' } }));
  }
  if (!response.ok) throw new Error(payload.message || `Request failed (${response.status})`);
  return payload as T;
}

export const mediaUrl = (url: string) => (url.startsWith('http') ? url : `${API_ORIGIN}${url}`);

export const api = {
  register: (details: { name: string; email: string; password: string; role: Role }) =>
    request<{ message: string }>('/auth/register', { method: 'POST', body: JSON.stringify(details) }),
  login: (details: { email: string; password: string }) =>
    request<{ token: string; user: Account }>('/auth/login', { method: 'POST', body: JSON.stringify(details) }),
  updateProfile: (token: string, details: { name?: string; email?: string; password?: string }) =>
    request<{ user: Account }>('/user/profile', { method: 'PUT', token, body: JSON.stringify(details) }),
  likedSongs: (token: string) => request<{ songs: Song[] }>('/user/likes', { token }),
  toggleLike: (token: string, songId: string) => request<{ liked: boolean; songIds: string[] }>(`/user/likes/${songId}`, { method: 'POST', token }),
  songs: () => request<ApiSongsResponse>('/user/songs'),
  albums: () => request<{ albums: Album[] }>('/user/albums'),
  artists: (q = '') => request<{ artists: Artist[] }>(`/user/artists${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  artist: (id: string) => request<{ artist: Artist; songs: Song[]; albums: Album[]; stats: { songCount: number; albumCount: number; totalStreams: number } }>(`/user/artists/${id}`),
  followedArtists: (token: string) => request<{ artists: Artist[] }>('/user/following', { token }),
  toggleFollow: (token: string, artistId: string) => request<{ following: boolean }>(`/user/following/${artistId}`, { method: 'POST', token }),
  myArtistProfile: (token: string) => request<{ profile: { name: string; artistBio?: string; artistImageUrl?: string; artistBannerUrl?: string } }>('/user/artist-profile', { token }),
  updateArtistProfile: (token: string, data: FormData) => request<{ profile: { name: string; artistBio?: string; artistImageUrl?: string; artistBannerUrl?: string } }>('/user/artist-profile', { method: 'PUT', token, body: data }),
  streams: (token: string) => request<ApiSongsResponse & { scope?: 'catalog' | 'platform' }>('/user/songs/streams', { token }),
  listeningHistory: (token: string) => request<{ history: ListeningEvent[] }>('/user/listening-history', { token }),
  reportItem: (token: string, details: { targetType: 'song' | 'album' | 'artist' | 'account'; targetId: string; reason: string; details?: string }) => request<{ message: string }>('/user/reports', { method: 'POST', token, body: JSON.stringify(details) }),
  stream: (token: string, id: string) =>
    request<{ audioUrl: string; streams: number }>(`/user/songs/${id}/stream`, { method: 'POST', token }),
  mySongs: (token: string) => request<ApiSongsResponse>('/musician/songs/my-songs', { token }),
  myAlbums: (token: string) => request<{ albums: Album[] }>('/musician/albums', { token }),
  upload: (token: string, data: FormData) =>
    request<{ song: Song }>('/musician/songs', { method: 'POST', token, body: data }),
  editSong: (token: string, id: string, details: { title: string; album: string; genre: string; coverUrl?: string; license?: string; licenseUrl?: string; sourceUrl?: string; attribution?: string }) =>
    request<{ song: Song }>(`/musician/songs/${id}`, { method: 'PUT', token, body: JSON.stringify(details) }),
  deleteMySong: (token: string, id: string) =>
    request<{ message: string }>(`/musician/songs/${id}`, { method: 'DELETE', token }),
  createAlbum: (token: string, data: FormData) => request<{ album: Album }>('/musician/albums', { method: 'POST', token, body: data }),
  updateAlbum: (token: string, id: string, data: FormData) => request<{ album: Album }>(`/musician/albums/${id}`, { method: 'PUT', token, body: data }),
  deleteAlbum: (token: string, id: string) => request<{ message: string }>(`/musician/albums/${id}`, { method: 'DELETE', token }),
  addSongToAlbum: (token: string, albumId: string, songId: string) => request<{ album: Album }>(`/musician/albums/${albumId}/songs`, { method: 'POST', token, body: JSON.stringify({ songId }) }),
  removeSongFromAlbum: (token: string, albumId: string, songId: string) => request<{ album: Album }>(`/musician/albums/${albumId}/songs/${songId}`, { method: 'DELETE', token }),
  playlists: (token: string) => request<{ playlists: Playlist[] }>('/user/playlists', { token }),
  featuredPlaylists: () => request<{ playlists: Playlist[] }>('/user/featured-playlists'),
  createPlaylist: (token: string, details: { name: string; description: string }) => request<{ playlist: Playlist }>('/user/playlists', { method: 'POST', token, body: JSON.stringify(details) }),
  updatePlaylist: (token: string, id: string, details: { name: string; description: string }) => request<{ playlist: Playlist }>(`/user/playlists/${id}`, { method: 'PATCH', token, body: JSON.stringify(details) }),
  deletePlaylist: (token: string, id: string) => request<{ message: string }>(`/user/playlists/${id}`, { method: 'DELETE', token }),
  addSongToPlaylist: (token: string, playlistId: string, songId: string) => request<{ playlist: Playlist }>(`/user/playlists/${playlistId}/songs`, { method: 'POST', token, body: JSON.stringify({ songId }) }),
  removeSongFromPlaylist: (token: string, playlistId: string, songId: string) => request<{ playlist: Playlist }>(`/user/playlists/${playlistId}/songs/${songId}`, { method: 'DELETE', token }),
  adminStats: (token: string) => request<{ musicCount: number; userCount: number; musicianCount: number; totalStreams: number }>('/admin/stats', { token }),
  adminUsers: (token: string) => request<{ users: Account[] }>('/admin/users', { token }),
  adminSongs: (token: string) => request<ApiSongsResponse>('/admin/songs', { token }),
  adminAlbums: (token: string) => request<{ albums: Album[]; count: number }>('/admin/albums', { token }),
  adminActivity: (token: string) => request<{ reports: ModerationReport[]; audit: AdminAuditEvent[] }>('/admin/activity', { token }),
  updateReportStatus: (token: string, id: string, status: ModerationReport['status']) => request<{ report: ModerationReport }>(`/admin/reports/${id}`, { method: 'PATCH', token, body: JSON.stringify({ status }) }),
  updateAlbumStatus: (token: string, id: string, status: 'active' | 'suspended') => request<{ album: Album }>(`/admin/albums/${id}`, { method: 'PATCH', token, body: JSON.stringify({ status }) }),
  updateUser: (token: string, id: string, details: { role?: Role; status?: 'active' | 'suspended' }) =>
    request<{ user: Account }>(`/admin/users/${id}`, { method: 'PATCH', token, body: JSON.stringify(details) }),
  removeUser: (token: string, id: string) => request<{ message: string }>(`/admin/users/${id}`, { method: 'DELETE', token }),
  updateSongStatus: (token: string, id: string, status: 'active' | 'suspended') =>
    request<{ song: Song }>(`/admin/songs/${id}`, { method: 'PATCH', token, body: JSON.stringify({ status }) }),
  removeSong: (token: string, id: string) => request<{ message: string }>(`/admin/songs/${id}`, { method: 'DELETE', token }),
};
