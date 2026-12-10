import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

const ENV_DIR = fileURLToPath(new URL('../..', import.meta.url));

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, ENV_DIR, '');
  const apiUrl = env.API_URL;

  if (command === 'serve' && !apiUrl) {
    throw new Error('Environment variable API_URL is not set');
  }

  return {
    envDir: ENV_DIR,
    plugins: [react(), tailwindcss()],
    server: {
      proxy: apiUrl ? { '/api': apiUrl } : undefined,
    },
  };
});
