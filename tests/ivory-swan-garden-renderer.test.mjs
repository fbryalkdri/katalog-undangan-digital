import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/elegant/ivory-swan-garden/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/ivory-swan-garden'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

const {revealDelays,REVEAL}=load(fileURLToPath(new URL('src/lib/useStoryMotion.ts',theme)));
const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');

test('Ivory Swan Garden exposes all fourteen Warisan sections, without capping the gallery',()=>{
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

const slots=['isg-garden-backdrop','isg-paper-pearl','isg-envelope-liner','isg-wax-seal','isg-lace-card','isg-bouquet','isg-sprig','isg-oval-frame','isg-calendar-plaque','isg-cartouche','isg-swans','isg-flower-cluster','isg-butterfly','isg-petal','isg-colonnade-front','isg-rose-spray','isg-ribbon-bow','isg-pearl-garland','isg-butterfly-pearl','isg-sparkle'];
const opaqueSlots=['isg-garden-backdrop','isg-paper-pearl','isg-envelope-liner'];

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
    assert.match(entry.source,/^Original ImageGen illustration for Ivory Swan Garden\b/,name);
    assert.ok(entry.purpose.length>10,name);
    assert.equal(file.length,entry.bytes,name);
    assert.equal(createHash('sha256').update(file).digest('hex'),entry.sha256,name);
    assert.deepEqual([format,width,height],['webp',entry.width,entry.height],name);
    assert.deepEqual([...artSize(name)],[width,height],`${name} size in Stationery`);
    assert.equal((await image.stats()).isOpaque,opaqueSlots.includes(name),name);
    assert.ok(file.equals(fs.readFileSync(new URL(`../public/assets/renderers/ivory-swan-garden/${key}`,import.meta.url))),name);
  }
  for(const media of [sample.music.src,sample.demoVideo,...sample.gallery.map(photo=>photo.src)])assert.ok(fs.existsSync(new URL('public/'+media.replace('/assets/renderers/ivory-swan-garden/',''),theme)),media);
});

test('all sections render in both languages over one still backdrop, with real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    assert.equal((html.match(/class="isg-backdrop"/g)||[]).length,1);
    assert.ok(html.indexOf('isg-backdrop')<html.indexOf('data-scroll-reader'),'the backdrop sits behind the reader, outside the scrolling pages');
    for(const art of ['isg-lace-card','isg-oval-frame','isg-calendar-plaque','isg-cartouche','isg-swans','isg-bouquet','isg-colonnade-front'])assert.ok(html.includes(`/images/${art}.webp`),art);
    for(const [label,pattern] of [['oval',/isg-oval-portrait/],['countdown',/class="isg-countdown"/],['calendar',/class="isg-calendar-grid"/],['gallery buttons',/data-gallery-navigation="buttons"/],['thumbnails',/class="isg-thumbs"/],
      ['video',/<video[^>]*controls=""/],['account',/<section class="isg-paper isg-account"/],['form',/<form/],['radio',/<input[^>]*type="radio"/],['calendar link',/calendar\.google\.com/],['instagram',/instagram\.com\/aruna.contoh/]])assert.match(html,pattern,label);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!ivory-swan-garden)/i);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
    assert.ok(html.includes(locale==='en'?'We invite you to':'Kami mengundang Anda ke'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|isg-demo-|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered with one thumbnail per photo, and lower-package sections cannot leak',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  const full=render(c);
  assert.equal((full.match(/data-photo="/g)||[]).length,53);
  assert.equal((full.match(/class="isg-thumb"/g)||[]).length,53);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

const Cover=()=>load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme)));

test('the cover stage frames the customer photo in the oval and shows the initial when it is missing or unsafe',()=>{
  const {default:Stage}=Cover();
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Stage,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/isg-photo-fallback/);assert.doesNotMatch(html,/src=""|javascript:/);
  }
  const html=renderToStaticMarkup(React.createElement(Stage,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc:'/customer/cover.webp',locale:'id'}));
  assert.match(html,/src="\/customer\/cover.webp"/);assert.match(html,/isg-stage-photo/);
});

test('the cover starts on the closed envelope and the film timeline in CSS matches STAGE_TIMELINE',()=>{
  const {default:Stage,STAGE_TIMELINE}=Cover();
  const html=renderToStaticMarkup(React.createElement(Stage,{couple:sample.couple,weddingDate:sample.weddingDate,locale:'id'}));
  assert.match(html,/data-isg-play="idle"/,'server markup and catalog covers show the first frame');
  assert.doesNotMatch(html,/isg-skip|Lewati|>Skip</,'the film has no skip button');
  assert.doesNotMatch(css,/isg-skip/);
  for(const part of ['isg-env-back','isg-env-flap','isg-env-front','isg-stage-seal','isg-stage-card','isg-stage-plaque','isg-stage-cartouche','isg-stage-swans','isg-stage-butterfly'])assert.ok(html.includes(part),part);
  const seconds=ms=>`${ms/1000}s`.replace(/^0\./,'.');
  for(const [selector,key] of [['isg-stage-seal','sealOff'],['isg-env-flap','flapOpen'],['isg-stage-card','cardRise'],['isg-stage-bouquet','bouquet'],['isg-stage-butterfly','butterfly'],['isg-stage-plaque','calendar'],['isg-calendar-heart','heart'],['isg-stage-cartouche','swans'],['isg-stage-photo','photo']]){
    const rule=css.match(new RegExp(`\\[data-isg-play=play\\] \\.${selector}\\{animation:[^}]*\\s(${seconds(STAGE_TIMELINE[key]).replace('.','\\.')}) both[,}]`));
    assert.ok(rule,`${selector} starts at ${STAGE_TIMELINE[key]}ms`);
  }
  assert.match(css,/\[data-isg-play=play\] \.isg-camera\{animation:isg-camera 17\.4s linear both\}/);
  assert.equal(STAGE_TIMELINE.settled,17400);
  for(const part of ['isg-stage-spray-left','isg-stage-spray-right','isg-stage-bow','isg-stage-garland','isg-stage-butterfly-pearl'])assert.ok(html.includes(part),part);
  const {GLINTS}=Cover();
  assert.equal((html.match(/class="isg-art isg-glint"/g)||[]).length,GLINTS.length);
  GLINTS.forEach(glint=>assert.ok(glint.at>0&&glint.at<STAGE_TIMELINE.settled,'glints play inside the film'));
  assert.match(css,/\[data-isg-play=done\] \.isg-env-flap\{z-index:3;transform:perspective\(220cqw\) rotateX\(180deg\)\}/);
});

test('the calendar prints the wedding month with the day ringed by the heart',()=>{
  const {GardenCalendar}=Cover();
  const html=renderToStaticMarkup(React.createElement(GardenCalendar,{iso:'2027-04-10T09:00:00+07:00',locale:'en',timeZone:'Asia/Jakarta'}));
  assert.match(html,/isg-calendar-month">April</);
  assert.equal((html.match(/data-selected="true"/g)||[]).length,1);
  assert.match(html,/data-selected="true">10<svg class="isg-calendar-heart"/);
  assert.match(html,/2027 \/ 04 \/ 10/);
  assert.equal(renderToStaticMarkup(React.createElement(GardenCalendar,{iso:'not a date',locale:'id'})),'');
});

test('the opening is the stage first frame: identical envelope geometry, guest name, button, and a dissolve',()=>{
  const opening=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
  for(const rule of ['left:12.5%;top:43%;width:75%;height:28.8%','height:17.9%','left:42.5%;top:56.6%;width:15%','width:min(100%,calc(100dvh*702/1300),520px);aspect-ratio:702/1300','clip-path:polygon(0 0,50% 54%,100% 0,100% 100%,0 100%)']){
    assert.ok(opening.includes(rule),`opening: ${rule}`);assert.ok(css.includes(rule),`stage: ${rule}`);
  }
  assert.match(opening,/\[data-state=leaving\]\{transform:none!important;opacity:0!important;pointer-events:none\}/);
  assert.match(opening,/prefers-reduced-motion:reduce/);
  const blade=fs.readFileSync(new URL('../resources/views/components/ivory-swan-garden-opening-scene.blade.php',import.meta.url),'utf8');
  for(const art of ['isg-garden-backdrop.webp','isg-wax-seal.webp','isg-paper-pearl.webp'])assert.ok(blade.includes(art),art);
  assert.match(blade,/data-opening-button disabled/);assert.match(blade,/data-ivory-swan-opening/);assert.match(blade,/\{\{ \$guest \}\}/);
  const script=fs.readFileSync(new URL('../public/assets/react-invitation.js',import.meta.url),'utf8');
  assert.match(script,/const swanGardenStage = \['ivory-swan-garden', 'wisteria-glasshouse', 'peony-manor', 'rose-hour'\]\.includes\(settings\.config\.templateId\);/);
});

test('ornaments are unveiled solid by a soft mask edge instead of fading in as see-through layers',()=>{
  assert.match(css,/@property --isg-r\{syntax:'<percentage>';inherits:false;initial-value:100%\}/);
  assert.match(css,/@keyframes isg-unveil\{from\{--isg-r:-22%\}to\{--isg-r:100%\}\}/);
  for(const part of ['bouquet','cluster','photo','plaque','cartouche','swans','spray-left','bow','garland']){
    const rule=css.match(new RegExp(`\\[data-isg-play=play\\] \\.isg-stage-${part}\\{animation:([^}]*)\\}`));
    assert.ok(rule,part);assert.match(rule[1],/^isg-unveil /,part);assert.match(rule[1],/isg-solid \.3s linear/,part);
  }
  assert.match(css,/\[data-isg-role=ornament\]\[data-isg-state=pending\]:not\(\.isg-butterfly\)\{--isg-r:-22%\}/);
  assert.match(css,/mask-image:none!important/,'reduced motion shows ornaments whole');
});

test('every reveal pose is styled and motion respects reduced motion, "no animation" and the package',()=>{
  const html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-isg-reveal="([^"]+)"/g)].map(match=>match[1]));
  for(const kind of kinds)assert.ok(css.includes(`[data-isg-reveal=${kind}][data-isg-state=pending]`),kind);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\[data-animation=off\] \[data-isg-state\]\{opacity:1!important/);
  assert.match(html,/data-motion-authored/);
  assert.match(html,/data-ambient="on"/);assert.match(html,/class="isg-petals"/);
  const content=structuredClone(sample);content.entitlements.customStyle=false;
  const plain=render(content);
  assert.match(plain,/data-ambient="off"/);assert.doesNotMatch(plain,/class="isg-petals"/);
  assert.match(render(structuredClone(sample),{style:{animation:false}}),/data-animation="off"/);
});

test('attire keeps custom guidance and offers safe named colours once, without extra keyboard stops',()=>{
  const content=structuredClone(sample);content.dressCode={theme:'Soft <ivory>',description:'Busana pilihan keluarga.',colors:[{name:'Ivory',hex:'#EFE6D6'},{name:'Mocha keluarga',hex:'#6F5B45'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;ivory&gt;','Busana pilihan keluarga.','Mocha keluarga','Neon'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);assert.match(html,/role="group"/);assert.doesNotMatch(html,/<button|aria-pressed|Unsafe|javascript:/);
});

test('the reception keeps its own heading when the ceremony is hidden',()=>{
  const solo=structuredClone(sample);solo.sections.enabled.akad=false;
  const html=render(solo);
  assert.match(html,/isg-agenda-second isg-agenda-solo/);assert.doesNotMatch(html,/class="isg-countdown"/);
});
