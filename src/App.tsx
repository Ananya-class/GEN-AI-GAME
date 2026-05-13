import React, { useState } from 'react';
import SnakeGame from './components/SnakeGame';
import MusicPlayer from './components/MusicPlayer';

export default function App() {
  const [score, setScore] = useState(0);

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col font-mono selection:bg-pink-500/30 overflow-hidden relative">
      {/* Background ambient glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[60vw] h-[60vw] max-w-[800px] max-h-[800px] bg-pink-500/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute top-[40%] left-[60%] -translate-x-1/2 -translate-y-1/2 w-[40vw] h-[40vw] max-w-[600px] max-h-[600px] bg-cyan-500/10 blur-[100px] rounded-full pointer-events-none" />

      <header className="relative z-10 flex flex-col md:flex-row justify-between items-center px-8 py-6 border-b border-pink-500/20 shadow-[0_4px_30px_rgba(236,72,153,0.05)] bg-slate-950/50 backdrop-blur-md">
        <h1 className="text-3xl md:text-4xl font-black tracking-tighter text-pink-500 drop-shadow-[0_0_10px_rgba(236,72,153,0.6)] uppercase">NEON.SNAKE</h1>
        <div className="text-2xl font-bold flex items-center gap-4 mt-4 md:mt-0 bg-slate-900/80 px-6 py-2 rounded-full border border-cyan-500/20 shadow-[0_0_15px_rgba(34,211,238,0.1)]">
          <span className="text-slate-400 text-xs md:text-sm tracking-[0.2em] uppercase font-semibold">Score</span>
          <span className="text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)] tabular-nums">{score.toString().padStart(4, '0')}</span>
        </div>
      </header>
      
      <main className="flex-1 flex justify-center items-center p-4 relative z-10 w-full overflow-hidden">
        <div className="w-full flex justify-center items-center pb-24 md:pb-0">
           <SnakeGame onScoreChange={setScore} />
        </div>
      </main>

      <div className="fixed bottom-0 left-0 right-0 z-50">
        <MusicPlayer />
      </div>
    </div>
  );
}
