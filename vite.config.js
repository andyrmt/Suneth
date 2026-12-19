import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Avertissement « fichier trop gros » : relevé à 1 300 Ko (React + Firebase
    // pèsent déjà lourd). Les pages et les langues sont chargées à la demande.
    chunkSizeWarningLimit: 1300,
  },
})