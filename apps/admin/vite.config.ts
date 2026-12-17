import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // O cliente usa a porta 5173; o admin fica na 5174 para os dois
  // poderem rodar ao mesmo tempo.
  server: { port: 5174 },
})
