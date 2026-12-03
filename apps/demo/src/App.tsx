import { useState } from 'react'
import type { Move } from '@dots-and-boxes/core'
import { GameScreen } from './game/GameScreen'
import type { GameConfig } from './game/types'
import { decodeGameLink } from './game/share'
import { SetupScreen } from './setup/SetupScreen'

type Screen =
  { name: 'setup' } | { name: 'game'; config: GameConfig; initialMoves: Move[]; key: number }

function initialScreen(): Screen {
  const shared = decodeGameLink(window.location.hash)
  if (shared !== null) {
    return { name: 'game', config: shared.config, initialMoves: shared.moves, key: 0 }
  }
  return { name: 'setup' }
}

function App() {
  const [screen, setScreen] = useState<Screen>(initialScreen)

  return (
    <div className="app">
      <header className="app-header">
        <h1>Dots &amp; Boxes</h1>
        <p className="muted">Eight AIs, from random taps to chain control.</p>
      </header>
      <main>
        {screen.name === 'setup' ? (
          <SetupScreen
            onStart={(config) =>
              setScreen((prev) => ({
                name: 'game',
                config,
                initialMoves: [],
                key: prev.name === 'game' ? prev.key + 1 : 0,
              }))
            }
          />
        ) : (
          <GameScreen
            key={screen.key}
            config={screen.config}
            initialMoves={screen.initialMoves}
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
