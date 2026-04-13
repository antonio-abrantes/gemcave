import { useGameStore } from '../game/store'
import { motion, AnimatePresence } from 'framer-motion'
import { useState, useEffect } from 'react'
import { SoundManager } from '../game/SoundManager'
import '../styles/HUD.css'

export function HUD() {
  const diamondsCollected = useGameStore((s) => s.diamondsCollected)
  const requiredDiamonds = useGameStore((s) => s.requiredDiamonds)
  const score = useGameStore((s) => s.score)
  const timeRemaining = useGameStore((s) => s.timeRemaining)
  const lives = useGameStore((s) => s.player.lives)
  const dynamite = useGameStore((s) => s.player.dynamite)
  const inventoryBombs = useGameStore((s) => s.player.inventoryBombs)
  const hasGoldenPickaxe = useGameStore((s) => s.player.hasGoldenPickaxe)
  const goldenPickaxeEquipped = useGameStore((s) => s.player.goldenPickaxeEquipped)
  const isExitOpen = useGameStore((s) => s.isExitOpen)
  const currentLevel = useGameStore((s) => s.currentLevel)
  const isPaused = useGameStore((s) => s.isPaused)

  const [showExitOverlay, setShowExitOverlay] = useState(false)
  const [musicOn, setMusicOn] = useState(SoundManager.isMusicEnabled())
  const [sfxOn,   setSfxOn]   = useState(SoundManager.isSfxEnabled())

  // Trigger central notification when exit opens
  useEffect(() => {
    if (isExitOpen) {
      setShowExitOverlay(true)
      const timer = setTimeout(() => setShowExitOverlay(false), 4000)
      return () => clearTimeout(timer)
    } else {
      setShowExitOverlay(false)
    }
  }, [isExitOpen])

  const minutes = Math.floor(timeRemaining / 60)
  const seconds = timeRemaining % 60
  const timeStr = `${minutes}:${seconds.toString().padStart(2, '0')}`
  const isLowTime = timeRemaining <= 30

  useEffect(() => {
    const togglePause = (e: KeyboardEvent) => {
      // Toggle pause only on P key, and avoid triggering repeatedly if held
      if (e.key.toLowerCase() === 'p' && !e.repeat) {
        const s = useGameStore.getState()
        // Only toggle if we are in playing screen phase
        if (s.screen === 'playing') {
          if (s.isPaused) s.resumeGame()
          else s.pauseGame()
        }
      }
    }
    
    window.addEventListener('keydown', togglePause)
    return () => window.removeEventListener('keydown', togglePause)
  }, [])

  return (
    <>
      <div className="hud-container">
        <div className="hud-left">
          <div className="hud-item level-badge hud-item-level">
            <span className="hud-label">LEVEL</span>
            <span className="hud-value-level">{currentLevel}</span>
          </div>

          <div className="hud-item hud-item-gems">
            <span className="hud-icon">💎</span>
            <span className="hud-value gem-count">
              {diamondsCollected}
              <span className="hud-divider">/</span>
              {requiredDiamonds}
            </span>
          </div>

          <AnimatePresence>
            {isExitOpen && (
              <motion.div
                className="exit-indicator"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
              >
                🚪 EXIT OPEN!
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="hud-center">
          <div className={`hud-item timer hud-item-timer ${isLowTime ? 'low-time' : ''}`}>
            <span className="hud-icon">⏱️</span>
            <span className="hud-value">{timeStr}</span>
          </div>
        </div>

        <div className="hud-right">
          <div className="hud-item hud-item-score">
            <span className="hud-icon">⭐</span>
            <span className="hud-value">{score}</span>
          </div>

          <div className="hud-item lives hud-item-lives">
            {Array.from({ length: lives }).map((_, i) => (
              <span key={i} className="life-heart">❤️</span>
            ))}
          </div>

          <div className="hud-items-row">
             <motion.div
                className="hud-powerup"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                title="Dynamite (B)"
              >
                🧨 {dynamite} (+{inventoryBombs})
              </motion.div>
            {hasGoldenPickaxe && (
              <motion.div
                className={`hud-powerup ${goldenPickaxeEquipped ? 'equipped' : 'stored'}`}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                title="Golden Pickaxe (G)"
                style={{ opacity: goldenPickaxeEquipped ? 1 : 0.5 }}
              >
                ⛏️
              </motion.div>
            )}
          </div>

          <motion.button
            className="hud-item exit-btn"
            onClick={() => useGameStore.getState().pauseGame()}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <span className="hud-icon">🚪</span>
            <span className="hud-value">EXIT</span>
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {showExitOverlay && (
          <motion.div
            className="central-exit-notification"
            initial={{ opacity: 0, scale: 0.5, y: -50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.5 }}
            transition={{ type: "spring", damping: 12 }}
          >
            <div className="exit-text">EXIT OPEN!</div>
            <div className="exit-subtext">Find the gateway!</div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isPaused && (
          <motion.div
            style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              backgroundColor: 'rgba(10, 14, 23, 0.75)',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              zIndex: 100,
              backdropFilter: 'blur(2px)'
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              style={{
                border: '2px solid #00e5ff',
                borderRadius: '8px',
                backgroundColor: '#0a0e17',
                padding: '2rem 3rem',
                textAlign: 'center',
                boxShadow: '0 0 20px rgba(0, 229, 255, 0.2)'
              }}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.8 }}
            >
              <h2 style={{ color: '#00e5ff', fontSize: '2rem', marginBottom: '1rem', textShadow: '2px 2px 0px #000' }}>PAUSED</h2>
              <p style={{ color: '#6b6b80', fontSize: '0.8rem', marginBottom: '1.5rem' }}>Press P or ESC to resume</p>

              {/* Audio quick-toggles */}
              <div style={{ display: 'flex', gap: '0.6rem', justifyContent: 'center', marginBottom: '1.5rem' }}>
                <button
                  onClick={() => {
                    const next = !musicOn
                    SoundManager.setMusicEnabled(next)
                    setMusicOn(next)
                    if (next) SoundManager.playGameMusic()
                  }}
                  title={musicOn ? 'Desligar Música' : 'Ligar Música'}
                  style={{
                    backgroundColor: musicOn ? 'rgba(0,229,255,0.12)' : 'rgba(255,255,255,0.04)',
                    color: musicOn ? '#00e5ff' : '#555',
                    border: `1px solid ${musicOn ? '#00e5ff' : '#3a3a50'}`,
                    borderRadius: '6px',
                    padding: '0.45rem 0.8rem',
                    fontFamily: 'inherit',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    display: 'flex',
                    gap: '0.4rem',
                    alignItems: 'center',
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.opacity = '0.85' }}
                  onMouseOut={(e) => { e.currentTarget.style.opacity = '1' }}
                >
                  🎵 <span>{musicOn ? 'Música ON' : 'Música OFF'}</span>
                </button>

                <button
                  onClick={() => {
                    const next = !sfxOn
                    SoundManager.setSfxEnabled(next)
                    setSfxOn(next)
                    if (next) SoundManager.playMenuClick()
                  }}
                  title={sfxOn ? 'Desligar Sons' : 'Ligar Sons'}
                  style={{
                    backgroundColor: sfxOn ? 'rgba(16,185,129,0.12)' : 'rgba(255,255,255,0.04)',
                    color: sfxOn ? '#10b981' : '#555',
                    border: `1px solid ${sfxOn ? '#10b981' : '#3a3a50'}`,
                    borderRadius: '6px',
                    padding: '0.45rem 0.8rem',
                    fontFamily: 'inherit',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    display: 'flex',
                    gap: '0.4rem',
                    alignItems: 'center',
                  }}
                  onMouseOver={(e) => { e.currentTarget.style.opacity = '0.85' }}
                  onMouseOut={(e) => { e.currentTarget.style.opacity = '1' }}
                >
                  🔊 <span>{sfxOn ? 'Sons ON' : 'Sons OFF'}</span>
                </button>
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
                <button
                  onClick={() => useGameStore.getState().resumeGame()}
                  style={{
                    backgroundColor: 'transparent',
                    color: '#00e5ff',
                    border: '2px solid #00e5ff',
                    borderRadius: '8px',
                    padding: '0.8rem 1.5rem',
                    fontFamily: 'inherit',
                    cursor: 'pointer'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(0, 229, 255, 0.1)'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  RESUME
                </button>
                <button
                  onClick={() => {
                    useGameStore.getState().resumeGame()
                    useGameStore.getState().setScreen('menu')
                  }}
                  style={{
                    backgroundColor: 'transparent',
                    color: '#ff3742',
                    border: '2px solid #ff3742',
                    borderRadius: '8px',
                    padding: '0.8rem 1.5rem',
                    fontFamily: 'inherit',
                    cursor: 'pointer'
                  }}
                  onMouseOver={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 55, 66, 0.1)'}
                  onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  QUIT
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
