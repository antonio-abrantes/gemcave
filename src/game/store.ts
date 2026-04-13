import { create } from 'zustand'
import { type GameScreen, type GameState, type PlayerState, type MonsterState, TileType, Direction, type Position, type Difficulty } from './types'
import { getLevelById, cloneGrid } from './levels'

/**
 * Returns true only when the GAME_MODE env var is explicitly set to "GOD_MODE".
 * The variable may be absent entirely in production — this is safe in all cases.
 */
export const isGodMode = (): boolean =>
  (import.meta.env.GAME_MODE ?? '') === 'GOD_MODE'

interface GameStore extends GameState {
  // Navigation
  setScreen: (screen: GameScreen) => void

  // Game lifecycle
  startLevel: (levelId: number) => void
  restartLevel: () => void
  setDifficulty: (difficulty: Difficulty) => void
  setPendingLevel: (levelId: number | null) => void
  pauseGame: () => void
  resumeGame: () => void
  setCharacter: (id: string) => void

  // Player actions
  movePlayer: (direction: Direction) => void
  collectGem: (value: number) => void
  playerDied: () => void
  useDynamite: () => void

  // World updates
  updateGrid: (grid: TileType[][]) => void
  setExitOpen: (open: boolean) => void
  setTimeRemaining: (time: number) => void
  tickTime: () => void

  // Monster management
  setMonsters: (monsters: MonsterState[]) => void

  // Level completion
  completeLevel: () => void

  // Score
  addScore: (points: number) => void

  // Inventory items
  collectDynamite: () => void
  restockBombs: () => void
  togglePickaxe: () => void
  collectGoldenPickaxe: () => void
  collectLife: () => void
  resetGame: () => void
}

const initialPlayer: PlayerState = {
  characterId: 'miner',
  position: { x: 1, y: 1 },
  lives: 3,
  score: 0,
  diamonds: 0,
  dynamite: 2,
  inventoryBombs: 0,
  hasGoldenPickaxe: false,
  goldenPickaxeEquipped: false,
  direction: Direction.DOWN,
  isMoving: false,
  isMining: false,
}

const initialState: GameState = {
  screen: 'menu',
  currentLevel: 1,
  highestUnlockedLevel: parseInt(localStorage.getItem('gemcave_unlocked') || '1'),
  player: { ...initialPlayer },
  monsters: [],
  grid: [],
  diamondsCollected: 0,
  requiredDiamonds: 0,
  timeRemaining: 0,
  score: 0,
  totalScore: 0,
  totalTime: 0,
  isPaused: false,
  isExitOpen: false,
  levelSession: 0,
  difficulty: 'normal',
  pendingLevelId: null,
}

export const useGameStore = create<GameStore>((set, get) => ({
  ...initialState,

  setScreen: (screen) => set({ screen }),

  startLevel: (levelId) => {
    const level = getLevelById(levelId)
    if (!level) return

    // Find player start position (first EMPTY tile)
    let startPos: Position = { x: 1, y: 1 }
    for (let y = 0; y < level.grid.length; y++) {
      for (let x = 0; x < level.grid[y].length; x++) {
        if (level.grid[y][x] === TileType.EMPTY) {
          startPos = { x, y }
          break
        }
      }
      if (startPos.x !== 1 || startPos.y !== 1) break
    }

    // Find monsters from cage tiles
    const monsters: MonsterState[] = []
    for (let y = 0; y < level.grid.length; y++) {
      for (let x = 0; x < level.grid[y].length; x++) {
        if (level.grid[y][x] === TileType.MONSTER_CAGE) {
          monsters.push({
            position: { x, y },
            direction: Direction.RIGHT,
            speed: 500,
            type: 'normal',
            active: false,
          })
        }
        if (level.grid[y][x] === TileType.HIDDEN_MONSTER) {
          monsters.push({
            position: { x, y },
            direction: Direction.DOWN,
            speed: 600,
            type: 'hidden',
            active: false,
          })
        }
      }
    }

    const prevState = get()

    // Scale required gems by difficulty:
    //   easy   → 70% of base  (~30% fewer needed — more gems available above threshold)
    //   normal → 85% of base  (~15% fewer needed)
    //   hard   → 100% of base (unchanged)
    const difficultyFactor: Record<string, number> = { easy: 0.70, normal: 0.85, hard: 1.0 }
    const factor = difficultyFactor[prevState.difficulty] ?? 1.0
    const scaledRequired = Math.max(1, Math.floor(level.requiredDiamonds * factor))

    set({
      screen: 'playing',
      currentLevel: levelId,
      levelSession: prevState.levelSession + 1,
      player: {
        ...initialPlayer,
        characterId: prevState.player.characterId, // Preserve custom character
        position: startPos,
        lives: prevState.screen === 'playing' ? prevState.player.lives : 3,
      },
      monsters,
      grid: cloneGrid(level.grid),
      diamondsCollected: 0,
      requiredDiamonds: scaledRequired,
      timeRemaining: level.timeLimit,
      score: 0,
      isPaused: false,
      isExitOpen: false,
    })
  },

  setDifficulty: (difficulty) => set({ difficulty }),
  
  setPendingLevel: (pendingLevelId) => set({ pendingLevelId }),

  restartLevel: () => {
    const { currentLevel } = get()
    get().startLevel(currentLevel)
  },

  pauseGame: () => set({ isPaused: true }),
  resumeGame: () => set({ isPaused: false }),
  setCharacter: (id) => set((state) => ({ player: { ...state.player, characterId: id } })),

  movePlayer: (direction) =>
    set((state) => ({
      player: {
        ...state.player,
        direction,
        isMoving: true,
      },
    })),

  collectGem: (value) =>
    set((state) => {
      const newDiamonds = state.diamondsCollected + 1
      const newScore = state.score + value
      const shouldOpenExit = newDiamonds >= state.requiredDiamonds

      return {
        diamondsCollected: newDiamonds,
        score: newScore,
        player: {
          ...state.player,
          diamonds: newDiamonds,
          score: newScore,
        },
        isExitOpen: shouldOpenExit ? true : state.isExitOpen,
      }
    }),

  playerDied: () =>
    set((state) => {
      const newLives = state.player.lives - 1
      if (newLives <= 0) {
        return {
          screen: 'gameOver',
          player: { ...state.player, lives: 0 },
          totalScore: state.totalScore + state.score,
        }
      }
      // Restart the level with fewer lives
      const level = getLevelById(state.currentLevel)
      if (!level) return state

      let startPos: Position = { x: 1, y: 1 }
      for (let y = 0; y < level.grid.length; y++) {
        for (let x = 0; x < level.grid[y].length; x++) {
          if (level.grid[y][x] === TileType.EMPTY) {
            startPos = { x, y }
            break
          }
        }
        if (startPos.x !== 1 || startPos.y !== 1) break
      }

      return {
        player: {
          ...initialPlayer,
          characterId: state.player.characterId, // Preserve custom character
          position: startPos,
          lives: newLives,
        },
        grid: cloneGrid(level.grid),
        diamondsCollected: 0,
        isExitOpen: false,
        monsters: [],
        levelSession: state.levelSession + 1,
      }
    }),

  useDynamite: () =>
    set((state) => {
      if (state.player.dynamite <= 0) return state
      return {
        player: { ...state.player, dynamite: state.player.dynamite - 1 },
      }
    }),

  updateGrid: (grid) => set({ grid }),

  setExitOpen: (open) => set({ isExitOpen: open }),

  setTimeRemaining: (time) => set({ timeRemaining: time }),

  tickTime: () =>
    set((state) => {
      const newTime = state.timeRemaining - 1
      if (newTime <= 0) {
        return {
          timeRemaining: 0,
          screen: 'gameOver',
          totalScore: state.totalScore + state.score,
          totalTime: state.totalTime + 1,
        }
      }
      return { timeRemaining: newTime, totalTime: state.totalTime + 1 }
    }),

  setMonsters: (monsters) => set({ monsters }),

  completeLevel: () =>
    set((state) => {
      const nextLevel = state.currentLevel + 1
      const newHighest = Math.max(state.highestUnlockedLevel, nextLevel)
      localStorage.setItem('gemcave_unlocked', String(newHighest))
      
      return {
        screen: 'levelComplete',
        totalScore: state.totalScore + state.score + state.timeRemaining * 10,
        highestUnlockedLevel: newHighest,
      }
    }),

  addScore: (points) =>
    set((state) => ({
      score: state.score + points,
    })),

  collectDynamite: () =>
    set((state) => {
      const p = state.player
      if (p.dynamite < 4) {
        return { player: { ...p, dynamite: p.dynamite + 1 } }
      } else {
        return { player: { ...p, inventoryBombs: p.inventoryBombs + 1 } }
      }
    }),

  restockBombs: () =>
    set((state) => {
      const p = state.player
      let added = 0
      let d = p.dynamite
      let inv = p.inventoryBombs
      while (d < 4 && inv > 0) {
        d++
        inv--
        added++
      }
      if (added === 0) return state
      return { player: { ...p, dynamite: d, inventoryBombs: inv } }
    }),

  togglePickaxe: () =>
    set((state) => {
      if (!state.player.hasGoldenPickaxe) return state
      return { player: { ...state.player, goldenPickaxeEquipped: !state.player.goldenPickaxeEquipped } }
    }),

  collectGoldenPickaxe: () =>
    set((state) => ({
      player: { ...state.player, hasGoldenPickaxe: true, goldenPickaxeEquipped: true },
    })),

  collectLife: () =>
    set((state) => ({
      player: { ...state.player, lives: state.player.lives + 1 },
    })),

  resetGame: () => set({
    ...initialState,
    highestUnlockedLevel: get().highestUnlockedLevel // Keep level progression
  }),
}))
