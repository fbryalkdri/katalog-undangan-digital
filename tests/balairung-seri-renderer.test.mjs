import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/adat/balairung-seri/',import.meta.url);
const {visibleConfig,visibleSections}=await import(new URL('src/lib/presentation.mjs',theme));
const sample=JSON.parse(fs.readFileSync(new URL('invitation.config.json',theme),'utf8'));
const runtime=createRequire(new URL('../resources/js/build/package.json',import.meta.url));
const ts=runtime('typescript'),React=runtime('react'),{renderToStaticMarkup}=runtime('react-dom/server');
const display=staticDressCodeRuntime(React,runtime('react/jsx-runtime'));
const modules=new Map();
function load(file){
  if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
  if(modules.has(file))return modules.get(file).exports;
  const module={exports:{}};modules.set(file,module);
  const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file.replace(/\.mjs$/,'.ts'),compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true,target:ts.ScriptTarget.ES2022}}).outputText;
  function require(name){
    if(name==='react/jsx-runtime')return display;
    if(!name.startsWith('.'))return runtime(name);
    const base=path.resolve(path.dirname(file),name),target=[base,base+'.ts',base+'.tsx',base+'.mjs',base+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/balairung-seri'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');
const section=(html,id)=>html.split(`data-slide-id="${id}"`)[1].split('data-slide-id=')[0];
const {journeyRun,aim,travelAt,pagesOf}=load(fileURLToPath(new URL('src/lib/journey.ts',theme)));
const plain=value=>JSON.parse(JSON.stringify(value));

test('Balairung Seri exposes all fourteen Warisan sections and never caps the gallery',()=>{
  const content=structuredClone(sample);content.gallery=Array.from({length:53},(_,i)=>({src:`/photo-${i}.jpg`,alt:`Photo ${i}`}));
  assert.equal(visibleSections(content,'/video.webm').length,14);assert.equal(visibleConfig(content).gallery.length,53);
  assert.equal(new Set([...render(content).matchAll(/data-photo="(\d+)"/g)].map(match=>match[1])).size,53);
});

test('lower package rights cannot be enabled through section flags or media',()=>{
  const content=structuredClone(sample);content.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(content,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`),id);
  assert.match(html,/data-ambient="off"/);
});

test('every piece of artwork is an original render whose metadata matches the shipped file',async()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8')),sharp=runtime('sharp');
  const stationery=fs.readFileSync(new URL('src/components/Stationery.tsx',theme),'utf8');
  const sizes=JSON.parse(/sizes:begin[^\n]*\n[^=]*=(\{.*\});/.exec(stationery)[1]),names=[...stationery.split('export type Art=')[1].split(';')[0].matchAll(/'(bs-[a-z-]+)'/g)].map(match=>match[1]);
  assert.ok(names.length>=4);
  for(const name of [...names,'bs-court','bs-court-wide','bs-hall','bs-hall-wide','bs-door','bs-shutter','bs-songket']){
    const key=`images/${name}.webp`,entry=manifest.assets[key],file=fs.readFileSync(new URL('public/'+key,theme)),{format,width,height,hasAlpha}=await sharp(file).metadata();
    assert.ok(entry,name);assert.match(entry.source,/^Original ImageGen illustration for Balairung Seri/,name);assert.equal(entry.licenseStatus,'contoh-owned',name);
    assert.equal(createHash('sha256').update(file).digest('hex'),entry.sha256,name);assert.equal(format,'webp',name);
    if(sizes[name]){assert.deepEqual(sizes[name],[width,height],name);assert.equal(hasAlpha,true,name);}else assert.ok(!names.includes(name),name);
  }
});

test('all sections render in both languages with real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    assert.match(html,/<video[^>]*controls=""/);assert.match(html,/<form/);assert.match(html,/calendar\.google\.com/);assert.match(html,/instagram\.com\/intan.contoh/);
    assert.doesNotMatch(html,/src=""|\/assets\/renderers\/(?!balairung-seri)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('customer media stays empty and hostile names and addresses are rendered safely',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.events.akad.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|bs-photo-(?:couple|bride|groom|walk|seated|hands|laugh|window|river|cafe)|<audio|<video/);assert.match(html,/&lt;script&gt;/);assert.match(section(html,'couple'),/>H<\/span>/,'a missing portrait shows the initial');
});

test('the opening shows the same panel as the invitation in front of two doors, and the frame wakes for wheel and touch',()=>{
  const opening=fs.readFileSync(new URL('../resources/views/components/balairung-seri-opening-scene.blade.php',import.meta.url),'utf8'),html=render(structuredClone(sample));
  for(const name of ['bs-crest','bs-button']){assert.ok(html.includes(name),name);assert.ok(opening.includes(name),name);}
  assert.equal((opening.match(/bs-door\.webp/g)||[]).length,2);
  assert.match(section(html,'cover'),/Sabtu, 4 September 2027/);assert.match(css,/animation:bs-wake/);
});

test('without a camera every stop is still in the page, in reading order',()=>{
  const html=render(structuredClone(sample));
  assert.deepEqual([...html.matchAll(/data-bs-station="([^"]+)"/g)].map(match=>match[1]),['cover','greeting','quote','bride','groom','date','akad','resepsi']);
  for(const person of [sample.couple.bride,sample.couple.groom]){assert.ok(html.includes(person.parents));assert.ok(html.includes(person.photo));}
});

test('a long text becomes several cards and loses no word',()=>{
  const verse='Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan untukmu. '.repeat(12).trim(),pages=plain(pagesOf(verse));
  assert.ok(pages.length>2);assert.ok(pages.every(page=>page.length<=290));assert.equal(pages.join(' '),verse);
  assert.equal(plain(pagesOf('kata '.repeat(200))).join(' ').split(' ').length,200);assert.deepEqual(plain(pagesOf('')),[]);
});

test('a small scroll means the next stop, going back the previous one, and the journey only runs over what comes first',()=>{
  assert.equal(aim(0,1,8),0);assert.equal(aim(.12,1,8),1);assert.equal(aim(2.88,-1,8),2);assert.equal(aim(3.001,1,8),3);assert.equal(aim(9,1,8),7);assert.equal(aim(-1,-1,8),0);assert.equal(aim(2.4,0,8),2);
  assert.equal(travelAt(-5,[0,1000,2000]),0);assert.equal(travelAt(1500,[0,1000,2000]),1.5);assert.equal(travelAt(9000,[0,1000,2000]),2);
  assert.deepEqual(plain(journeyRun(['cover','greeting','gallery','akad'])),['cover','greeting']);assert.deepEqual(plain(journeyRun(['cover','akad'])),['cover','akad']);
});

test('attire is dyed only in safe colours from the couple',()=>{
  const c=structuredClone(sample);c.dressCode={theme:'Soft <ivory>',description:'Pilihan keluarga.',colors:[{name:'Ivory',hex:'#EFE6D6'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const html=section(render(c),'dresscode');
  assert.match(html,/Soft &lt;ivory&gt;/);assert.match(html,/Neon/);assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,1);assert.match(html,/--dye:#EFE6D6/);assert.doesNotMatch(html,/Unsafe|javascript:/);
});

test('every reveal has a choreography, and motion can be switched off completely',()=>{
  const html=render(structuredClone(sample));
  for(const kind of new Set([...html.matchAll(/data-bs-reveal="([^"]+)"/g)].map(match=>match[1])))assert.ok(css.includes(`[data-bs-reveal=${kind}]`),kind);
  assert.match(css,/prefers-reduced-motion:reduce/);assert.match(fs.readFileSync(new URL('public/opening.css',theme),'utf8'),/prefers-reduced-motion:reduce/);
  const still=render(structuredClone(sample),{style:{animation:false}});assert.match(still,/data-animation="off"/);assert.doesNotMatch(still,/bs-stage/);
});

const world=load(fileURLToPath(new URL('src/lib/world.ts',theme)));
test('the guest only comes closer, and the hall takes over from the courtyard exactly once',()=>{
  const kinds=['cover','greeting','quote','bride','groom','date','akad','resepsi'],poses=plain(world.posesOf(kinds));
  assert.ok(poses[0].court<poses[1].court&&poses[1].court<poses[2].court&&poses[2].court<poses[3].court);
  assert.deepEqual(poses.map(pose=>pose.inside),[0,0,0,1,1,1,1,1]);assert.ok(world.enters(poses[2],poses[3])&&!world.enters(poses[3],poses[4]));
  for(const pose of poses)assert.ok(Math.abs(pose.x)<=(pose.hall-1)*50,'a step aside never uncovers the edge of the photograph');
  let last=poses[2];
  for(let f=0;f<=1.0001;f+=.02){
    const at=world.between(poses[2],poses[3],f),back=world.between(poses[3],poses[2],1-f);
    assert.ok(at.court>=last.court-1e-9&&at.inside>=last.inside-1e-9);last=at;
    for(const key of ['court','hall','x','inside'])assert.ok(Math.abs(at[key]-back[key])<1e-9,'the way back is the same way');
  }
  assert.equal(world.between(poses[2],poses[3],0).inside,0);assert.equal(world.between(poses[2],poses[3],1).inside,1);
});

test('photographs change behind closed shutters, and the frame has an arrow on either side',()=>{
  const album=section(render(structuredClone(sample)),'gallery');
  assert.equal((album.match(/class="bs-shutter/g)||[]).length,2);assert.equal((album.match(/class="bs-arrow"/g)||[]).length,2);
  assert.match(css,/\.bs-window\[data-shut=true\] \.bs-shutter\{transform:rotateY\(0\)/);
});
