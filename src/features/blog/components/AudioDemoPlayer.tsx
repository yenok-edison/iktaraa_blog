// import React, { useState, useEffect, useRef } from "react";
// import { Play, Pause, Volume2, VolumeX, Music } from "lucide-react";
// import type { AudioSnippet } from "../data/blogs.ts";

// interface AudioDemoPlayerProps {
//   snippet?: AudioSnippet; // AudioSnippet needs an optional `src?: string` field
//   compact?: boolean;
// }

// const formatTime = (seconds: number) => {
//   if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
//   const m = Math.floor(seconds / 60);
//   const s = Math.floor(seconds % 60);
//   return `${m}:${s.toString().padStart(2, "0")}`;
// };

// export const AudioDemoPlayer: React.FC<AudioDemoPlayerProps> = ({
//   snippet = {
//     title: "We Are One",
//     artist: "Iktaraa Acoustic Lab",
//     duration: "0:00", // replaced by the real length once the audio loads
//     genre: "Acoustic Fingerstyle",
//     src: "/audio/we-are-one.mp3",
//   },
//   compact = false,
// }) => {
//   const [isPlaying, setIsPlaying] = useState(false);
//   const [progress, setProgress] = useState(0);
//   const [isMuted, setIsMuted] = useState(false);
//   const [realDuration, setRealDuration] = useState<number | null>(null);

//   const audioRef = useRef<HTMLAudioElement | null>(null);
//   const audioContextRef = useRef<AudioContext | null>(null);
//   const timerRef = useRef<number | null>(null);

//   const hasRealAudio = Boolean(snippet.src);
//   const displayDuration = realDuration ? formatTime(realDuration) : snippet.duration;

//   // ---------- Fallback: synthesized tones (used only when no src is provided) ----------
//   const playSynthesizedNotes = () => {
//     try {
//       const AudioCtx =
//         window.AudioContext ||
//         (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
//       if (!AudioCtx) return;

//       if (!audioContextRef.current) {
//         audioContextRef.current = new AudioCtx();
//       }
//       if (audioContextRef.current.state === "suspended") {
//         audioContextRef.current.resume();
//       }

//       const ctx = audioContextRef.current;
//       const notes = [261.63, 329.63, 392.0, 523.25, 440.0, 392.0, 329.63, 293.66];
//       const now = ctx.currentTime;

//       notes.forEach((freq, idx) => {
//         const osc = ctx.createOscillator();
//         const gain = ctx.createGain();

//         osc.type = idx % 2 === 0 ? "triangle" : "sine";
//         osc.frequency.setValueAtTime(freq, now + idx * 0.4);

//         gain.gain.setValueAtTime(0.001, now + idx * 0.4);
//         gain.gain.exponentialRampToValueAtTime(isMuted ? 0.0001 : 0.12, now + idx * 0.4 + 0.05);
//         gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.4 + 0.8);

//         osc.connect(gain);
//         gain.connect(ctx.destination);

//         osc.start(now + idx * 0.4);
//         osc.stop(now + idx * 0.4 + 0.85);
//       });
//     } catch {
//       // Audio context might fail on restricted environments; harmless fallback
//     }
//   };

//   // ---------- Play / pause ----------
//   const togglePlay = () => {
//     // Real audio file
//     if (hasRealAudio) {
//       const audio = audioRef.current;
//       if (!audio) return;
//       if (audio.paused) {
//         audio.play().catch(() => setIsPlaying(false));
//       } else {
//         audio.pause();
//       }
//       return;
//     }

//     // Synth fallback
//     if (isPlaying) {
//       setIsPlaying(false);
//       if (timerRef.current) clearInterval(timerRef.current);
//     } else {
//       setIsPlaying(true);
//       playSynthesizedNotes();

//       const interval = window.setInterval(() => {
//         setProgress((prev) => {
//           if (prev >= 100) {
//             playSynthesizedNotes();
//             return 0;
//           }
//           return prev + 2;
//         });
//       }, 250);
//       timerRef.current = interval;
//     }
//   };

//   // ---------- Seek (click on waveform bar) ----------
//   const seekTo = (percent: number) => {
//     const audio = audioRef.current;
//     if (hasRealAudio && audio && Number.isFinite(audio.duration) && audio.duration > 0) {
//       audio.currentTime = (percent / 100) * audio.duration;
//     }
//     setProgress(percent);
//   };

//   // Keep the <audio> element's mute state in sync
//   useEffect(() => {
//     if (audioRef.current) audioRef.current.muted = isMuted;
//   }, [isMuted]);

//   // Reset when the track changes
//   useEffect(() => {
//     setIsPlaying(false);
//     setProgress(0);
//     setRealDuration(null);
//     if (timerRef.current) clearInterval(timerRef.current);
//     if (audioRef.current) {
//       audioRef.current.pause();
//       audioRef.current.currentTime = 0;
//     }
//   }, [snippet.src]);

//   // Cleanup on unmount
//   useEffect(() => {
//     return () => {
//       if (timerRef.current) clearInterval(timerRef.current);
//       if (audioRef.current) audioRef.current.pause();
//       if (audioContextRef.current && audioContextRef.current.state !== "closed") {
//         audioContextRef.current.close().catch(() => {});
//       }
//     };
//   }, []);

//   // Hidden audio element that does the real playback
//   const audioElement = hasRealAudio ? (
//     <audio
//       ref={audioRef}
//       src={snippet.src}
//       preload="metadata"
//       onPlay={() => setIsPlaying(true)}
//       onPause={() => setIsPlaying(false)}
//       onEnded={() => {
//         setIsPlaying(false);
//         setProgress(0);
//       }}
//       onLoadedMetadata={(e) => {
//         const d = e.currentTarget.duration;
//         if (Number.isFinite(d)) setRealDuration(d);
//       }}
//       onTimeUpdate={(e) => {
//         const a = e.currentTarget;
//         if (a.duration) setProgress((a.currentTime / a.duration) * 100);
//       }}
//     />
//   ) : null;

//   // ---------- Compact layout ----------
//   if (compact) {
//     return (
//       <div className="bg-slate-900 text-white rounded-xl p-3 flex items-center justify-between gap-3 shadow-sm border border-slate-800">
//         {audioElement}
//         <button
//           onClick={togglePlay}
//           className="w-8 h-8 rounded-full bg-rose-600 hover:bg-rose-500 active:scale-95 text-white flex items-center justify-center shrink-0 transition-transform shadow-xs"
//           aria-label={isPlaying ? "Pause audio preview" : "Play audio preview"}
//         >
//           {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white ml-0.5" />}
//         </button>

//         <div className="flex-1 min-w-0">
//           <p className="text-xs font-semibold truncate text-slate-100">{snippet.title}</p>
//           <div className="flex items-center gap-2 text-[10px] text-slate-400">
//             <span>{snippet.genre}</span>
//             <span>•</span>
//             <span>{displayDuration}</span>
//           </div>
//         </div>

//         {/* Animated Sound Wave Bars */}
//         <div className="flex items-end gap-0.5 h-5 px-1">
//           {[40, 75, 55, 90, 60, 80, 45].map((h, i) => (
//             <span
//               key={i}
//               className={`w-0.5 rounded-full transition-all duration-300 ${
//                 isPlaying ? "bg-rose-400 animate-pulse" : "bg-slate-700"
//               }`}
//               style={{
//                 height: isPlaying ? `${Math.min(100, h * (0.6 + Math.random() * 0.8))}%` : "30%",
//                 animationDelay: `${i * 120}ms`,
//               }}
//             />
//           ))}
//         </div>
//       </div>
//     );
//   }

//   // ---------- Full layout ----------
//   return (
//     <div className="bg-gradient-to-br from-slate-900 via-[#131c31] to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg border border-slate-800 relative overflow-hidden">
//       {audioElement}

//       {/* Decorative gradient glow */}
//       <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl pointer-events-none" />

//       <div className="flex items-center justify-between mb-3 relative z-10">
//         <div className="flex items-center gap-2">
//           <span className="p-1.5 rounded-lg bg-rose-500/20 text-rose-400 border border-rose-500/30">
//             <Music className="w-3.5 h-3.5" />
//           </span>
//           <span className="text-[11px] font-bold uppercase tracking-wider text-rose-300">
//             Sound for this blog
//           </span>
//         </div>

//         <button
//           onClick={() => setIsMuted(!isMuted)}
//           className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
//           title={isMuted ? "Unmute" : "Mute"}
//         >
//           {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
//         </button>
//       </div>

//       <div className="mb-4 relative z-10">
//         <h4 className="text-sm sm:text-base font-bold text-white leading-snug line-clamp-1">
//           {snippet.title}
//         </h4>
//         <p className="text-xs text-slate-400 mt-0.5">
//           {snippet.artist} • <span className="text-teal-400 font-medium">{snippet.genre}</span>
//         </p>
//       </div>

//       {/* Waveform / Visualizer */}
//       <div className="flex items-center gap-1 h-9 mb-3 bg-slate-950/60 p-2 rounded-xl border border-slate-800/80">
//         {[25, 45, 70, 85, 40, 95, 60, 80, 50, 90, 75, 65, 40, 85, 100, 70, 50, 35, 60, 80, 45, 90, 70, 30].map(
//           (val, idx) => {
//             const isPassed = (idx / 24) * 100 <= progress;
//             return (
//               <div
//                 key={idx}
//                 className="flex-1 flex items-center justify-center h-full cursor-pointer group"
//                 onClick={() => seekTo((idx / 24) * 100)}
//               >
//                 <div
//                   className={`w-full rounded-full transition-all duration-150 ${
//                     isPassed
//                       ? "bg-rose-500 shadow-xs shadow-rose-500/50"
//                       : "bg-slate-700 group-hover:bg-slate-500"
//                   }`}
//                   style={{
//                     height: isPlaying
//                       ? `${Math.max(20, Math.sin(idx + progress) * 40 + val * 0.6)}%`
//                       : `${val * 0.5}%`,
//                   }}
//                 />
//               </div>
//             );
//           }
//         )}
//       </div>

//       {/* Controls & Progress */}
//       <div className="flex items-center justify-between text-xs text-slate-400 relative z-10">
//         <div className="flex items-center gap-3">
//           <button
//             onClick={togglePlay}
//             className="w-10 h-10 rounded-full bg-[#189BA3] hover:bg-[#147e85] active:scale-95 text-white flex items-center justify-center transition-all shadow-md shadow-teal-950/40 cursor-pointer"
//             aria-label={isPlaying ? "Pause demo" : "Play audio demo"}
//           >
//             {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white ml-0.5" />}
//           </button>
//           <div>
//             <span className="font-semibold text-slate-200">
//               {isPlaying ? `Playing ${snippet.title}` : "Click to Listen"}
//             </span>
//             <span className="block text-[10px] text-slate-400">HQ 24-bit Lossless Acoustic Capture</span>
//           </div>
//         </div>

//         <span className="font-mono text-xs text-slate-300">{displayDuration}</span>
//       </div>
//     </div>
//   );
// };


import React from "react";

interface AudioDemoPlayerProps {
  compact?: boolean;
}

export const AudioDemoPlayer: React.FC<AudioDemoPlayerProps> = ({
  compact = false,
}) => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1DB954]/10">
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5 fill-[#1DB954]"
            aria-label="Spotify"
          >
            <path d="M12 0C5.372 0 0 5.372 0 12s5.372 12 12 12 12-5.372 12-12S18.628 0 12 0zm5.503 17.306a.75.75 0 0 1-1.032.25c-2.828-1.728-6.39-2.118-10.584-1.16a.75.75 0 1 1-.334-1.462c4.59-1.05 8.527-.6 11.7 1.34a.75.75 0 0 1 .25 1.032zm1.472-3.276a.94.94 0 0 1-1.294.31c-3.237-1.99-8.173-2.566-12.001-1.403a.94.94 0 0 1-.546-1.8c4.375-1.327 9.81-.684 13.531 1.6.442.272.582.85.31 1.293zm.126-3.412C15.218 8.3 8.77 8.086 5.04 9.218a1.125 1.125 0 1 1-.654-2.152c4.283-1.3 11.404-1.048 15.91 1.627a1.125 1.125 0 0 1-1.195 1.925z" />
          </svg>
        </div>

        <div className="min-w-0">
          <h4 className="text-sm font-bold text-slate-900">
            Sound for this blog
          </h4>
          <p className="text-xs text-slate-500">
            Listen on Spotify
          </p>
        </div>
      </div>

      {/* Spotify Playlist Embed */}
      <div className="px-2 pb-2 sm:px-3">
        <iframe
          title="Iktaraa Spotify Playlist"
          src="https://open.spotify.com/embed/playlist/49itMQTBzQizep3M254WHg?utm_source=generator"
          width="100%"
          height={compact ? "152" : "352"}
          style={{ borderRadius: "12px", border: 0 }}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      </div>
    </div>
  );
};
