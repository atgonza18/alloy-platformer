// Exercise the standalone payload and the slider logic without a GPU.
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {Script} from 'node:vm';
import {createHash} from 'node:crypto';

const read=path=>readFileSync(path,'utf8');
const web=read('dist/index.html');
const bundle=read('dist/game.js');
const single=read('dist/Alloy.html');
const version=createHash('sha256').update(bundle).digest('hex').slice(0,12);
assert.ok(web.includes(`import('./game.js?v=${version}')`) && web.includes('id="turn"'));
assert.ok(single.includes(bundle.replace(/<\/script/gi,'<\\/script')));
assert.ok(!single.includes('src="./game.js"'));
assert.ok(single.includes(read('src/theme.css')));
for (const html of [web,single]){
  assert.ok(html.includes(read('src/interface/quicksilver.css')));
  for(const name of ['alloy','play']){
    const data=readFileSync('src/interface/'+name+'.webp').toString('base64');
    assert.ok(html.includes('data:image/webp;base64,'+data));
  }
  const ids=[...html.slice(0,html.indexOf('<script')).matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,new Set(ids).size,'unique UI IDs');
  for(const id of ['btn-controls','btn-play','options','btn-resume','core-stars','forms'])assert.ok(ids.includes(id));
}
const inline=single.match(/<script>([\s\S]*)<\/script>/);
assert.ok(inline);
new Script(inline[1]);
console.log('Standalone contains the live game bundle and UI.');

const comparison=read('comparison/index.html');
const json=comparison.match(/id="capture">([^<]*)<\/script>/)[1];
assert.deepEqual(JSON.parse(json),JSON.parse(read('comparison/results.json')));
const program=new Script(comparison.split('<script>')[1].split('</script>')[0]);
const element=()=>({
  dataset:{},value:'39',textContent:'',
  style:{setProperty(name,value){this[name]=value;}},
  setAttribute(name,value){this[name]=value;},
  replaceChildren(...parts){this.textContent=parts.map(p=>p.textContent||p).join('');}
});
for(const protocol of ['file:','http:']){
  const elements={};
  for(const m of comparison.matchAll(/\bid="([a-zA-Z0-9-]+)"/g))elements[m[1]]=element();
  for(const [group,name] of Object.entries({choose:'cut',scene:'view',mode:'mode',baseline:'base'})){
    const choices=[...comparison.matchAll(new RegExp('data-'+name+'="(.*?)"','g'))].map(m=>({...element(),dataset:{[name]:m[1]}}));
    elements[group].querySelectorAll=()=>choices;
  }
  elements.capture.textContent=json;
  const document={getElementById:id=>elements[id],createElement:element};
  program.runInNewContext({document,location:{protocol,search:'?hero=1'},URLSearchParams});
  if(protocol==='file:')assert.equal(elements.play.href,'../dist/Alloy.html');
  const buttons=group=>elements[group].querySelectorAll();
  for(const mode of buttons('mode')){
    mode.onclick();
    for(const scene of buttons('scene')){
      if(scene.hidden)continue;
      scene.onclick();
      for(const baseline of buttons('baseline')){
        if(!elements['baseline-row'].hidden)baseline.onclick();
        for(const side of ['before','after']){
          const image=elements[side];
          assert.ok(image.alt.length>1);
          assert.ok(statSync('comparison/'+image.src).size>1000,image.src);
        }
        if(+scene.dataset.view)assert.ok(elements.calls.textContent.includes('→'));
      }
      for(const btn of buttons('choose')){
        btn.onclick();
        assert.equal(elements.frame.style['--cut'],btn.dataset.cut+'%');
      }
    }
  }
}
console.log('Passed embedded data, scene, device, reference and slider checks for HTTP and file mode.');
