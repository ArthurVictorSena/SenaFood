import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // react(): entende JSX/TSX e recarrega a tela ao salvar
  // tailwindcss(): gera só o CSS das classes que você realmente usar
  plugins: [react(), tailwindcss()],
})
