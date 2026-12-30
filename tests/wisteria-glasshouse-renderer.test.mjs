import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/floral/wisteria-glasshouse/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/wisteria-glasshouse'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

const {revealDelays,REVEAL}=load(fileURLToPath(new URL('src/lib/useStoryMotion.ts',theme)));
const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');

test('Wisteria Glasshouse exposes all fourteen Warisan sections, without capping the gallery',()=>{
  const content=structuredClone(sample);
  content.gallery=Array.from({length:53},(_,i)=>({src:`/photo-${i}.jpg`,alt:`Photo ${i}`}));
  assert.equal(visibleSections(content,'/video.webm').length,14);
  assert.equal(visibleConfig(content).gallery.length,53);
});

test('lower package rights cannot be enabled through section flags or media',()=>{
  const content=structuredClone(sample);
  Object.keys(content.entitlements).forEach(key=>content.entitlements[key]=false);
  content.entitlements.photos=15;
  const result=visibleConfig(content);
  assert.deepEqual(result.loveStory,[]);
  assert.deepEqual(result.rundown,{akad:[],resepsi:[]});
  assert.equal(result.giftShipping,null);
  const ids=visibleSections(content,'/video.webm');
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut']) assert.ok(!ids.includes(id));
});

const slots=['wg-garden','wg-arch','wg-conservatory','wg-drapes','wg-wisteria','wg-urn-flowers','wg-flowerbed','wg-butterfly','wg-arch-frame','wg-wisteria-sprig','wg-hydrangea-cluster','wg-petal','wg-paper','wg-garden-arch-card'];
const opaqueSlots=['wg-garden','wg-paper'];

test('every design slot ships an original render with matching metadata and the size the code declares',async()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  const {artSize}=load(fileURLToPath(new URL('src/components/Stationery.tsx',theme)));
  const sharp=runtime('sharp');
  for(const name of slots){
    const key=`images/${name}.webp`,entry=manifest.assets[key];
    const file=fs.readFileSync(new URL(`public/${key}`,theme)),image=sharp(file);
    const {format,width,height}=await image.metadata();
    assert.ok(entry,name);
    assert.equal(entry.licenseStatus,'contoh-owned',name);
    assert.equal(entry.status,'rendered',name);
    assert.match(entry.source,/^Original ImageGen illustration for Wisteria Glasshouse\b/,name);
    assert.ok(entry.purpose.length>10,name);
    assert.equal(file.length,entry.bytes,name);
    assert.equal(createHash('sha256').update(file).digest('hex'),entry.sha256,name);
    assert.deepEqual([format,width,height],['webp',entry.width,entry.height],name);
    assert.deepEqual([...artSize(name)],[width,height],`${name} size in Stationery`);
    assert.equal((await image.stats()).isOpaque,opaqueSlots.includes(name),name);
    assert.ok(file.equals(fs.readFileSync(new URL(`../public/assets/renderers/wisteria-glasshouse/${key}`,import.meta.url))),name);
  }
  for(const frame of ['wg-garden','wg-arch','wg-conservatory'])assert.deepEqual([manifest.assets[`images/${frame}.webp`].width,manifest.assets[`images/${frame}.webp`].height],[1080,1890],`${frame} shares the stage canvas`);
  for(const media of [sample.music.src,sample.demoVideo,...sample.gallery.map(photo=>photo.src)])assert.ok(fs.existsSync(new URL('public/'+media.replace('/assets/renderers/wisteria-glasshouse/',''),theme)),media);
});

test('all sections render in both languages over one still backdrop, with real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    assert.equal((html.match(/class="wg-backdrop"/g)||[]).length,1);
    assert.ok(html.indexOf('wg-backdrop')<html.indexOf('data-scroll-reader'),'the backdrop sits behind the reader, outside the scrolling pages');
    for(const art of ['wg-garden','wg-arch','wg-conservatory','wg-wisteria','wg-flowerbed','wg-arch-frame','wg-garden-arch-card','wg-hydrangea-cluster','wg-wisteria-sprig'])assert.ok(html.includes(`/images/${art}.webp`),art);
    for(const [label,pattern] of [['arch portrait',/wg-arch-portrait/],['countdown',/class="wg-countdown"/],['calendar',/class="wg-calendar-grid"/],['gallery buttons',/data-gallery-navigation="buttons"/],['thumbnails',/class="wg-thumbs"/],
      ['video',/<video[^>]*controls=""/],['account',/<section class="wg-paper wg-account"/],['form',/<form/],['radio',/<input[^>]*type="radio"/],['calendar link',/calendar\.google\.com/],['instagram',/instagram\.com\/kirana.contoh/]])assert.match(html,pattern,label);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!wisteria-glasshouse)|isg-|wg-oval|wg-swans|wg-cartouche/i);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|wg-demo-|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered with one thumbnail per photo, and lower-package sections cannot leak',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  const full=render(c);
  assert.equal((full.match(/data-photo="/g)||[]).length,53);
  assert.equal((full.match(/class="wg-thumb"/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

const Cover=()=>load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme)));
const cover=(couple=sample.couple,locale='id')=>renderToStaticMarkup(React.createElement(Cover().default,{couple,weddingDate:sample.weddingDate,locale}));

test('the cover starts in the garden and layers the arch, the conservatory, drapes, wisteria and flowers in depth',()=>{
  const html=cover();
  assert.match(html,/data-wg-play="idle"/,'server markup and catalog covers show the first frame');
  const order=['wg-layer-garden','wg-layer-arch','wg-layer-hall','wg-composition','wg-layer-bed','wg-layer-drapes','wg-layer-wisteria-back','wg-layer-wisteria-front','wg-stage-butterfly-one'].map(part=>html.indexOf(part));
  order.forEach(index=>assert.ok(index>0));
  assert.deepEqual([...order].sort((a,b)=>a-b),order,'layers are stacked from the far garden to the near wisteria');
  for(const [selector,z] of [['wg-layer-garden',0],['wg-layer-arch',1],['wg-layer-hall',2],['wg-layer-bed',4],['wg-layer-drapes',5],['wg-layer-wisteria-front',7]])assert.match(css,new RegExp(`\\.${selector}\\{[^}]*z-index:${z}`),selector);
  assert.match(css,/\.wg-layer\{position:absolute!important;inset:0;transform-origin:50% 46%/,'one shared vanishing point');
  assert.match(css,/\.wg-layer-garden\{z-index:0;scale:1\.18\}/);assert.match(css,/\.wg-layer-arch\{z-index:1;scale:3\.2;opacity:0\}/);assert.match(css,/\.wg-layer-hall\{z-index:2;scale:4;opacity:0\}/);
});

test('the film timeline in CSS matches STAGE_TIMELINE and the names sharpen letter by letter',()=>{
  const {STAGE_TIMELINE,LETTER_STEP}=Cover();
  const seconds=ms=>`${ms/1000}s`.replace(/^0\./,'.');
  for(const [selector,key] of [['wg-layer-arch','arch'],['wg-layer-hall','hall'],['wg-layer-drapes','drapes'],['wg-layer-wisteria-back','wisteria'],['wg-layer-bed','flowers'],['wg-stage-butterfly-one','butterflies'],['wg-stage-caption','title'],['wg-stage-date','date']]){
    assert.match(css,new RegExp(`\\[data-wg-play=play\\] \\.${selector}\\{animation:[^}]*\\s${seconds(STAGE_TIMELINE[key]).replace('.','\\.')} both[,}]`),`${selector} starts at ${STAGE_TIMELINE[key]}ms`);
  }
  assert.match(css,/\[data-wg-play=play\] \.wg-letter\{animation:wg-letter 1\.3s var\(--wg-glide\) var\(--at\) both\}/);
  assert.match(css,/@keyframes wg-letter\{from\{opacity:0;filter:blur\(1\.6cqw\)/);
  const html=cover();
  const bride=sample.couple.bride.name,groom=sample.couple.groom.name;
  const ats=[...html.matchAll(/class="wg-letter[^"]*"[^>]*style="--at:(\d+)ms"/g)].map(match=>Number(match[1]));
  assert.equal(ats.length,bride.length+1+groom.length,'one span per letter plus the ampersand');
  assert.equal(ats[0],STAGE_TIMELINE.names);
  ats.slice(1).forEach((at,index)=>assert.ok(at>ats[index],'letters follow one another'));
  assert.ok(ats.at(-1)+1300<=STAGE_TIMELINE.date+600,'the names have settled by the time the date arrives');
  assert.equal(LETTER_STEP,55);
  assert.match(html,new RegExp(`<h1 class="wg-script wg-stage-couple" aria-label="${bride} &amp; ${groom}">`),'screen readers hear the names once');
  assert.ok(STAGE_TIMELINE.settled>STAGE_TIMELINE.date);
});

test('names keep accents and emoji whole and stay escaped',()=>{
  const {graphemes}=Cover();
  assert.deepEqual([...graphemes('Zoë 💐')],['Z','o','ë',' ','💐']);
  const html=cover({...sample.couple,bride:{...sample.couple.bride,name:'<b>Zoë</b>'}});
  assert.doesNotMatch(html,/<b>/);assert.match(html,/&lt;/);
});

test('paintings are unveiled solid by a soft mask edge, and the cover dresses itself in the reference order',()=>{
  assert.match(css,/@property --wg-r\{syntax:'<percentage>';inherits:false;initial-value:100%\}/);
  for(const part of ['wg-layer-drapes','wg-layer-wisteria-back','wg-layer-wisteria-front','wg-layer-bed','wg-stage-urn-left','wg-stage-urn-right']){
    const rule=css.match(new RegExp(`\\[data-wg-play=play\\] \\.${part}\\{animation:([^}]*)\\}`));
    assert.ok(rule,part);assert.match(rule[1],/^wg-unveil /,part);assert.match(rule[1],/wg-solid \.3s linear/,part);
  }
  const {STAGE_TIMELINE:t}=Cover();
  assert.ok(t.arch<t.hall&&t.hall<t.drapes&&t.drapes<t.wisteria&&t.wisteria<t.flowers&&t.flowers<t.butterflies&&t.butterflies<t.title&&t.title<t.names&&t.names<t.date);
  assert.match(css,/\[data-wg-play=done\] :is\(\.wg-layer-garden,\.wg-layer-arch,\.wg-layer-hall\)\{scale:1;opacity:1\}/);
  assert.match(css,/@keyframes wg-curtain\{/,'the wisteria curtain keeps breathing after the film');
});

test('the opening is the stage first frame: the same garden framing and copy, the guest name, the button and a dissolve',()=>{
  const opening=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
  assert.match(opening,/\.wgo-garden\{[^}]*object-position:50% 60%;transform-origin:50% 46%;scale:1\.18\}/);
  for(const rule of ['width:min(100%,calc(100dvh*702/1300),520px);aspect-ratio:702/1300','top:11%;left:8%;right:8%;bottom:9.5%;z-index:2;display:flex','padding:18cqw 7cqw 22cqw;text-align:center;border-radius:50% 50% 2cqw 2cqw/38cqw 38cqw 2cqw 2cqw','font:400 16cqw/.98','left:-7cqw;right:-7cqw;bottom:-13cqw'])assert.ok(opening.includes(rule)&&css.includes(rule),rule);
  assert.match(css,/\[data-wg-play=play\] \.wg-stage-copy\{opacity:0;visibility:hidden\}/,'the stage clears its pane at once, so the dissolve never shows two panes');
  assert.match(opening,/\[data-state=leaving\]\{transform:none!important;opacity:0!important;pointer-events:none\}/);
  assert.match(opening,/prefers-reduced-motion:reduce/);
  const blade=fs.readFileSync(new URL('../resources/views/components/wisteria-glasshouse-opening-scene.blade.php',import.meta.url),'utf8');
  assert.ok(blade.includes('wg-garden.webp'));
  assert.match(blade,/data-opening-button disabled/);assert.match(blade,/data-wisteria-glasshouse-opening/);assert.match(blade,/\{\{ \$guest \}\}/);
  const script=fs.readFileSync(new URL('../public/assets/react-invitation.js',import.meta.url),'utf8');
  assert.match(script,/const swanGardenStage = \['ivory-swan-garden', 'wisteria-glasshouse', 'peony-manor', 'rose-hour'\]\.includes\(settings\.config\.templateId\);/);
});

test('every reveal pose is styled and motion respects reduced motion, "no animation" and the package',()=>{
  const html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-wg-reveal="([^"]+)"/g)].map(match=>match[1]));
  for(const kind of kinds)assert.ok(css.includes(`[data-wg-reveal=${kind}][data-wg-state=pending]`),kind);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\[data-animation=off\] \[data-wg-state\]\{opacity:1!important/);
  assert.match(html,/data-motion-authored/);
  assert.match(html,/data-ambient="on"/);assert.match(html,/class="wg-petals"/);
  const content=structuredClone(sample);content.entitlements.customStyle=false;
  const plain=render(content);
  assert.match(plain,/data-ambient="off"/);assert.doesNotMatch(plain,/class="wg-petals"/);
  assert.match(render(structuredClone(sample),{style:{animation:false}}),/data-animation="off"/);
});

test('attire keeps custom guidance and offers safe named colours once, without extra keyboard stops',()=>{
  const content=structuredClone(sample);content.dressCode={theme:'Soft <lilac>',description:'Busana pilihan keluarga.',colors:[{name:'Lilac',hex:'#B9A8D6'},{name:'Sage keluarga',hex:'#A8B09A'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;lilac&gt;','Busana pilihan keluarga.','Sage keluarga','Neon'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);assert.match(html,/role="group"/);assert.doesNotMatch(html,/<button|aria-pressed|Unsafe|javascript:/);
});

test('the reception keeps its own heading when the ceremony is hidden',()=>{
  const solo=structuredClone(sample);solo.sections.enabled.akad=false;
  const html=render(solo);
  assert.match(html,/wg-agenda-second wg-agenda-solo/);assert.doesNotMatch(html,/class="wg-countdown"/);
});
