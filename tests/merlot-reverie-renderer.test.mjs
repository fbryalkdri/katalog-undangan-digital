import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/elegant/merlot-reverie/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/merlot-reverie'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');
const section=(html,id)=>html.split(`data-slide-id="${id}"`)[1].split('data-slide-id=')[0];
const {journeyRun,placeOf,aim,travelAt,pagesOf}=load(fileURLToPath(new URL('src/lib/journey.ts',theme)));
const {landingOf}=load(fileURLToPath(new URL('../../../_shared/lib/usePrintPile.ts',theme)));
const plain=value=>JSON.parse(JSON.stringify(value));

test('Merlot Reverie exposes all fourteen Warisan sections and never caps the gallery',()=>{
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
  const sizes=JSON.parse(/sizes:begin[^\n]*\n[^=]*=(\{.*\});/.exec(stationery)[1]),names=[...stationery.split('export type Art=')[1].split(';')[0].matchAll(/'(mr-[a-z-]+)'/g)].map(match=>match[1]);
  assert.ok(names.length>=18);
  for(const name of [...names,'mr-paper']){
    const key=`images/${name}.webp`,entry=manifest.assets[key],file=fs.readFileSync(new URL('public/'+key,theme)),{format,width,height,hasAlpha}=await sharp(file).metadata();
    assert.ok(entry,name);assert.match(entry.source,/^Original ImageGen illustration for Merlot Reverie/,name);assert.equal(entry.licenseStatus,'contoh-owned',name);
    assert.equal(createHash('sha256').update(file).digest('hex'),entry.sha256,name);assert.equal(format,'webp',name);
    if(sizes[name]){assert.deepEqual(sizes[name],[width,height],name);assert.equal(hasAlpha,true,name);}else assert.ok(!names.includes(name),name);
  }
});

test('all sections render in both languages with real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    assert.match(html,/<video[^>]*controls=""/);assert.match(html,/<form/);assert.match(html,/calendar\.google\.com/);assert.match(html,/instagram\.com\/nadia.contoh/);
    assert.doesNotMatch(html,/src=""|\/assets\/renderers\/(?!merlot-reverie)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('customer media stays empty and hostile names and addresses are rendered safely',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.events.akad.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|mr-demo-|<audio|<video/);assert.match(html,/&lt;script&gt;/);assert.match(section(html,'couple'),/>A<\/span>/,'a missing portrait shows the initial');
});

test('the opening is made of the same paper, print and leaves as the invitation, and the frame wakes for wheel and touch',()=>{
  const opening=fs.readFileSync(new URL('../resources/views/components/merlot-reverie-opening-scene.blade.php',import.meta.url),'utf8'),html=render(structuredClone(sample));
  for(const name of ['mr-leaf','mr-print','mr-clip','mr-button']){assert.ok(html.includes(name),name);assert.ok(opening.includes(name),name);}
  assert.match(section(html,'cover'),/Sabtu, 14 Agustus 2027/);assert.match(css,/animation:mr-wake/);
});

test('without a camera every stop is still in the page, in reading order',()=>{
  const html=render(structuredClone(sample));
  assert.deepEqual([...html.matchAll(/data-mr-station="([^"]+)"/g)].map(match=>match[1]),['cover','greeting','quote','bride','groom','date','akad','resepsi']);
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
  const places=Array.from({length:16},(_,index)=>placeOf(index));
  places.forEach((a,i)=>places.slice(i+1).forEach(b=>assert.ok(Math.abs(a[0]-b[0])>=.99||Math.abs(a[1]-b[1])>=.99,'two stops never share a screen')));
});

test('the story is a pile: the first print lies there, each next one lands on it in turn and rests, and every chapter stays in the page',()=>{
  assert.deepEqual([0,1,2].map(index=>landingOf(0,index)),[1,0,0]);assert.deepEqual([0,1,2].map(index=>landingOf(1,index)),[1,1,0]);assert.deepEqual([0,1,2].map(index=>landingOf(2,index)),[1,1,1]);
  assert.equal(landingOf(.7,1),1,'it has landed well before the next one sets off');assert.ok(landingOf(.3,1)>0&&landingOf(.3,1)<1);
  const html=section(render(structuredClone(sample)),'lovestory');
  for(const chapter of sample.loveStory)for(const text of [chapter.chapter,chapter.year,chapter.description,chapter.image])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/data-print-pile="on"/,'without a script or with motion off it is a plain column');
});

test('attire is dyed only in safe colours from the couple',()=>{
  const c=structuredClone(sample);c.dressCode={theme:'Soft <ivory>',description:'Pilihan keluarga.',colors:[{name:'Ivory',hex:'#EFE6D6'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const html=section(render(c),'dresscode');
  assert.match(html,/Soft &lt;ivory&gt;/);assert.match(html,/Neon/);assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,1);assert.match(html,/--dye:#EFE6D6/);assert.doesNotMatch(html,/Unsafe|javascript:/);
});

test('every reveal has a choreography, and motion can be switched off completely',()=>{
  const html=render(structuredClone(sample));
  for(const kind of new Set([...html.matchAll(/data-mr-reveal="([^"]+)"/g)].map(match=>match[1])))assert.ok(css.includes(`[data-mr-reveal=${kind}]`),kind);
  assert.match(css,/prefers-reduced-motion:reduce/);assert.match(fs.readFileSync(new URL('public/opening.css',theme),'utf8'),/prefers-reduced-motion:reduce/);
  const still=render(structuredClone(sample),{style:{animation:false}});assert.match(still,/data-animation="off"/);assert.doesNotMatch(still,/mr-stage/);
});

test('the album cord travels with its prints, and a leaning print never shifts the place where the cord stops',()=>{
  const album=section(render(structuredClone(sample)),'gallery');
  assert.match(album,/class="mr-cord"/);assert.equal((album.match(/class="mr-arrow"/g)||[]).length,2);
  assert.match(css,/\.mr-line-print>\.mr-print\{[^}]*rotate:/);assert.doesNotMatch(css,/\.mr-line-print\{[^}]*rotate:/);
});
