import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('dist', { recursive: true });
await build({entryPoints:['src/main.js'], bundle:true, minify:true, format:'esm', target:'es2020', outfile:'dist/game.js'});
const read = file => readFileSync(file, 'utf8');
// Embed the two alpha-compressed menu assets in both builds. Everything
// the player needs stays available when opening Alloy.html from disk.
const wire = await build({entryPoints:['src/wired-entry.mjs'], bundle:true, minify:true,
  format:'iife', target:'es2020', write:false});
const page = read('index.html')
  .replace('<!-- alloy-wired -->', () => '<script id="alloy-wire">'+wire.outputFiles[0].text+'</script>')
  .replace('<!-- alloy-theme -->', () => '<style>' + read('src/theme.css') + '\n' + read('src/interface/quicksilver.css') + '</style>')
  .replace(/src="src\/interface\/(alloy|play)\.webp"/g, (_,name) =>
    'src="data:image/webp;base64,' + readFileSync('src/interface/'+name+'.webp').toString('base64') + '"');
// A returning phone must get the input code that matches the new HUD.
const version = createHash('sha256').update(readFileSync('dist/game.js')).digest('hex').slice(0,12);
writeFileSync('dist/index.html', page.replace("import('./game.js')", `import('./game.js?v=${version}')`));
// A classic script in an isolated scope also works from file:// with no server.
const game = read('dist/game.js').replace(/<\/script/gi, '<\\/script');
const single = page.replace(/<script type="module">[\s\S]*?<\/script>/,
  () => '<script>window.alloyWire.gate.then(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{\n"use strict";\n'+game+'\n})));</script>');
writeFileSync('dist/Alloy.html', single);
console.log('Built dist/index.html and standalone dist/Alloy.html');
