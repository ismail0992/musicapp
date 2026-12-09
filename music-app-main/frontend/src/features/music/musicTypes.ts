export interface Artist {
  _id: string;
  name: string;
  email?: string;
  artistBio?: string;
  artistImageUrl?: string;
  artistBannerUrl?: string;
  songCount?: number;
  albumCount?: number;
  totalStreams?: number;
}

export interface Song {
  _id: string;
  title: string;
  album?: string;
  albumId?: string;
  genre?: string;
  artist: Artist | string;
  creatorName?: string;
  audioUrl: string;
  coverUrl?: string;
  license?: string;
  licenseUrl?: string;
  sourceUrl?: string;
  attribution?: string;
  originalName?: string;
  streams: number;
  status: 'active' | 'suspended';
  createdAt?: string;
}

export interface ApiSongsResponse {
  songs: Song[];
  totalStreams?: number;
  count?: number;
}

export interface Album {
  _id: string;
  title: string;
  description: string;
  artist: Artist | string;
  coverUrl: string;
  songs: Song[];
  status: 'active' | 'suspended';
  createdAt?: string;
}

export interface Playlist {
  _id: string;
  name: string;
  description: string;
  curatorName?: string;
  coverUrl?: string;
  songs: Song[];
  isFeatured?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Describe one recorded play in a listener's private history.
export interface ListeningEvent { _id: string; song: Song; playedAt: string }

// Describe a moderation report visible to administrators.
export interface ModerationReport { _id: string; targetType: 'song' | 'album' | 'artist' | 'account'; targetId: string; targetLabel: string; reportedBy?: { name: string; email: string }; reason: string; details: string; status: 'open' | 'reviewed' | 'resolved' | 'dismissed'; createdAt: string }

// Describe a tracked administrator action.
export interface AdminAuditEvent { _id: string; actor?: { name: string; email: string }; action: string; targetType: string; targetId: string; targetLabel: string; fromValue: string; toValue: string; createdAt: string }
