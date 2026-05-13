import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, SkipBack, SkipForward, Volume2, Music } from 'lucide-react';

const TRACKS = [
  { id: 1, title: 'Synthetic Night [AI Gen]', artist: 'SoundHelix Generator Alpha', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Neon Pulse [AI Gen]', artist: 'SoundHelix Generator Beta', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'Cyber Drift [AI Gen]', artist: 'SoundHelix Generator Gamma', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' }
];

const formatTime = (time: number) => {
  if (isNaN(time)) return '0:00';
  const minutes = Math.floor(time / 60);
  const seconds = Math.floor(time % 60);
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

export default function MusicPlayer() {
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const volumeBarRef = useRef<HTMLDivElement>(null);

  const track = TRACKS[currentTrackIndex];

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.error("Playback failed", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  const playNext = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  };

  const playPrev = () => {
    setCurrentTrackIndex((prev) => (prev === 0 ? TRACKS.length - 1 : prev - 1));
  };

  useEffect(() => {
    if (audioRef.current && isPlaying) {
      audioRef.current.play().catch(e => {
         console.warn("Auto-play prevented", e);
         setIsPlaying(false);
      });
    }
  }, [currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const setAudioData = () => setDuration(audio.duration);
    
    const setAudioTime = () => {
      setProgress((audio.currentTime / audio.duration) * 100);
      setCurrentTime(audio.currentTime);
    };

    audio.addEventListener('loadedmetadata', setAudioData);
    audio.addEventListener('timeupdate', setAudioTime);
    audio.addEventListener('ended', playNext);

    return () => {
      audio.removeEventListener('loadedmetadata', setAudioData);
      audio.removeEventListener('timeupdate', setAudioTime);
      audio.removeEventListener('ended', playNext);
    };
  }, []);

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (progressBarRef.current && audioRef.current) {
      const rect = progressBarRef.current.getBoundingClientRect();
      const pos = (e.clientX - rect.left) / rect.width;
      audioRef.current.currentTime = pos * audioRef.current.duration;
    }
  };

  const handleVolumeClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (volumeBarRef.current) {
      const rect = volumeBarRef.current.getBoundingClientRect();
      const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      setVolume(pos);
    }
  };

  return (
    <footer className="border-t border-cyan-500/20 bg-slate-950/90 backdrop-blur-xl p-4 flex flex-col md:flex-row items-center justify-between shadow-[0_-10px_30px_rgba(34,211,238,0.05)] gap-4 md:gap-0 z-50">
      <audio ref={audioRef} src={track.url} />
      
      {/* track info */}
      <div className="flex items-center gap-4 flex-1 w-full md:w-auto">
         <div className="w-12 h-12 bg-slate-900 border border-slate-800 rounded-md flex items-center justify-center text-cyan-500 shadow-[inset_0_0_10px_rgba(34,211,238,0.1)] relative overflow-hidden">
            <Music size={20} />
            {isPlaying && <div className="absolute inset-0 bg-cyan-400/10 animate-pulse" />}
         </div>
         <div className="overflow-hidden">
            <div className="text-cyan-300 font-bold text-sm drop-shadow-[0_0_5px_rgba(103,232,249,0.5)] truncate">{track.title}</div>
            <div className="text-slate-500 text-xs truncate">{track.artist}</div>
         </div>
      </div>

      {/* controls */}
      <div className="flex flex-col items-center gap-2 flex-1 w-full max-w-xl px-4">
         <div className="flex items-center gap-6">
            <button onClick={playPrev} className="text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"><SkipBack size={20} /></button>
            <button onClick={togglePlay} className="w-10 h-10 rounded-full bg-pink-500 flex items-center justify-center text-slate-950 hover:bg-pink-400 hover:shadow-[0_0_15px_#ec4899] transition-all cursor-pointer transform hover:scale-105 active:scale-95">
               {isPlaying ? <Pause size={20} fill="currentColor"/> : <Play size={20} fill="currentColor" className="ml-1"/>}
            </button>
            <button onClick={playNext} className="text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"><SkipForward size={20} /></button>
         </div>
         <div className="w-full flex items-center gap-3">
            <span className="text-xs text-slate-500 font-mono w-10 text-right">{formatTime(currentTime)}</span>
            <div 
              ref={progressBarRef}
              className="flex-1 h-1.5 bg-slate-800 rounded-full relative overflow-hidden cursor-pointer group" 
              onClick={handleProgressClick}
            >
               <div className="absolute top-0 left-0 bottom-0 bg-cyan-400 shadow-[0_0_10px_#22d3ee] transition-all duration-75 group-hover:bg-cyan-300" style={{ width: `${progress}%` }} />
            </div>
            <span className="text-xs text-slate-500 font-mono w-10">{formatTime(duration)}</span>
         </div>
      </div>

      {/* volume */}
      <div className="flex items-center justify-end gap-3 flex-1 w-full md:w-auto text-slate-400">
         <Volume2 size={16} className={volume === 0 ? "opacity-50" : "text-cyan-500/70"} />
         <div 
           ref={volumeBarRef}
           className="w-24 h-1.5 bg-slate-800 rounded-full relative overflow-hidden cursor-pointer group"
           onClick={handleVolumeClick}
         >
            <div className="absolute top-0 left-0 bottom-0 bg-slate-400 group-hover:bg-slate-300 transition-colors" style={{ width: `${volume * 100}%` }} />
         </div>
      </div>
    </footer>
  );
}
