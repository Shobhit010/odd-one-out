
export type GameMode = 'color' | 'pattern' | 'mixed';

export interface TileData {
  id: string;
  type: 'base' | 'odd';
  color?: string;
  icon?: string;
  rotation?: number;
  scale?: number;
}

export interface GridConfig {
  size: number;
  mode: GameMode;
  difficulty: number; // 0 to 1
}

const ICONS = [
  'Circle', 'Square', 'Triangle', 'Hexagon', 'Octagon', 
  'Star', 'Heart', 'Diamond', 'Pentagon', 'Shield'
];

export function generateGrid(config: GridConfig): TileData[] {
  const { size, mode, difficulty } = config;
  const totalTiles = size * size;
  const oddIndex = Math.floor(Math.random() * totalTiles);
  
  const tiles: TileData[] = [];
  
  // Base properties
  const baseHue = Math.floor(Math.random() * 360);
  const baseSat = 60 + Math.random() * 20;
  const baseLight = 50 + Math.random() * 10;
  
  const baseIcon = ICONS[Math.floor(Math.random() * ICONS.length)];
  const baseRotation = 0;
  const baseScale = 1;

  // Odd properties shift
  // Difficulty goes from 0 (easy) to 1 (hard)
  // At 0: shift is large (e.g., 30% lightness)
  // At 1: shift is tiny (e.g., 2% lightness)
  const shiftAmount = Math.max(2, 30 * (1 - difficulty));
  const lightShift = (Math.random() > 0.5 ? 1 : -1) * shiftAmount;
  
  for (let i = 0; i < totalTiles; i++) {
    const isOdd = i === oddIndex;
    
    if (mode === 'color') {
      tiles.push({
        id: `tile-${i}`,
        type: isOdd ? 'odd' : 'base',
        color: `hsl(${baseHue}, ${baseSat}%, ${isOdd ? baseLight + lightShift : baseLight}%)`,
      });
    } else if (mode === 'pattern') {
      const oddIcon = ICONS.find(icon => icon !== baseIcon) || baseIcon;
      tiles.push({
        id: `tile-${i}`,
        type: isOdd ? 'odd' : 'base',
        icon: isOdd ? oddIcon : baseIcon,
        color: `hsl(${baseHue}, ${baseSat}%, ${baseLight}%)`,
      });
    } else {
      // Mixed mode
      const isColorOdd = Math.random() > 0.5;
      tiles.push({
        id: `tile-${i}`,
        type: isOdd ? 'odd' : 'base',
        color: (isOdd && isColorOdd) ? `hsl(${baseHue}, ${baseSat}%, ${baseLight + lightShift}%)` : `hsl(${baseHue}, ${baseSat}%, ${baseLight}%)`,
        icon: (isOdd && !isColorOdd) ? (ICONS.find(icon => icon !== baseIcon) || baseIcon) : baseIcon,
      });
    }
  }
  
  return tiles;
}

export function getDifficulty(level: number): number {
  // Level 1: 0 difficulty
  // Level 50+: 1 difficulty
  return Math.min(1, (level - 1) / 50);
}

export function getGridSize(level: number): number {
  if (level < 3) return 2;
  if (level < 8) return 3;
  if (level < 15) return 4;
  if (level < 25) return 5;
  return 6;
}
