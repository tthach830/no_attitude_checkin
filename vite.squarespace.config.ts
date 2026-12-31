import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      'sql.js': path.resolve(__dirname, 'src/squarespace/sqlJsCdnShim.ts'),
    },
  },
  build: {
    outDir: 'dist-squarespace',
    emptyOutDir: true,
    cssCodeSplit: false,
    minify: 'esbuild',
    sourcemap: false,
    rollupOptions: {
      input: path.resolve(__dirname, 'src/squarespace/mount.tsx'),
      external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/client', 'papaparse'],
      output: {
        format: 'es',
        entryFileNames: 'mount.js',
        assetFileNames: 'mount[extname]',
        inlineDynamicImports: true,
        paths: {
          react: 'https://esm.sh/react@19.0.0',
          'react/jsx-runtime': 'https://esm.sh/react@19.0.0/jsx-runtime',
          'react-dom': 'https://esm.sh/react-dom@19.0.0',
          'react-dom/client': 'https://esm.sh/react-dom@19.0.0/client',
          papaparse: 'https://esm.sh/papaparse@5.5.2',
        },
      },
    },
  },
});
