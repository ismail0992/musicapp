import { useEffect, useRef, useState } from 'react';
import { mediaUrl } from '../../services/apiClient';
import type { Song } from '../../features/music/musicTypes';

export type RepeatMode = 'off' | 'song' | 'album';
const artistOf = (song: Song) => typeof song.artist === 'string' ? 'Independent artist' : song.artist?.name || 'Independent artist';
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

export function PlayerBar({ song, queue, liked, shuffle, repeatMode, onPrevious, onNext, onEnded, onClose, onLike, onShuffle, onRepeat, onPlayQueuedSong, onRemoveQueuedSong, onMoveQueuedSong }: { song: Song; queue: Song[]; liked: boolean; shuffle: boolean; repeatMode: RepeatMode; onPrevious: () => void; onNext: () => void; onEnded: () => void; onClose: () => void; onLike: () => void; onShuffle: () => void; onRepeat: () => void; onPlayQueuedSong: (song: Song) => void; onRemoveQueuedSong: (songId: string) => void; onMoveQueuedSong: (index: number, direction: -1 | 1) => void }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [queueOpen, setQueueOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [lyricsOpen, setLyricsOpen] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    setCurrentTime(0);
    void audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, [song._id]);

  useEffect(() => {
    if (!expanded) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [expanded]);

  const togglePlayback = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play().then(() => setPlaying(true));
    else { audio.pause(); setPlaying(false); }
  };

  const seek = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setCurrentTime(value);
  };

  const changeVolume = (value: number) => {
    setVolume(value);
    if (audioRef.current) audioRef.current.volume = value;
  };

  const handleEnded = () => {
    if (repeatMode === 'song' && audioRef.current) {
      audioRef.current.currentTime = 0;
      void audioRef.current.play().then(() => setPlaying(true));
      return;
    }
    onEnded();
  };

  const queueRows = queue.map((queuedSong, index) => <div className={queuedSong._id === song._id ? 'queue-row queue-current' : 'queue-row'} key={`${queuedSong._id}-${index}`}><button className="queue-play" onClick={() => onPlayQueuedSong(queuedSong)} aria-label={`Play ${queuedSong.title}`}>▶</button><span><strong>{queuedSong.title}</strong><small>{artistOf(queuedSong)}</small></span><div className="queue-row-tools"><button className="queue-order" disabled={index === 0} onClick={() => onMoveQueuedSong(index, -1)} aria-label={`Move ${queuedSong.title} up in queue`} title="Move up">↑</button><button className="queue-order" disabled={index === queue.length - 1} onClick={() => onMoveQueuedSong(index, 1)} aria-label={`Move ${queuedSong.title} down in queue`} title="Move down">↓</button>{queuedSong._id !== song._id && <button className="queue-remove" onClick={() => onRemoveQueuedSong(queuedSong._id)} aria-label={`Remove ${queuedSong.title} from queue`}>×</button>}</div></div>);
  const repeatLabel = repeatMode === 'off' ? 'off' : repeatMode === 'song' ? 'this song' : 'playlist or album';

  return <>
    {expanded && <section className="now-playing-overlay" role="dialog" aria-modal="true" aria-label={`Now playing ${song.title}`} style={song.coverUrl ? { backgroundImage: `linear-gradient(180deg, #0d140fe8 0%, #11150ff5 55%, #080a08 100%), url("${mediaUrl(song.coverUrl)}")` } : undefined}>
      <header className="expanded-player-header"><button onClick={() => { setExpanded(false); setQueueOpen(false); setLyricsOpen(false); }} aria-label="Close full player">⌄</button><span>NOW PLAYING</span><button onClick={() => { setExpanded(false); setQueueOpen(false); setLyricsOpen(false); }} aria-label="Minimize player">×</button></header>
      <div className="expanded-player-content">
        <div className="expanded-cover-wrap"><div className="expanded-cover">{song.coverUrl ? <img src={mediaUrl(song.coverUrl)} alt={`${song.title} album cover`} /> : <span>♫</span>}</div></div>
        <div className="expanded-track-copy"><div><strong>{song.title}</strong><span>{artistOf(song)}</span></div><button className={liked ? 'expanded-like liked' : 'expanded-like'} onClick={onLike} aria-label={liked ? 'Unlike this song' : 'Like this song'}>{liked ? '♥' : '♡'}</button></div>
        <div className="expanded-timeline"><input aria-label="Track position" type="range" min="0" max={duration || 1} value={Math.min(currentTime, duration || 1)} onChange={(event) => seek(Number(event.target.value))} /><div><span>{clock(currentTime)}</span><span>{clock(duration)}</span></div></div>
        <div className="expanded-transport"><button className={shuffle ? 'mode-on' : ''} onClick={onShuffle} aria-label={shuffle ? 'Turn shuffle off' : 'Turn shuffle on'} title={shuffle ? 'Shuffle on' : 'Shuffle off'}>⤨</button><button onClick={onPrevious} aria-label="Previous track">|◀</button><button className="expanded-play" onClick={togglePlayback} aria-label={playing ? 'Pause' : 'Play'}>{playing ? 'Ⅱ' : '▶'}</button><button onClick={onNext} aria-label="Next track">▶|</button><button className={repeatMode !== 'off' ? 'mode-on' : ''} onClick={onRepeat} aria-label={`Repeat ${repeatLabel}. Click to change repeat mode.`} title={`Repeat ${repeatLabel} · click to change`}>{repeatMode === 'song' ? '↻¹' : '↻'}<small>{repeatMode === 'off' ? 'Off' : repeatMode === 'song' ? 'Song' : 'Playlist'}</small></button></div>
        <div className="expanded-player-actions"><button className={queueOpen ? 'active' : ''} onClick={() => { setQueueOpen((open) => !open); setLyricsOpen(false); }}>☷ <span>Queue{queue.length > 0 ? ` · ${queue.length}` : ''}</span></button><button className={lyricsOpen ? 'active' : ''} onClick={() => { setLyricsOpen((open) => !open); setQueueOpen(false); }}>▤ <span>Lyrics</span></button></div>
        {(queueOpen || lyricsOpen) && <section className="expanded-secondary-panel" aria-label={queueOpen ? 'Playback queue' : 'Lyrics'}>
          <div className="queue-heading"><div><span className="eyebrow muted">{queueOpen ? 'UP NEXT' : 'SANTAN LYRICS'}</span><strong>{queueOpen ? 'Queue' : 'Lyrics'}</strong></div><button className="queue-dismiss" onClick={() => { setQueueOpen(false); setLyricsOpen(false); }} aria-label="Close panel">×</button></div>
          {queueOpen ? <div className="queue-list">{queueRows}{queue.length === 0 && <p className="queue-empty">Add music to your queue to play it next.</p>}</div> : <p className="lyrics-empty">Lyrics are not available for this track yet.</p>}
        </section>}
      </div>
    </section>}
    <footer className="player-bar">
    <audio ref={audioRef} key={song._id} src={mediaUrl(song.audioUrl)} onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)} onLoadedMetadata={(event) => { setDuration(event.currentTarget.duration || 0); event.currentTarget.volume = volume; }} onEnded={handleEnded} />
    <div className="player-song"><button className="player-song-open" onClick={() => setExpanded(true)} aria-label="Open full player"><span className="player-art">{song.coverUrl ? <img src={mediaUrl(song.coverUrl)} alt="" /> : '♫'}</span><span className="player-song-copy"><strong>{song.title}</strong><span>{artistOf(song)}</span></span></button><button className={liked ? 'player-like liked' : 'player-like'} onClick={onLike} aria-label={liked ? 'Unlike this song' : 'Like this song'}>{liked ? '♥' : '♡'}</button></div>
    <div className="player-center"><div className="transport-controls"><button className={shuffle ? 'transport-secondary mode-on' : 'transport-secondary'} onClick={onShuffle} aria-label={shuffle ? 'Turn shuffle off' : 'Turn shuffle on'} title={shuffle ? 'Shuffle on' : 'Shuffle off'}>⤨</button><button className="transport-secondary" onClick={onPrevious} aria-label="Previous track">|◀</button><button className="transport-play" onClick={togglePlayback} aria-label={playing ? 'Pause' : 'Play'}>{playing ? 'Ⅱ' : '▶'}</button><button className="transport-secondary" onClick={onNext} aria-label="Next track">▶|</button><button className={repeatMode === 'off' ? 'transport-secondary' : 'transport-secondary mode-on'} onClick={onRepeat} aria-label={`Repeat ${repeatLabel}. Click to change repeat mode.`} title={`Repeat ${repeatLabel} · click to change`}>{repeatMode === 'song' ? '↻¹' : '↻'}</button></div><div className="timeline"><span>{clock(currentTime)}</span><input aria-label="Track position" type="range" min="0" max={duration || 1} value={Math.min(currentTime, duration || 1)} onChange={(event) => seek(Number(event.target.value))} /><span>{clock(duration)}</span></div></div>
    <div className="player-tools"><span className="soundwave">▥</span><span className="volume-icon">◖</span><input aria-label="Volume" className="volume-slider" type="range" min="0" max="1" step="0.01" value={volume} onChange={(event) => changeVolume(Number(event.target.value))} /><button className={queueOpen ? 'queue-toggle queue-active' : 'queue-toggle'} onClick={() => setQueueOpen((open) => !open)} aria-label="Show queue">☷</button><button className="player-close" onClick={onClose} aria-label="Close player">×</button></div>
    {queueOpen && <section className="queue-panel" aria-label="Playback queue"><div className="queue-heading"><div><span className="eyebrow muted">UP NEXT</span><strong>Queue</strong></div><button className="queue-dismiss" onClick={() => setQueueOpen(false)} aria-label="Close queue">×</button></div><div className="queue-list">{queueRows}{queue.length === 0 && <p className="queue-empty">Add music to your queue to play it next.</p>}</div></section>}
    </footer>
  </>;
}
