import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  // Expose GAME_MODE (in addition to the default VITE_ prefix) to client code
  envPrefix: ['VITE_', 'GAME_MODE'],
})