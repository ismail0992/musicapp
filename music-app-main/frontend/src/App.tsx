import { useEffect, useMemo, useState } from "react";
import { AuthModal, type AuthForm } from "./components/forms/AuthModal";
import { EditSongModal, type SongEditDetails } from "./components/forms/EditSongModal";
import { AdminSongsPage } from "./pages/AdminSongsPage";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { DiscoverPage } from "./pages/DiscoverPage";
import { ProfilePage } from "./pages/ProfilePage";
import { StreamsPage } from "./pages/StreamsPage";
import { StudioPage } from "./pages/StudioPage";
import { PlaylistsPage } from "./pages/PlaylistsPage";
import { LikedSongsPage } from "./pages/LikedSongsPage";
import { ArtistsPage } from "./pages/ArtistsPage";
import { ArtistCatalogPage } from "./pages/ArtistCatalogPage";
import { AlbumDetailPage } from "./pages/AlbumDetailPage";
import { FeaturedPlaylistPage } from "./pages/FeaturedPlaylistPage";
import { AdminAlbumsPage } from "./pages/AdminAlbumsPage";
import { AdminActivityPage } from "./pages/AdminActivityPage";
import { ListeningHistoryPage } from "./pages/ListeningHistoryPage";
import { Sidebar, type View } from "./components/layout/Sidebar";
import { Topbar } from "./components/layout/Topbar";
import { PlayerBar, type RepeatMode } from "./components/music/PlayerBar";
import { api, mediaUrl } from "./services/apiClient";
import type { Account, Role, Session } from "./features/auth/authTypes";
import type { AdminAuditEvent, Album, Artist, ListeningEvent, ModerationReport, Playlist, Song } from "./features/music/musicTypes";

interface AdminStats {
  musicCount: number;
  userCount: number;
  musicianCount: number;
  totalStreams: number;
}

const readSession = (): Session | null => {
  try {
    return JSON.parse(
      localStorage.getItem("santan-session") || "null",
    ) as Session | null;
  } catch {
    return null;
  }
};

const idOf = (account: Account) => account.id || account._id || "";

// Read the JWT expiration claim so an idle tab signs out at the token's expiry time.
const jwtExpiryMs = (token: string): number | null => {
  try {
    const encodedPayload = token.split(".")[1];
    if (!encodedPayload) return null;
    const base64 = encodedPayload.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(window.atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="))) as { exp?: number };
    return typeof payload.exp === "number" ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
};

// Load the signed-in account's saved queue before the player renders.
const readSavedQueue = (current: Session | null): Song[] => {
  if (!current) return [];
  try {
    const saved = JSON.parse(localStorage.getItem(`santan-queue:${idOf(current.user)}`) || "[]");
    return Array.isArray(saved) ? saved as Song[] : [];
  } catch { return []; }
};

function App() {
  const [session, setSession] = useState<Session | null>(readSession);
  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [featuredPlaylists, setFeaturedPlaylists] = useState<Playlist[]>([]);
  const [selectedFeaturedPlaylist, setSelectedFeaturedPlaylist] = useState<Playlist | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [likedSongs, setLikedSongs] = useState<Song[]>([]);
  const [followedArtists, setFollowedArtists] = useState<Artist[]>([]);
  const [selectedArtist, setSelectedArtist] = useState<Artist | null>(null);
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
  const [albumBackView, setAlbumBackView] = useState<View>("discover");
  const [artistSongs, setArtistSongs] = useState<Song[]>([]);
  const [artistAlbums, setArtistAlbums] = useState<Album[]>([]);
  const [artistStats, setArtistStats] = useState({ songCount: 0, albumCount: 0, totalStreams: 0 });
  const [artistLoading, setArtistLoading] = useState(false);
  const [artistError, setArtistError] = useState('');
  const [adminAlbums, setAdminAlbums] = useState<Album[]>([]);
  const [artistProfile, setArtistProfile] = useState<{ artistBio?: string; artistImageUrl?: string; artistBannerUrl?: string }>({});
  const [queue, setQueue] = useState<Song[]>(() => readSavedQueue(readSession()));
  const [listeningHistory, setListeningHistory] = useState<ListeningEvent[]>([]);
  const [moderationReports, setModerationReports] = useState<ModerationReport[]>([]);
  const [adminAudit, setAdminAudit] = useState<AdminAuditEvent[]>([]);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const [users, setUsers] = useState<Account[]>([]);
  const [stats, setStats] = useState<AdminStats>({
    musicCount: 0,
    userCount: 0,
    musicianCount: 0,
    totalStreams: 0,
  });
  const [view, setView] = useState<View>("discover");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<Song | null>(null);
  const [savingSong, setSavingSong] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [search, setSearch] = useState("");
  const [activeSong, setActiveSong] = useState<Song | null>(null);
  const [message, setMessage] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const token = session?.token;
  const role = session?.user.role;

  const notify = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 3500);
  };

  const loadCatalog = async () => {
    try {
      const [catalog, releases, featured] = await Promise.all([
        api.songs(),
        api.albums(),
        api.featuredPlaylists(),
      ]);
      setSongs(catalog.songs);
      setAlbums(releases.albums);
      setFeaturedPlaylists(featured.playlists);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not load music.");
    }
  };

  const loadRoleData = async (current: Session, currentView: View) => {
    try {
      if (current.user.role === "musician" && currentView === "studio") {
        const [catalog, releases, profile] = await Promise.all([
          api.mySongs(current.token),
          api.myAlbums(current.token),
          api.myArtistProfile(current.token),
        ]);
        setSongs(catalog.songs);
        setAlbums(releases.albums);
        setArtistProfile(profile.profile);
      }
      if (
        (current.user.role === "user" || current.user.role === "musician") &&
        currentView === "playlists"
      ) {
        const [library, catalog] = await Promise.all([
          api.playlists(current.token),
          api.songs(),
        ]);
        setPlaylists(library.playlists);
        setSongs(catalog.songs);
      }
      if (
        (current.user.role === "user" || current.user.role === "musician") &&
        currentView === "likes"
      )
        setLikedSongs((await api.likedSongs(current.token)).songs);
      if (current.user.role === "user" && currentView === "streams")
        setSongs((await api.streams(current.token)).songs);
      if (current.user.role === "musician" && currentView === "streams")
        setSongs((await api.streams(current.token)).songs);
      if ((current.user.role === "user" || current.user.role === "musician") && currentView === "history")
        setListeningHistory((await api.listeningHistory(current.token)).history);
      if (
        current.user.role === "admin" &&
        (currentView === "admin-songs" || currentView === "admin-users" || currentView === "admin-albums" || currentView === "admin-activity")
      ) {
        const [catalog, accounts, summary] = await Promise.all([
          api.adminSongs(current.token),
          api.adminUsers(current.token),
          api.adminStats(current.token),
        ]);
        setSongs(catalog.songs);
        setUsers(accounts.users);
        setStats(summary);
        if (currentView === "admin-albums") setAdminAlbums((await api.adminAlbums(current.token)).albums);
        if (currentView === "admin-activity") {
          const activity = await api.adminActivity(current.token);
          setModerationReports(activity.reports);
          setAdminAudit(activity.audit);
        }
      }
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not load account data.",
      );
    }
  };

  useEffect(() => {
    void loadCatalog();
  }, []);
  useEffect(() => {
    if (session && view !== "discover" && view !== "profile")
      void loadRoleData(session, view);
  }, [session, view]);
  useEffect(() => {
    if (!session) return;
    try { localStorage.setItem(`santan-queue:${idOf(session.user)}`, JSON.stringify(queue)); }
    catch { notify("Could not save your queue on this device."); }
  }, [queue, session]);
  useEffect(() => {
    if (!session || !["user", "musician"].includes(session.user.role)) {
      setLikedSongs([]);
      return;
    }
    void api
      .likedSongs(session.token)
      .then((result) => setLikedSongs(result.songs))
      .catch(() => setLikedSongs([]));
  }, [session?.token, session?.user.role]);
  useEffect(() => {
    if (!token || !["user", "musician"].includes(role || "")) { setFollowedArtists([]); return; }
    void api.followedArtists(token).then((result) => setFollowedArtists(result.artists)).catch(() => setFollowedArtists([]));
  }, [token, role]);
  useEffect(() => {
    if (!session) return;
    let signedOut = false;
    const endSession = (reason = "") => {
      if (signedOut) return;
      signedOut = true;
      const notice = /unavailable/i.test(reason)
        ? "Your account is unavailable. Please contact the admin."
        : "Your session has expired. Please log in again.";
      localStorage.removeItem("santan-session");
      setSession(null);
      setActiveSong(null);
      setQueue([]);
      setView("discover");
      setAuthMode("login");
      setAuthNotice(notice);
      setAuthOpen(true);
      notify(notice);
    };
    const onUnauthorized = (event: Event) => {
      const detail = (event as CustomEvent<{ message?: string }>).detail;
      endSession(detail?.message || "");
    };
    window.addEventListener("santan:session-expired", onUnauthorized);
    const expiresAt = jwtExpiryMs(session.token);
    const delay = expiresAt === null ? null : expiresAt - Date.now();
    let expiryTimer: number | undefined;
    if (delay !== null) {
      if (delay <= 0) endSession("expired");
      else expiryTimer = window.setTimeout(() => endSession("expired"), delay);
    }
    return () => {
      window.removeEventListener("santan:session-expired", onUnauthorized);
      if (expiryTimer !== undefined) window.clearTimeout(expiryTimer);
    };
  }, [session?.token]);

  const visibleSongs = useMemo(
    () =>
      songs.filter((song) => {
        const matchesText =
          `${song.title} ${typeof song.artist === "string" ? "" : song.artist?.name || ""} ${song.genre || ""}`
            .toLowerCase()
            .includes(search.toLowerCase());
        return matchesText;
      }),
    [songs, search],
  );

  const playSong = async (song: Song, collection?: Song[]) => {
    if (!session) {
      setAuthMode("login");
      setAuthOpen(true);
      notify("Sign in to listen and count your stream.");
      return;
    }
    if (session.user.role === "admin") {
      notify("Admin accounts can manage the catalog but cannot stream songs.");
      return;
    }
    try {
      const result = await api.stream(session.token, song._id);
      setActiveSong({
        ...song,
        audioUrl: result.audioUrl,
        streams: result.streams,
      });
      const albumCollection = song.albumId
        ? albums.find((album) => album._id === song.albumId)?.songs
        : undefined;
      setQueue(
        collection?.length
          ? collection
          : albumCollection?.length
            ? albumCollection
            : [song],
      );
      setSongs((list) =>
        list.map((item) =>
          item._id === song._id ? { ...item, streams: result.streams } : item,
        ),
      );
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not start this track.",
      );
    }
  };

  const skipTrack = (direction: -1 | 1) => {
    if (!queue.length || !activeSong) return;
    const currentIndex = queue.findIndex((song) => song._id === activeSong._id);
    const startIndex = currentIndex < 0 ? 0 : currentIndex;
    let nextIndex = startIndex + direction;
    if (shuffle && queue.length > 1) {
      const choices = queue
        .map((_, index) => index)
        .filter((index) => index !== startIndex);
      nextIndex = choices[Math.floor(Math.random() * choices.length)];
    } else if (nextIndex < 0)
      nextIndex = repeatMode === "album" ? queue.length - 1 : 0;
    else if (nextIndex >= queue.length) {
      if (repeatMode === "album") nextIndex = 0;
      else {
        setActiveSong(null);
        return;
      }
    }
    void playSong(queue[nextIndex], queue);
  };

  const addToQueue = (song: Song) => {
    if (!session) {
      setAuthMode("login");
      setAuthOpen(true);
      notify("Sign in to build a playback queue.");
      return;
    }
    if (session.user.role === "admin") {
      notify("Playback queues are for listener and musician accounts.");
      return;
    }
    if (!activeSong) {
      void playSong(song, [song]);
      return;
    }
    setQueue((current) => [...current, song]);
    notify(`Added “${song.title}” to the queue.`);
  };

  const toggleLike = async (song: Song) => {
    if (!session) {
      setAuthMode("login");
      setAuthOpen(true);
      notify("Sign in to save liked songs.");
      return;
    }
    if (session.user.role === "admin") {
      notify("Liked songs are for listener and musician accounts.");
      return;
    }
    try {
      const result = await api.toggleLike(session.token, song._id);
      setLikedSongs((current) =>
        result.liked
          ? [song, ...current.filter((item) => item._id !== song._id)]
          : current.filter((item) => item._id !== song._id),
      );
      notify(
        result.liked ? "Added to liked songs." : "Removed from liked songs.",
      );
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not update liked songs.",
      );
    }
  };

  const submitReport = async (targetType: 'song' | 'album' | 'artist' | 'account', targetId: string, label: string) => {
    if (!session) { openAuth("login"); notify("Sign in to report content."); return; }
    if (role === "admin") { notify("Admin accounts cannot submit moderation reports."); return; }
    const reason = window.prompt(`Why are you reporting ${label}?`);
    if (!reason?.trim()) return;
    const details = window.prompt("Add any helpful details (optional).") || "";
    try {
      await api.reportItem(session.token, { targetType, targetId, reason: reason.trim(), details: details.trim() });
      notify("Report sent to the moderation team.");
    } catch (error) { notify(error instanceof Error ? error.message : "Could not send your report."); }
  };

  const updateModerationReport = async (report: ModerationReport, status: ModerationReport['status']) => {
    if (!token) return;
    try {
      const result = await api.updateReportStatus(token, report._id, status);
      setModerationReports((items) => items.map((item) => item._id === report._id ? { ...item, status: result.report.status } : item));
      const activity = await api.adminActivity(token);
      setAdminAudit(activity.audit);
      notify("Report status updated.");
    } catch (error) { notify(error instanceof Error ? error.message : "Could not update report."); }
  };

  const openArtist = async (artist: Artist) => {
    setSelectedArtist(artist);
    setArtistSongs([]);
    setArtistAlbums([]);
    setArtistStats({ songCount: 0, albumCount: 0, totalStreams: 0 });
    setArtistError('');
    setArtistLoading(true);
    setView("artist");
    try {
      const result = await api.artist(artist._id);
      setSelectedArtist(result.artist);
      setArtistSongs(result.songs);
      setArtistAlbums(result.albums);
      setArtistStats(result.stats);
    } catch (error) {
      setArtistError(error instanceof Error ? error.message : "Could not open artist catalog.");
      notify(error instanceof Error ? error.message : "Could not open artist catalog.");
    } finally {
      setArtistLoading(false);
    }
  };

  const openAlbum = (album: Album) => {
    setAlbumBackView(view === "album" ? albumBackView : view);
    setSelectedAlbum(album);
    setView("album");
  };

  const openFeaturedPlaylist = (playlist: Playlist) => {
    setSelectedFeaturedPlaylist(playlist);
    setView("featured-playlist");
  };

  const toggleArtistFollow = async (artist: Artist) => {
    if (!session) { openAuth("login"); notify("Sign in to follow artists."); return; }
    if (role === "admin") { notify("Artist follows are for listener and musician accounts."); return; }
    try {
      const result = await api.toggleFollow(session.token, artist._id);
      setFollowedArtists((current) => result.following ? [...current.filter((item) => item._id !== artist._id), artist] : current.filter((item) => item._id !== artist._id));
      notify(result.following ? `Following ${artist.name}.` : `Unfollowed ${artist.name}.`);
    } catch (error) { notify(error instanceof Error ? error.message : "Could not update artist follow."); }
  };

  const updateAdminAlbumStatus = async (album: Album) => {
    if (!token) return;
    const status = album.status === "active" ? "suspended" : "active";
    try {
      const result = await api.updateAlbumStatus(token, album._id, status);
      setAdminAlbums((list) => list.map((item) => item._id === album._id ? result.album : item));
      notify(`Album ${status}.`);
    } catch (error) { notify(error instanceof Error ? error.message : "Could not update album."); }
  };

  const removeFromQueue = (songId: string) => {
    let removed = false;
    setQueue((current) =>
      current.filter((song) => {
        if (!removed && song._id === songId && song._id !== activeSong?._id) {
          removed = true;
          return false;
        }
        return true;
      }),
    );
  };

  const moveQueuedSong = (index: number, direction: -1 | 1) => {
    setQueue((current) => {
      const destination = index + direction;
      if (index < 0 || destination < 0 || index >= current.length || destination >= current.length) return current;
      const reordered = [...current];
      [reordered[index], reordered[destination]] = [reordered[destination], reordered[index]];
      return reordered;
    });
  };

  const handleTrackEnded = () => {
    if (repeatMode === "album") {
      skipTrack(1);
      return;
    }
    const index = queue.findIndex((song) => song._id === activeSong?._id);
    if (
      (shuffle && queue.length > 1) ||
      (index >= 0 && index < queue.length - 1)
    ) {
      skipTrack(1);
      return;
    }
    setActiveSong(null);
  };

  const downloadSong = async (song: Song) => {
    if (!session) {
      setAuthOpen(true);
      return;
    }
    if (session.user.role === "admin") {
      notify("Downloads are available to listener and musician accounts.");
      return;
    }
    try {
      const response = await fetch(
        mediaUrl(`/api/user/songs/${song._id}/download`),
        { headers: { Authorization: `Bearer ${session.token}` } },
      );
      if (!response.ok) throw new Error("Download failed.");
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = song.originalName || `${song.title}.mp3`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not download this track.",
      );
    }
  };

  const signOut = () => {
    localStorage.removeItem("santan-session");
    setSession(null);
    setActiveSong(null);
    setQueue([]);
    setView("discover");
    void loadCatalog();
  };

  const submitAuth = async (form: AuthForm) => {
    setBusy(true);
    try {
      if (form.mode === "register") {
        await api.register({
          name: form.name,
          email: form.email,
          password: form.password,
          role: form.role,
        });
        notify("Account created. You can sign in now.");
        setAuthMode("login");
      } else {
        const result = await api.login({
          email: form.email,
          password: form.password,
        });
        const nextSession = {
          token: result.token,
          user: { ...result.user, id: idOf(result.user) },
        };
        localStorage.setItem("santan-session", JSON.stringify(nextSession));
        setSession(nextSession);
        setAuthNotice("");
        setQueue(readSavedQueue(nextSession));
        setAuthOpen(false);
        setView("discover");
        notify(`Welcome back, ${result.user.name}.`);
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  };

  const editMySong = async (details: SongEditDetails) => {
    if (!token || !editingSong) return;
    setSavingSong(true);
    try {
      const result = await api.editSong(token, editingSong._id, details);
      setSongs((list) =>
        list.map((item) => (item._id === editingSong._id ? result.song : item)),
      );
      setEditingSong(null);
      notify("Song details updated.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not edit song.");
    } finally {
      setSavingSong(false);
    }
  };

  const updateSongCover = async (song: Song) => {
    setEditingSong(song);
  };

  const createAlbum = async (
    details: { title: string; description: string },
    cover?: File,
  ) => {
    if (!token) return;
    const data = new FormData();
    data.append("title", details.title);
    data.append("description", details.description);
    if (cover) data.append("cover", cover);
    try {
      const result = await api.createAlbum(token, data);
      setAlbums((list) => [result.album, ...list]);
      notify("Album created.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not create album.",
      );
    }
  };

  const updateAlbum = async (
    id: string,
    details: { title: string; description: string },
    cover?: File,
  ) => {
    if (!token) return;
    const data = new FormData();
    data.append("title", details.title);
    data.append("description", details.description);
    if (cover) data.append("cover", cover);
    try {
      const result = await api.updateAlbum(token, id, data);
      setAlbums((list) =>
        list.map((album) => (album._id === id ? result.album : album)),
      );
      setSongs((list) =>
        list.map((song) =>
          song.albumId === id ? { ...song, album: result.album.title } : song,
        ),
      );
      notify("Album updated.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not update album.",
      );
    }
  };

  const deleteAlbum = async (album: Album) => {
    if (
      !token ||
      !window.confirm(
        `Delete album “${album.title}”? Its songs will stay in your catalog.`,
      )
    )
      return;
    try {
      await api.deleteAlbum(token, album._id);
      setAlbums((list) => list.filter((item) => item._id !== album._id));
      setSongs((list) =>
        list.map((song) =>
          song.albumId === album._id
            ? { ...song, albumId: undefined, album: "" }
            : song,
        ),
      );
      notify("Album deleted; the tracks remain in your catalog.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not delete album.",
      );
    }
  };

  const addSongToAlbum = async (albumId: string, songId: string) => {
    if (!token) return;
    try {
      const result = await api.addSongToAlbum(token, albumId, songId);
      setAlbums((list) =>
        list.map((album) => (album._id === albumId ? result.album : album)),
      );
      setSongs((list) =>
        list.map((song) =>
          song._id === songId
            ? { ...song, albumId, album: result.album.title }
            : song,
        ),
      );
      notify("Song added to album.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not add song to album.",
      );
    }
  };

  const removeSongFromAlbum = async (albumId: string, songId: string) => {
    if (!token) return;
    try {
      const result = await api.removeSongFromAlbum(token, albumId, songId);
      setAlbums((list) =>
        list.map((album) => (album._id === albumId ? result.album : album)),
      );
      setSongs((list) =>
        list.map((song) =>
          song._id === songId
            ? { ...song, albumId: undefined, album: "" }
            : song,
        ),
      );
      notify("Song removed from album.");
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not remove song from album.",
      );
    }
  };

  const createPlaylist = async (details: {
    name: string;
    description: string;
  }) => {
    if (!token) return;
    try {
      const result = await api.createPlaylist(token, details);
      setPlaylists((list) => [result.playlist, ...list]);
      notify("Playlist created.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not create playlist.",
      );
    }
  };

  const updatePlaylist = async (
    id: string,
    details: { name: string; description: string },
  ) => {
    if (!token) return;
    try {
      const result = await api.updatePlaylist(token, id, details);
      setPlaylists((list) =>
        list.map((playlist) =>
          playlist._id === id ? result.playlist : playlist,
        ),
      );
      notify("Playlist updated.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not update playlist.",
      );
    }
  };

  const deletePlaylist = async (id: string) => {
    if (!token || !window.confirm("Delete this playlist?")) return;
    try {
      await api.deletePlaylist(token, id);
      setPlaylists((list) => list.filter((playlist) => playlist._id !== id));
      notify("Playlist deleted.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not delete playlist.",
      );
    }
  };

  const addSongToPlaylist = async (playlistId: string, songId: string) => {
    if (!token) return;
    try {
      const result = await api.addSongToPlaylist(token, playlistId, songId);
      setPlaylists((list) =>
        list.map((playlist) =>
          playlist._id === playlistId ? result.playlist : playlist,
        ),
      );
      notify("Song added to playlist.");
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not add song to playlist.",
      );
    }
  };

  const removeSongFromPlaylist = async (playlistId: string, songId: string) => {
    if (!token) return;
    try {
      const result = await api.removeSongFromPlaylist(
        token,
        playlistId,
        songId,
      );
      setPlaylists((list) =>
        list.map((playlist) =>
          playlist._id === playlistId ? result.playlist : playlist,
        ),
      );
      notify("Song removed from playlist.");
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not remove song from playlist.",
      );
    }
  };

  const updateSongStatus = async (song: Song) => {
    if (!token) return;
    const status = song.status === "active" ? "suspended" : "active";
    try {
      await api.updateSongStatus(token, song._id, status);
      setSongs((list) =>
        list.map((item) =>
          item._id === song._id ? { ...item, status } : item,
        ),
      );
      notify(`Song ${status}.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not update song.");
    }
  };

  const deleteAdminSong = async (song: Song) => {
    if (!token || !window.confirm(`Delete “${song.title}”?`)) return;
    try {
      await api.removeSong(token, song._id);
      setSongs((list) => list.filter((item) => item._id !== song._id));
      notify("Song deleted.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not delete song.");
    }
  };

  const updateUserRole = async (user: Account, nextRole: Role) => {
    if (!token) return;
    try {
      await api.updateUser(token, idOf(user), { role: nextRole });
      setUsers((list) =>
        list.map((item) =>
          idOf(item) === idOf(user) ? { ...item, role: nextRole } : item,
        ),
      );
      notify("Account role updated.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not update role.");
    }
  };

  const toggleUserStatus = async (user: Account) => {
    if (!token) return;
    const status = user.status === "suspended" ? "active" : "suspended";
    try {
      await api.updateUser(token, idOf(user), { status });
      setUsers((list) =>
        list.map((item) =>
          idOf(item) === idOf(user) ? { ...item, status } : item,
        ),
      );
      notify(`Account ${status}.`);
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not update account.",
      );
    }
  };

  const deleteUser = async (user: Account) => {
    if (!token || !window.confirm(`Delete ${user.name} and their catalog?`))
      return;
    try {
      await api.removeUser(token, idOf(user));
      setUsers((list) => list.filter((item) => idOf(item) !== idOf(user)));
      notify("Account deleted.");
    } catch (error) {
      notify(
        error instanceof Error ? error.message : "Could not delete account.",
      );
    }
  };

  const saveProfile = async (details: {
    name?: string;
    email?: string;
    password?: string;
  }) => {
    if (!session) return;
    try {
      const result = await api.updateProfile(session.token, details);
      const updated = { ...session, user: { ...session.user, ...result.user } };
      setSession(updated);
      localStorage.setItem("santan-session", JSON.stringify(updated));
      notify("Your account has been updated.");
    } catch (error) {
      notify(
        error instanceof Error
          ? error.message
          : "Could not update your account.",
      );
    }
  };

  const saveArtistProfile = async (data: FormData) => {
    if (!token) return;
    try {
      const result = await api.updateArtistProfile(token, data);
      setArtistProfile(result.profile);
      notify("Artist profile updated.");
    } catch (error) { notify(error instanceof Error ? error.message : "Could not update artist profile."); }
  };

  const pageTitle: Record<View, string> = {
    discover: "Home",
    artists: "Artists",
    artist: selectedArtist?.name || "Artist",
    album: selectedAlbum?.title || "Album",
    "featured-playlist": selectedFeaturedPlaylist?.name || "Santan Playlist",
    following: "Following",
    streams: "Stream totals",
    history: "Recently played",
    playlists: "Your playlists",
    likes: "Liked songs",
    studio: "Your studio",
    "admin-songs": "Music library",
    "admin-users": "People",
    "admin-albums": "Albums",
    "admin-activity": "Reports & activity",
    profile: "Your profile",
  };
  const openAuth = (mode: "login" | "register") => {
    setAuthMode(mode);
    setAuthOpen(true);
  };

  return (
    <div className={activeSong ? "app-shell has-player" : "app-shell"}>
      <Sidebar
        role={role}
        view={view}
        mobileMenuOpen={mobileMenuOpen}
        onSearch={() => {
          setView("discover");
          setMobileMenuOpen(false);
          void loadCatalog();
          requestAnimationFrame(() => {
            const searchInput = document.querySelector<HTMLInputElement>(".global-search");
            searchInput?.scrollIntoView({ behavior: "smooth", block: "center" });
            searchInput?.focus({ preventScroll: true });
          });
        }}
        onNavigate={(nextView) => {
          setView(nextView);
          setMobileMenuOpen(false);
          if (nextView === "discover") void loadCatalog();
        }}
      />
      <main className="main-area">
        <Topbar
          title={pageTitle[view]}
          user={session?.user}
          search={search}
          onSearch={setSearch}
          onLogin={() => openAuth("login")}
          onRegister={() => openAuth("register")}
          onProfile={() => {
            if (window.matchMedia("(max-width: 900px)").matches) {
              setMobileMenuOpen((open) => !open);
            } else {
              setView("profile");
            }
          }}
        />
        {view === "discover" && (
          <DiscoverPage
            songs={visibleSongs}
            albums={albums}
            featuredPlaylists={featuredPlaylists}
            activeSongId={activeSong?._id}
            queue={queue}
            likedSongIds={likedSongs.map((song) => song._id)}
            onPlay={playSong}
            onDownload={downloadSong}
            onQueue={addToQueue}
            onLike={toggleLike}
            onReport={(song) => void submitReport('song', song._id, `“${song.title}”`)}
            onResumeQueue={() => { if (queue[0]) void playSong(queue[0], queue); }}
            onOpenAlbum={openAlbum}
            onOpenFeaturedPlaylist={openFeaturedPlaylist}
            admin={role === "admin"}
          />
        )}
        {view === "artists" && <ArtistsPage search={search} followingIds={followedArtists.map((artist) => artist._id)} onOpenArtist={openArtist} onFollow={toggleArtistFollow} />}
        {view === "following" && <ArtistsPage search="" followingIds={followedArtists.map((artist) => artist._id)} followedOnly followedArtists={followedArtists} onOpenArtist={openArtist} onFollow={toggleArtistFollow} />}
        {view === "artist" && selectedArtist && <ArtistCatalogPage artist={selectedArtist} songs={artistSongs} albums={artistAlbums} stats={artistStats} following={followedArtists.some((artist) => artist._id === selectedArtist._id)} loading={artistLoading} error={artistError} onBack={() => setView("artists")} onFollow={() => void toggleArtistFollow(selectedArtist)} onReport={(song) => void submitReport('song', song._id, `“${song.title}”`)} onReportArtist={(artist) => void submitReport('artist', artist._id, artist.name)} onPlay={playSong} onDownload={downloadSong} onOpenAlbum={openAlbum} />}
        {view === "album" && selectedAlbum && <AlbumDetailPage album={selectedAlbum} onBack={() => setView(albumBackView)} onPlay={playSong} onDownload={downloadSong} onReport={(song) => void submitReport('song', song._id, `“${song.title}”`)} onReportAlbum={(album) => void submitReport('album', album._id, album.title)} />}
        {view === "featured-playlist" && selectedFeaturedPlaylist && <FeaturedPlaylistPage playlist={selectedFeaturedPlaylist} onBack={() => setView("discover")} onPlay={playSong} onDownload={downloadSong} />}
        {view === "streams" && (
          <StreamsPage
            songs={visibleSongs}
            onPlay={playSong}
            onDownload={downloadSong}
            activeSongId={activeSong?._id}
          />
        )}
        {view === "history" && session && <ListeningHistoryPage history={listeningHistory} onPlay={playSong} />}
        {view === "playlists" && session && (
          <PlaylistsPage
            playlists={playlists}
            catalog={visibleSongs}
            onCreate={createPlaylist}
            onUpdate={updatePlaylist}
            onDelete={deletePlaylist}
            onAddSong={addSongToPlaylist}
            onRemoveSong={removeSongFromPlaylist}
            onPlay={playSong}
          />
        )}
        {view === "likes" && session && (
          <LikedSongsPage
            songs={likedSongs}
            onPlay={(song) => void playSong(song, likedSongs)}
            onDownload={downloadSong}
            onRemove={toggleLike}
            activeSongId={activeSong?._id}
          />
        )}
        {view === "studio" && (
          <StudioPage
            songs={songs}
            albums={albums}
            token={token || ""}
            artistProfile={artistProfile}
            onSaveArtistProfile={saveArtistProfile}
            onUploaded={() =>
              session ? loadRoleData(session, "studio") : Promise.resolve()
            }
            onPlay={playSong}
            onEdit={setEditingSong}
            onCoverChange={updateSongCover}
            onDelete={async (id) => {
              if (!token) return;
              try {
                await api.deleteMySong(token, id);
                setSongs((list) => list.filter((song) => song._id !== id));
                setAlbums((list) =>
                  list.map((album) => ({
                    ...album,
                    songs: album.songs.filter((song) => song._id !== id),
                  })),
                );
                notify("Song removed from your catalog.");
              } catch (error) {
                notify(
                  error instanceof Error
                    ? error.message
                    : "Could not delete song.",
                );
              }
            }}
            onAlbumCreated={createAlbum}
            onAlbumUpdated={updateAlbum}
            onAlbumDeleted={deleteAlbum}
            onAddSongToAlbum={addSongToAlbum}
            onRemoveSongFromAlbum={removeSongFromAlbum}
          />
        )}
        {view === "admin-songs" && (
          <AdminSongsPage
            songs={visibleSongs}
            stats={stats}
            onStatus={updateSongStatus}
            onDelete={deleteAdminSong}
          />
        )}
        {view === "admin-users" && (
          <AdminUsersPage
            users={users}
            stats={stats}
            onRole={updateUserRole}
            onStatus={toggleUserStatus}
            onDelete={deleteUser}
          />
        )}
        {view === "admin-albums" && <AdminAlbumsPage albums={adminAlbums} onStatus={updateAdminAlbumStatus} />}
        {view === "admin-activity" && <AdminActivityPage reports={moderationReports} audit={adminAudit} onReportStatus={updateModerationReport} />}
        {view === "profile" && session && (
          <ProfilePage
            session={session}
            onSave={saveProfile}
            onSignOut={signOut}
          />
        )}
        <footer className="main-footer">
          <span>
            Santan <span className="footer-dot">●</span> Made for the way you
            listen.
          </span>
          <span>INDEPENDENT MUSIC, ALWAYS.</span>
        </footer>
      </main>
      {activeSong && (
        <PlayerBar
          song={activeSong}
          queue={queue}
          liked={likedSongs.some((song) => song._id === activeSong._id)}
          shuffle={shuffle}
          repeatMode={repeatMode}
          onPrevious={() => skipTrack(-1)}
          onNext={() => skipTrack(1)}
          onEnded={handleTrackEnded}
          onClose={() => setActiveSong(null)}
          onLike={() => void toggleLike(activeSong)}
          onShuffle={() => setShuffle((enabled) => !enabled)}
          onRepeat={() =>
            setRepeatMode((mode) =>
              mode === "off" ? "album" : mode === "album" ? "song" : "off",
            )
          }
          onPlayQueuedSong={(song) => void playSong(song, queue)}
          onRemoveQueuedSong={removeFromQueue}
          onMoveQueuedSong={moveQueuedSong}
        />
      )}
      {editingSong && <EditSongModal song={editingSong} busy={savingSong} onClose={() => { if (!savingSong) setEditingSong(null); }} onSave={editMySong} />}
      {message && <div className="toast">{message}</div>}
      {authOpen && (
        <AuthModal
          mode={authMode}
          notice={authNotice}
          busy={busy}
          onClose={() => { setAuthOpen(false); setAuthNotice(""); }}
          onMode={(mode) => { setAuthMode(mode); setAuthNotice(""); }}
          onSubmit={submitAuth}
        />
      )}
    </div>
  );
}

export default App;
