import Phaser from 'phaser'
import { TileType, Direction, TILE_SIZE, type Position } from '../types'
import { useGameStore } from '../store'
import { SoundManager } from '../SoundManager'

export const virtualInput = {
  up: false,
  down: false,
  left: false,
  right: false,
  space: false,
  b: false,
  i: false,
  r: false,
  g: false,
  pause: false,
}

const TEXTURE_MAP: Record<number, string> = {
  [TileType.EMPTY]: 'tile_empty',
  [TileType.DIRT]: 'tile_dirt',
  [TileType.ROCK]: 'tile_rock',
  [TileType.DIAMOND]: 'tile_diamond',
  [TileType.WALL]: 'tile_wall',
  [TileType.STEEL]: 'tile_steel',
  [TileType.EXIT]: 'tile_exit',
  [TileType.EMERALD]: 'tile_emerald',
  [TileType.RUBY]: 'tile_ruby',
  [TileType.BREAKABLE_ROCK]: 'tile_breakable_rock',
  [TileType.DYNAMITE_ITEM]: 'tile_dynamite',
  [TileType.MONSTER_CAGE]: 'tile_monster_cage',
  [TileType.LIFE_ITEM]: 'tile_life',
  [TileType.GOLDEN_PICKAXE_ITEM]: 'tile_golden_pickaxe',
  [TileType.HIDDEN_MONSTER]: 'tile_hidden_monster',
}



const GEM_VALUES: Record<number, number> = {
  [TileType.DIAMOND]: 100,
  [TileType.EMERALD]: 150,
  [TileType.RUBY]: 250,
}

export class GameScene extends Phaser.Scene {
  private tileSprites: (Phaser.GameObjects.Image | null)[][] = []
  private playerSprite!: Phaser.GameObjects.Image
  private monsterSprites: Phaser.GameObjects.Image[] = []
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys
  private wasdKeys!: Record<string, Phaser.Input.Keyboard.Key>
  private bKey!: Phaser.Input.Keyboard.Key
  private spaceKey!: Phaser.Input.Keyboard.Key
  private iKey!: Phaser.Input.Keyboard.Key
  private rKey!: Phaser.Input.Keyboard.Key
  private gKey!: Phaser.Input.Keyboard.Key

  private playerPos: Position = { x: 1, y: 1 }
  private isMoving = false
  private facingDir: Direction = Direction.DOWN

  private lastMoveTime = 0
  private moveDelay = 140

  private timerEvent!: Phaser.Time.TimerEvent
  private monsterTimer!: Phaser.Time.TimerEvent

  private gridData: TileType[][] = []
  private gridWidth = 0
  private gridHeight = 0

  private camera!: Phaser.Cameras.Scene2D.Camera

  // Visual effects
  private gemParticles!: Phaser.GameObjects.Particles.ParticleEmitter
  private dirtParticles!: Phaser.GameObjects.Particles.ParticleEmitter

  // Falling rocks system
  private fallingRocks: Set<string> = new Set()
  private pendingFalls: Set<string> = new Set()

  constructor() {
    super({ key: 'GameScene' })
  }

  create() {
    const store = useGameStore.getState()
    this.gridData = store.grid.map((row) => [...row])
    this.gridWidth = this.gridData[0]?.length ?? 0
    this.gridHeight = this.gridData.length

    // Set world bounds
    const worldWidth = this.gridWidth * TILE_SIZE
    const worldHeight = this.gridHeight * TILE_SIZE
    this.physics?.world?.setBounds(0, 0, worldWidth, worldHeight)

    // Setup camera
    this.camera = this.cameras.main

    // Create tile sprites
    this.createTileMap()

    // Create player
    this.playerPos = { ...store.player.position }
    this.playerSprite = this.add.sprite(
      this.playerPos.x * TILE_SIZE + TILE_SIZE / 2,
      this.playerPos.y * TILE_SIZE + TILE_SIZE / 2,
      'miner'
    )
    this.playerSprite.setFrame(0)
    // Scale miner in case it is too big
    this.playerSprite.setDisplaySize(TILE_SIZE, TILE_SIZE)
    this.playerSprite.setDepth(10)

    // Camera follows player
    this.camera.startFollow(this.playerSprite, true, 0.1, 0.1)
    // Calculate zoom to prioritize covering the entire vertical height of the screen
    // Multiplied by 0.96 so it has a very thin, elegant margin at the top and bottom instead of hard touching
    const fitHeightZoom = this.camera.height / worldHeight
    
    // Clamp zoom so it doesn't get ridiculously huge for tiny maps, or too tiny for huge maps
    const zoom = Math.max(1, Math.min(fitHeightZoom * 0.96, 2.5))
    this.camera.setZoom(zoom)

    // Dynamic padding ensures that maps smaller than the screen render precisely centered
    const camW = this.camera.width / zoom
    const camH = this.camera.height / zoom
    const padX = Math.max(0, (camW - worldWidth) / 2)
    const padY = Math.max(0, (camH - worldHeight) / 2)
    
    this.camera.setBounds(-padX, -padY, worldWidth + padX * 2, worldHeight + padY * 2)

    // Create particle emitters
    this.gemParticles = this.add.particles(0, 0, 'gem_sparkle', {
      speed: { min: 50, max: 120 },
      lifespan: 400,
      scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 },
      emitting: false,
      quantity: 8,
    })
    this.gemParticles.setDepth(20)

    this.dirtParticles = this.add.particles(0, 0, 'dirt_particle', {
      speed: { min: 20, max: 60 },
      lifespan: 300,
      scale: { start: 1, end: 0 },
      alpha: { start: 0.8, end: 0 },
      emitting: false,
      quantity: 5,
    })
    this.dirtParticles.setDepth(20)

    // Setup input
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys()
      this.wasdKeys = {
        W: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        A: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        S: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        D: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      }
      this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE)
      this.bKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B)
      this.iKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.I)
      this.rKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R)
      this.gKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.G)

      // Escape for pause
      this.input.keyboard.on('keydown-ESC', () => {
        const s = useGameStore.getState()
        if (s.isPaused) {
          SoundManager.playResume()
          SoundManager.playGameMusic()
          useGameStore.getState().resumeGame()
        } else {
          SoundManager.playPause()
          SoundManager.stopMusic()
          useGameStore.getState().pauseGame()
        }
      })
    }

    // Timer for countdown
    this.timerEvent = this.time.addEvent({
      delay: 1000,
      callback: this.onTimerTick,
      callbackScope: this,
      loop: true,
    })

    // Monster movement timer
    this.monsterTimer = this.time.addEvent({
      delay: 500,
      callback: this.updateMonsters,
      callbackScope: this,
      loop: true,
    })

    // Create monster sprites
    this.createMonsterSprites()

    // Start game music
    SoundManager.init()
    SoundManager.playGameMusic()
  }

  private createTileMap() {
    this.tileSprites = []
    for (let y = 0; y < this.gridHeight; y++) {
      this.tileSprites[y] = []
      for (let x = 0; x < this.gridWidth; x++) {
        const tileType = this.gridData[y][x]
        const texture = TEXTURE_MAP[tileType] || 'tile_empty'
        const sprite = this.add.image(
          x * TILE_SIZE + TILE_SIZE / 2,
          y * TILE_SIZE + TILE_SIZE / 2,
          texture
        )
        sprite.setDepth(tileType === TileType.EMPTY ? 0 : 1)
        this.tileSprites[y][x] = sprite

        // Add gem sparkle animation
        if (
          tileType === TileType.DIAMOND ||
          tileType === TileType.EMERALD ||
          tileType === TileType.RUBY
        ) {
          this.tweens.add({
            targets: sprite,
            scaleX: { from: 1, to: 1.1 },
            scaleY: { from: 1, to: 1.1 },
            duration: 600 + Math.random() * 400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        }

        // Add glow to items
        if (
          tileType === TileType.DYNAMITE_ITEM ||
          tileType === TileType.LIFE_ITEM ||
          tileType === TileType.GOLDEN_PICKAXE_ITEM
        ) {
          this.tweens.add({
            targets: sprite,
            alpha: { from: 1, to: 0.7 },
            duration: 800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          })
        }
      }
    }
  }

  private createMonsterSprites() {
    const store = useGameStore.getState()
    this.monsterSprites.forEach((s) => s.destroy())
    this.monsterSprites = []

    store.monsters.forEach((m) => {
      const sprite = this.add.image(
        m.position.x * TILE_SIZE + TILE_SIZE / 2,
        m.position.y * TILE_SIZE + TILE_SIZE / 2,
        'monster'
      )
      sprite.setDepth(9)
      sprite.setVisible(m.active)
      this.monsterSprites.push(sprite)
    })
  }

  update(_time: number, _delta: number) {
    const store = useGameStore.getState()

    if (this.input?.keyboard) {
      this.input.keyboard.enabled = (store.screen === 'playing' || store.screen === 'inventory' || store.isPaused)
    }

    if (virtualInput.pause) {
      virtualInput.pause = false
      const s = useGameStore.getState()
      if (s.screen === 'playing') {
        if (s.isPaused) {
          SoundManager.playResume()
          SoundManager.playGameMusic()
          s.resumeGame()
        } else {
          SoundManager.playPause()
          SoundManager.stopMusic()
          s.pauseGame()
        }
      }
    }
    
    if (store.isPaused || store.screen !== 'playing') return

    if (this.playerSprite && this.playerSprite.texture.key !== store.player.characterId) {
      this.playerSprite.setTexture(store.player.characterId)
    }

    this.handleInput()
    this.updateVisuals()
  }

  private handleInput() {
    const now = this.time.now

    if (this.isMoving) return
    if (now - this.lastMoveTime < this.moveDelay) return

    let dir: Direction | null = null

    if (this.cursors?.up?.isDown || this.wasdKeys?.W?.isDown || virtualInput.up) {
      dir = Direction.UP
    } else if (this.cursors?.right?.isDown || this.wasdKeys?.D?.isDown || virtualInput.right) {
      dir = Direction.RIGHT
    } else if (this.cursors?.down?.isDown || this.wasdKeys?.S?.isDown || virtualInput.down) {
      dir = Direction.DOWN
    } else if (this.cursors?.left?.isDown || this.wasdKeys?.A?.isDown || virtualInput.left) {
      dir = Direction.LEFT
    }

    if (this.iKey?.isDown || virtualInput.i) {
      this.iKey?.reset()
      virtualInput.i = false
      const s = useGameStore.getState()
      if (s.screen === 'playing') {
        s.setScreen('inventory')
      } else if (s.screen === 'inventory') {
        s.setScreen('playing')
      }
      return
    }

    if (this.rKey?.isDown || virtualInput.r) {
      this.rKey?.reset()
      virtualInput.r = false
      useGameStore.getState().restockBombs()
      return
    }

    if (this.gKey?.isDown || virtualInput.g) {
      this.gKey?.reset()
      virtualInput.g = false
      useGameStore.getState().togglePickaxe()
      return
    }

    if (this.bKey?.isDown || virtualInput.b) {
      this.bKey?.reset()
      virtualInput.b = false
      this.handleDynamite()
      return
    }

    if (this.spaceKey?.isDown || virtualInput.space) {
      this.spaceKey?.reset()
      virtualInput.space = false
      this.handlePickaxe()
      return
    }

    if (dir !== null) {
      this.facingDir = dir
      
      if (dir === Direction.DOWN) {
        this.playerSprite.setFrame(0)
        this.playerSprite.setFlipX(false)
      } else if (dir === Direction.RIGHT) {
        this.playerSprite.setFrame(12)
        this.playerSprite.setFlipX(false)
      } else if (dir === Direction.UP) {
        this.playerSprite.setFrame(8)
        this.playerSprite.setFlipX(false)
      } else if (dir === Direction.LEFT) {
        this.playerSprite.setFrame(4)
        if (useGameStore.getState().player.characterId !== 'miner') {
          this.playerSprite.setFlipX(true)
        } else {
          this.playerSprite.setFlipX(false)
        }
      }

      this.tryMove(dir)
    }
  }

  private tryMove(direction: Direction) {
    const dx = direction === Direction.RIGHT ? 1 : direction === Direction.LEFT ? -1 : 0
    const dy = direction === Direction.DOWN ? 1 : direction === Direction.UP ? -1 : 0

    const newX = this.playerPos.x + dx
    const newY = this.playerPos.y + dy

    // Bounds check
    if (newX < 0 || newX >= this.gridWidth || newY < 0 || newY >= this.gridHeight) return

    const targetTile = this.gridData[newY][newX]

    // Check what's at the target
    switch (targetTile) {
      case TileType.WALL:
      case TileType.STEEL:
        // Can't move through walls
        return

      case TileType.ROCK:
      case TileType.BREAKABLE_ROCK:
        // Try to push rock (only horizontal and only if it's ROCK, or BREAKABLE_ROCK)
        if (dy !== 0) return
        if (!this.tryPushRock(newX, newY, dx)) return
        break

      case TileType.MONSTER_CAGE:
        return

      case TileType.EXIT: {
        const store = useGameStore.getState()
        if (!store.isExitOpen) return
        // Level complete!
        this.moveToPosition(newX, newY, direction, () => {
          useGameStore.getState().completeLevel()
        })
        return
      }

      case TileType.DIAMOND:
      case TileType.EMERALD:
      case TileType.RUBY:
        this.collectGem(newX, newY, targetTile)
        break

      case TileType.DYNAMITE_ITEM:
        SoundManager.playCollectDynamite()
        useGameStore.getState().collectDynamite()
        this.clearTile(newX, newY)
        break

      case TileType.LIFE_ITEM:
        SoundManager.playCollectLife()
        useGameStore.getState().collectLife()
        this.clearTile(newX, newY)
        break

      case TileType.GOLDEN_PICKAXE_ITEM:
        SoundManager.playCollectGoldenPickaxe()
        useGameStore.getState().collectGoldenPickaxe()
        this.clearTile(newX, newY)
        break

      case TileType.HIDDEN_MONSTER:
        // Activate hidden monster!
        this.activateHiddenMonster(newX, newY)
        return

      case TileType.DIRT:
        // Mining dirt
        this.mineDirt(newX, newY)
        break

      case TileType.EMPTY:
        break

      default:
        break
    }

    this.moveToPosition(newX, newY, direction)
  }

  private moveToPosition(
    newX: number,
    newY: number,
    direction: Direction,
    onComplete?: () => void
  ) {
    this.isMoving = true
    this.lastMoveTime = this.time.now

    const targetPixelX = newX * TILE_SIZE + TILE_SIZE / 2
    const targetPixelY = newY * TILE_SIZE + TILE_SIZE / 2

    SoundManager.playStep()

    this.tweens.add({
      targets: this.playerSprite,
      x: targetPixelX,
      y: targetPixelY,
      duration: this.moveDelay,
      ease: 'Linear',
      onComplete: () => {
        this.playerPos = { x: newX, y: newY }
        this.isMoving = false

        // Update store
        useGameStore.getState().movePlayer(direction)

        // Check for falling rocks after movement
        this.checkFallingRocks()

        if (onComplete) onComplete()
      },
    })
  }

  private collectGem(x: number, y: number, tileType: TileType) {
    const value = GEM_VALUES[tileType] || 100

    // Particle effect
    this.gemParticles.setPosition(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2)

    // Set color based on gem type
    if (tileType === TileType.EMERALD) {
      this.gemParticles.setParticleTint(0x50c878)
      SoundManager.playCollectEmerald()
    } else if (tileType === TileType.RUBY) {
      this.gemParticles.setParticleTint(0xe0115f)
      SoundManager.playCollectRuby()
    } else {
      this.gemParticles.setParticleTint(0x00bfff)
      SoundManager.playCollectDiamond()
    }
    this.gemParticles.explode(8)

    // Score popup
    const scoreText = this.add.text(
      x * TILE_SIZE + TILE_SIZE / 2,
      y * TILE_SIZE,
      `+${value}`,
      {
        fontSize: '14px',
        fontFamily: "'Press Start 2P', monospace",
        color: '#ffff00',
        stroke: '#000000',
        strokeThickness: 2,
      }
    )
    scoreText.setOrigin(0.5)
    scoreText.setDepth(30)

    this.tweens.add({
      targets: scoreText,
      y: scoreText.y - 30,
      alpha: 0,
      duration: 800,
      onComplete: () => scoreText.destroy(),
    })

    this.clearTile(x, y)
    useGameStore.getState().collectGem(value)

    // Check if exit should open
    const store = useGameStore.getState()
    if (store.isExitOpen) {
      SoundManager.playExitOpen()
      this.openExit()
    }
  }

  private openExit() {
    // Find exit tile and update its texture
    for (let y = 0; y < this.gridHeight; y++) {
      for (let x = 0; x < this.gridWidth; x++) {
        if (this.gridData[y][x] === TileType.EXIT) {
          const sprite = this.tileSprites[y]?.[x]
          if (sprite) {
            sprite.setTexture('tile_exit_open')
            // Pulsing animation
            this.tweens.add({
              targets: sprite,
              scaleX: { from: 1, to: 1.15 },
              scaleY: { from: 1, to: 1.15 },
              duration: 500,
              yoyo: true,
              repeat: -1,
              ease: 'Sine.easeInOut',
            })
          }
        }
      }
    }
  }

  private mineDirt(x: number, y: number) {
    // Dirt particle effect
    this.dirtParticles.setPosition(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2)
    this.dirtParticles.explode(5)

    SoundManager.playMineDirt()
    this.clearTile(x, y)
  }

  private clearTile(x: number, y: number) {
    this.gridData[y][x] = TileType.EMPTY
    const sprite = this.tileSprites[y]?.[x]
    if (sprite) {
      sprite.setTexture('tile_empty')
      sprite.setDepth(0)
      // Stop any tweens on this sprite
      this.tweens.killTweensOf(sprite)
      sprite.setScale(1)
      sprite.setAlpha(1)
    }
    // Update store grid
    useGameStore.getState().updateGrid(this.gridData.map((r) => [...r]))
  }

  private breakTile(x: number, y: number) {
    // Breaking animation
    const sprite = this.tileSprites[y]?.[x]
    const tileType = this.gridData[y]?.[x]
    const isBreakableRock = tileType === TileType.BREAKABLE_ROCK

    SoundManager.playBreakRock()

    if (sprite) {
      this.tweens.add({
        targets: sprite,
        scaleX: 0,
        scaleY: 0,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          // If breakable rock, 25% chance of item drop (80% dynamite, 15% life, 5% pickaxe)
          if (isBreakableRock && Math.random() < 0.25) {
             const r = Math.random();
             let itemTile: TileType = TileType.DYNAMITE_ITEM;
             let texture = 'tile_dynamite';
             if (r < 0.2) {
               itemTile = TileType.LIFE_ITEM;
               texture = 'tile_life';
             } else if (r < 0.05) {
               itemTile = TileType.GOLDEN_PICKAXE_ITEM;
               texture = 'tile_golden_pickaxe';
             }
             
             this.gridData[y][x] = itemTile
             sprite.setTexture(texture)
             sprite.setDepth(1)
             sprite.setScale(1)
             sprite.setAlpha(1)
             
             // Restore tweens for items
             this.tweens.add({
                targets: sprite,
                alpha: { from: 1, to: 0.7 },
                duration: 800,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
             })
             
             useGameStore.getState().updateGrid(this.gridData.map((r) => [...r]))
          } else {
             this.clearTile(x, y)
          }
        },
      })
    } else {
      this.clearTile(x, y)
    }

    // Particles
    this.dirtParticles.setPosition(x * TILE_SIZE + TILE_SIZE / 2, y * TILE_SIZE + TILE_SIZE / 2)
    this.dirtParticles.setParticleTint(0x9a9a60)
    this.dirtParticles.explode(8)
  }

  private tryPushRock(rockX: number, rockY: number, dx: number): boolean {
    const behindX = rockX + dx
    if (behindX < 0 || behindX >= this.gridWidth) return false

    const behindTile = this.gridData[rockY][behindX]
    if (behindTile !== TileType.EMPTY) return false

    SoundManager.playPushRock()

    // Push the rock
    const rockType = this.gridData[rockY][rockX]
    this.gridData[rockY][rockX] = TileType.EMPTY
    this.gridData[rockY][behindX] = rockType

    // Animate rock push
    const rockSprite = this.tileSprites[rockY]?.[rockX]
    const emptySprite = this.tileSprites[rockY]?.[behindX]

    if (rockSprite && emptySprite) {
      // Swap textures (use tween for smooth push)
      const targetX = behindX * TILE_SIZE + TILE_SIZE / 2
      this.tweens.add({
        targets: rockSprite,
        x: targetX,
        duration: this.moveDelay,
        ease: 'Linear',
        onComplete: () => {
          // Reset positions and update textures
          rockSprite.setPosition(
            rockX * TILE_SIZE + TILE_SIZE / 2,
            rockY * TILE_SIZE + TILE_SIZE / 2
          )
          rockSprite.setTexture('tile_empty')
          rockSprite.setDepth(0)

          emptySprite.setTexture(TEXTURE_MAP[rockType])
          emptySprite.setDepth(1)

          // Check if pushed rock should fall
          this.time.delayedCall(50, () => {
            this.checkRockFall(behindX, rockY)
          })
        },
      })
    }

    useGameStore.getState().updateGrid(this.gridData.map((r) => [...r]))
    return true
  }

  private isMovable(tile: TileType): boolean {
    return (
      tile === TileType.ROCK ||
      tile === TileType.BREAKABLE_ROCK ||
      tile === TileType.DIAMOND ||
      tile === TileType.EMERALD ||
      tile === TileType.RUBY ||
      tile === TileType.DYNAMITE_ITEM ||
      tile === TileType.LIFE_ITEM ||
      tile === TileType.GOLDEN_PICKAXE_ITEM
    )
  }

  private isLethal(tile: TileType): boolean {
    return tile === TileType.ROCK || tile === TileType.BREAKABLE_ROCK
  }

  private getDelays() {
    const difficulty = useGameStore.getState().difficulty
    if (difficulty === 'hard') return { initial: 0, cascade: 0 }
    if (difficulty === 'easy') return { initial: 30, cascade: 100 }
    return { initial: 10, cascade: 50 } // normal
  }

  private checkFallingRocks() {
    // Check all potentially falling elements
    for (let y = this.gridHeight - 2; y >= 0; y--) {
      for (let x = 0; x < this.gridWidth; x++) {
        const tile = this.gridData[y][x]
        if (this.isMovable(tile)) {
          this.checkRockFall(x, y)
        }
      }
    }
  }

  private checkRockFall(x: number, y: number) {
    const key = `${x},${y}`
    if (this.fallingRocks.has(key)) return

    const belowY = y + 1
    if (belowY >= this.gridHeight) return

    const belowTile = this.gridData[belowY][x]
    const pendingKey = `pending_${x},${y}`

    if (belowTile === TileType.EMPTY) {
      if (this.pendingFalls.has(pendingKey)) return

      this.pendingFalls.add(pendingKey)

      // Small delay before falling to allow player reaction
      this.time.delayedCall(this.getDelays().initial, () => {
        this.pendingFalls.delete(pendingKey)
        
        // Re-check if conditions are still met after delay
        // 1. Rock/Gem/Item is still there
        // 2. Space below is still empty
        const currentTile = this.gridData[y]?.[x]
        if (!this.isMovable(currentTile)) return
        if (this.gridData[belowY]?.[x] !== TileType.EMPTY) return

        this.fallingRocks.add(key)
        const rockType = currentTile

        // Start falling
        this.gridData[y][x] = TileType.EMPTY
        this.gridData[belowY][x] = rockType

        const sprite = this.tileSprites[y]?.[x]
        const belowSprite = this.tileSprites[belowY]?.[x]

        if (sprite && belowSprite) {
          const targetY = belowY * TILE_SIZE + TILE_SIZE / 2

          this.tweens.add({
            targets: sprite,
            y: targetY,
            duration: 150,
            ease: 'Quad.easeIn',
            onComplete: () => {
              sprite.setPosition(
                x * TILE_SIZE + TILE_SIZE / 2,
                y * TILE_SIZE + TILE_SIZE / 2
              )
              sprite.setTexture('tile_empty')
              sprite.setDepth(0)

              belowSprite.setTexture(TEXTURE_MAP[rockType])
              belowSprite.setDepth(1)

              SoundManager.playRockFall()
              this.fallingRocks.delete(key)

              // Check if player is crushed or collects falling item
              if (this.playerPos.x === x && this.playerPos.y === belowY) {
                if (this.isLethal(rockType)) {
                  this.playerCrushed()
                } else {
                  // It's a gem or item! Collect it instantly
                  this.collectGem(x, belowY, rockType as any)
                  this.fallingRocks.delete(key)
                  return // Stop gravity loop for this item
                }
              }

              // Check if rock should keep falling (no delay for subsequent falls)
              this.time.delayedCall(this.getDelays().cascade, () => {
                this.checkRockFall(x, belowY)
              })
            },
          })
        } else {
          this.fallingRocks.delete(key)
        }

        useGameStore.getState().updateGrid(this.gridData.map((r) => [...r]))
      })
    }
    // Rock/Gem slides off other rocks or gems
    else if (
      belowTile === TileType.ROCK ||
      belowTile === TileType.BREAKABLE_ROCK ||
      belowTile === TileType.DIAMOND ||
      belowTile === TileType.EMERALD ||
      belowTile === TileType.RUBY
    ) {
      if (this.pendingFalls.has(pendingKey)) return

      this.pendingFalls.add(pendingKey)

      this.time.delayedCall(this.getDelays().initial, () => {
        this.pendingFalls.delete(pendingKey)

        // Re-check conditions
        const currentTile = this.gridData[y]?.[x]
        if (!this.isMovable(currentTile)) return

        // Try to slide left or right
        const leftEmpty =
          x > 0 &&
          this.gridData[y][x - 1] === TileType.EMPTY &&
          this.gridData[belowY][x - 1] === TileType.EMPTY
        const rightEmpty =
          x < this.gridWidth - 1 &&
          this.gridData[y][x + 1] === TileType.EMPTY &&
          this.gridData[belowY][x + 1] === TileType.EMPTY

        if (leftEmpty) {
          this.slideRock(x, y, -1)
        } else if (rightEmpty) {
          this.slideRock(x, y, 1)
        }
      })
    }
  }

  private slideRock(x: number, y: number, dx: number) {
    const key = `${x},${y}`
    if (this.fallingRocks.has(key)) return

    this.fallingRocks.add(key)
    const rockType = this.gridData[y][x]
    const newX = x + dx

    this.gridData[y][x] = TileType.EMPTY
    this.gridData[y][newX] = rockType

    const sprite = this.tileSprites[y]?.[x]
    const newSprite = this.tileSprites[y]?.[newX]

    if (sprite && newSprite) {
      const targetX = newX * TILE_SIZE + TILE_SIZE / 2
          this.tweens.add({
            targets: sprite,
            x: targetX,
            duration: 120,
            ease: 'Linear',
            onComplete: () => {
              sprite.setPosition(
                x * TILE_SIZE + TILE_SIZE / 2,
                y * TILE_SIZE + TILE_SIZE / 2
              )
              sprite.setTexture('tile_empty')
              sprite.setDepth(0)

              newSprite.setTexture(TEXTURE_MAP[rockType])
              newSprite.setDepth(1)

              this.fallingRocks.delete(key)

              // Check if player is present at the new diagonal position
              if (this.playerPos.x === newX && this.playerPos.y === y) {
                 if (this.isLethal(rockType)) {
                   this.playerCrushed()
                 } else {
                   this.collectGem(newX, y, rockType as any)
                   return
                 }
              }

              // Now check if it falls after the slide
              this.time.delayedCall(this.getDelays().cascade, () => {
                this.checkRockFall(newX, y)
              })
            },
          })
    } else {
      this.fallingRocks.delete(key)
    }

    useGameStore.getState().updateGrid(this.gridData.map((r) => [...r]))
  }

  private playerCrushed() {
    // Flash red
    this.camera.flash(500, 255, 0, 0)
    this.camera.shake(200, 0.02)

    SoundManager.playPlayerDeath()

    // Death animation
    this.tweens.add({
      targets: this.playerSprite,
      scaleX: 0,
      scaleY: 0,
      angle: 360,
      duration: 500,
      onComplete: () => {
        useGameStore.getState().playerDied()
        const store = useGameStore.getState()
        if (store.screen === 'playing') {
          this.scene.restart()
        }
      },
    })
  }

  private handleDynamite() {
    const store = useGameStore.getState()
    if (store.player.dynamite <= 0) return

    store.useDynamite()

    SoundManager.playDynamitePlace()

    // Explode surrounding tiles
    const px = this.playerPos.x
    const py = this.playerPos.y

    this.camera.shake(300, 0.03)

    // Delay explosion sound slightly for drama
    this.time.delayedCall(80, () => { SoundManager.playExplosion() })

    const radius = store.player.goldenPickaxeEquipped ? 2 : 1

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const tx = px + dx
        const ty = py + dy
        if (tx < 0 || tx >= this.gridWidth || ty < 0 || ty >= this.gridHeight) continue
        if (dx === 0 && dy === 0) continue

        const tile = this.gridData[ty][tx]
        if (tile !== TileType.STEEL && tile !== TileType.EXIT) {
          // Explosion effect on each tile
          const sprite = this.tileSprites[ty]?.[tx]
          if (sprite || tile === TileType.EMPTY) {
            if (sprite) {
              this.tweens.add({
                targets: sprite,
                scaleX: 1.5,
                scaleY: 1.5,
                alpha: 0,
                duration: 300,
                delay: Math.abs(dx) * 50 + Math.abs(dy) * 50,
                onComplete: () => {
                  this.clearTile(tx, ty)
                  sprite.setScale(1)
                  sprite.setAlpha(1)
                },
              })
            } else {
              this.clearTile(tx, ty)
            }
          }
        }
      }
    }
  }

  private handlePickaxe() {
    this.lastMoveTime = this.time.now
    const store = useGameStore.getState()
    const dir = this.facingDir
    
    // Direction mapping: UP:0, RIGHT:1, DOWN:2, LEFT:3
    const dx = dir === Direction.RIGHT ? 1 : dir === Direction.LEFT ? -1 : 0
    const dy = dir === Direction.DOWN ? 1 : dir === Direction.UP ? -1 : 0

    const tx = this.playerPos.x + dx
    const ty = this.playerPos.y + dy

    if (tx < 0 || tx >= this.gridWidth || ty < 0 || ty >= this.gridHeight) return
    const tile = this.gridData[ty][tx]

    if (tile === TileType.BREAKABLE_ROCK || (store.player.hasGoldenPickaxe && (tile === TileType.ROCK || tile === TileType.STEEL)) || tile === TileType.DIRT) {
      if (tile === TileType.DIRT) {
        this.mineDirt(tx, ty)
      } else {
        SoundManager.playPickaxe()
        this.breakTile(tx, ty)
      }
      
      const targetPixelX = this.playerSprite.x + (dx * 10)
      const targetPixelY = this.playerSprite.y + (dy * 10)
      const currentPixelX = this.playerSprite.x
      const currentPixelY = this.playerSprite.y

      this.isMoving = true
      this.tweens.add({
        targets: this.playerSprite,
        x: targetPixelX,
        y: targetPixelY,
        yoyo: true,
        duration: 70,
        onComplete: () => {
          this.playerSprite.x = currentPixelX
          this.playerSprite.y = currentPixelY
          this.isMoving = false
        }
      })
    }
  }

  private activateHiddenMonster(x: number, y: number) {
    // Clear the tile
    this.clearTile(x, y)

    // Create a new monster at this position
    const store = useGameStore.getState()
    const monsters = [...store.monsters]
    const newMonster = {
      position: { x, y },
      direction: Direction.DOWN,
      speed: 500,
      type: 'normal' as const,
      active: true,
    }
    monsters.push(newMonster)
    store.setMonsters(monsters)

    // Create sprite
    const sprite = this.add.image(
      x * TILE_SIZE + TILE_SIZE / 2,
      y * TILE_SIZE + TILE_SIZE / 2,
      'monster'
    )
    sprite.setDepth(9)
    sprite.setScale(0)
    this.tweens.add({
      targets: sprite,
      scaleX: 1,
      scaleY: 1,
      duration: 300,
      ease: 'Back.easeOut',
    })
    this.monsterSprites.push(sprite)

    // Scare effect!
    this.camera.shake(200, 0.015)
    SoundManager.playMonsterSpawn()
  }

  private updateMonsters() {
    const store = useGameStore.getState()
    if (store.isPaused || store.screen !== 'playing') return

    const monsters = [...store.monsters]
    let playerHit = false

    for (let i = 0; i < monsters.length; i++) {
      const m = monsters[i]
      if (!m.active) {
        // Check if cage should release (when player is nearby)
        const dist = Math.abs(m.position.x - this.playerPos.x) + Math.abs(m.position.y - this.playerPos.y)
        if (dist <= 5) {
          m.active = true
          if (this.monsterSprites[i]) {
            this.monsterSprites[i].setVisible(true)
            // Cage break effect
            this.clearTile(m.position.x, m.position.y)
            SoundManager.playMonsterSpawn()
          }
        } else if (dist <= 8) {
          SoundManager.playMonsterNearby()
        }
        continue
      }

      // Simple AI: chase player
      const dx = this.playerPos.x - m.position.x
      const dy = this.playerPos.y - m.position.y

      // Determine preferred direction
      let moveDir: Direction
      if (Math.abs(dx) > Math.abs(dy)) {
        moveDir = dx > 0 ? Direction.RIGHT : Direction.LEFT
      } else {
        moveDir = dy > 0 ? Direction.DOWN : Direction.UP
      }

      const dirDx = moveDir === Direction.RIGHT ? 1 : moveDir === Direction.LEFT ? -1 : 0
      const dirDy = moveDir === Direction.DOWN ? 1 : moveDir === Direction.UP ? -1 : 0

      const newX = m.position.x + dirDx
      const newY = m.position.y + dirDy

      // Can monster move there?
      if (
        newX >= 0 &&
        newX < this.gridWidth &&
        newY >= 0 &&
        newY < this.gridHeight
      ) {
        const tile = this.gridData[newY][newX]
        if (tile === TileType.EMPTY) {
          m.position = { x: newX, y: newY }
          m.direction = moveDir

          if (this.monsterSprites[i]) {
            this.tweens.add({
              targets: this.monsterSprites[i],
              x: newX * TILE_SIZE + TILE_SIZE / 2,
              y: newY * TILE_SIZE + TILE_SIZE / 2,
              duration: 300,
              ease: 'Linear',
            })
          }
        } else {
          // Try perpendicular directions
          const perpDirs: Direction[] = [
            dirDx !== 0 ? Direction.UP : Direction.LEFT,
            dirDx !== 0 ? Direction.DOWN : Direction.RIGHT,
          ]
          for (const pd of perpDirs) {
            const pdx = pd === Direction.RIGHT ? 1 : pd === Direction.LEFT ? -1 : 0
            const pdy = pd === Direction.DOWN ? 1 : pd === Direction.UP ? -1 : 0
            const px = m.position.x + pdx
            const py = m.position.y + pdy
            if (
              px >= 0 && px < this.gridWidth &&
              py >= 0 && py < this.gridHeight &&
              this.gridData[py][px] === TileType.EMPTY
            ) {
              m.position = { x: px, y: py }
              m.direction = pd
              if (this.monsterSprites[i]) {
                this.tweens.add({
                  targets: this.monsterSprites[i],
                  x: px * TILE_SIZE + TILE_SIZE / 2,
                  y: py * TILE_SIZE + TILE_SIZE / 2,
                  duration: 300,
                  ease: 'Linear',
                })
              }
              break
            }
          }
        }
      }

      // Check collision with player
      if (m.position.x === this.playerPos.x && m.position.y === this.playerPos.y) {
        playerHit = true
      }
    }

    store.setMonsters(monsters)

    if (playerHit) {
      this.playerCrushed()
    }
  }

  private onTimerTick() {
    const store = useGameStore.getState()
    if (store.isPaused || store.screen !== 'playing') return
    store.tickTime()

    if (store.timeRemaining <= 10 && store.timeRemaining > 0) {
      SoundManager.playTimerWarning()
    }

    if (store.timeRemaining <= 0) {
      // Time up!
      this.camera.flash(1000, 255, 0, 0)
    }
  }

  private updateVisuals() {
    const store = useGameStore.getState()

    // Update exit appearance if it just opened
    if (store.isExitOpen) {
      for (let y = 0; y < this.gridHeight; y++) {
        for (let x = 0; x < this.gridWidth; x++) {
          if (this.gridData[y][x] === TileType.EXIT) {
            const sprite = this.tileSprites[y]?.[x]
            if (sprite && sprite.texture.key !== 'tile_exit_open') {
              sprite.setTexture('tile_exit_open')
              this.tweens.add({
                targets: sprite,
                scaleX: { from: 1, to: 1.15 },
                scaleY: { from: 1, to: 1.15 },
                duration: 500,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
              })
            }
          }
        }
      }
    }
  }

  shutdown() {
    if (this.timerEvent) this.timerEvent.destroy()
    if (this.monsterTimer) this.monsterTimer.destroy()
    SoundManager.stopMusic()
  }
}
