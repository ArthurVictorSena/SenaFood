import { MotionConfig } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.tsx'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* BrowserRouter: liga a navegação entre páginas pelo endereço da URL */}
    <BrowserRouter>
      {/* reducedMotion="user": se a pessoa desativou animações no sistema
          (acessibilidade), o Motion respeita e não anima. */}
      <MotionConfig reducedMotion="user">
        <App />
      </MotionConfig>
    </BrowserRouter>
  </StrictMode>,
)
