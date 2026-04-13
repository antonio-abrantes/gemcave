import { useGameStore } from '../game/store'
import { levels } from '../game/levels'
import { motion } from 'framer-motion'
import { useState, useEffect } from 'react'
import '../styles/Overlays.css'
import { SoundManager } from '../game/SoundManager'

interface HighScore {
  name: string
  score: number
  time: number
  date: string
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function saveHighScore(playerName: string, finalScore: number, finalTime: number) {
  if (finalScore <= 0) return
  
  const scoresStr = localStorage.getItem('gemcave_scores')
  let scores: HighScore[] = scoresStr ? JSON.parse(scoresStr) : []
  
  // Add new score
  const newEntry: HighScore = {
    name: playerName || `Guest_${Date.now().toString().slice(-4)}`,
    score: finalScore,
    time: finalTime,
    date: new Date().toLocaleDateString()
  }
  
  scores.push(newEntry)
  
  // Sort and keep top 10
  scores.sort((a, b) => b.score - a.score)
  scores = scores.slice(0, 10)
  
  localStorage.setItem('gemcave_scores', JSON.stringify(scores))
}

export function GameOverOverlay() {
  const setScreen = useGameStore((s) => s.setScreen)
  const score = useGameStore((s) => s.score)
  const totalScore = useGameStore((s) => s.totalScore)
  const totalTime = useGameStore((s) => s.totalTime)
  const restartLevel = useGameStore((s) => s.restartLevel)
  const diamondsCollected = useGameStore((s) => s.diamondsCollected)
  
  const [name, setName] = useState(`Guest_${Date.now().toString().slice(-4)}`)

  useEffect(() => {
    SoundManager.stopMusic()
    SoundManager.playGameOverMusic()
  }, [])

  const handleAction = (action: () => void) => {
    saveHighScore(name, totalScore, totalTime)
    SoundManager.stopMusic()
    SoundManager.playMenuMusic()
    action()
  }

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="overlay-card game-over"
        initial={{ scale: 0.5, y: 50 }}
        animate={{ scale: 1, y: 0 }}
        transition={{ type: 'spring', damping: 15 }}
      >
        <div className="overlay-icon">💀</div>
        <h2 className="overlay-title game-over-title">GAME OVER</h2>
        
        <div className="name-input-container">
          <label>Your Name</label>
          <input 
            type="text" 
            value={name} 
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter name..."
            maxLength={15}
          />
        </div>

        <div className="overlay-stats">
          <div className="stat-row">
            <span>💎 Gems Collected</span>
            <span className="stat-value">{diamondsCollected}</span>
          </div>
          <div className="stat-row">
            <span>⭐ Level Score</span>
            <span className="stat-value">{score}</span>
          </div>
          <div className="stat-row total">
            <span>🏆 Total Score</span>
            <span className="stat-value">{totalScore}</span>
          </div>
        </div>
        <div className="overlay-buttons">
          <motion.button
            className="overlay-btn retry"
            onClick={() => {
              SoundManager.playMenuSelect()
              SoundManager.stopMusic()
              handleAction(restartLevel)
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            🔄 Try Again
          </motion.button>
          <motion.button
            className="overlay-btn menu"
            onClick={() => handleAction(() => setScreen('menu'))}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            🏠 Menu
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export function LevelCompleteOverlay() {
  const setScreen = useGameStore((s) => s.setScreen)
  const score = useGameStore((s) => s.score)
  const totalScore = useGameStore((s) => s.totalScore)
  const timeRemaining = useGameStore((s) => s.timeRemaining)
  const currentLevel = useGameStore((s) => s.currentLevel)
  const startLevel = useGameStore((s) => s.startLevel)
  const diamondsCollected = useGameStore((s) => s.diamondsCollected)

  const timeBonus = timeRemaining * 10
  const hasNextLevel = levels.some((l) => l.id === currentLevel + 1)
  
  const totalTime = useGameStore((s) => s.totalTime)
  
  const [name, setName] = useState(`Guest_${Date.now().toString().slice(-4)}`)

  useEffect(() => {
    SoundManager.stopMusic()
    SoundManager.playLevelCompleteMusic()
  }, [])

  const handleAction = (action: () => void) => {
    // ONLY save if it's the absolute end (no next level)
    if (!hasNextLevel) {
      saveHighScore(name, totalScore, totalTime)
    }
    SoundManager.stopMusic()
    SoundManager.playMenuMusic()
    action()
  }

  return (
    <motion.div
      className="overlay-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="overlay-card level-complete"
        initial={{ scale: 0.5, rotate: -5 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: 'spring', damping: 12 }}
      >
        <div className="celebration-particles">
          {Array.from({ length: 12 }).map((_, i) => (
            <motion.div
              key={i}
              className="confetti"
              initial={{ y: 0, x: 0, opacity: 1 }}
              animate={{
                y: [0, -100 - Math.random() * 100],
                x: [(Math.random() - 0.5) * 200],
                opacity: [1, 0],
                rotate: [0, 360 * (Math.random() > 0.5 ? 1 : -1)],
              }}
              transition={{
                duration: 1.5 + Math.random(),
                delay: Math.random() * 0.5,
                repeat: Infinity,
                repeatDelay: Math.random() * 2,
              }}
              style={{
                background: ['#00bfff', '#50c878', '#e0115f', '#ffd700', '#ff69b4'][
                  Math.floor(Math.random() * 5)
                ],
              }}
            />
          ))}
        </div>

        <div className="overlay-icon">🎉</div>
        <h2 className="overlay-title complete-title">LEVEL COMPLETE!</h2>

        {!hasNextLevel && (
           <div className="name-input-container">
            <label>You Beat the Game! Your Name:</label>
            <input 
              type="text" 
              value={name} 
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter name..."
              maxLength={15}
            />
          </div>
        )}

        <div className="overlay-stats">
          <div className="stat-row">
            <span>💎 Gems Collected</span>
            <span className="stat-value">{diamondsCollected}</span>
          </div>
          <div className="stat-row">
            <span>⭐ Level Score</span>
            <span className="stat-value">{score}</span>
          </div>
          <div className="stat-row">
            <span>⏱️ Time Bonus</span>
            <span className="stat-value bonus">+{timeBonus}</span>
          </div>
          <div className="stat-row total">
            <span>🏆 Total Score</span>
            <span className="stat-value">{totalScore}</span>
          </div>
        </div>

        <div className="overlay-buttons">
          {hasNextLevel ? (
            <motion.button
              className="overlay-btn next"
              onClick={() => {
                SoundManager.playMenuSelect()
                SoundManager.stopMusic()
                startLevel(currentLevel + 1)
              }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              ➡️ Next Level
            </motion.button>
          ) : (
            <motion.button
              className="overlay-btn retry"
              onClick={() => handleAction(() => setScreen('menu'))}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              🏆 Save & Exit
            </motion.button>
          )}
          
          <motion.button
            className="overlay-btn menu"
            onClick={() => {
              SoundManager.playMenuClick()
              SoundManager.stopMusic()
              SoundManager.playMenuMusic()
              setScreen('menu')
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            🏠 Menu
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  )
}

export function ScoresScreen() {
  const setScreen = useGameStore((s) => s.setScreen)
  const totalScore = useGameStore((s) => s.totalScore)
  const [scores, setScores] = useState<HighScore[]>([])

  // Load scores from localStorage
  useEffect(() => {
    const scoresStr = localStorage.getItem('gemcave_scores')
    if (scoresStr) {
      setScores(JSON.parse(scoresStr))
    }
  }, [])

  const handleClearScores = () => {
    if (window.confirm('Clear all high scores forever?')) {
      localStorage.removeItem('gemcave_scores')
      setScores([])
    }
  }

  return (
    <div className="menu-container">
      <motion.div
        className="overlay-card scores-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2 className="section-title">🏆 High Scores</h2>

        {totalScore > 0 && (
          <div className="current-score">
            Current Run: <span>{totalScore}</span>
          </div>
        )}

        {scores.length > 0 ? (
          <div className="scores-list">
            {scores
              .sort((a, b) => b.score - a.score)
              .slice(0, 10)
              .map((s, i) => (
                <div key={i} className={`score-entry ${i < 3 ? 'top-three' : ''}`}>
                  <span className="score-rank">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                  </span>
                  <div className="score-name-box">
                    <div className="score-name">{s.name}</div>
                    <div className="score-date text-xs opacity-60">
                      {s.date} • {formatTime(s.time || 0)}
                    </div>
                  </div>
                  <span className="score-value">{s.score}</span>
                </div>
              ))}
          </div>
        ) : (
          <p className="no-scores">No scores yet. Start playing!</p>
        )}

        <div className="scores-actions">
          <motion.button
            className="menu-btn back-btn"
            onClick={() => { SoundManager.playMenuClick(); setScreen('menu') }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            ← Back
          </motion.button>
          
          <motion.button
            className="clear-scores-btn"
            onClick={handleClearScores}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            🗑️ Clear
          </motion.button>
        </div>
      </motion.div>
    </div>
  )
}
