// Embed the same measurements for viewing the slider offline via file://.
const fs=require('node:fs');
const result=require('../comparison/results.json');
const path='comparison/index.html';
const html=fs.readFileSync(path,'utf8');
const text=JSON.stringify(result).replace(/</g,'\\u003c');
const marker=/<script type="application\/json" id="capture">.*?<\/script>/s;
if(!marker.test(html))throw Error('Comparison data block missing');
fs.writeFileSync(path, html.replace(marker,()=>'<script type="application/json" id="capture">'+text+'</script>'));
