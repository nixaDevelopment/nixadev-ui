import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Конфигурация для демо-стенда. Сборка библиотеки выполняется отдельно
// через `npm run build:lib` (tsup + tailwindcss CLI) в папку dist/.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist-demo',
  },
});
