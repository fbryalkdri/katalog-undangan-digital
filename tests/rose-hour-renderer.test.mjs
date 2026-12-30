import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/floral/rose-hour/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/rose-hour'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');
const section=(html,id)=>html.split(`data-slide-id="${id}"`)[1].split('data-slide-id=')[0];
const {stepAt,minutesOf,handAngle}=load(fileURLToPath(new URL('src/lib/useRoseHourMotion.ts',theme)));

test('Rose Hour exposes all fourteen Warisan sections and never caps the gallery',()=>{
  const content=structuredClone(sample);content.gallery=Array.from({length:53},(_,i)=>({src:`/photo-${i}.jpg`,alt:`Photo ${i}`}));
  assert.equal(visibleSections(content,'/video.webm').length,14);assert.equal(visibleConfig(content).gallery.length,53);
  assert.equal(new Set([...render(content).matchAll(/data-photo="(\d+)"/g)].map(match=>match[1])).size,53);
});

test('lower package rights cannot be enabled through section flags or media',()=>{
  const content=structuredClone(sample);content.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(content,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`),id);
  assert.doesNotMatch(html,/rh-stage-hare/);assert.match(html,/data-ambient="off"/);
});

test('every piece of artwork is an original render whose metadata matches the shipped file',async()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8')),sharp=runtime('sharp');
  const stationery=fs.readFileSync(new URL('src/components/Stationery.tsx',theme),'utf8');
  const sizes=JSON.parse(/sizes:begin[^\n]*\n[^=]*=(\{.*\});/.exec(stationery)[1]),names=[...stationery.split('export type Art=')[1].split(';')[0].matchAll(/'(rh-[a-z-]+)'/g)].map(match=>match[1]);
  assert.equal(names.length,21,'one painting per idea');
  for(const name of [...names,'rh-sky','rh-garden']){
    const key=`images/${name}.webp`,entry=manifest.assets[key],file=fs.readFileSync(new URL('public/'+key,theme)),{format,width,height,hasAlpha}=await sharp(file).metadata();
    assert.ok(entry,name);assert.match(entry.source,/^Original ImageGen illustration for Rose Hour/,name);assert.equal(entry.licenseStatus,'contoh-owned',name);
    assert.equal(createHash('sha256').update(file).digest('hex'),entry.sha256,name);assert.equal(format,'webp',name);
    if(sizes[name]){assert.deepEqual(sizes[name],[width,height],name);assert.equal(hasAlpha,true,name);}else assert.ok(!names.includes(name),name);
  }
});

test('all sections render in both languages with real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    assert.match(html,/<video[^>]*controls=""/);assert.match(html,/<form/);assert.match(html,/calendar\.google\.com/);assert.match(html,/instagram\.com\/kirana.contoh/);
    assert.doesNotMatch(html,/src=""|\/assets\/renderers\/(?!rose-hour)/);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('customer media stays empty and hostile names and addresses are rendered safely',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.events.akad.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|rh-demo-|<audio|<video/);assert.match(html,/&lt;script&gt;/);assert.match(html,/data-has-photo="false"/);
  assert.doesNotMatch(section(html,'cover'),/rh-door\.webp/,'a door without a photograph is left out');
});

test('the cover is one standing garden with five scenes and the opening draws the first with the same classes',()=>{
  const cover=section(render(structuredClone(sample)),'cover'),opening=fs.readFileSync(new URL('../resources/views/components/rose-hour-opening-scene.blade.php',import.meta.url),'utf8');
  assert.match(cover,/data-rh-scenes="cover,quote,letter,promise,enter"/);
  for(const name of ['rh-stage-sky','rh-stage-garden','rh-stage-door','rh-stage-corner-right','rh-stage-crown','rh-stage-key','rh-stage-names','rh-stage-date']){assert.ok(cover.includes(name),name);assert.ok(opening.includes(name),name);}
  assert.match(cover,/Minggu, 20 Juni 2027/,'the date reads as on the opening');
  assert.match(css,/body\{animation:rh-wake 700ms linear both!important\}/,"no second fade, yet the frame is refreshed so it accepts wheel and touch");
});

test('a short line stays on the cover, a long verse is read in full with the greeting',()=>{
  const c=structuredClone(sample);assert.ok(section(render(c),'cover').includes(c.couple.quote));
  c.couple.quote='Dan di antara tanda-tanda kebesaran-Nya ialah '.repeat(6).trim();const html=render(c);
  assert.ok(!section(html,'cover').includes(c.couple.quote));assert.ok(section(html,'greeting').includes(c.couple.quote));
});

test('both families are always in the page and each door leads to its own scene',()=>{
  const couple=section(render(structuredClone(sample)),'couple');
  assert.match(couple,/data-rh-scenes="all,bride,groom"/);assert.equal((couple.match(/<button[^>]*rh-meet-door/g)||[]).length,2);
  for(const person of [sample.couple.bride,sample.couple.groom]){assert.ok(couple.includes(person.parents));assert.ok(couple.includes(person.photo));}
});

test('scenes step with the scroll, times written by hand are read and clock hands never run wild',()=>{
  assert.equal(stepAt(-50,900,3),0);assert.equal(stepAt(450,900,3),1);assert.equal(stepAt(5000,900,3),2);assert.equal(stepAt(100,0,3),0);
  assert.equal(minutesOf('08.30'),510);assert.equal(minutesOf('Pukul 9:05 WIB'),545);assert.equal(minutesOf('Pagi hari'),null);assert.equal(minutesOf('29.10'),null);
  assert.equal(handAngle(350,10),370);assert.equal(handAngle(370,350,false),350);assert.equal(handAngle(90,90,false),90);
  const c=structuredClone(sample);c.rundown.akad=[{time:'Pagi',title:'Doa & restu'}];assert.match(render(c),/Doa &amp; restu/);
});

test('attire is dyed only in safe colours from the couple',()=>{
  const c=structuredClone(sample);c.dressCode={theme:'Soft <ivory>',description:'Pilihan keluarga.',colors:[{name:'Ivory',hex:'#EFE6D6'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const html=section(render(c),'dresscode');
  assert.match(html,/Soft &lt;ivory&gt;/);assert.match(html,/Neon/);assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,1);assert.match(html,/--dye:#EFE6D6/);assert.doesNotMatch(html,/Unsafe|javascript:/);
});

test('every reveal has a choreography, and motion can be switched off completely',()=>{
  const html=render(structuredClone(sample));
  for(const kind of new Set([...html.matchAll(/data-rh-reveal="([^"]+)"/g)].map(match=>match[1])))assert.ok(css.includes(`[data-rh-reveal=${kind}]`),kind);
  assert.match(css,/prefers-reduced-motion:reduce/);assert.match(fs.readFileSync(new URL('public/opening.css',theme),'utf8'),/prefers-reduced-motion:reduce/);
  const still=render(structuredClone(sample),{style:{animation:false}});assert.match(still,/data-animation="off"/);assert.match(still,/data-ambient="off"/);
});
