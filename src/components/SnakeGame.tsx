import React, { useState, useEffect, useCallback, useRef } from 'react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const SPEED = 150;

export default function SnakeGame({ onScoreChange }: { onScoreChange: (s: number) => void }) {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  
  const directionRef = useRef(direction);

  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      const onSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setFood(generateFood(INITIAL_SNAKE));
    setGameOver(false);
    setIsPlaying(true);
    onScoreChange(0);
  };

  const startGame = () => {
    setIsPlaying(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (gameOver) return;
      if (!isPlaying && e.key === ' ') {
        startGame();
        return;
      }
      
      const currentDir = directionRef.current;
      switch(e.key) {
        case 'ArrowUp':
        case 'w':
          if (currentDir.y !== 1) directionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
          if (currentDir.y !== -1) directionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
          if (currentDir.x !== 1) directionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
          if (currentDir.x !== -1) directionRef.current = { x: 1, y: 0 };
          break;
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, isPlaying]);

  // Game Loop
  useEffect(() => {
    if (gameOver || !isPlaying) return;

    const moveSnake = () => {
      setSnake(prev => {
        setDirection(directionRef.current);
        const head = prev[0];
        const newHead = {
          x: head.x + directionRef.current.x,
          y: head.y + directionRef.current.y
        };

        // Check bounds
        if (
          newHead.x < 0 || newHead.x >= GRID_SIZE ||
          newHead.y < 0 || newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prev;
        }

        // Check self collision
        if (prev.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prev;
        }

        const newSnake = [newHead, ...prev];

        // Check eat food
        if (newHead.x === food.x && newHead.y === food.y) {
          setFood(generateFood(newSnake));
          onScoreChange(newSnake.length - 1);
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, SPEED);
    return () => clearInterval(intervalId);
  }, [food, gameOver, isPlaying, generateFood, onScoreChange]);

  return (
    <div className="relative w-full max-w-[500px] aspect-square border border-pink-500/40 shadow-[0_0_20px_rgba(236,72,153,0.2)] bg-slate-900/50 backdrop-blur-sm rounded-lg overflow-hidden flex-shrink-0">
      {/* Grid lines (optional, keep it subtle if added, but leaving out for cleaner look) */}
      
      {/* Food */}
      <div 
        className="absolute bg-pink-500 shadow-[0_0_10px_#ec4899] rounded-sm transition-all duration-75"
        style={{
           width: `${100/GRID_SIZE}%`, height: `${100/GRID_SIZE}%`,
           left: `${(food.x / GRID_SIZE) * 100}%`, top: `${(food.y / GRID_SIZE) * 100}%`
        }}
      />

      {/* Snake */}
      {snake.map((segment, i) => {
        const isHead = i === 0;
        return (
          <div 
            key={i}
            className={`absolute rounded-xs ${isHead ? 'bg-cyan-300 shadow-[0_0_15px_#67e8f9] z-10' : 'bg-cyan-500/80 shadow-[0_0_8px_#06b6d4] z-0'}`}
            style={{
               width: `${100/GRID_SIZE}%`, height: `${100/GRID_SIZE}%`,
               left: `${(segment.x / GRID_SIZE) * 100}%`, top: `${(segment.y / GRID_SIZE) * 100}%`,
               transform: isHead ? 'scale(1.1)' : 'scale(0.9)',
            }}
          />
        )
      })}

      {gameOver && (
         <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-[2px] flex flex-col items-center justify-center z-20">
            <h2 className="text-4xl sm:text-5xl font-black text-pink-500 drop-shadow-[0_0_15px_#ec4899] mb-8 uppercase tracking-wider">System Failure</h2>
            <button 
              onClick={resetGame}
              className="px-8 py-4 border border-cyan-400 text-cyan-400 font-bold uppercase tracking-widest hover:bg-cyan-400 hover:text-slate-950 transition-colors shadow-[0_0_10px_rgba(34,211,238,0.5)] hover:shadow-[0_0_20px_rgba(34,211,238,0.8)] cursor-pointer"
            >
              Reboot Sequence
            </button>
         </div>
      )}
      {!isPlaying && !gameOver && (
         <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] flex flex-col items-center justify-center z-20">
            <button 
              onClick={startGame}
              className="px-8 py-4 border border-cyan-400 text-cyan-400 font-bold uppercase tracking-widest hover:bg-cyan-400 hover:text-slate-950 transition-colors shadow-[0_0_10px_rgba(34,211,238,0.5)] hover:shadow-[0_0_20px_rgba(34,211,238,0.8)] cursor-pointer"
            >
              Initialize Game
            </button>
            <p className="mt-6 text-slate-400 font-mono text-sm uppercase tracking-widest">Select to Start or Press Space</p>
         </div>
      )}
    </div>
  );
}
