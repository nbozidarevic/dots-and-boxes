import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import 'dots-and-boxes-ai/board.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
