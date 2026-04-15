import { useEffect, useState, useCallback, useRef } from 'react'
import { virtualInput } from '../game/scenes/GameScene'
import { useGameStore } from '../game/store'
import '../styles/TouchControls.css'

function isTouchDevice() {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0
}

type DirKey = 'up' | 'down' | 'left' | 'right'

export function TouchControls() {
  const [visible, setVisible] = useState(false)
  const screen = useGameStore((s) => s.screen)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    setVisible(isTouchDevice())
  }, [])

  const startDir = useCallback((dir: DirKey) => {
    virtualInput[dir] = true
    if (intervalRef.current) clearInterval(intervalRef.current)
    intervalRef.current = setInterval(() => {
      virtualInput[dir] = true
    }, 80)
  }, [])

  const stopDir = useCallback((dir: DirKey) => {
    virtualInput[dir] = false
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }, [])

  const fireAction = useCallback((key: 'space' | 'b' | 'pause') => {
    virtualInput[key] = true
  }, [])

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [])

  if (!visible) return null
  if (screen !== 'playing') return null

  return (
    <div className="touch-controls">
      <div className="touch-dpad">
        <button
          className="touch-btn dpad-up"
          onTouchStart={(e) => { e.preventDefault(); startDir('up') }}
          onTouchEnd={() => stopDir('up')}
          onTouchCancel={() => stopDir('up')}
        >▲</button>
        <button
          className="touch-btn dpad-left"
          onTouchStart={(e) => { e.preventDefault(); startDir('left') }}
          onTouchEnd={() => stopDir('left')}
          onTouchCancel={() => stopDir('left')}
        >◄</button>
        <div className="dpad-center" />
        <button
          className="touch-btn dpad-right"
          onTouchStart={(e) => { e.preventDefault(); startDir('right') }}
          onTouchEnd={() => stopDir('right')}
          onTouchCancel={() => stopDir('right')}
        >►</button>
        <button
          className="touch-btn dpad-down"
          onTouchStart={(e) => { e.preventDefault(); startDir('down') }}
          onTouchEnd={() => stopDir('down')}
          onTouchCancel={() => stopDir('down')}
        >▼</button>
      </div>

      <div className="touch-actions">
        <button
          className="touch-btn action-pickaxe"
          onTouchStart={(e) => { e.preventDefault(); fireAction('space') }}
          title="Picareta"
        >⛏️</button>
        <button
          className="touch-btn action-dynamite"
          onTouchStart={(e) => { e.preventDefault(); fireAction('b') }}
          title="Dinamite"
        >🧨</button>
        <button
          className="touch-btn action-pause"
          onTouchStart={(e) => { e.preventDefault(); fireAction('pause') }}
          title="Pausar"
        >⏸️</button>
      </div>
    </div>
  )
}
