import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './app/App'
import { handleCallback } from './services/sync/authService'
import './styles/index.css'

const root = createRoot(document.getElementById('root')!)

// Finish any pending Cognito sign-in before the app renders.
handleCallback().finally(() => {
  root.render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>
  )
})
