import { useGameStore } from './game/store'
import { MenuScreen, LevelSelectScreen, CharacterSelectScreen, DifficultySelectScreen, HelpScreen, SettingsScreen } from './components/MenuScreen'
import { HUD } from './components/HUD'
import { GameOverOverlay, LevelCompleteOverlay, ScoresScreen } from './components/Overlays'
import { GameCanvas } from './components/GameCanvas'
import { InventoryPanel } from './components/InventoryPanel'
import { TouchControls } from './components/TouchControls'
import './App.css'

function App() {
  const screen = useGameStore((s) => s.screen)
  const levelSession = useGameStore((s) => s.levelSession)

  return (
    <div className="game-app">
      {/* Game layout wraps canvas and HUD in a flex column */}
      {(screen === 'playing' || screen === 'inventory' || screen === 'gameOver' || screen === 'levelComplete') && (
        <div className="game-layout" key={levelSession}>
          <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
            <GameCanvas />
            <TouchControls />
          </div>
          <HUD />
        </div>
      )}

      {/* Screen overlays */}
      {screen === 'menu' && <MenuScreen />}
      {screen === 'characterSelect' && <CharacterSelectScreen />}
      {screen === 'levelSelect' && <LevelSelectScreen />}
      {screen === 'help' && <HelpScreen />}
      {screen === 'settings' && <SettingsScreen />}
      {screen === 'inventory' && <InventoryPanel />}
      {screen === 'gameOver' && <GameOverOverlay />}
      {screen === 'levelComplete' && <LevelCompleteOverlay />}
      {screen === 'scores' && <ScoresScreen />}
      {screen === 'difficultySelect' && <DifficultySelectScreen />}
    </div>
  )
}

export default App
