import { useGameStore, isGodMode } from '../game/store'
import { levels } from '../game/levels'
import { motion, AnimatePresence } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { SoundManager } from '../game/SoundManager'

import minerUrl from '../assets/miner.png'
import minerWomanDarkUrl from '../assets/miner_woman_dark.png'
import minerWomanBlondeUrl from '../assets/miner_woman_blonde.png'
import minerBaldChubbyUrl from '../assets/miner_bald_chubby.png'
import minerBlondeStrongUrl from '../assets/miner_blonde_strong.png'
import minerRedheadSkinnyUrl from '../assets/miner_redhead_skinny.png'

import '../styles/Menu.css'

const charUrls: Record<string, string> = {
  miner: minerUrl,
  miner_woman_dark: minerWomanDarkUrl,
  miner_woman_blonde: minerWomanBlondeUrl,
  miner_bald_chubby: minerBaldChubbyUrl,
  miner_blonde_strong: minerBlondeStrongUrl,
  miner_redhead_skinny: minerRedheadSkinnyUrl,
}

// ─────────────────────────────────────────────────
//  AudioSettingsModal — reusable audio controls panel
// ─────────────────────────────────────────────────

interface AudioSettingsModalProps {
  onClose: () => void
}

function AudioSettingsModal({ onClose }: AudioSettingsModalProps) {
  const [musicOn, setMusicOn] = useState(SoundManager.isMusicEnabled())
  const [sfxOn,   setSfxOn]   = useState(SoundManager.isSfxEnabled())

  function handleMusicToggle() {
    const next = !musicOn
    SoundManager.setMusicEnabled(next)
    setMusicOn(next)
    // if re-enabling music, restart menu music
    if (next) SoundManager.playMenuMusic()
  }

  function handleSfxToggle() {
    const next = !sfxOn
    SoundManager.setSfxEnabled(next)
    setSfxOn(next)
    if (next) SoundManager.playMenuClick()
  }

  return (
    <AnimatePresence>
      <motion.div
        key="audio-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        style={{
          position: 'fixed', inset: 0,
          backgroundColor: 'rgba(0,0,0,0.65)',
          zIndex: 200,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <motion.div
          key="audio-panel"
          initial={{ scale: 0.85, opacity: 0, y: -20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.85, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          onClick={(e) => e.stopPropagation()}
          style={{
            background: '#0a0e17',
            border: '2px solid #00e5ff',
            borderRadius: '12px',
            padding: '2rem 2.5rem',
            minWidth: '300px',
            boxShadow: '0 0 30px rgba(0,229,255,0.25)',
            textAlign: 'center',
          }}
        >
          <h3 style={{ color: '#00e5ff', fontSize: '1.1rem', margin: '0 0 1.5rem', textTransform: 'uppercase', letterSpacing: '2px' }}>
            🎛️ Áudio
          </h3>

          {/* Music toggle */}
          <div style={{ marginBottom: '1rem' }}>
            <motion.button
              onClick={handleMusicToggle}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              style={{
                width: '100%',
                padding: '0.9rem 1rem',
                background: musicOn ? 'rgba(0,229,255,0.12)' : 'rgba(255,255,255,0.04)',
                border: `2px solid ${musicOn ? '#00e5ff' : '#3a3a50'}`,
                borderRadius: '8px',
                color: musicOn ? '#00e5ff' : '#555',
                fontFamily: 'inherit',
                fontSize: '0.9rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'all 0.2s',
              }}
            >
              <span>🎵 Música</span>
              <span style={{
                fontSize: '0.75rem',
                background: musicOn ? '#00e5ff' : '#3a3a50',
                color: musicOn ? '#000' : '#888',
                borderRadius: '4px',
                padding: '2px 8px',
                fontWeight: 'bold',
              }}>
                {musicOn ? 'ON' : 'OFF'}
              </span>
            </motion.button>
            <p style={{ color: '#444', fontSize: '0.65rem', margin: '0.3rem 0 0', textAlign: 'left' }}>
              Música do menu e do jogo
            </p>
          </div>

          {/* SFX toggle */}
          <div style={{ marginBottom: '1.5rem' }}>
            <motion.button
              onClick={handleSfxToggle}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              style={{
                width: '100%',
                padding: '0.9rem 1rem',
                background: sfxOn ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.04)',
                border: `2px solid ${sfxOn ? '#10b981' : '#3a3a50'}`,
                borderRadius: '8px',
                color: sfxOn ? '#10b981' : '#555',
                fontFamily: 'inherit',
                fontSize: '0.9rem',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                transition: 'all 0.2s',
              }}
            >
              <span>🔊 Sons do Jogo</span>
              <span style={{
                fontSize: '0.75rem',
                background: sfxOn ? '#10b981' : '#3a3a50',
                color: sfxOn ? '#000' : '#888',
                borderRadius: '4px',
                padding: '2px 8px',
                fontWeight: 'bold',
              }}>
                {sfxOn ? 'ON' : 'OFF'}
              </span>
            </motion.button>
            <p style={{ color: '#444', fontSize: '0.65rem', margin: '0.3rem 0 0', textAlign: 'left' }}>
              Passos, coletas, explosões, game over, vitória, etc.
            </p>
          </div>

          <motion.button
            onClick={onClose}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            style={{
              background: 'transparent',
              color: '#6b6b80',
              border: '1px solid #3a3a50',
              borderRadius: '6px',
              padding: '0.5rem 1.5rem',
              fontFamily: 'inherit',
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            Fechar
          </motion.button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}

export function MenuScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const [showAudioSettings, setShowAudioSettings] = useState(false)

  useEffect(() => {
    SoundManager.init()
    SoundManager.playMenuMusic()
    return () => { /* music controlled by App-level transitions */ }
  }, [])

  return (
    <div className="menu-container">
      {/* Floating audio settings button — top right */}
      <motion.button
        onClick={() => { SoundManager.playMenuClick(); setShowAudioSettings(true) }}
        whileHover={{ scale: 1.1, backgroundColor: 'rgba(0,229,255,0.15)' }}
        whileTap={{ scale: 0.9 }}
        title="Configurações de Áudio"
        style={{
          position: 'absolute',
          top: '1rem',
          right: '1rem',
          zIndex: 150,
          background: 'rgba(0,0,0,0.5)',
          border: '2px solid #3a3a50',
          borderRadius: '8px',
          color: '#a0a0b0',
          fontSize: '1.2rem',
          width: '2.8rem',
          height: '2.8rem',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        ⚙️
      </motion.button>

      {showAudioSettings && <AudioSettingsModal onClose={() => setShowAudioSettings(false)} />}
      <div className="menu-bg-particles">
        {Array.from({ length: 20 }).map((_, i) => (
          <div
            key={i}
            className="bg-particle"
            style={{
              left: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 5}s`,
              animationDuration: `${3 + Math.random() * 4}s`,
            }}
          />
        ))}
      </div>

      <motion.div
        className="menu-content"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <div className="menu-logo">
          <motion.div
            className="gem-icon diamond"
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 3 }}
          />
          <h1 className="game-title">
            <span className="title-gem">Gem</span>
            <span className="title-cave">Cave</span>
          </h1>
          <motion.div
            className="gem-icon ruby"
            animate={{ rotate: [0, -10, 10, 0] }}
            transition={{ repeat: Infinity, duration: 3, delay: 0.5 }}
          />
        </div>

        <p className="menu-subtitle">Dig deep. Collect gems. Escape alive.</p>

        <div className="menu-buttons" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '300px', margin: '0 auto' }}>
          <motion.button
            onClick={() => {
              SoundManager.playMenuSelect()
              useGameStore.getState().resetGame()
              useGameStore.getState().setPendingLevel(1)
              setScreen('characterSelect')
            }}
            whileHover={{ scale: 1.05, boxShadow: '0 0 25px rgba(16, 185, 129, 0.6)' }}
            whileTap={{ scale: 0.95 }}
            style={{
              padding: '1.2rem',
              background: 'linear-gradient(180deg, #22d3ee, #059669)',
              backgroundColor: '#00e676',
              color: '#000',
              border: 'none',
              borderRadius: '8px',
              fontFamily: 'inherit',
              fontSize: '1rem',
              cursor: 'pointer',
              boxShadow: '0 0 15px rgba(0, 230, 118, 0.4)',
              textShadow: 'none',
              textTransform: 'uppercase'
            }}
          >
            NEW GAME
          </motion.button>

          <motion.button
            onClick={() => { SoundManager.playMenuClick(); setScreen('levelSelect') }}
            whileHover={{ scale: 1.05, backgroundColor: 'rgba(0, 229, 255, 0.1)', boxShadow: '0 0 20px rgba(0, 229, 255, 0.4)' }}
            whileTap={{ scale: 0.95 }}
            style={{
              padding: '1.2rem',
              background: '#0a0e17',
              color: '#00e5ff',
              border: '2px solid #00e5ff',
              borderRadius: '8px',
              fontFamily: 'inherit',
              fontSize: '1rem',
              cursor: 'pointer',
              textTransform: 'uppercase'
            }}
          >
            LEVEL SELECT
          </motion.button>

          <motion.button
            onClick={() => { SoundManager.playMenuClick(); setScreen('scores') }}
            whileHover={{ scale: 1.05, backgroundColor: 'rgba(255, 170, 0, 0.1)', boxShadow: '0 0 20px rgba(255, 170, 0, 0.4)' }}
            whileTap={{ scale: 0.95 }}
            style={{
              padding: '1.2rem',
              background: '#0a0e17',
              color: '#ffaa00',
              border: '2px solid #ffaa00',
              borderRadius: '8px',
              fontFamily: 'inherit',
              fontSize: '1rem',
              cursor: 'pointer',
              textTransform: 'uppercase'
            }}
          >
            HIGH SCORES
          </motion.button>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <motion.button
              onClick={() => { SoundManager.playMenuClick(); setScreen('help') }}
              whileHover={{ scale: 1.05, backgroundColor: 'rgba(255, 255, 255, 0.1)', boxShadow: '0 0 20px rgba(255, 255, 255, 0.4)' }}
              whileTap={{ scale: 0.95 }}
              style={{
                flex: 1,
                padding: '1rem',
                background: '#0a0e17',
                color: '#fff',
                border: '2px solid #fff',
                borderRadius: '8px',
                fontFamily: 'inherit',
                fontSize: '0.8rem',
                cursor: 'pointer',
                textTransform: 'uppercase'
              }}
            >
              HELP
            </motion.button>

            <motion.button
              onClick={() => { SoundManager.playMenuClick(); setScreen('settings') }}
              whileHover={{ scale: 1.05, backgroundColor: 'rgba(160, 160, 176, 0.1)', boxShadow: '0 0 20px rgba(160, 160, 176, 0.4)' }}
              whileTap={{ scale: 0.95 }}
              style={{
                flex: 1,
                padding: '1rem',
                background: '#0a0e17',
                color: '#a0a0b0',
                border: '2px solid #a0a0b0',
                borderRadius: '8px',
                fontFamily: 'inherit',
                fontSize: '0.8rem',
                cursor: 'pointer',
                textTransform: 'uppercase'
              }}
            >
              CONFIG
            </motion.button>
          </div>
        </div>

        <div className="menu-footer">
          <p>Use Arrow Keys or WASD to move • SPACE for Dynamite • ESC to Pause</p>
        </div>
      </motion.div>
    </div>
  )
}

export function LevelSelectScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const highest = useGameStore((s) => s.highestUnlockedLevel)
  const godMode = isGodMode()

  return (
    <div className="menu-container">
      <motion.div
        className="menu-content level-select"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        style={{ maxWidth: '800px', width: '90%' }}
      >
        <h2 className="section-title" style={{ color: '#00e5ff', textShadow: '2px 2px 0px #000', fontSize: '2.5rem', marginBottom: '3rem', letterSpacing: '4px' }}>SELECT LEVEL</h2>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          {levels.map((level) => {
            const unlocked = godMode || level.id <= highest
            return (
              <motion.button
                key={level.id}
                onClick={() => {
                  if (unlocked) {
                    SoundManager.playMenuClick()
                    useGameStore.getState().setPendingLevel(level.id)
                    setScreen('characterSelect')
                  }
                }}
                whileHover={unlocked ? { scale: 1.05, boxShadow: '0 0 15px rgba(0, 229, 255, 0.4)' } : {}}
                whileTap={unlocked ? { scale: 0.95 } : {}}
                style={{
                  width: '130px',
                  height: '130px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: unlocked ? '#0f172a' : '#0a0e17',
                  border: unlocked
                    ? `2px solid ${godMode && level.id > highest ? '#ffd700' : '#00e5ff'}`
                    : '2px solid #1f2937',
                  borderRadius: '12px',
                  cursor: unlocked ? 'pointer' : 'not-allowed',
                  opacity: 1,
                  padding: '1rem',
                  fontFamily: 'inherit'
                }}
              >
                {unlocked ? (
                  <>
                    <div style={{ fontSize: '3rem', color: godMode && level.id > highest ? '#ffd700' : '#00e5ff', textShadow: '2px 2px 0px #000', marginBottom: '0.5rem' }}>{level.id}</div>
                    <div style={{ fontSize: '0.6rem', color: godMode && level.id > highest ? '#ffd700' : '#00e5ff', textAlign: 'center', lineHeight: '1.4' }}>{level.name}</div>
                    {godMode && level.id > highest && (
                      <div style={{ fontSize: '0.5rem', color: '#ffd700', marginTop: '0.25rem', opacity: 0.8 }}>👑 DEV</div>
                    )}
                  </>
                ) : (
                  <div style={{ fontSize: '2.5rem', opacity: 0.5 }}>🔒</div>
                )}
              </motion.button>
            )
          })}
        </div>

        <motion.button
          className="menu-btn back-btn"
          onClick={() => { SoundManager.playMenuClick(); setScreen('menu') }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{ marginTop: '4rem', padding: '1rem', background: 'transparent', color: '#6b6b80', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: '1rem', textTransform: 'uppercase' }}
        >
          ← BACK
        </motion.button>
      </motion.div>
    </div>
  )
}

const CharacterPreview = ({ id }: { id: string }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const img = new Image()
    img.src = charUrls[id]
    img.onload = () => {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (!ctx || !canvas) return

      ctx.clearRect(0, 0, 80, 80)
      ctx.drawImage(img, 0, 0, 160, 160, 0, 0, 80, 80)
      
      const imgData = ctx.getImageData(0, 0, 80, 80)
      const data = imgData.data
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i+1], b = data[i+2]
        
        const isGrey = r > 90 && g > 90 && b > 90 && Math.abs(r - g) < 25 && Math.abs(r - b) < 25;
        const isMagenta = r > 90 && g < 150 && b > 90 && r > g + 40 && b > g + 40;

        if (isGrey || isMagenta) {
          data[i+3] = 0
        }
      }
      ctx.putImageData(imgData, 0, 0)
    }
  }, [id])

  return (
    <canvas 
      ref={canvasRef} 
      className="char-preview-canvas"
      width={80} 
      height={80} 
      style={{
        imageRendering: 'pixelated',
        marginBottom: '1rem',
        border: '2px solid #1f2937', 
        borderRadius: '8px',
        backgroundColor: '#0a0e17'
      }} 
    />
  )
}

export function CharacterSelectScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const setCharacter = useGameStore((s) => s.setCharacter)

  const chars = [
    { id: 'miner', name: 'Classic', desc: 'The original miner' },
    { id: 'miner_woman_dark', name: 'Brunette', desc: 'Agile & sharp' },
    { id: 'miner_woman_blonde', name: 'Blonde', desc: 'Fast digger' },
    { id: 'miner_bald_chubby', name: 'Heavy', desc: 'Strong & sturdy' },
    { id: 'miner_blonde_strong', name: 'Hero', desc: 'Brave & bold' },
    { id: 'miner_redhead_skinny', name: 'Rogue', desc: 'Sneaky & smart' },
  ]

  const handleSelect = (id: string) => {
    SoundManager.playMenuSelect()
    setCharacter(id)
    setScreen('difficultySelect')
  }

  return (
    <div className="menu-container">
      <motion.div
        className="menu-content level-select"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="section-title">Select Character</h2>

        <div className="level-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem', width: '100%', maxWidth: '600px' }}>
          {chars.map((char) => (
            <motion.button
              key={char.id}
              className="level-card"
              onClick={() => handleSelect(char.id)}
              whileHover={{ scale: 1.05, borderColor: '#00e5ff', outline: '2px solid #00e5ff' }}
              whileTap={{ scale: 0.95 }}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.5rem', background: '#131826', border: '1px solid #1f2937', cursor: 'pointer', borderRadius: '8px'
              }}
            >
              <CharacterPreview id={char.id} />
              <div style={{ fontSize: '0.75rem', color: '#fff', marginBottom: '0.5rem', textAlign: 'center' }}>{char.name}</div>
              <div style={{ fontSize: '0.55rem', color: '#6b6b80', textAlign: 'center' }}>{char.desc}</div>
            </motion.button>
          ))}
        </div>

        <motion.button
          className="menu-btn back-btn"
          onClick={() => {
            SoundManager.playMenuClick()
            const pending = useGameStore.getState().pendingLevelId
            if (pending && pending > 1) {
              setScreen('levelSelect')
            } else {
              setScreen('menu')
            }
          }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{ marginTop: '2rem', padding: '1rem', background: 'transparent', color: '#6b6b80', border: 'none', cursor: 'pointer' }}
        >
          ← Back
        </motion.button>
      </motion.div>
    </div>
  )
}

export function DifficultySelectScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const setDifficulty = useGameStore((s) => s.setDifficulty)
  const startLevel = useGameStore((s) => s.startLevel)
  const pendingLevelId = useGameStore((s) => s.pendingLevelId)

  const handleSelect = (difficulty: 'easy' | 'normal' | 'hard') => {
    SoundManager.playMenuSelect()
    SoundManager.stopMusic()
    setDifficulty(difficulty)
    if (pendingLevelId !== null) {
      startLevel(pendingLevelId)
    } else {
      startLevel(1)
    }
  }

  const difficulties = [
    { 
      id: 'easy', 
      name: 'EASY', 
      desc: 'Slower rock falls. More time to react.',
      color: '#00e676',
      icon: '🟢'
    },
    { 
      id: 'normal', 
      name: 'NORMAL', 
      desc: 'The intended experience. Tight but fair.',
      color: '#00e5ff',
      icon: '🔵'
    },
    { 
      id: 'hard', 
      name: 'HARD', 
      desc: 'Instant gravity. No room for error!',
      color: '#ff3742',
      icon: '🔴'
    }
  ] as const

  return (
    <div className="menu-container">
      <motion.div
        className="menu-content level-select"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
      >
        <h2 className="section-title">Select Difficulty</h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', width: '100%', maxWidth: '450px' }}>
          {difficulties.map((diff) => (
            <motion.button
              key={diff.id}
              onClick={() => handleSelect(diff.id)}
              whileHover={{ scale: 1.02, backgroundColor: 'rgba(255, 255, 255, 0.05)' }}
              whileTap={{ scale: 0.98 }}
              style={{
                display: 'flex', 
                alignItems: 'center', 
                padding: '1.5rem', 
                background: '#131826', 
                border: `2px solid ${diff.color}`, 
                cursor: 'pointer', 
                borderRadius: '8px',
                textAlign: 'left'
              }}
            >
              <div style={{ fontSize: '2rem', marginRight: '1.5rem' }}>{diff.icon}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: '1.1rem', color: diff.color, fontWeight: 'bold', marginBottom: '0.25rem' }}>{diff.name}</div>
                <div style={{ fontSize: '0.7rem', color: '#6b6b80' }}>{diff.desc}</div>
              </div>
            </motion.button>
          ))}
        </div>

        <motion.button
          className="menu-btn back-btn"
          onClick={() => { SoundManager.playMenuClick(); setScreen('characterSelect') }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{ marginTop: '2rem', padding: '1rem', background: 'transparent', color: '#6b6b80', border: 'none', cursor: 'pointer' }}
        >
          ← Back to Character
        </motion.button>
      </motion.div>
    </div>
  )
}

export function HelpScreen() {
  const setScreen = useGameStore((s) => s.setScreen)

  return (
    <div className="menu-container">
      <motion.div
        className="menu-content level-select"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        style={{ maxWidth: '800px' }}
      >
        <h2 className="section-title" style={{ color: '#fff', textShadow: '2px 2px 0px #000' }}>HOW TO PLAY</h2>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', textAlign: 'left', fontSize: '0.75rem', lineHeight: '1.8' }}>
          <div style={{ background: '#131826', padding: '1.5rem', borderRadius: '8px', border: '1px solid #1f2937' }}>
            <h3 style={{ color: '#00e5ff', marginBottom: '1rem', fontSize: '0.9rem' }}>Gems & Points</h3>
            <div style={{ marginBottom: '0.5rem' }}><span style={{ fontSize: '1.2rem', verticalAlign: 'middle', marginRight: '0.5rem' }}>💎</span> Diamond (100)</div>
            <div style={{ marginBottom: '0.5rem' }}><span style={{ fontSize: '1.2rem', verticalAlign: 'middle', marginRight: '0.5rem', color: '#50c878' }}>⬢</span> Emerald (150)</div>
            <div style={{ marginBottom: '0.5rem' }}><span style={{ fontSize: '1.2rem', verticalAlign: 'middle', marginRight: '0.5rem', color: '#e0115f' }}>⬟</span> Ruby (250)</div>
            <div style={{ marginTop: '1rem', color: '#a0a0b0', fontSize: '0.65rem', lineHeight: '1.4' }}>Collect gems to open<br/>the EXIT door.</div>
          </div>
          <div style={{ background: '#131826', padding: '1.5rem', borderRadius: '8px', border: '1px solid #1f2937' }}>
            <h3 style={{ color: '#ffaa00', marginBottom: '1rem', fontSize: '0.9rem' }}>Items / Drops</h3>
            <div style={{ marginBottom: '0.5rem' }}><span style={{ fontSize: '1.2rem', verticalAlign: 'middle', marginRight: '0.5rem' }}>🧨</span> Dynamite (3x3)</div>
            <div style={{ marginBottom: '0.5rem' }}><span style={{ fontSize: '1.2rem', verticalAlign: 'middle', marginRight: '0.5rem' }}>⛏️</span> Golden Pick (5x5)</div>
            <div style={{ marginBottom: '0.5rem' }}><span style={{ fontSize: '1.2rem', verticalAlign: 'middle', marginRight: '0.5rem' }}>❤️</span> Extra Life (+1)</div>
            <div style={{ marginTop: '1rem', color: '#a0a0b0', fontSize: '0.65rem', lineHeight: '1.4' }}>Break rocks to find<br/>hidden loot!</div>
          </div>
        </div>

        <div style={{ minWidth: 375, textAlign: 'center', marginTop: '2rem', borderTop: '2px solid #1f2937', paddingTop: '1.5rem', fontSize: '0.65rem', color: '#6b6b80', lineHeight: '1.8' }}>
          <div><strong style={{ color: '#00e5ff' }}>Version beta-0.1.3</strong></div>
        </div>
        <div style={{ borderTop: '2px solid #1f2937', paddingTop: '1.5rem', fontSize: '0.65rem', color: '#6b6b80', lineHeight: '1.8' }}>
          <div>Developed by <strong style={{ color: '#00e5ff' }}>ToniLab</strong></div>
          <div style={{ margin: '0.5rem 0' }}>
            <a href="https://antonio-abrantes.github.io" target="_blank" rel="noopener noreferrer" style={{ color: '#ffaa00', textDecoration: 'none' }}>
              https://antonio-abrantes.github.io
            </a>
          </div>
          <div>© {new Date().getFullYear()} ToniLab. All rights reserved.</div>
        </div>

        <motion.button
          className="menu-btn back-btn"
          onClick={() => { SoundManager.playMenuClick(); setScreen('menu') }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{ marginTop: '1.5rem', padding: '1rem', background: 'transparent', color: '#6b6b80', border: 'none', cursor: 'pointer' }}
        >
          ← Back
        </motion.button>
      </motion.div>
    </div>
  )
}

export function SettingsScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const [musicOn, setMusicOn] = useState(SoundManager.isMusicEnabled())
  const [sfxOn,   setSfxOn]   = useState(SoundManager.isSfxEnabled())

  function handleMusicToggle() {
    const next = !musicOn
    SoundManager.setMusicEnabled(next)
    setMusicOn(next)
    if (next) SoundManager.playMenuMusic()
  }

  function handleSfxToggle() {
    const next = !sfxOn
    SoundManager.setSfxEnabled(next)
    setSfxOn(next)
    if (next) SoundManager.playMenuClick()
  }

  return (
    <div className="menu-container">
      <motion.div
        className="menu-content level-select"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        style={{ maxWidth: '650px' }}
      >
        <h2 className="section-title" style={{ color: '#a0a0b0', textShadow: '2px 2px 0px #000' }}>CONTROLS</h2>

        <div style={{ background: '#131826', padding: '2rem', borderRadius: '8px', border: '1px solid #1f2937', textAlign: 'left', lineHeight: '2.5', fontSize: '0.75rem', color: '#fff' }}>
          <div><strong style={{ color: '#00e5ff', display: 'inline-block', width: '150px' }}>Arrows/WASD</strong> <span style={{ color: '#6b6b80' }}>→</span> Move / Push</div>
          <div><strong style={{ color: '#00e5ff', display: 'inline-block', width: '150px' }}>Space</strong> <span style={{ color: '#6b6b80' }}>→</span> Use Pickaxe</div>
          <div><strong style={{ color: '#00e5ff', display: 'inline-block', width: '150px' }}>B</strong> <span style={{ color: '#6b6b80' }}>→</span> Drop Dynamite</div>
          <div><strong style={{ color: '#00e5ff', display: 'inline-block', width: '150px' }}>I</strong> <span style={{ color: '#6b6b80' }}>→</span> Inventory</div>
          <div><strong style={{ color: '#00e5ff', display: 'inline-block', width: '150px' }}>R</strong> <span style={{ color: '#6b6b80' }}>→</span> Restock Bombs</div>
          <div><strong style={{ color: '#00e5ff', display: 'inline-block', width: '150px' }}>G</strong> <span style={{ color: '#6b6b80' }}>→</span> Golden Pickaxe</div>
          <div><strong style={{ color: '#00e5ff', display: 'inline-block', width: '150px' }}>P / ESC</strong> <span style={{ color: '#6b6b80' }}>→</span> Pause</div>
        </div>

        {/* ── Audio settings ── */}
        <h3 style={{ color: '#a0a0b0', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '2px', margin: '1.5rem 0 0.75rem', textAlign: 'left' }}>
          🎛️ Áudio
        </h3>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <motion.button
            onClick={handleMusicToggle}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            style={{
              flex: 1,
              padding: '0.9rem 1rem',
              background: musicOn ? 'rgba(0,229,255,0.12)' : 'rgba(255,255,255,0.04)',
              border: `2px solid ${musicOn ? '#00e5ff' : '#3a3a50'}`,
              borderRadius: '8px',
              color: musicOn ? '#00e5ff' : '#555',
              fontFamily: 'inherit',
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>🎵 Música</span>
            <span style={{ fontSize: '0.7rem', background: musicOn ? '#00e5ff' : '#3a3a50', color: musicOn ? '#000' : '#888', borderRadius: '4px', padding: '2px 7px', fontWeight: 'bold' }}>
              {musicOn ? 'ON' : 'OFF'}
            </span>
          </motion.button>

          <motion.button
            onClick={handleSfxToggle}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            style={{
              flex: 1,
              padding: '0.9rem 1rem',
              background: sfxOn ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.04)',
              border: `2px solid ${sfxOn ? '#10b981' : '#3a3a50'}`,
              borderRadius: '8px',
              color: sfxOn ? '#10b981' : '#555',
              fontFamily: 'inherit',
              fontSize: '0.85rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <span>🔊 Sons do Jogo</span>
            <span style={{ fontSize: '0.7rem', background: sfxOn ? '#10b981' : '#3a3a50', color: sfxOn ? '#000' : '#888', borderRadius: '4px', padding: '2px 7px', fontWeight: 'bold' }}>
              {sfxOn ? 'ON' : 'OFF'}
            </span>
          </motion.button>
        </div>

        <motion.button
          className="menu-btn back-btn"
          onClick={() => { SoundManager.playMenuClick(); setScreen('menu') }}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          style={{ marginTop: '2rem', padding: '1rem', background: 'transparent', color: '#6b6b80', border: 'none', cursor: 'pointer' }}
        >
          ← Back
        </motion.button>
      </motion.div>
    </div>
  )
}
