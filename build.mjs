import { build } from 'esbuild';
import { copyFileSync, mkdirSync } from 'fs';
mkdirSync('dist', { recursive: true });
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: 'dist/game.js' });
copyFileSync('index.html', 'dist/index.html');
console.log('built');
