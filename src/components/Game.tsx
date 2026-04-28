
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Circle, Square, Triangle, Hexagon, Octagon, 
  Star, Heart, Diamond, Pentagon, Shield,
  Play, RotateCcw, Award, Zap, Timer, Brain, 
  Settings, X, Check, Volume2, VolumeX, Menu as MenuIcon
} from 'lucide-react';
import { generateGrid, TileData, GameMode, getDifficulty, getGridSize } from '../utils/gameLogic';

const IconMap: Record<string, React.ElementType> = {
  Circle, Square, Triangle, Hexagon, Octagon, Star, Heart, Diamond, Pentagon, Shield
};

export default function Game() {
  const [gameState, setGameState] = useState<'MENU' | 'PLAYING' | 'GAMEOVER' | 'TRANSITION'>('MENU');
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(10);
  const [maxTime, setMaxTime] = useState(10);
  const [grid, setGrid] = useState<TileData[]>([]);
  const [mode, setMode] = useState<GameMode>('color');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [colorBlindMode, setColorBlindMode] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioContext = useRef<AudioContext | null>(null);

  // Sound Engine
  const playSound = (freq: number, type: OscillatorType = 'sine', duration = 0.1) => {
    if (!soundEnabled) return;
    if (!audioContext.current) audioContext.current = new AudioContext();
    
    const osc = audioContext.current.createOscillator();
    const gain = audioContext.current.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioContext.current.currentTime);
    
    gain.gain.setValueAtTime(0.1, audioContext.current.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.current.currentTime + duration);
    
    osc.connect(gain);
    gain.connect(audioContext.current.destination);
    
    osc.start();
    osc.stop(audioContext.current.currentTime + duration);
  };

  const playSuccessSound = () => {
    playSound(440 + combo * 20, 'sine', 0.1);
    setTimeout(() => playSound(880 + combo * 20, 'sine', 0.1), 50);
  };

  const playErrorSound = () => {
    playSound(150, 'sawtooth', 0.3);
    playSound(100, 'sawtooth', 0.3);
  };

  const startLevel = useCallback((l: number) => {
    const size = getGridSize(l);
    const difficulty = getDifficulty(l);
    const newGrid = generateGrid({ size, mode, difficulty });
    setGrid(newGrid);
    
    // Time per level scales: starts at 5s, decreases as difficulty increases
    const timeLimit = Math.max(2, 5 - difficulty * 3);
    setMaxTime(timeLimit);
    setTimeLeft(timeLimit);
    setGameState('PLAYING');
  }, [mode]);

  const startGame = () => {
    setLevel(1);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    startLevel(1);
  };

  const handleCorrect = () => {
    playSuccessSound();
    const newLevel = level + 1;
    const timeBonus = Math.min(1, maxTime * 0.2);
    const speedBonus = (timeLeft / maxTime) * 100;
    const points = Math.floor((100 + speedBonus) * (1 + combo * 0.1));
    
    setScore(prev => prev + points);
    setCombo(prev => prev + 1);
    setMaxCombo(prev => Math.max(prev, combo + 1));
    setLevel(newLevel);
    startLevel(newLevel);
  };

  const [isShaking, setIsShaking] = useState(false);

  const handleWrong = () => {
    playErrorSound();
    setCombo(0);
    setTimeLeft(prev => Math.max(0, prev - 1));
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), 500);
  };

  useEffect(() => {
    if (gameState === 'PLAYING') {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 0) {
            setGameState('GAMEOVER');
            return 0;
          }
          return prev - 0.05;
        });
      }, 50);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState]);

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#1A1A1A] font-sans overflow-hidden flex flex-col items-center justify-center p-4">
      {/* Background Decor */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.03] flex items-center justify-center">
         <div className="w-[150%] aspect-square border-[1px] border-[#1A1A1A] rounded-full rotate-45" />
      </div>

      <AnimatePresence mode="wait">
        {gameState === 'MENU' && (
          <motion.div 
            key="menu"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-md bg-white p-8 rounded-[40px] shadow-2xl border border-black/5 z-10 flex flex-col items-center"
          >
            <div className="mb-8 flex items-center gap-3">
              <div className="w-12 h-12 bg-black rounded-2xl flex items-center justify-center">
                <Brain className="text-white w-7 h-7" />
              </div>
              <h1 className="text-4xl font-bold tracking-tight">Odd One Out</h1>
            </div>

            <p className="text-center text-black/60 mb-10 text-lg">
              Find the anomaly. Move fast. Stay sharp.
            </p>

            <div className="grid grid-cols-3 gap-3 w-full mb-8">
              {(['color', 'pattern', 'mixed'] as GameMode[]).map(m => (
                <button
                  key={m}
                  onClick={() => setMode(m)}
                  className={`py-3 rounded-2xl text-sm font-medium transition-all ${
                    mode === m 
                      ? 'bg-black text-white shadow-lg' 
                      : 'bg-black/5 text-black hover:bg-black/10'
                  } capitalize`}
                >
                  {m}
                </button>
              ))}
            </div>

            <button
              onClick={startGame}
              className="w-full py-5 bg-black text-white rounded-3xl font-bold text-xl shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
            >
              <Play className="fill-current w-5 h-5 ml-1" />
              Begin Training
            </button>

            <div className="mt-8 flex gap-4">
              <button 
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="p-3 rounded-full bg-black/5 hover:bg-black/10 transition-colors"
              >
                {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </button>
              <button 
                onClick={() => setColorBlindMode(!colorBlindMode)}
                className={`p-3 rounded-full transition-colors ${colorBlindMode ? 'bg-black text-white' : 'bg-black/5 hover:bg-black/10'}`}
                title="Color-blind mode"
              >
                <Zap className="w-5 h-5" />
              </button>
            </div>
          </motion.div>
        )}

        {gameState === 'PLAYING' && (
          <motion.div 
            key="game"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-lg z-10 flex flex-col items-center"
          >
            {/* Header / Stats */}
            <div className="w-full flex justify-between items-end mb-8 px-2">
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-widest font-bold opacity-30">Current Score</span>
                <div className="text-4xl font-mono font-bold">{score.toLocaleString().padStart(6, '0')}</div>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-xs uppercase tracking-widest font-bold opacity-30">Combo</span>
                <motion.div 
                  key={combo}
                  initial={{ scale: 1.5, color: '#FF4444' }}
                  animate={{ scale: 1, color: '#1A1A1A' }}
                  className="flex items-baseline gap-1"
                >
                  <span className="text-2xl font-bold">{combo}</span>
                  <span className="text-xs font-bold opacity-50">x</span>
                </motion.div>
              </div>
            </div>

            {/* Timer Bar */}
            <div className="w-full h-1.5 bg-black/5 rounded-full mb-12 overflow-hidden">
              <motion.div 
                className="h-full bg-black"
                initial={false}
                animate={{ width: `${(timeLeft / maxTime) * 100}%` }}
                transition={{ duration: 0.1, ease: 'linear' }}
              />
            </div>

            {/* Grid Container */}
            <motion.div 
              animate={isShaking ? { x: [-10, 10, -10, 10, 0] } : {}}
              transition={{ duration: 0.4 }}
              className="relative aspect-square w-full bg-white/50 backdrop-blur-sm p-6 rounded-[48px] shadow-2xl border border-white"
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.sqrt(grid.length)}, 1fr)`,
                gap: '12px'
              }}
            >
              <AnimatePresence mode="popLayout">
                {grid.map((tile) => {
                  const Icon = tile.icon ? IconMap[tile.icon] : null;
                  return (
                    <motion.button
                      key={tile.id}
                      layoutId={tile.id}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={tile.type === 'odd' ? handleCorrect : handleWrong}
                      className="w-full aspect-square rounded-3xl flex items-center justify-center transition-shadow hover:shadow-md relative overflow-hidden"
                      style={{ 
                        backgroundColor: tile.color || '#E4E3E0',
                      }}
                    >
                      {Icon && <Icon className="w-1/2 h-1/2 text-black/80" />}
                      
                      {/* Subtle Pattern for Color Blind Mode */}
                      {colorBlindMode && tile.type === 'odd' && (
                        <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(0,0,0,0.1)_1px,transparent_1px)] bg-[size:10px_10px]" />
                      )}
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </motion.div>

            <div className="mt-8 flex items-center gap-6 opacity-40 font-bold uppercase tracking-widest text-[10px]">
              <div className="flex items-center gap-2"><Award className="w-3 h-3" /> Level {level}</div>
              <div className="flex items-center gap-2"><RotateCcw className="w-3 h-3 cursor-pointer hover:text-black transition-colors" onClick={() => setGameState('MENU')} /> Reset</div>
            </div>
          </motion.div>
        )}

        {gameState === 'GAMEOVER' && (
          <motion.div 
            key="gameover"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm bg-white p-10 rounded-[48px] shadow-2xl border border-black/5 z-10 flex flex-col items-center"
          >
            <div className="w-20 h-20 bg-black rounded-3xl flex items-center justify-center mb-6">
              <RotateCcw className="text-white w-10 h-10" />
            </div>
            
            <h2 className="text-3xl font-bold mb-2">Training Over</h2>
            <p className="text-black/40 mb-8 font-medium">Session complete.</p>

            <div className="w-full space-y-4 mb-10">
              <div className="flex justify-between items-center p-4 bg-black/5 rounded-2xl">
                <span className="text-sm font-bold opacity-50 uppercase tracking-wider">Final Score</span>
                <span className="text-2xl font-mono font-bold">{score}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-black/5 rounded-2xl">
                <span className="text-sm font-bold opacity-50 uppercase tracking-wider">Level Reached</span>
                <span className="text-2xl font-bold">{level}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-black/5 rounded-2xl">
                <span className="text-sm font-bold opacity-50 uppercase tracking-wider">Max Combo</span>
                <span className="text-2xl font-bold">{maxCombo}</span>
              </div>
            </div>

            <button
              onClick={startGame}
              className="w-full py-5 bg-black text-white rounded-3xl font-bold text-xl shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-transform"
            >
              Try Again
            </button>
            <button
              onClick={() => setGameState('MENU')}
              className="mt-4 text-sm font-bold opacity-40 hover:opacity-100 transition-opacity"
            >
              Main Menu
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
