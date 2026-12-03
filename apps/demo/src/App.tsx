import { useState } from 'react'
import { GameScreen } from './game/GameScreen'
import type { GameConfig } from './game/types'
import { SetupScreen } from './setup/SetupScreen'

type Screen = { name: 'setup' } | { name: 'game'; config: GameConfig }

function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'setup' })

  return (
    <div className="app">
      <header className="app-header">
        <h1>Dots &amp; Boxes</h1>
        <p className="muted">Seven AI players, from random taps to chain control.</p>
      </header>
      <main>
        {screen.name === 'setup' ? (
          <SetupScreen onStart={(config) => setScreen({ name: 'game', config })} />
        ) : (
          <GameScreen
            key={`${screen.config.rows}x${screen.config.cols}-${screen.config.playerA.kind}-${screen.config.playerB.kind}`}
            config={screen.config}
            onExit={() => setScreen({ name: 'setup' })}
          />
        )}
      </main>
      <footer className="app-footer muted">
        Draw lines between dots — complete a box to claim it and move again.
      </footer>
    </div>
  )
}

export default App
