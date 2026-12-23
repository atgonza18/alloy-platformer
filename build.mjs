// Bundles src/game.js and puts it between page.html and tail.html as index.html, the file the browser opens.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'fs';
import { fileURLToPath } from 'url';
const at = name => fileURLToPath(new URL(name, import.meta.url));
const out = await build({ entryPoints: [at('src/game.js')], bundle: true, minify: true, format: 'esm', target: 'es2020', legalComments: 'none', write: false });
const game = out.outputFiles[0].text.replaceAll('</script', '<\\/script').replaceAll('</Script', '<\\/Script');
writeFileSync(at('index.html'), readFileSync(at('page.html'), 'utf8')
  + '<!-- three.js, Copyright 2010-2026 Three.js Authors, MIT -->\n'
  + '<script>window.alloyWire.gate.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{\n"use strict";\n' + game + '\n})));</script>\n'
  + readFileSync(at('tail.html'), 'utf8'));
console.log('built index.html');
