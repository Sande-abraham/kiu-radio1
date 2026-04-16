import { createContext, useContext, useState, useRef, useEffect } from 'react';

interface PlayerContextType {
  isPlaying: boolean;
  togglePlay: () => void;
  currentTrack: { title: string; subtitle: string } | null;
  playTrack: (title: string, subtitle: string, url?: string) => void;
  playLive: () => void;
  currentTime: number;
  duration: number;
  seek: (time: number) => void;
  volume: number;
  setVolume: (volume: number) => void;
}

const PlayerContext = createContext<PlayerContextType | undefined>(undefined);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<{ title: string; subtitle: string } | null>({
    title: 'KIU Radio Live',
    subtitle: 'Kampala International University'
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const streamUrls = [
    "https://stream.radiojar.com/8s9u936660zuv",
    "https://icecast.radiofrance.fr/fip-midfi.mp3",
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  ];
  const [currentStreamIndex, setCurrentStreamIndex] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const playRequestRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.preload = "auto";
    }

    const audio = audioRef.current;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleDurationChange = () => setDuration(audio.duration);
    const handleEnded = () => setIsPlaying(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('ended', handleEnded);
    
    const triggerFallback = () => {
      if (isPlaying && currentStreamIndex < streamUrls.length - 1) {
        const nextIndex = currentStreamIndex + 1;
        console.debug(`Audio stream failed, attempting fallback ${nextIndex}...`);
        setCurrentStreamIndex(nextIndex);
        
        if (audioRef.current) {
          audioRef.current.src = streamUrls[nextIndex];
          audioRef.current.load();
          audioRef.current.play().catch(err => {
            if (err.name !== 'AbortError') {
              console.debug("Fallback play failed, will try next if available:", err.message);
            }
          });
        }
      } else if (isPlaying) {
        console.debug("All audio streams failed.");
        setIsPlaying(false);
      }
    };

    const handleError = (e: Event) => {
      const target = e.target as HTMLAudioElement;
      // Log only in debug to keep console clean from expected transient stream failures
      console.debug("Audio element error event:", target.error?.message || "Unknown error");
      triggerFallback();
    };

    audio.addEventListener('error', handleError);
    return () => {
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [isPlaying, currentStreamIndex]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handlePlay = async () => {
      if (isPlaying) {
        const targetUrl = audio.src && audio.src !== window.location.href && !audio.src.endsWith('#') && audio.src !== ""
          ? audio.src 
          : streamUrls[currentStreamIndex];

        if (audio.src !== targetUrl) {
          audio.src = targetUrl;
          audio.load();
        }

        try {
          playRequestRef.current = audio.play();
          await playRequestRef.current;
        } catch (error: any) {
          if (error.name !== 'AbortError') {
            // Use debug for transient playback failures
            console.debug("Playback failed, triggering fallback:", error.message);
            
            if (error.name === 'NotSupportedError' || error.name === 'NetworkError' || error.name === 'NotAllowedError') {
              // For NotAllowedError (autoplay block), we might want to stop, 
              // but for others we try fallback.
              if (error.name === 'NotAllowedError') {
                setIsPlaying(false);
              } else {
                // Manual fallback trigger
                if (currentStreamIndex < streamUrls.length - 1) {
                  setCurrentStreamIndex(prev => prev + 1);
                } else {
                  setIsPlaying(false);
                }
              }
            } else {
              setIsPlaying(false);
            }
          }
        }
      } else {
        audio.pause();
      }
    };

    handlePlay();
  }, [isPlaying, currentStreamIndex]);

  const togglePlay = () => {
    setIsPlaying(prev => !prev);
  };

  const playTrack = (title: string, subtitle: string, url?: string) => {
    const audio = audioRef.current;
    if (!audio) return;

    setCurrentTrack({ title, subtitle });
    
    const targetUrl = (url && url !== '#' && url.trim() !== '') ? url : streamUrls[0];
    
    if (audio.src !== targetUrl) {
      audio.src = targetUrl;
      audio.load();
      // Reset fallback index when a specific track is played
      setCurrentStreamIndex(0);
      setCurrentTime(0);
      setDuration(0);
    }
    
    setIsPlaying(true);
  };

  const playLive = () => {
    playTrack('KIU Radio Live', 'Kampala International University', streamUrls[0]);
  };

  const seek = (time: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  const setVolume = (v: number) => {
    if (audioRef.current) {
      audioRef.current.volume = v;
      setVolumeState(v);
    }
  };

  return (
    <PlayerContext.Provider value={{ 
      isPlaying, 
      togglePlay, 
      currentTrack, 
      playTrack,
      playLive,
      currentTime,
      duration,
      seek,
      volume,
      setVolume
    }}>
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const context = useContext(PlayerContext);
  if (context === undefined) {
    throw new Error('usePlayer must be used within a PlayerProvider');
  }
  return context;
}
