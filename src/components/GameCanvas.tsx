import { useEffect, useRef } from 'react'
import { createPhaserGame } from '../game/PhaserGame'
import Phaser from 'phaser'

export function GameCanvas() {
  const containerRef = useRef<HTMLDivElement>(null)
  const gameRef = useRef<Phaser.Game | null>(null)

  useEffect(() => {
    if (!containerRef.current || gameRef.current) return

    // Explicitly clear container to prevent duplicates during quick remounts
    containerRef.current.innerHTML = ''
    gameRef.current = createPhaserGame(containerRef.current)

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true)
        gameRef.current = null
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      style={{
        flex: 1,
        position: 'relative',
        background: '#0a0a1a',
        zIndex: 1,
        overflow: 'hidden'
      }}
    />
  )
}
