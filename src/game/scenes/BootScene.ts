import Phaser from 'phaser'
import { TILE_SIZE, TileType, TILE_COLORS } from '../types.js'

import minerUrl from '../../assets/miner.png'
import minerWomanDarkUrl from '../../assets/miner_woman_dark.png'
import minerWomanBlondeUrl from '../../assets/miner_woman_blonde.png'
import minerBaldChubbyUrl from '../../assets/miner_bald_chubby.png'
import minerBlondeStrongUrl from '../../assets/miner_blonde_strong.png'
import minerRedheadSkinnyUrl from '../../assets/miner_redhead_skinny.png'

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' })
  }

  preload() {
    this.load.image('miner_raw', minerUrl)
    this.load.image('miner_woman_dark_raw', minerWomanDarkUrl)
    this.load.image('miner_woman_blonde_raw', minerWomanBlondeUrl)
    this.load.image('miner_bald_chubby_raw', minerBaldChubbyUrl)
    this.load.image('miner_blonde_strong_raw', minerBlondeStrongUrl)
    this.load.image('miner_redhead_skinny_raw', minerRedheadSkinnyUrl)
  }

  create() {
    const chars = ['miner', 'miner_woman_dark', 'miner_woman_blonde', 'miner_bald_chubby', 'miner_blonde_strong', 'miner_redhead_skinny']
    for (const key of chars) {
      this.processCharacterSprite(key)
    }

    // Generate tile textures procedurally
    this.generateTileTextures()

    // Generate player sprite
    this.generatePlayerSprite()

    // Generate monster sprite
    this.generateMonsterSprite()

    // Generate particle textures
    this.generateParticleTexture()

    this.scene.start('GameScene')
  }

  private processCharacterSprite(key: string) {
    const srcRaw = this.textures.get(key + '_raw').getSourceImage() as HTMLImageElement
    const canvas = document.createElement('canvas')
    canvas.width = srcRaw.width
    canvas.height = srcRaw.height
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.drawImage(srcRaw, 0, 0)
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const data = imgData.data
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i+1], b = data[i+2]
        
        // Aggressive grey/white removal (Anti-aliased white fringe)
        const isGrey = r > 90 && g > 90 && b > 90 && Math.abs(r - g) < 25 && Math.abs(r - b) < 25;
        
        // Aggressive magenta removal (Anti-aliased purple fringe)
        const isMagenta = r > 90 && g < 150 && b > 90 && r > g + 40 && b > g + 40;

        if (isGrey || isMagenta) {
          data[i + 3] = 0 // transparent
        }
      }
      ctx.putImageData(imgData, 0, 0)
    }
    this.textures.addSpriteSheet(key, canvas as unknown as HTMLImageElement, { frameWidth: 160, frameHeight: 160 })
  }

  private generateTileTextures() {
    const size = TILE_SIZE

    // Generate each tile type texture
    const tiles: [string, number][] = [
      ['tile_empty', TileType.EMPTY],
      ['tile_dirt', TileType.DIRT],
      ['tile_rock', TileType.ROCK],
      ['tile_diamond', TileType.DIAMOND],
      ['tile_wall', TileType.WALL],
      ['tile_steel', TileType.STEEL],
      ['tile_exit', TileType.EXIT],
      ['tile_emerald', TileType.EMERALD],
      ['tile_ruby', TileType.RUBY],
      ['tile_breakable_rock', TileType.BREAKABLE_ROCK],
      ['tile_dynamite', TileType.DYNAMITE_ITEM],
      ['tile_monster_cage', TileType.MONSTER_CAGE],
      ['tile_life', TileType.LIFE_ITEM],
      ['tile_golden_pickaxe', TileType.GOLDEN_PICKAXE_ITEM],
      ['tile_hidden_monster', TileType.HIDDEN_MONSTER],
    ]

    for (const [key, tileType] of tiles) {
      const g = this.add.graphics()
      this.drawTile(g, tileType, size)
      g.generateTexture(key, size, size)
      g.destroy()
    }

    // Exit open texture
    const gExit = this.add.graphics()
    gExit.fillStyle(0x00ff88, 1)
    gExit.fillRect(0, 0, size, size)
    // Animated glow effect - draw stairs pattern
    gExit.fillStyle(0x00ffaa, 1)
    gExit.fillRect(4, 4, size - 8, size - 8)
    gExit.fillStyle(0x66ffcc, 1)
    gExit.fillRect(8, 8, size - 16, size - 16)
    // Arrow indicator
    gExit.fillStyle(0xffffff, 1)
    gExit.fillTriangle(size / 2, 6, size / 2 - 6, size - 8, size / 2 + 6, size - 8)
    gExit.generateTexture('tile_exit_open', size, size)
    gExit.destroy()
  }

  private drawTile(g: Phaser.GameObjects.Graphics, tileType: number, size: number) {
    const color = parseInt(TILE_COLORS[tileType].replace('#', ''), 16)

    switch (tileType) {
      case TileType.EMPTY:
        g.fillStyle(0x1a1a2e, 1)
        g.fillRect(0, 0, size, size)
        // Add small dot pattern
        g.fillStyle(0x222244, 1)
        for (let i = 4; i < size; i += 8) {
          for (let j = 4; j < size; j += 8) {
            g.fillRect(i, j, 1, 1)
          }
        }
        break

      case TileType.DIRT:
        g.fillStyle(color, 1)
        g.fillRect(0, 0, size, size)
        // Texture noise pattern
        g.fillStyle(0x7a5a0a, 1)
        for (let i = 0; i < 12; i++) {
          const px = Math.floor(Math.random() * (size - 2)) + 1
          const py = Math.floor(Math.random() * (size - 2)) + 1
          g.fillRect(px, py, 2, 2)
        }
        g.fillStyle(0x9b790e, 1)
        for (let i = 0; i < 8; i++) {
          const px = Math.floor(Math.random() * (size - 1))
          const py = Math.floor(Math.random() * (size - 1))
          g.fillRect(px, py, 1, 1)
        }
        // Subtle border
        g.lineStyle(1, 0x6a5510, 0.5)
        g.strokeRect(0, 0, size, size)
        break

      case TileType.ROCK:
        g.fillStyle(0x666666, 1)
        g.fillRect(0, 0, size, size)
        // 3D rock look
        g.fillStyle(0x888888, 1)
        g.fillRect(2, 2, size - 4, size - 4)
        g.fillStyle(0x999999, 1)
        g.fillRect(4, 4, size - 10, size - 10)
        // Highlight
        g.fillStyle(0xaaaaaa, 0.5)
        g.fillRect(3, 3, size - 8, 2)
        g.fillRect(3, 3, 2, size - 8)
        // Shadow
        g.fillStyle(0x555555, 0.5)
        g.fillRect(size - 5, 5, 2, size - 8)
        g.fillRect(5, size - 5, size - 8, 2)
        break

      case TileType.DIAMOND:
        g.fillStyle(0x1a1a2e, 1)
        g.fillRect(0, 0, size, size)
        // Diamond shape
        g.fillStyle(0x00bfff, 1)
        g.fillTriangle(size / 2, 4, size - 4, size / 2, size / 2, size - 4)
        g.fillTriangle(size / 2, 4, 4, size / 2, size / 2, size - 4)
        // Inner shine
        g.fillStyle(0x88ddff, 0.8)
        g.fillTriangle(size / 2, 8, size / 2 + 6, size / 2, size / 2, size / 2 + 4)
        // Sparkle
        g.fillStyle(0xffffff, 1)
        g.fillRect(size / 2 - 1, 6, 2, 2)
        g.fillRect(size / 2 + 4, size / 2 - 4, 2, 2)
        break

      case TileType.WALL:
        g.fillStyle(0x3a3a4a, 1)
        g.fillRect(0, 0, size, size)
        // Brick pattern
        g.lineStyle(1, 0x4a4a5a, 1)
        for (let row = 0; row < 4; row++) {
          const y = row * 8
          g.strokeRect(0, y, size, 8)
          const offset = row % 2 === 0 ? 0 : size / 2
          g.moveTo(offset + size / 2, y)
          g.lineTo(offset + size / 2, y + 8)
          g.strokePath()
        }
        // Highlight edges
        g.fillStyle(0x5a5a6a, 0.3)
        g.fillRect(0, 0, size, 1)
        g.fillRect(0, 0, 1, size)
        break

      case TileType.STEEL:
        g.fillStyle(0x8888a0, 1)
        g.fillRect(0, 0, size, size)
        // Steel bolts
        g.fillStyle(0xaaaacc, 1)
        g.fillCircle(6, 6, 2)
        g.fillCircle(size - 6, 6, 2)
        g.fillCircle(6, size - 6, 2)
        g.fillCircle(size - 6, size - 6, 2)
        // Highlight
        g.fillStyle(0xbbbbdd, 0.4)
        g.fillRect(1, 1, size - 2, 2)
        g.fillRect(1, 1, 2, size - 2)
        // Shadow
        g.fillStyle(0x666688, 0.4)
        g.fillRect(size - 3, 3, 2, size - 4)
        g.fillRect(3, size - 3, size - 4, 2)
        break

      case TileType.EXIT:
        g.fillStyle(0x1a1a2e, 1)
        g.fillRect(0, 0, size, size)
        // Door frame (closed)
        g.fillStyle(0x444466, 1)
        g.fillRect(4, 2, size - 8, size - 4)
        g.fillStyle(0x555577, 1)
        g.fillRect(6, 4, size - 12, size - 8)
        // Lock
        g.fillStyle(0xff4444, 1)
        g.fillCircle(size / 2, size / 2, 4)
        g.fillStyle(0xcc2222, 1)
        g.fillRect(size / 2 - 1, size / 2, 2, 6)
        break

      case TileType.EMERALD:
        g.fillStyle(0x1a1a2e, 1)
        g.fillRect(0, 0, size, size)
        // Emerald hexagonal shape
        g.fillStyle(0x50c878, 1)
        g.fillRect(8, 4, size - 16, size - 8)
        g.fillTriangle(8, 4, 4, size / 2, 8, size - 4)
        g.fillTriangle(size - 8, 4, size - 4, size / 2, size - 8, size - 4)
        // Shine
        g.fillStyle(0x80e8a8, 0.7)
        g.fillRect(10, 6, 4, 8)
        g.fillStyle(0xffffff, 0.8)
        g.fillRect(11, 7, 2, 2)
        break

      case TileType.RUBY:
        g.fillStyle(0x1a1a2e, 1)
        g.fillRect(0, 0, size, size)
        // Ruby shape
        g.fillStyle(0xe0115f, 1)
        g.fillTriangle(size / 2, 4, 4, size / 2 + 2, size - 4, size / 2 + 2)
        g.fillRect(4, size / 2 + 2, size - 8, size / 2 - 6)
        // Shine
        g.fillStyle(0xff4488, 0.7)
        g.fillTriangle(size / 2 - 2, 8, size / 2 - 6, size / 2, size / 2 + 2, size / 2)
        g.fillStyle(0xffffff, 0.8)
        g.fillRect(size / 2 - 1, 8, 2, 2)
        break

      case TileType.BREAKABLE_ROCK:
        g.fillStyle(0x8a8a50, 1)
        g.fillRect(0, 0, size, size)
        // Cracked look
        g.fillStyle(0x9a9a60, 1)
        g.fillRect(2, 2, size - 4, size - 4)
        // Cracks - Thicker and darker to be highly visible
        g.lineStyle(2, 0x3a2a10, 1)
        g.moveTo(size / 2, 0)
        g.lineTo(size / 2 + 4, size / 3)
        g.lineTo(size / 2 - 3, size / 2)
        g.lineTo(size / 2 + 2, size * 0.8)
        g.lineTo(size / 2 - 2, size)
        g.strokePath()
        
        g.moveTo(4, size / 2)
        g.lineTo(size / 2, size / 2 + 3)
        g.strokePath()
        g.moveTo(size - 4, size / 3)
        g.lineTo(size / 2 + 3, size / 2)
        g.strokePath()
        break

      case TileType.DYNAMITE_ITEM:
        g.fillStyle(0x1a1a2e, 1)
        g.fillRect(0, 0, size, size)
        // Dynamite stick
        g.fillStyle(0xff4500, 1)
        g.fillRect(size / 2 - 3, 8, 6, size - 14)
        // Fuse
        g.lineStyle(2, 0xffcc00, 1)
        g.moveTo(size / 2, 8)
        g.lineTo(size / 2 + 4, 4)
        g.strokePath()
        // Spark
        g.fillStyle(0xffff00, 1)
        g.fillCircle(size / 2 + 4, 4, 2)
        // Label
        g.fillStyle(0xcc3300, 1)
        g.fillRect(size / 2 - 2, 14, 4, 4)
        break

      case TileType.MONSTER_CAGE:
        g.fillStyle(0x1a1a2e, 1)
        g.fillRect(0, 0, size, size)
        // Cage bars
        g.fillStyle(0x800080, 1)
        g.fillRect(2, 2, size - 4, size - 4)
        g.fillStyle(0x600060, 1)
        for (let i = 4; i < size - 4; i += 4) {
          g.fillRect(i, 2, 2, size - 4)
        }
        // Eyes inside
        g.fillStyle(0xff0000, 1)
        g.fillCircle(size / 2 - 4, size / 2, 2)
        g.fillCircle(size / 2 + 4, size / 2, 2)
        break

      case TileType.LIFE_ITEM:
        g.fillStyle(0x1a1a2e, 1)
        g.fillRect(0, 0, size, size)
        // Heart shape
        g.fillStyle(0xff69b4, 1)
        g.fillCircle(size / 2 - 4, size / 2 - 2, 5)
        g.fillCircle(size / 2 + 4, size / 2 - 2, 5)
        g.fillTriangle(size / 2 - 9, size / 2, size / 2, size - 6, size / 2 + 9, size / 2)
        break

      case TileType.GOLDEN_PICKAXE_ITEM:
        g.fillStyle(0x1a1a2e, 1)
        g.fillRect(0, 0, size, size)
        // Golden pickaxe
        g.fillStyle(0x8B4513, 1) // Handle
        g.fillRect(size / 2 - 1, size / 2, 2, size / 2 - 4)
        g.fillStyle(0xffd700, 1) // Head
        g.fillTriangle(size / 2 - 8, 8, size / 2, size / 2, size / 2 + 8, 8)
        // Sparkle
        g.fillStyle(0xffffff, 1)
        g.fillRect(size / 2 - 5, 9, 2, 2)
        g.fillRect(size / 2 + 3, 10, 2, 2)
        break

      case TileType.HIDDEN_MONSTER:
        // Looks exactly like dirt
        g.fillStyle(0x8B6914, 1)
        g.fillRect(0, 0, size, size)
        g.fillStyle(0x7a5a0a, 1)
        for (let i = 0; i < 12; i++) {
          const px = Math.floor(Math.random() * (size - 2)) + 1
          const py = Math.floor(Math.random() * (size - 2)) + 1
          g.fillRect(px, py, 2, 2)
        }
        g.lineStyle(1, 0x6a5510, 0.5)
        g.strokeRect(0, 0, size, size)
        break

      default:
        g.fillStyle(color, 1)
        g.fillRect(0, 0, size, size)
        break
    }
  }

  private generatePlayerSprite() {
    const size = TILE_SIZE
    const g = this.add.graphics()

    // Draw at center of tile
    const cx = size / 2
    const cy = size / 2

    // Body (blue shirt)
    g.fillStyle(0x4444ff, 1)
    g.fillRect(cx - 5, cy - 4, 10, 10)

    // Head (dark skin)
    g.fillStyle(0x8B6540, 1)
    g.fillCircle(cx, cy - 8, 5)

    // Red helmet
    g.fillStyle(0xdd2222, 1)
    g.fillRect(cx - 6, cy - 14, 12, 4)
    g.fillRect(cx - 5, cy - 12, 10, 2)

    // Headlamp
    g.fillStyle(0xffcc00, 1)
    g.fillCircle(cx, cy - 14, 2)

    // Green pants
    g.fillStyle(0x44cc44, 1)
    g.fillRect(cx - 5, cy + 6, 4, 6)
    g.fillRect(cx + 1, cy + 6, 4, 6)

    // Red boots
    g.fillStyle(0xdd2222, 1)
    g.fillRect(cx - 5, cy + 12, 4, 2)
    g.fillRect(cx + 1, cy + 12, 4, 2)

    // Eyes
    g.fillStyle(0xffffff, 1)
    g.fillRect(cx - 3, cy - 9, 2, 2)
    g.fillRect(cx + 1, cy - 9, 2, 2)
    g.fillStyle(0x000000, 1)
    g.fillRect(cx - 2, cy - 9, 1, 1)
    g.fillRect(cx + 2, cy - 9, 1, 1)

    g.generateTexture('player_down', size, size)
    g.destroy()

    // Generate player facing other directions
    // Right facing
    const gR = this.add.graphics()
    gR.fillStyle(0x4444ff, 1)
    gR.fillRect(cx - 5, cy - 4, 10, 10)
    gR.fillStyle(0x8B6540, 1)
    gR.fillCircle(cx + 1, cy - 8, 5)
    gR.fillStyle(0xdd2222, 1)
    gR.fillRect(cx - 5, cy - 14, 12, 4)
    gR.fillStyle(0xffcc00, 1)
    gR.fillCircle(cx + 2, cy - 14, 2)
    gR.fillStyle(0x44cc44, 1)
    gR.fillRect(cx - 4, cy + 6, 4, 6)
    gR.fillRect(cx + 2, cy + 6, 4, 6)
    gR.fillStyle(0xdd2222, 1)
    gR.fillRect(cx - 4, cy + 12, 4, 2)
    gR.fillRect(cx + 2, cy + 12, 4, 2)
    gR.fillStyle(0xffffff, 1)
    gR.fillRect(cx, cy - 9, 2, 2)
    gR.fillRect(cx + 3, cy - 9, 2, 2)
    gR.fillStyle(0x000000, 1)
    gR.fillRect(cx + 1, cy - 9, 1, 1)
    gR.fillRect(cx + 4, cy - 9, 1, 1)
    // Pickaxe on shoulder
    gR.fillStyle(0x8B4513, 1)
    gR.fillRect(cx + 5, cy - 6, 2, 12)
    gR.fillStyle(0x888888, 1)
    gR.fillRect(cx + 4, cy - 8, 6, 3)
    gR.generateTexture('player_right', size, size)
    gR.destroy()

    // Left facing
    const gL = this.add.graphics()
    gL.fillStyle(0x4444ff, 1)
    gL.fillRect(cx - 5, cy - 4, 10, 10)
    gL.fillStyle(0x8B6540, 1)
    gL.fillCircle(cx - 1, cy - 8, 5)
    gL.fillStyle(0xdd2222, 1)
    gL.fillRect(cx - 7, cy - 14, 12, 4)
    gL.fillStyle(0xffcc00, 1)
    gL.fillCircle(cx - 2, cy - 14, 2)
    gL.fillStyle(0x44cc44, 1)
    gL.fillRect(cx - 6, cy + 6, 4, 6)
    gL.fillRect(cx, cy + 6, 4, 6)
    gL.fillStyle(0xdd2222, 1)
    gL.fillRect(cx - 6, cy + 12, 4, 2)
    gL.fillRect(cx, cy + 12, 4, 2)
    gL.fillStyle(0xffffff, 1)
    gL.fillRect(cx - 5, cy - 9, 2, 2)
    gL.fillRect(cx - 2, cy - 9, 2, 2)
    gL.fillStyle(0x000000, 1)
    gL.fillRect(cx - 4, cy - 9, 1, 1)
    gL.fillRect(cx - 1, cy - 9, 1, 1)
    // Pickaxe
    gL.fillStyle(0x8B4513, 1)
    gL.fillRect(cx - 7, cy - 6, 2, 12)
    gL.fillStyle(0x888888, 1)
    gL.fillRect(cx - 10, cy - 8, 6, 3)
    gL.generateTexture('player_left', size, size)
    gL.destroy()

    // Up facing
    const gU = this.add.graphics()
    gU.fillStyle(0x4444ff, 1)
    gU.fillRect(cx - 5, cy - 4, 10, 10)
    gU.fillStyle(0x8B6540, 1)
    gU.fillCircle(cx, cy - 8, 5)
    gU.fillStyle(0xdd2222, 1)
    gU.fillRect(cx - 6, cy - 14, 12, 4)
    gU.fillStyle(0xffcc00, 1)
    gU.fillCircle(cx, cy - 14, 2)
    gU.fillStyle(0x44cc44, 1)
    gU.fillRect(cx - 5, cy + 6, 4, 6)
    gU.fillRect(cx + 1, cy + 6, 4, 6)
    gU.fillStyle(0xdd2222, 1)
    gU.fillRect(cx - 5, cy + 12, 4, 2)
    gU.fillRect(cx + 1, cy + 12, 4, 2)
    gU.generateTexture('player_up', size, size)
    gU.destroy()

    // Mining animation frame
    const gM = this.add.graphics()
    gM.fillStyle(0x4444ff, 1)
    gM.fillRect(cx - 5, cy - 2, 10, 10)
    gM.fillStyle(0x8B6540, 1)
    gM.fillCircle(cx + 2, cy - 6, 5)
    gM.fillStyle(0xdd2222, 1)
    gM.fillRect(cx - 4, cy - 12, 12, 4)
    gM.fillStyle(0xffcc00, 1)
    gM.fillCircle(cx + 2, cy - 12, 2)
    gM.fillStyle(0x44cc44, 1)
    gM.fillRect(cx - 4, cy + 8, 4, 5)
    gM.fillRect(cx + 2, cy + 8, 4, 5)
    gM.fillStyle(0xdd2222, 1)
    gM.fillRect(cx - 4, cy + 13, 5, 2)
    gM.fillRect(cx + 2, cy + 13, 5, 2)
    // Raised pickaxe
    gM.fillStyle(0x8B4513, 1)
    gM.fillRect(cx + 5, cy - 14, 2, 14)
    gM.fillStyle(0x888888, 1)
    gM.fillRect(cx + 2, cy - 16, 8, 3)
    gM.generateTexture('player_mining', size, size)
    gM.destroy()
  }

  private generateMonsterSprite() {
    const size = TILE_SIZE
    const g = this.add.graphics()
    const cx = size / 2
    const cy = size / 2

    // Ghost-like monster body
    g.fillStyle(0x9900cc, 1)
    g.fillCircle(cx, cy - 2, 10)
    g.fillRect(cx - 10, cy - 2, 20, 12)
    // Wavy bottom
    g.fillStyle(0x9900cc, 1)
    for (let i = 0; i < 5; i++) {
      g.fillCircle(cx - 8 + i * 4, cy + 10, 3)
    }
    // Eyes
    g.fillStyle(0xff0000, 1)
    g.fillCircle(cx - 4, cy - 4, 3)
    g.fillCircle(cx + 4, cy - 4, 3)
    // Pupils
    g.fillStyle(0xffffff, 1)
    g.fillCircle(cx - 3, cy - 5, 1)
    g.fillCircle(cx + 5, cy - 5, 1)

    g.generateTexture('monster', size, size)
    g.destroy()
  }

  private generateParticleTexture() {
    const g = this.add.graphics()
    g.fillStyle(0xffffff, 1)
    g.fillCircle(4, 4, 4)
    g.generateTexture('particle', 8, 8)
    g.destroy()

    // Dirt particle
    const gd = this.add.graphics()
    gd.fillStyle(0x8B6914, 1)
    gd.fillRect(0, 0, 4, 4)
    gd.generateTexture('dirt_particle', 4, 4)
    gd.destroy()

    // Gem sparkle
    const gs = this.add.graphics()
    gs.fillStyle(0x00bfff, 1)
    gs.fillCircle(3, 3, 3)
    gs.generateTexture('gem_sparkle', 6, 6)
    gs.destroy()
  }
}
