import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useGameStore } from '../game/store'

export function InventoryPanel() {
  const dynamite = useGameStore((s) => s.player.dynamite)
  const inventoryBombs = useGameStore((s) => s.player.inventoryBombs)
  const hasGoldenPickaxe = useGameStore((s) => s.player.hasGoldenPickaxe)
  const goldenPickaxeEquipped = useGameStore((s) => s.player.goldenPickaxeEquipped)
  const setScreen = useGameStore((s) => s.setScreen)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'i' || e.key === 'Escape') {
        setScreen('playing')
      }
      if (e.key.toLowerCase() === 'r') {
        useGameStore.getState().restockBombs()
      }
      if (e.key.toLowerCase() === 'g') {
        useGameStore.getState().togglePickaxe()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setScreen])

  let pickaxeStatus = 'NONE'
  let pickaxeColor = '#6b6b80'
  if (hasGoldenPickaxe) {
    pickaxeStatus = goldenPickaxeEquipped ? 'EQUIPPED' : 'STORED'
    pickaxeColor = goldenPickaxeEquipped ? '#00e5ff' : '#FFD700'
  }

  const dynamiteColor = dynamite === 0 ? '#ff3742' : '#00e5ff'
  const storedBombsColor = inventoryBombs === 0 ? '#6b6b80' : '#ffffff'

  return (
    <motion.div
      style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(10, 14, 23, 0.85)',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 100,
        backdropFilter: 'blur(4px)'
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        style={{
          border: '2px solid #00e5ff',
          borderRadius: '12px',
          backgroundColor: '#0a0e17',
          padding: '2rem',
          minWidth: '450px',
          boxShadow: '0 0 20px rgba(0, 229, 255, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch'
        }}
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
      >
        <h2 style={{ textAlign: 'center', marginBottom: '2rem', color: '#ffd700', fontSize: '1.5rem', textShadow: '2px 2px 0px #000' }}>INVENTORY</h2>
        
        {/* Row 1: Bombs (hand) */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          backgroundColor: '#131826', border: '1px solid #1f2937', borderRadius: '8px', padding: '1rem', marginBottom: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', color: '#fff', fontSize: '0.9rem' }}>
            <span style={{ fontSize: '1.2rem', transform: 'rotate(-45deg)' }}>🧨</span> Bombs (hand)
          </div>
          <div style={{ color: dynamiteColor, fontSize: '0.9rem' }}>{dynamite}/4</div>
        </div>

        {/* Row 2: Bombs (stored) */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          backgroundColor: '#131826', border: '1px solid #1f2937', borderRadius: '8px', padding: '1rem', marginBottom: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', color: '#fff', fontSize: '0.9rem' }}>
            <span style={{ fontSize: '1.2rem' }}>📦</span> Bombs (stored)
          </div>
          <div style={{ color: storedBombsColor, fontSize: '0.9rem' }}>{inventoryBombs}</div>
        </div>

        {/* Row 3: Golden Pickaxe */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          backgroundColor: '#131826', border: '1px solid #1f2937', borderRadius: '8px', padding: '1rem', marginBottom: '2rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', color: '#fff', fontSize: '0.9rem' }}>
            <span style={{ fontSize: '1.2rem' }}>⛏️</span> Golden Pickaxe
          </div>
          <div style={{ color: pickaxeColor, fontSize: '0.9rem' }}>{pickaxeStatus}</div>
        </div>

        <div style={{ textAlign: 'center', fontSize: '0.65rem', color: '#6b6b80', lineHeight: '2', marginBottom: '2rem' }}>
          [R] Restock bombs • [G] Toggle pickaxe<br/>
          [I] Close inventory
        </div>

        <button
          onClick={() => setScreen('playing')}
          style={{
            backgroundColor: 'transparent',
            color: '#00e5ff',
            border: '2px solid #00e5ff',
            borderRadius: '8px',
            padding: '1rem',
            fontFamily: 'inherit',
            fontSize: '1rem',
            cursor: 'pointer',
            textShadow: '0 0 5px rgba(0, 229, 255, 0.5)',
            boxShadow: 'inset 0 0 10px rgba(0, 229, 255, 0.1)',
            transition: 'all 0.2s ease'
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.backgroundColor = 'rgba(0, 229, 255, 0.1)';
            e.currentTarget.style.boxShadow = '0 0 15px rgba(0, 229, 255, 0.3), inset 0 0 10px rgba(0, 229, 255, 0.2)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
            e.currentTarget.style.boxShadow = 'inset 0 0 10px rgba(0, 229, 255, 0.1)';
          }}
        >
          CLOSE
        </button>
      </motion.div>
    </motion.div>
  )
}
