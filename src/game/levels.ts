import { type LevelConfig, TileType as T } from './types'
// LCG Generator
class LCG {
  private seed: number;
  constructor(seed: number) {
    this.seed = seed;
  }
  nextFloat(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }
}

function generateProceduralGrid(
  width: number,
  height: number,
  seed: number,
  cageCount: number,
  butterflyCount: number,
  hasPickaxe: boolean
): T[][] {
  const lcg = new LCG(seed);
  const grid: T[][] = [];

  for (let y = 0; y < height; y++) {
    const row: T[] = [];
    for (let x = 0; x < width; x++) {
      if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
        row.push(T.STEEL);
      } else if (x <= 4 && y <= 4) {
        row.push(T.EMPTY);
      } else {
        const p = lcg.nextFloat();
        if (p < 0.015) {
          row.push(T.EMERALD);
        } else if (p < 0.025) {
          row.push(T.RUBY);
        } else if (p < 0.065) {
          row.push(T.DIAMOND);
        } else if (p < 0.20) {
          if (lcg.nextFloat() < 0.15) {
            row.push(T.BREAKABLE_ROCK);
          } else {
            row.push(T.ROCK);
          }
        } else if (p < 0.35) {
          row.push(T.WALL);
        } else {
          row.push(T.DIRT);
        }
      }
    }
    grid.push(row);
  }

  // 6. Saída posicionada em (width-3, height-3), área 3x3 limpa ao redor
  const exitX = width - 3;
  const exitY = height - 3;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      grid[exitY + dy][exitX + dx] = T.EMPTY;
    }
  }
  grid[exitY][exitX] = T.EXIT;

  // 7. Borboletas (Hidden Monsters para os fins deste clone simples se não houver Butterfly config)
  // Vou usar HIDDEN_MONSTER para borboleta (que não colide tão mal)
  for (let i = 0; i < butterflyCount; i++) {
    for(let tries = 0; tries < 50; tries++) {
      const bx = Math.floor(lcg.nextFloat() * (width - 10)) + 5;
      const by = Math.floor(lcg.nextFloat() * (height - 10)) + 5;
      if (grid[by][bx] === T.DIRT) {
        grid[by][bx] = T.HIDDEN_MONSTER;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
             if (grid[by + dy][bx + dx] !== T.STEEL && grid[by + dy][bx + dx] !== T.EXIT) {
                grid[by + dy][bx + dx] = T.EMPTY;
             }
          }
        }
        grid[by][bx] = T.HIDDEN_MONSTER;
        break;
      }
    }
  }

  // 8. Jaulas de monstro
  for (let i = 0; i < cageCount; i++) {
    for(let tries = 0; tries < 50; tries++) {
      const cx = Math.floor(lcg.nextFloat() * (width - 10)) + 5;
      const cy = Math.floor(lcg.nextFloat() * (height - 10)) + 5;
      if (cy > 5) {
        // Build 3x3 cage
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
             if (dy === 0 && dx === 0) grid[cy][cx] = T.MONSTER_CAGE;
             else grid[cy + dy][cx + dx] = T.WALL;
          }
        }
        break;
      }
    }
  }
  
  // Golden Pickaxe
  if (hasPickaxe) {
    let placed = false;
    for(let tries = 0; !placed && tries < 50; tries++) {
      const px = Math.floor(lcg.nextFloat() * (width - 6)) + 3;
      const py = Math.floor(lcg.nextFloat() * (height - 6)) + 3;
      if (grid[py][px] === T.DIRT) {
        grid[py][px] = T.GOLDEN_PICKAXE_ITEM;
        placed = true;
      }
    }
  }

  return grid;
}

export const levels: LevelConfig[] = [
  {
    id: 1,
    name: 'Crystal Entry',
    width: 30,
    height: 20,
    requiredDiamonds: 10,
    timeLimit: 200,
    grid: generateProceduralGrid(30, 20, 12345, 0, 0, false),
  },
  {
    id: 2,
    name: 'Rocky Passage',
    width: 36,
    height: 24,
    requiredDiamonds: 15,
    timeLimit: 240,
    grid: generateProceduralGrid(36, 24, 23456, 1, 1, false),
  },
  {
    id: 3,
    name: 'Diamond Mine',
    width: 42,
    height: 28,
    requiredDiamonds: 22,
    timeLimit: 280,
    grid: generateProceduralGrid(42, 28, 34567, 2, 2, true),
  },
  {
    id: 4,
    name: 'Lava Cavern',
    width: 48,
    height: 32,
    requiredDiamonds: 28,
    timeLimit: 320,
    grid: generateProceduralGrid(48, 32, 45678, 3, 3, false),
  },
  {
    id: 5,
    name: 'The Deep',
    width: 55,
    height: 36,
    requiredDiamonds: 35,
    timeLimit: 360,
    grid: generateProceduralGrid(55, 36, 56789, 4, 4, true),
  },
]

export function getLevelById(id: number): LevelConfig | undefined {
  return levels.find((l) => l.id === id)
}

export function cloneGrid(grid: T[][]): T[][] {
  return grid.map((row) => [...row])
}
