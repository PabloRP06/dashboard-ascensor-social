// vite.config.js
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  plugins: [svelte()],
  server: {
    // 1. Puerto de desarrollo del frontend
    port: 5173, 
    
    // 2. Configuración del proxy
    proxy: {
      // Cuando el frontend pida una URL que empiece por /api
      '/api': {
        // Redirige la petición al servidor Express
        target: 'http://localhost:3033', 
        changeOrigin: true,
        secure: false, // Necesario si no estás usando HTTPS
      }
    }
  }
});