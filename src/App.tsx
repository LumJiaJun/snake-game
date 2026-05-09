/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RefreshCw, Play, Pause, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Settings, Palette, Volume2, VolumeX, Music } from 'lucide-react';

const GRID_SIZE = 20;
const INITIAL_SNAKE = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

const COLOR_PALETTE = [
  { name: 'Emerald', head: '#10b981', body: '#059669' },
  { name: 'Cyan', head: '#06b6d4', body: '#0891b2' },
  { name: 'Violet', head: '#8b5cf6', body: '#7c3aed' },
  { name: 'Amber', head: '#f59e0b', body: '#d97706' },
  { name: 'Rose', head: '#f43f5e', body: '#e11d48' },
  { name: 'Sky', head: '#3b82f6', body: '#2563eb' },
  { name: 'Electric', head: '#f0abfc', body: '#d946ef' },
];

export default function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [foods, setFoods] = useState<{ x: number, y: number }[]>([]);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isPaused, setIsPaused] = useState(true);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  const [snakeColors, setSnakeColors] = useState(COLOR_PALETTE[0]);
  const [timer, setTimer] = useState(0);
  const [isMusicEnabled, setIsMusicEnabled] = useState(false);
  const [isSfxEnabled, setIsSfxEnabled] = useState(true);
  
  const gameLoopRef = useRef<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sfxEatRef = useRef<HTMLAudioElement | null>(null);
  const sfxDieRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastUpdateRef = useRef<number>(0);

  // Timer logic
  useEffect(() => {
    let interval: number | undefined;
    if (!isPaused && !isGameOver) {
      interval = window.setInterval(() => {
        setTimer(t => t + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPaused, isGameOver]);

  // Audio Logic
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio('https://assets.mixkit.co/music/preview/mixkit-tech-house-vibes-130.mp3');
      audioRef.current.loop = true;
      audioRef.current.volume = 0.3;
    }
    if (!sfxEatRef.current) {
      sfxEatRef.current = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-arcade-mechanical-point-1089.mp3');
      sfxEatRef.current.volume = 0.5;
    }
    if (!sfxDieRef.current) {
      sfxDieRef.current = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-retro-arcade-lose-2027.mp3');
      sfxDieRef.current.volume = 0.5;
    }

    if (isMusicEnabled && !isPaused && !isGameOver) {
      audioRef.current.play().catch(() => setIsMusicEnabled(false));
    } else {
      audioRef.current.pause();
    }

    return () => {
      audioRef.current?.pause();
    };
  }, [isMusicEnabled, isPaused, isGameOver]);

  const playSfx = (type: 'eat' | 'die') => {
    if (!isSfxEnabled) return;
    const sound = type === 'eat' ? sfxEatRef.current : sfxDieRef.current;
    if (sound) {
      sound.currentTime = 0;
      sound.play().catch(() => {});
    }
  };

  // Load preferences
  useEffect(() => {
    const savedHighScore = localStorage.getItem('snake-highscore');
    if (savedHighScore) setHighScore(parseInt(savedHighScore, 10));

    const savedColor = localStorage.getItem('snake-color-head');
    if (savedColor) {
      const found = COLOR_PALETTE.find(c => c.head === savedColor);
      if (found) setSnakeColors(found);
    }
  }, []);

  const handleColorChange = (color: typeof COLOR_PALETTE[0]) => {
    setSnakeColors(color);
    localStorage.setItem('snake-color-head', color.head);
  };

  // Update high score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('snake-highscore', score.toString());
    }
  }, [score, highScore]);

  const generateFood = useCallback((currentSnake: {x: number, y: number}[], existingFoods: {x: number, y: number}[] = []) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Check if food spawned on snake
      const onSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      // Check if food spawned on other food
      const onFood = existingFoods.some(f => f.x === newFood.x && f.y === newFood.y);
      if (!onSnake && !onFood) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    
    // Generate initial 3 food dots
    const initialFoods: {x: number, y: number}[] = [];
    for(let i = 0; i < 3; i++) {
      initialFoods.push(generateFood(INITIAL_SNAKE, initialFoods));
    }
    setFoods(initialFoods);
    
    setScore(0);
    setTimer(0);
    setIsGameOver(false);
    setIsPaused(false);
    setSpeed(INITIAL_SPEED);
    lastUpdateRef.current = performance.now();
  };

  const step = useCallback((time: number) => {
    if (isPaused || isGameOver) return;

    if (time - lastUpdateRef.current > speed) {
      setSnake(prevSnake => {
        const newHead = {
          x: (prevSnake[0].x + direction.x + GRID_SIZE) % GRID_SIZE,
          y: (prevSnake[0].y + direction.y + GRID_SIZE) % GRID_SIZE,
        };

        // Collision with self
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setIsGameOver(true);
          playSfx('die');
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Collision with food array
        const foodIndex = foods.findIndex(f => f.x === newHead.x && f.y === newHead.y);
        
        if (foodIndex !== -1) {
          setScore(s => s + 10);
          playSfx('eat');
          // Replace only the eaten food
          setFoods(prevFoods => {
            const nextFoods = [...prevFoods];
            nextFoods[foodIndex] = generateFood(newSnake, nextFoods.filter((_, i) => i !== foodIndex));
            return nextFoods;
          });
          setSpeed(prev => Math.max(prev * 0.985, 45)); // Slightly slower speed scaling for multiple food
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
      lastUpdateRef.current = time;
    }

    gameLoopRef.current = requestAnimationFrame(step);
  }, [direction, foods, isGameOver, isPaused, speed, generateFood]);

  useEffect(() => {
    // Initial foods if empty
    if (foods.length === 0) {
      const initialFoods: {x: number, y: number}[] = [];
      for(let i = 0; i < 3; i++) {
        initialFoods.push(generateFood(snake, initialFoods));
      }
      setFoods(initialFoods);
    }
    
    gameLoopRef.current = requestAnimationFrame(step);
    return () => {
      if (gameLoopRef.current) cancelAnimationFrame(gameLoopRef.current);
    };
  }, [step]);

  // Handle keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (direction.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
          if (direction.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
          if (direction.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
          if (direction.x === 0) setDirection({ x: 1, y: 0 });
          break;
        case ' ':
          if (!isGameOver) setIsPaused(prev => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [direction, isGameOver]);

  // Draw logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Responsive sizing
    const resize = () => {
      if (!containerRef.current) return;
      const size = Math.min(containerRef.current.clientWidth, containerRef.current.clientHeight, 600);
      canvas.width = size;
      canvas.height = size;
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cellSize = canvas.width / GRID_SIZE;

      // Draw Grid (Subtle)
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 0.5;
      for (let i = 0; i <= GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * cellSize, 0);
        ctx.lineTo(i * cellSize, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * cellSize);
        ctx.lineTo(canvas.width, i * cellSize);
        ctx.stroke();
      }

      // Draw Foods (Neon Pulse)
      const time = performance.now();
      foods.forEach((food) => {
        const pulse = Math.sin((time + (food.x * 100)) / 200) * 2; // Offset pulse per food
        ctx.fillStyle = '#ef4444';
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ef4444';
        ctx.beginPath();
        ctx.arc(
          food.x * cellSize + cellSize / 2,
          food.y * cellSize + cellSize / 2,
          (cellSize / 3) + pulse,
          0,
          Math.PI * 2
        );
        ctx.fill();
      });
      ctx.shadowBlur = 0;

      // Draw Snake
      snake.forEach((segment, i) => {
        ctx.fillStyle = i === 0 ? snakeColors.head : snakeColors.body;
        ctx.shadowBlur = i === 0 ? 15 : 2;
        ctx.shadowColor = snakeColors.head;
        
        // Rounded rectangle for segments
        const padding = 2;
        ctx.beginPath();
        ctx.roundRect(
          segment.x * cellSize + padding,
          segment.y * cellSize + padding,
          cellSize - padding * 2,
          cellSize - padding * 2,
          5
        );
        ctx.fill();
      });
      ctx.shadowBlur = 0;
    };

    const anim = requestAnimationFrame(function loop() {
      draw();
      requestAnimationFrame(loop);
    });

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(anim);
    };
  }, [snake, foods, snakeColors]);

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 font-sans flex flex-col items-center justify-center p-4 overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full" />
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-blue-500/10 blur-[120px] rounded-full" />
      </div>

      <div className="relative z-10 w-full max-w-2xl flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
          <div id="game-info" className="flex flex-col gap-4">
            <div id="game-title">
              <h1 className="text-4xl font-black italic tracking-tighter text-emerald-400 leading-none">
                NEON SNAKE
              </h1>
              <p className="text-xs font-mono uppercase tracking-widest text-slate-400 mt-2">
                Hardware Specialist v2.1
              </p>
            </div>

            {/* Color Picker */}
            <div className="flex gap-4 items-center">
              <div className="flex gap-2 items-center bg-slate-900/50 p-2 px-3 rounded-full border border-slate-800 backdrop-blur-sm self-start">
                <Palette className="w-3.5 h-3.5 text-slate-500" />
                <div className="flex gap-2">
                  {COLOR_PALETTE.map((color) => (
                    <button
                      key={color.head}
                      onClick={() => handleColorChange(color)}
                      className={`w-4 h-4 rounded-full transition-transform hover:scale-125 focus:outline-none focus:ring-1 focus:ring-slate-300 ${
                        snakeColors.head === color.head ? 'ring-2 ring-white scale-110' : ''
                      }`}
                      style={{ backgroundColor: color.head }}
                    />
                  ))}
                </div>
              </div>

              {/* Music Toggle */}
              <button
                onClick={() => setIsMusicEnabled(!isMusicEnabled)}
                className={`flex items-center justify-center w-9 h-9 rounded-full border transition-all ${
                  isMusicEnabled 
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' 
                    : 'bg-slate-900/50 border-slate-800 text-slate-500'
                }`}
                title={isMusicEnabled ? 'Disable Music' : 'Enable Music'}
              >
                <Music className="w-4 h-4" />
              </button>

              {/* SFX Toggle */}
              <button
                onClick={() => setIsSfxEnabled(!isSfxEnabled)}
                className={`flex items-center justify-center w-9 h-9 rounded-full border transition-all ${
                  isSfxEnabled 
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' 
                    : 'bg-slate-900/50 border-slate-800 text-slate-500'
                }`}
                title={isSfxEnabled ? 'Disable Effects' : 'Enable Effects'}
              >
                {isSfxEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>
          
          <div className="flex gap-8 w-full md:w-auto justify-between md:justify-end">
            <div id="game-timer" className="flex flex-col items-end">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Time</span>
              <span className="text-3xl font-mono leading-none">
                {Math.floor(timer / 60)}:{(timer % 60).toString().padStart(2, '0')}
              </span>
            </div>
            <div id="current-score" className="flex flex-col items-end">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">Score</span>
              <span className="text-3xl font-mono leading-none">{score.toString().padStart(4, '0')}</span>
            </div>
            <div id="high-score" className="flex flex-col items-end">
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500">High</span>
              <div className="flex items-center gap-2">
                <Trophy className="w-3 h-3 text-amber-400" />
                <span className="text-3xl font-mono leading-none text-slate-300">{highScore.toString().padStart(4, '0')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Game Container */}
        <div 
          ref={containerRef}
          className="relative aspect-square w-full bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden backdrop-blur-sm shadow-2xl flex items-center justify-center"
        >
          <canvas 
            ref={canvasRef}
            className="block"
            id="game-canvas"
          />

          {/* Overlays */}
          <AnimatePresence>
            {(isPaused || isGameOver) && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center p-8 text-center"
              >
                {isGameOver ? (
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    className="space-y-6"
                  >
                    <div className="space-y-2">
                      <h2 className="text-5xl font-black tracking-tighter text-red-500 italic">SYSTEM FAILURE</h2>
                      <p className="text-slate-400 font-mono text-sm uppercase tracking-widest">Connection lost at segment delta</p>
                    </div>
                    
                    <div className="bg-slate-900 border border-slate-800 p-6 rounded-xl space-y-1">
                      <p className="text-xs font-mono uppercase text-slate-500">Telemetry Data</p>
                      <div className="flex justify-between items-center gap-12">
                        <span className="text-slate-400 font-medium">Final Score</span>
                        <span className="text-2xl font-mono text-emerald-400">{score}</span>
                      </div>
                    </div>

                    <button 
                      onClick={resetGame}
                      id="restart-btn"
                      className="group relative w-full overflow-hidden rounded-lg bg-emerald-500 px-8 py-4 transition-all hover:scale-105 active:scale-95"
                    >
                      <div className="relative z-10 flex items-center justify-center gap-3">
                        <RefreshCw className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
                        <span className="font-bold uppercase tracking-widest">Reboot Simulation</span>
                      </div>
                    </button>
                  </motion.div>
                ) : (
                  <motion.div 
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="space-y-8"
                  >
                    <div className="relative">
                      <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full" />
                      <div className="relative w-24 h-24 bg-emerald-500/20 border border-emerald-500/50 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Play className="w-10 h-10 text-emerald-400 fill-emerald-400 ml-1" />
                      </div>
                      <h2 className="text-2xl font-bold uppercase tracking-[0.2em] text-emerald-400">Standby</h2>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-left">
                      <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-lg">
                        <p className="text-[10px] font-mono text-slate-500 uppercase mb-2">Controls</p>
                        <ul className="text-xs space-y-1 text-slate-300 font-mono">
                          <li>WASD or ARROWS</li>
                          <li>SPACE to Pause</li>
                        </ul>
                      </div>
                      <div className="p-4 bg-slate-900/50 border border-slate-800 rounded-lg">
                        <p className="text-[10px] font-mono text-slate-500 uppercase mb-2">Status</p>
                        <ul className="text-xs space-y-1 text-slate-300 font-mono">
                          <li>Sectors Cleared: {Math.floor(score/50)}</li>
                          <li>Thruster: Active</li>
                        </ul>
                      </div>
                    </div>

                    <button 
                      onClick={() => {
                        if (isGameOver) resetGame();
                        else setIsPaused(false);
                      }}
                      id="start-btn"
                      className="group relative w-full overflow-hidden rounded-lg bg-emerald-500 px-8 py-4 transition-all hover:scale-105 active:scale-95"
                    >
                      <div className="relative z-10 flex items-center justify-center gap-3">
                        <Play className="w-5 h-5 fill-white" />
                        <span className="font-bold uppercase tracking-widest">Resume Mission</span>
                      </div>
                    </button>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer / Controls (Mobile) */}
        <div className="grid grid-cols-3 gap-4 h-32 md:hidden">
          <div />
          <button 
            onPointerDown={() => direction.y === 0 && setDirection({ x: 0, y: -1 })}
            className="bg-slate-800/50 border border-slate-700 rounded-xl flex items-center justify-center active:bg-emerald-500/50 transition-colors"
          >
            <ChevronUp className="w-8 h-8" />
          </button>
          <div />
          
          <button 
            onPointerDown={() => direction.x === 0 && setDirection({ x: -1, y: 0 })}
            className="bg-slate-800/50 border border-slate-700 rounded-xl flex items-center justify-center active:bg-emerald-500/50 transition-colors"
          >
            <ChevronLeft className="w-8 h-8" />
          </button>
          <button 
            onPointerDown={() => direction.y === 0 && setDirection({ x: 0, y: 1 })}
            className="bg-slate-800/50 border border-slate-700 rounded-xl flex items-center justify-center active:bg-emerald-500/50 transition-colors"
          >
            <ChevronDown className="w-8 h-8" />
          </button>
          <button 
            onPointerDown={() => direction.x === 0 && setDirection({ x: 1, y: 0 })}
            className="bg-slate-800/50 border border-slate-700 rounded-xl flex items-center justify-center active:bg-emerald-500/50 transition-colors"
          >
            <ChevronRight className="w-8 h-8" />
          </button>
        </div>

        {/* Desktop Controls Hint */}
        <div className="hidden md:flex justify-between items-center bg-slate-900/30 border border-slate-800/50 p-4 rounded-xl px-6">
          <div className="flex gap-4 items-center">
            <div className="flex gap-1">
              {['W', 'A', 'S', 'D'].map(key => (
                <kbd key={key} className="px-2 py-1 bg-slate-800 border-b-2 border-slate-950 rounded text-[10px] font-mono text-slate-400">{key}</kbd>
              ))}
            </div>
            <span className="text-[10px] font-mono uppercase text-slate-500">Movement Mapping</span>
          </div>

          <div className="flex gap-4 items-center">
            <div className="flex gap-1">
              <kbd className="px-4 py-1 bg-slate-800 border-b-2 border-slate-950 rounded text-[10px] font-mono text-slate-400">SPACE</kbd>
            </div>
            <span className="text-[10px] font-mono uppercase text-slate-500">Toggle Execution</span>
          </div>

          <div className="flex items-center gap-2 text-slate-500">
            <Settings className="w-4 h-4" />
            <span className="text-[10px] font-mono uppercase">V-Sync: Locked</span>
          </div>
        </div>
      </div>
    </div>
  );
}


