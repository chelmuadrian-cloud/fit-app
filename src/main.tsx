import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { demarrerNavigation } from './navigation'
import './style.css'

demarrerNavigation()

createRoot(document.getElementById('app')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
