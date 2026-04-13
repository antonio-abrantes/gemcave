export const TileType = {
  EMPTY: 0,
  DIRT: 1,
  ROCK: 2,
  DIAMOND: 3,
  WALL: 4,
  STEEL: 5,
  EXIT: 6,
  EMERALD: 7,
  RUBY: 8,
  BREAKABLE_ROCK: 9,
  DYNAMITE_ITEM: 10,
  MONSTER_CAGE: 11,
  LIFE_ITEM: 12,
  GOLDEN_PICKAXE_ITEM: 13,
  HIDDEN_MONSTER: 14,
} as const

export type TileType = (typeof TileType)[keyof typeof TileType]

export type Direction = 0 | 1 | 2 | 3

export const Direction = {
  UP: 0 as Direction,
  RIGHT: 1 as Direction,
  DOWN: 2 as Direction,
  LEFT: 3 as Direction,
}

export type GameScreen =
  | 'menu'
  | 'characterSelect'
  | 'help'
  | 'settings'
  | 'playing'
  | 'levelSelect'
  | 'gameOver'
  | 'levelComplete'
  | 'scores'
  | 'inventory'
  | 'difficultySelect'

export const HiddenType = {
  BOMB: 0,
  LIFE: 1,
  GOLDEN_PICKAXE: 2,
  MONSTER: 3,
} as const

export type Difficulty = 'easy' | 'normal' | 'hard'

export interface Position {
  x: number
  y: number
}

export interface PlayerState {
  characterId: string
  position: Position
  lives: number
  score: number
  diamonds: number
  dynamite: number
  inventoryBombs: number
  hasGoldenPickaxe: boolean
  goldenPickaxeEquipped: boolean
  direction: Direction
  isMoving: boolean
  isMining: boolean
}

export interface MonsterState {
  position: Position
  direction: Direction
  speed: number
  type: 'normal' | 'hidden'
  active: boolean
}

export interface LevelConfig {
  id: number
  name: string
  width: number
  height: number
  requiredDiamonds: number
  timeLimit: number
  grid: TileType[][]
}

export interface GameState {
  screen: GameScreen
  currentLevel: number
  highestUnlockedLevel: number
  player: PlayerState
  monsters: MonsterState[]
  grid: TileType[][]
  diamondsCollected: number
  requiredDiamonds: number
  timeRemaining: number
  score: number
  totalScore: number
  totalTime: number
  isPaused: boolean
  isExitOpen: boolean
  levelSession: number
  difficulty: Difficulty
  pendingLevelId: number | null
}

// Tile colors for canvas rendering
export const TILE_COLORS: Record<number, string> = {
  [TileType.EMPTY]: '#1a1a2e',
  [TileType.DIRT]: '#8B6914',
  [TileType.ROCK]: '#808080',
  [TileType.DIAMOND]: '#00BFFF',
  [TileType.WALL]: '#4a4a5a',
  [TileType.STEEL]: '#A0A0B0',
  [TileType.EXIT]: '#00FF88',
  [TileType.EMERALD]: '#50C878',
  [TileType.RUBY]: '#E0115F',
  [TileType.BREAKABLE_ROCK]: '#A0A060',
  [TileType.DYNAMITE_ITEM]: '#FF4500',
  [TileType.MONSTER_CAGE]: '#800080',
  [TileType.LIFE_ITEM]: '#FF69B4',
  [TileType.GOLDEN_PICKAXE_ITEM]: '#FFD700',
  [TileType.HIDDEN_MONSTER]: '#8B6914', // Looks like dirt
}

export const TILE_SIZE = 32
export const MOVE_SPEED = 150 // ms per tile movement
