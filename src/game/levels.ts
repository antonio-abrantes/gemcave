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

  // ─── HAND-CRAFTED LEVELS 6–10 ────────────────────────────────────────

  // Level 6: The Vault  (44×30)
  {
    id: 6,
    name: 'The Vault',
    width: 44,
    height: 30,
    requiredDiamonds: 18,
    timeLimit: 350,
    grid: (() => {
      const E=T.EMPTY,D=T.DIRT,R=T.ROCK,DM=T.DIAMOND,W=T.WALL,S=T.STEEL,X=T.EXIT,
            EM=T.EMERALD,RU=T.RUBY,BR=T.BREAKABLE_ROCK,DY=T.DYNAMITE_ITEM,
            MC=T.MONSTER_CAGE,LI=T.LIFE_ITEM,GP=T.GOLDEN_PICKAXE_ITEM,HM=T.HIDDEN_MONSTER
      // keep all tile aliases available for future edits:
      ;[E,D,R,DM,W,S,X,EM,RU,BR,DY,MC,LI,GP,HM] as const
      return [
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,W,W,W,W,W,W,E,E,E,W,W,W,W,W,W,E,E,E,W,W,W,W,W,W,E,E,E,W,W,W,W,W,W,E,E,E,E,E,E,S],
        [S,E,E,E,W,DM,R,EM,E,W,E,E,E,W,DM,R,EM,E,W,E,E,E,W,DM,R,EM,E,W,E,E,E,W,DM,R,EM,E,W,E,E,E,E,E,E,S],
        [S,E,E,E,W,R,E,DM,E,W,E,E,E,W,R,E,DM,E,W,E,E,E,W,R,E,DM,E,W,E,E,E,W,R,E,DM,E,W,E,E,E,E,E,E,S],
        [S,E,E,E,W,W,DY,W,W,W,E,E,E,W,W,DY,W,W,W,E,E,E,W,W,DY,W,W,W,E,E,E,W,W,DY,W,W,W,E,E,E,E,E,E,S],
        [S,E,E,E,W,EM,R,RU,E,W,E,E,E,W,EM,R,RU,E,W,E,E,E,W,EM,R,RU,E,W,E,E,E,W,EM,R,RU,E,W,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,R,E,DM,E,R,E,E,E,E,E,R,E,DM,E,R,E,E,E,E,E,R,E,DM,E,R,E,E,E,E,E,R,E,DM,E,R,E,E,E,E,E,S],
        [S,E,E,R,E,EM,E,R,E,E,E,E,E,R,E,EM,E,R,E,E,E,E,E,R,E,EM,E,R,E,E,E,E,E,R,E,EM,E,R,E,E,E,E,E,S],
        [S,E,E,DM,EM,DM,E,R,E,E,E,E,E,DM,EM,DM,E,R,E,E,E,E,E,DM,EM,DM,E,R,E,E,E,E,E,DM,EM,DM,E,R,E,E,E,E,E,S],
        [S,E,E,R,E,DM,E,R,E,E,E,E,E,R,E,DM,E,R,E,E,E,E,E,R,E,DM,E,R,E,E,E,E,E,R,E,DM,E,R,E,E,E,E,E,S],
        [S,E,E,R,E,RU,E,R,E,E,E,E,E,R,E,RU,E,R,E,E,E,E,E,R,E,RU,E,R,E,E,E,E,E,R,E,RU,E,R,E,E,E,E,E,S],
        [S,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,S],
        [S,DM,D,D,D,R,D,D,D,DM,D,D,D,EM,D,DM,D,D,D,EM,D,R,D,D,D,D,EM,D,D,DM,D,D,D,D,D,R,D,D,D,DM,D,D,EM,S],
        [S,D,D,HM,D,D,D,D,D,D,D,D,D,HM,D,D,D,D,D,D,D,D,D,MC,D,D,D,D,D,D,D,D,D,HM,D,D,D,D,D,D,D,D,D,S],
        [S,D,DM,D,D,EM,D,D,D,D,D,EM,D,D,D,D,DM,D,D,DM,D,D,D,R,D,D,D,D,RU,EM,D,D,D,D,DM,D,D,R,D,D,D,EM,DM,S],
        [S,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,DM,E,EM,E,DM,R,E,DM,E,EM,EM,E,R,R,R,EM,R,W,E,E,E,E,W,DM,E,EM,E,DM,R,E,DM,E,EM,EM,E,R,R,R,EM,R,W,S],
        [S,W,EM,E,DM,E,RU,R,E,EM,E,DM,DM,E,R,R,R,DM,R,W,E,E,E,E,W,DM,E,EM,E,RU,R,E,DM,E,EM,EM,E,R,R,R,EM,R,W,S],
        [S,W,EM,E,DM,E,DM,R,E,EM,E,DM,EM,E,R,R,R,DM,R,W,E,E,E,E,W,EM,E,DM,E,DM,R,E,EM,E,DM,EM,E,R,R,R,DM,R,W,S],
        [S,W,DM,E,DM,E,RU,R,E,DM,E,DM,DM,E,R,R,R,DM,R,W,E,E,E,E,W,DM,E,DM,E,RU,R,E,DM,E,DM,EM,E,R,R,R,DM,R,W,S],
        [S,W,DM,E,EM,E,RU,R,E,DM,E,EM,DM,E,R,R,R,EM,R,W,E,E,E,E,W,EM,E,DM,E,RU,R,E,EM,E,DM,EM,E,R,R,R,DM,R,W,S],
        [S,W,DM,E,EM,E,DM,R,E,DM,E,EM,EM,E,R,R,R,EM,R,W,E,E,E,E,W,DM,E,EM,E,DM,R,E,DM,E,EM,EM,E,R,R,R,EM,R,W,S],
        [S,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,E,E,E,E,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,D,X,D,D,D,S],
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
      ] as T[][]
    })(),
  },

  // Level 7: Sealed Chambers  (46×33)
  {
    id: 7,
    name: 'Sealed Chambers',
    width: 46,
    height: 33,
    requiredDiamonds: 20,
    timeLimit: 400,
    grid: (() => {
      const E=T.EMPTY,D=T.DIRT,R=T.ROCK,DM=T.DIAMOND,W=T.WALL,S=T.STEEL,X=T.EXIT,
            EM=T.EMERALD,RU=T.RUBY,BR=T.BREAKABLE_ROCK,DY=T.DYNAMITE_ITEM,
            MC=T.MONSTER_CAGE,LI=T.LIFE_ITEM,GP=T.GOLDEN_PICKAXE_ITEM,HM=T.HIDDEN_MONSTER
      // keep all tile aliases available for future edits:
      ;[E,D,R,DM,W,S,X,EM,RU,BR,DY,MC,LI,GP,HM] as const
      return [
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,R,E,R,DM,R,E,R,E,R,EM,R,E,R,E,R,E,W,E,E,E,E,E,E,E,E,W,R,E,R,DM,R,E,R,E,R,EM,R,E,R,E,R,E,W,S],
        [S,W,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,R,E,W,E,E,E,E,E,E,E,E,W,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,R,E,W,S],
        [S,W,DY,E,E,E,E,E,E,E,E,E,E,E,E,E,E,DY,W,E,E,E,E,E,E,E,E,W,DY,E,E,E,E,E,E,E,E,E,E,E,E,E,E,DY,W,S],
        [S,W,R,E,R,EM,R,E,R,E,R,DM,R,E,R,E,R,E,W,E,E,E,E,E,E,E,E,W,R,E,R,EM,R,E,R,E,R,DM,R,E,R,E,R,E,W,S],
        [S,W,R,E,R,E,R,E,R,RU,R,E,R,E,R,E,R,E,W,E,E,E,E,E,E,E,E,W,R,E,R,E,R,E,R,RU,R,E,R,E,R,E,R,E,W,S],
        [S,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,E,E,E,E,E,E,E,E,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,R,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,R,E,E,E,E,E,E,E,E,R,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,R,S],
        [S,R,R,E,R,DM,R,E,R,E,R,EM,R,E,R,E,R,E,R,E,E,E,E,E,E,E,E,R,R,E,R,DM,R,E,R,E,R,EM,R,E,R,E,R,E,R,S],
        [S,R,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,R,E,R,E,E,E,E,E,E,E,E,R,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,R,E,R,S],
        [S,R,R,E,R,BR,R,E,R,E,R,E,BR,R,E,R,E,R,R,E,E,E,E,E,E,E,E,R,R,E,R,BR,R,E,R,E,R,E,BR,R,E,R,E,R,R,S],
        [S,R,R,E,DM,BR,R,E,R,E,R,E,BR,DM,E,R,E,R,R,E,E,E,E,E,E,E,E,R,R,E,DM,BR,R,E,R,E,R,E,BR,DM,E,R,E,R,R,S],
        [S,R,R,E,R,BR,R,E,R,E,R,E,BR,R,E,R,E,R,R,E,E,E,E,E,E,E,E,R,R,E,R,BR,R,E,R,E,R,E,BR,R,E,R,E,R,R,S],
        [S,R,R,E,R,DM,R,E,R,E,R,EM,R,E,R,E,R,E,R,E,E,E,E,E,E,E,E,R,R,E,R,DM,R,E,R,E,R,EM,R,E,R,E,R,E,R,S],
        [S,R,R,E,R,E,R,E,R,RU,R,E,R,E,R,E,R,E,R,E,E,E,E,E,E,E,E,R,R,E,R,E,R,E,R,RU,R,E,R,E,R,E,R,E,R,S],
        [S,MC,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,MC,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,R,E,R,DM,R,E,R,EM,R,E,R,E,R,E,W,E,E,E,E,E,E,E,E,E,E,E,E,W,R,E,R,DM,R,E,R,EM,R,E,R,E,R,E,W,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,R,E,R,EM,R,E,R,DM,R,E,R,E,R,E,W,E,E,E,E,E,E,E,E,E,E,E,E,W,R,E,R,EM,R,E,R,DM,R,E,R,E,R,E,W,S],
        [S,W,R,E,R,DM,R,E,R,RU,R,E,R,E,R,E,W,E,E,E,E,E,E,E,E,E,E,E,E,W,R,E,R,DM,R,E,R,RU,R,E,R,E,R,E,W,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,W,E,E,E,E,E,E,E,E,E,E,E,E,W,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,W,S],
        [S,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,E,E,E,E,E,E,E,E,E,E,E,E,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,X,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
      ] as T[][]
    })(),
  },

  // Level 8: Excavation Zones  (48×34)
  {
    id: 8,
    name: 'Excavation Zones',
    width: 48,
    height: 34,
    requiredDiamonds: 22,
    timeLimit: 420,
    grid: (() => {
      const E=T.EMPTY,D=T.DIRT,R=T.ROCK,DM=T.DIAMOND,W=T.WALL,S=T.STEEL,X=T.EXIT,
            EM=T.EMERALD,RU=T.RUBY,BR=T.BREAKABLE_ROCK,DY=T.DYNAMITE_ITEM,
            MC=T.MONSTER_CAGE,LI=T.LIFE_ITEM,GP=T.GOLDEN_PICKAXE_ITEM,HM=T.HIDDEN_MONSTER
      // keep all tile aliases available for future edits:
      ;[E,D,R,DM,W,S,X,EM,RU,BR,DY,MC,LI,GP,HM] as const
      return [
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,DM,E,EM,E,DM,R,E,EM,E,DM,E,EM,E,R,E,R,E,R,E,R,E,R,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,EM,E,DM,E,EM,R,E,DM,E,EM,E,DM,E,R,E,R,E,R,E,R,E,R,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,DM,E,RU,E,DM,R,E,RU,E,DM,E,RU,E,R,E,R,E,R,E,R,E,R,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,DM,E,EM,E,DM,R,E,EM,E,DM,E,EM,E,R,E,R,E,R,E,R,E,R,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,EM,E,DM,E,EM,R,E,DM,E,EM,E,DM,E,R,E,R,E,R,E,R,E,R,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,DM,E,RU,E,DM,R,E,RU,E,DM,E,RU,E,R,E,R,E,R,E,R,E,R,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,E,E,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,S],
        [S,W,DM,E,EM,E,DM,R,E,EM,E,DM,E,R,E,R,E,R,E,R,E,R,W,W,DM,E,EM,E,DM,R,E,EM,E,DM,E,R,E,R,E,R,E,R,E,R,W,E,E,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,S],
        [S,W,EM,E,DM,E,EM,R,E,DM,E,EM,E,R,E,R,E,R,E,R,E,R,W,W,EM,E,DM,E,EM,R,E,DM,E,EM,E,R,E,R,E,R,E,R,E,R,W,E,E,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,E,E,S],
        [S,W,DM,E,RU,E,DM,R,E,RU,E,DM,E,R,E,R,E,R,E,R,E,R,W,W,DM,E,RU,E,DM,R,E,RU,E,DM,E,R,E,R,E,R,E,R,E,R,W,E,E,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,E,E,S],
        [S,MC,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,X,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,MC,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
      ] as T[][]
    })(),
  },

  // Level 9: Boulder Field  (50×34)
  {
    id: 9,
    name: 'Boulder Field',
    width: 50,
    height: 34,
    requiredDiamonds: 25,
    timeLimit: 380,
    grid: (() => {
      const E=T.EMPTY,D=T.DIRT,R=T.ROCK,DM=T.DIAMOND,W=T.WALL,S=T.STEEL,X=T.EXIT,
            EM=T.EMERALD,RU=T.RUBY,BR=T.BREAKABLE_ROCK,DY=T.DYNAMITE_ITEM,
            MC=T.MONSTER_CAGE,LI=T.LIFE_ITEM,GP=T.GOLDEN_PICKAXE_ITEM,HM=T.HIDDEN_MONSTER
      // keep all tile aliases available for future edits:
      ;[E,D,R,DM,W,S,X,EM,RU,BR,DY,MC,LI,GP,HM] as const
      return [
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,DY,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,DY,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,S],
        [S,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,S],
        [S,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,S],
        [S,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,S],
        [S,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,S],
        [S,R,E,RU,E,R,E,R,E,RU,E,R,E,R,E,RU,E,R,E,R,E,RU,E,R,E,R,E,RU,E,R,E,R,E,RU,E,R,E,R,E,RU,E,R,E,R,E,RU,E,R,E,S],
        [S,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,S],
        [S,DM,E,R,E,EM,E,R,E,DM,E,R,E,EM,E,R,E,DM,E,R,E,EM,E,R,E,DM,E,R,E,EM,E,R,E,DM,E,R,E,EM,E,R,E,DM,E,R,E,EM,E,R,E,S],
        [S,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,E,R,S],
        [S,EM,E,R,E,RU,E,R,E,EM,E,R,E,RU,E,R,E,EM,E,R,E,RU,E,R,E,EM,E,R,E,RU,E,R,E,EM,E,R,E,RU,E,R,E,EM,E,R,E,RU,E,R,E,S],
        [S,W,W,E,E,W,W,E,E,W,W,E,E,W,W,E,E,W,W,E,E,W,W,E,E,W,W,E,E,W,W,E,E,W,W,E,E,W,W,E,E,W,W,E,E,W,W,E,E,S],
        [S,W,W,DY,W,W,W,W,W,DY,W,W,W,W,W,DY,W,W,W,W,W,DY,W,W,W,W,W,DY,W,W,W,W,W,DY,W,W,W,W,W,DY,W,W,W,W,W,DY,W,W,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,DY,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,DY,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,DY,E,E,E,S],
        [S,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,S],
        [S,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,R,E,EM,E,R,E,S],
        [S,R,E,EM,E,R,E,R,E,R,E,EM,E,R,E,R,E,R,E,EM,E,R,E,R,E,R,E,EM,E,R,E,R,E,R,E,EM,E,R,E,R,E,R,E,EM,E,R,E,R,E,S],
        [S,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,S],
        [S,MC,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,DY,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,MC,S],
        [S,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,R,E,DM,E,R,E,S],
        [S,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,S],
        [S,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,BR,E,E,E,S],
        [S,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,R,E,DM,E,R,E,R,E,S],
        [S,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,S],
        [S,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,R,DM,EM,E,R,E,S],
        [S,R,R,E,R,E,R,E,R,E,R,E,R,E,R,R,E,R,E,R,E,R,E,R,R,X,R,R,E,R,E,R,E,R,E,R,E,R,E,R,R,E,R,E,R,E,R,E,R,S],
        [S,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,R,E,R,E,R,R,E,R,S],
        [S,E,R,R,E,R,E,R,E,E,R,R,E,R,E,R,E,E,R,R,E,R,E,R,E,E,R,R,E,R,E,R,E,E,R,R,E,R,E,R,E,E,R,R,E,R,E,R,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
      ] as T[][]
    })(),
  },

  // Level 10: The Labyrinth  (52×36)
  {
    id: 10,
    name: 'The Labyrinth',
    width: 52,
    height: 36,
    requiredDiamonds: 30,
    timeLimit: 500,
    grid: (() => {
      const E=T.EMPTY,D=T.DIRT,R=T.ROCK,DM=T.DIAMOND,W=T.WALL,S=T.STEEL,X=T.EXIT,
            EM=T.EMERALD,RU=T.RUBY,BR=T.BREAKABLE_ROCK,DY=T.DYNAMITE_ITEM,
            MC=T.MONSTER_CAGE,LI=T.LIFE_ITEM,GP=T.GOLDEN_PICKAXE_ITEM,HM=T.HIDDEN_MONSTER
      // keep all tile aliases available for future edits:
      ;[E,D,R,DM,W,S,X,EM,RU,BR,DY,MC,LI,GP,HM] as const
      return [
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,DY,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,DY,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,W,R,DM,R,E,R,EM,R,E,R,W,W,R,DM,R,E,R,EM,R,E,R,W,W,R,DM,R,E,R,EM,R,E,R,W,E,E,E,E,E,E,E,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,W,R,EM,R,E,R,DM,R,E,R,W,W,R,EM,R,E,R,DM,R,E,R,W,W,R,EM,R,E,R,DM,R,E,R,W,E,E,E,E,E,E,E,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,W,DY,E,R,E,R,E,R,E,R,W,W,DY,E,R,E,R,E,R,E,R,W,W,DY,E,R,E,R,E,R,E,R,W,E,E,E,E,E,E,E,S],
        [S,W,R,E,R,E,R,DM,R,E,R,E,R,E,W,W,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,R,E,W,W,R,E,R,E,R,E,EM,R,E,R,E,R,E,R,E,R,W,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,R,DM,R,E,R,E,R,EM,R,E,R,E,W,W,R,E,R,EM,R,E,R,E,R,DM,R,E,R,E,R,E,W,W,R,E,R,E,DM,R,E,R,E,EM,R,E,R,E,R,E,W,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,BR,E,R,E,BR,E,R,E,BR,E,R,E,W,W,BR,E,R,E,BR,E,R,E,BR,E,R,E,BR,E,R,E,W,W,BR,E,R,E,BR,E,R,E,BR,E,R,E,BR,E,R,E,W,S],
        [S,W,R,E,R,E,R,EM,R,E,R,E,R,E,W,W,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,R,E,W,W,R,E,R,E,R,E,RU,R,E,R,E,R,E,R,E,R,W,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,W,DY,E,R,E,R,E,R,E,R,W,W,DY,E,R,E,R,E,R,E,R,W,W,DY,E,R,E,R,E,R,E,R,W,E,E,E,E,E,E,E,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,W,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,W,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,W,S],
        [S,W,R,DM,R,E,R,E,R,EM,R,E,R,E,W,W,R,E,R,DM,R,E,R,E,R,EM,R,E,R,E,R,E,W,W,R,E,R,E,EM,R,E,R,E,DM,R,E,R,E,R,E,W,S],
        [S,W,R,E,R,E,R,DM,R,E,R,E,R,E,W,W,R,E,R,E,R,E,R,EM,R,E,R,E,R,E,R,E,W,W,R,E,R,E,R,E,RU,R,E,R,E,R,E,R,E,R,W,S],
        [S,W,BR,E,R,E,BR,E,R,E,BR,E,R,E,W,W,BR,E,R,E,BR,E,R,E,BR,E,R,E,BR,E,R,E,W,W,BR,E,R,E,BR,E,R,E,BR,E,R,E,BR,E,R,E,W,S],
        [S,W,R,E,R,E,R,EM,R,E,R,E,R,E,W,W,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,R,E,W,W,R,E,R,E,R,E,RU,R,E,R,E,R,E,R,E,R,W,S],
        [S,W,R,E,R,E,R,RU,R,E,R,E,R,E,W,W,R,E,R,E,R,E,R,DM,R,E,R,E,R,E,R,E,W,W,R,E,R,E,R,E,EM,R,E,R,E,R,E,R,E,R,W,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,S],
        [S,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,DY,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,W,DY,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,MC,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,HM,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,MC,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,X,E,E,E,S],
        [S,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,E,S],
        [S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S,S],
      ] as T[][]
    })(),
  },
]

export function getLevelById(id: number): LevelConfig | undefined {
  return levels.find((l) => l.id === id)
}

export function cloneGrid(grid: T[][]): T[][] {
  return grid.map((row) => [...row])
}
