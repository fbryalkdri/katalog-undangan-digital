import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/floral/peony-manor/',import.meta.url);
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
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,process:{env:{NEXT_PUBLIC_RENDERER_BASE:'/assets/renderers/peony-manor'}}},{filename:file});return module.exports;
}
const {fileURLToPath}=await import('node:url');
const Master=load(fileURLToPath(new URL('src/components/MasterInvitation.tsx',theme))).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));

const {revealDelays,REVEAL}=load(fileURLToPath(new URL('src/lib/useStoryMotion.ts',theme)));
const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');

test('Peony Manor exposes all fourteen Warisan sections, without capping the gallery',()=>{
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

const slots=['pm-sky-clear','pm-cloud-left','pm-cloud-small','pm-garden','pm-fence','pm-fountain','pm-treeline','pm-dove-flight','pm-butterfly-glow','pm-manor','pm-park','pm-gate-leaf','pm-gate-pillar','pm-tree','pm-peony-border','pm-peony-cluster','pm-photo-frame','pm-mist','pm-petal','pm-heart','pm-paper','pm-card','pm-fountain-dry','pm-garland','pm-swan','pm-peony-stem','pm-delphinium','pm-video-frame','pm-envelope'];
const opaqueSlots=['pm-sky-clear','pm-paper'];

test('every design slot ships an original render with matching metadata and the size the code declares',async()=>{
  const manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  const {artSize}=load(fileURLToPath(new URL('src/components/Stationery.tsx',theme)));
  const sharp=runtime('sharp');
  assert.match(manifest.reference,/943222715727274557/);
  for(const name of slots){
    const key=`images/${name}.webp`,entry=manifest.assets[key];
    const file=fs.readFileSync(new URL(`public/${key}`,theme)),image=sharp(file);
    const {format,width,height}=await image.metadata();
    assert.ok(entry,name);
    assert.equal(entry.licenseStatus,'contoh-owned',name);
    assert.equal(entry.status,'rendered',name);
    assert.match(entry.source,/^Original ImageGen illustration for Peony Manor\b/,name);
    assert.ok(entry.purpose.length>10,name);
    assert.equal(file.length,entry.bytes,name);
    assert.equal(createHash('sha256').update(file).digest('hex'),entry.sha256,name);
    assert.deepEqual([format,width,height],['webp',entry.width,entry.height],name);
    assert.deepEqual([...artSize(name)],[width,height],`${name} size in Stationery`);
    assert.equal((await image.stats()).isOpaque,opaqueSlots.includes(name),name);
    assert.ok(file.equals(fs.readFileSync(new URL(`../public/assets/renderers/peony-manor/${key}`,import.meta.url))),name);
  }
  for(const media of [sample.music.src,sample.demoVideo,...sample.gallery.map(photo=>photo.src)])assert.ok(fs.existsSync(new URL('public/'+media.replace('/assets/renderers/peony-manor/',''),theme)),media);
});

test('the demo couple, venue and date are fictional and none of the reference film details are reused',()=>{
  const everything=[fs.readFileSync(new URL('invitation.config.json',theme),'utf8'),fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'),render(structuredClone(sample))].join('\n');
  assert.doesNotMatch(everything,/Dariga|Avandil|Reflections Venue|Bredie|Spring Creek|shubh\.?viivahh|wisteria|glasshouse/i);
  assert.match(sample.events.resepsi.address,/ilustratif/i);
});

test('all sections render in both languages over the fixed paintings, with real interactions and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    assert.equal((html.match(/class="pm-paintings"/g)||[]).length,1);
    assert.ok(html.indexOf('pm-paintings')<html.indexOf('data-scroll-reader'),'the paintings sit behind the reader, outside the scrolling pages');
    for(const art of ['pm-sky-clear','pm-cloud-left','pm-garden','pm-fence','pm-fountain','pm-treeline','pm-dove-flight','pm-butterfly-glow','pm-manor','pm-park','pm-gate-leaf','pm-gate-pillar','pm-tree','pm-peony-border','pm-peony-cluster','pm-photo-frame','pm-mist','pm-fountain-dry','pm-garland','pm-swan','pm-peony-stem','pm-delphinium','pm-video-frame','pm-envelope','pm-heart'])assert.ok(html.includes(`/images/${art}.webp`),art);
    for(const [label,pattern] of [['photo frame',/class="pm-frame/],['countdown',/class="pm-countdown"/],['calendar',/class="pm-calendar-grid"/],['gallery buttons',/data-gallery-navigation="buttons"/],['photo fan',/class="pm-fan"/],
      ['video',/<video[^>]*controls=""/],['account',/pm-account/],['form',/<form/],['radio',/<input[^>]*type="radio"/],['calendar link',/calendar\.google\.com/],['instagram',/instagram\.com\/nadira\.contoh/]])assert.match(html,pattern,label);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|\/assets\/renderers\/(?!peony-manor)|wg-|isg-/i);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|pm-demo-|<audio|<video/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the complete gallery is rendered as one fan of prints, and lower-package sections cannot leak',()=>{
  const c=structuredClone(sample);c.gallery=Array.from({length:53},(_,i)=>({src:`/customer/${i}.webp`,alt:`Photo ${i}`}));
  const full=render(c);
  assert.equal((full.match(/data-photo="/g)||[]).length,53);
  assert.equal((full.match(/data-active="true" class="pm-print"/g)||[]).length,1);
  assert.equal((full.match(/data-far="true"/g)||[]).length,48,'the front print and two on each side are in view');
  assert.equal((full.match(/src="\/customer\/\d+\.webp"/g)||[]).length,7,'only prints near the front load their picture');
  const {fanOffset}=load(fileURLToPath(new URL('src/components/PhotoFan.tsx',theme)));
  assert.deepEqual([0,1,2,3,4].map(index=>fanOffset(index,0,5)),[0,1,2,-2,-1]);assert.equal(fanOffset(0,4,5),1);assert.equal(fanOffset(0,0,1),0);
  c.entitlements={photos:15,story:false,video:false,customMusic:false,customStyle:false,shipping:false};
  const html=render(c,{mode:'private'});
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!html.includes(`data-slide-id="${id}"`));
});

const Cover=()=>load(fileURLToPath(new URL('src/components/sections/CoverSection.tsx',theme)));
const Stationery=()=>load(fileURLToPath(new URL('src/components/Stationery.tsx',theme)));
const cover=(couple=sample.couple,locale='id')=>renderToStaticMarkup(React.createElement(Cover().default,{couple,weddingDate:sample.weddingDate,locale}));

test('the cover stands before a closed gate, its planes stacked from the sky to the peonies, the words above all',()=>{
  const html=cover();
  assert.match(html,/data-pm-play="idle"/,'server markup and catalog covers show the first frame');
  const order=['pm-layer-sky','pm-stage-cloud-left','pm-stage-manor','pm-stage-garden','pm-stage-tree-left','class="pm-gate"','pm-gate-fence-left','pm-gate-leaf-left','pm-gate-pillar-left','pm-stage-border','pm-stage-cluster-left','pm-stage-dove-1','pm-stage-copy'].map(part=>html.indexOf(part));
  order.forEach(index=>assert.ok(index>0));
  assert.deepEqual([...order].sort((a,b)=>a-b),order);
  for(const pair of ['pm-gate-leaf','pm-gate-pillar','pm-fence','pm-tree'])assert.equal((html.match(new RegExp(`<img src="[^"]*${pair}\\.webp`,'g'))||[]).length,2,pair);
  assert.equal((html.match(/<img src="[^"]*pm-dove-flight\.webp/g)||[]).length,3,'three doves');
  assert.match(html,new RegExp(`<h1 class="pm-stage-names" aria-label="${sample.couple.bride.name} &amp; ${sample.couple.groom.name}">`),'screen readers hear the names once');
  for(const [source,prefix] of [[css,'pm'],[opening,'pmo']]){
    const poses=new Set([...source.match(new RegExp(`@keyframes ${prefix}-wingbeat\\{.*`))[0].matchAll(/translateX\((-?[\d.]+)%\)/g)].map(match=>match[1]));
    assert.equal(poses.size,8,`${prefix}: the wingbeat runs through all eight painted poses`);
    assert.match(source,new RegExp(`${prefix}-soar var\\(--soar\\) linear`),`${prefix}: the doves cross the sky instead of hovering`);
  }
});

test('the film timeline in CSS matches STAGE_TIMELINE: the gate opens and the camera passes it, the names stay',()=>{
  const {STAGE_TIMELINE:t}=Cover();
  const seconds=ms=>`${ms/1000}s`.replace(/^0\./,'.');
  for(const [selector,key] of [['pm-gate-leaf-left','gate'],['pm-gate-leaf-right','gate'],['pm-gate','push'],['pm-stage-tree-left','push'],['pm-stage-manor','push'],['pm-stage-garden','push'],['pm-stage-fountain','push']]){
    assert.match(css,new RegExp(`\\[data-pm-play=play\\] \\.${selector}\\{animation:[^}]*\\s${seconds(t[key]).replace('.','\\.')} both\\}`),`${selector} starts at ${t[key]}ms`);
  }
  assert.ok(t.gate<t.push&&t.push<t.settled);
  assert.match(css,/\[data-pm-play=done\] \.pm-gate\{opacity:0;visibility:hidden\}/,'the final frame is past the gate');
  assert.doesNotMatch(css,/\[data-pm-play=(?:play|done)\] \.pm-stage-copy/,'the words are never cleared and written twice');
});

test('typed lines are announced once and their letters appear one after another, after the line before them',()=>{
  const {Typed,graphemes,typeStep}=Stationery();
  assert.deepEqual([...graphemes('Zoë 💐')],['Z','o','ë',' ','💐']);
  const html=renderToStaticMarkup(React.createElement(Typed,{text:'Para tamu <b>'}));
  assert.match(html,/class="sr-only">Para tamu &lt;b&gt;</);assert.doesNotMatch(html,/<b>/);
  assert.equal((html.match(/class="pm-ch"/g)||[]).length,'Paratamu<b>'.length);
  assert.ok(typeStep(10)<=42&&typeStep(1000)>=9);
  const delays=revealDelays([{role:'content',kind:'type',letters:20,step:30},{role:'content',kind:'write'},{role:'ornament',kind:'zoom'},{role:'content',kind:'rise'}]);
  assert.equal(delays[0],REVEAL.start);
  assert.equal(delays[1],REVEAL.start+20*30+REVEAL.typeTail,'the next line waits for the last letter');
  assert.equal(delays[3],delays[1]+REVEAL.write,'and for the ink to dry');
  assert.equal(delays[2],0,'ornaments do not wait for copy');
  assert.match(css,/\[data-pm-reveal=type\] \.pm-ch\{transition:opacity \.2s linear calc\(var\(--pm-delay,0ms\) \+ var\(--i\) \* var\(--pm-step,20ms\)\)\}/);
  assert.match(css,/\[data-pm-reveal=write\]\[data-pm-state=pending\]\{clip-path:inset\(-30% 100%/);
});

test('the month builds row by row and a heart blushes onto the wedding day',()=>{
  const {SkyCalendar}=Cover();
  const html=renderToStaticMarkup(React.createElement(SkyCalendar,{iso:sample.weddingDate,locale:'id'}));
  assert.match(html,/role="group"/);assert.match(html,/data-pm-reveal="fade"/);assert.match(html,/data-pm-hold="\d+"/);
  assert.equal((html.match(/pm-heart\.webp/g)||[]).length,1);
  assert.match(html,/data-pm-at="300"/,'the weekdays come in with the scene change');
  assert.match(html,/data-selected[^>]*>[\s\S]*?15</,'the heart sits on the 15th');
  const rows=[...html.matchAll(/--row:(\d+)/g)].map(match=>Number(match[1]));
  assert.equal(Math.min(...rows),0);assert.ok(Math.max(...rows)>=5);
  assert.match(css,/\.pm-calendar-grid li\{clip-path:inset\(-20% 0 -20% 0\);transition:clip-path \.45s linear calc\(var\(--pm-delay,0ms\) \+ var\(--row\) \* 430ms\)/,'each row is uncovered in turn');
  assert.match(css,/\.pm-calendar-heart\{transition:opacity 1\.9s ease-in-out calc\(var\(--pm-delay,0ms\) \+ \(var\(--pm-rows\) \+ 1\) \* 430ms\)/,'the heart blushes in after the last row');
});

const opening=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
const blade=fs.readFileSync(new URL('../resources/views/components/peony-manor-opening-scene.blade.php',import.meta.url),'utf8');
const script=fs.readFileSync(new URL('../public/assets/react-invitation.js',import.meta.url),'utf8');

test('the opening ends on the stage first frame: one shared geometry, the same names, the guest and a dissolve',()=>{
  const geometry=(source,prefix)=>source.slice(source.indexOf('/* stage geometry'),source.indexOf('/* end stage geometry */')).replaceAll(`.${prefix}-`,'.x-');
  assert.ok(geometry(css,'pm').length>2000);
  assert.equal(geometry(opening,'pmo'),geometry(css,'pm'));
  assert.match(opening,/\[data-state=leaving\]\{transform:none!important;opacity:0!important;pointer-events:none\}/);
  assert.match(blade,/data-opening-button disabled/);assert.match(blade,/data-peony-manor-opening/);assert.match(blade,/\{\{ \$guest \}\}/);
  assert.match(script,/const swanGardenStage = \['ivory-swan-garden', 'wisteria-glasshouse', 'peony-manor', 'rose-hour'\]\.includes\(settings\.config\.templateId\);/);
});

test('the opening assembles piece by piece: clouds, trees, house, fence, pillars, gate, peonies, doves, then the words',()=>{
  const at=name=>{const match=opening.match(new RegExp(`\\.pmo-${name}\\{--in:([\\w-]+);[^}]*--at:([\\d.]+)s`));assert.ok(match,name);return Number(match[2]);};
  const order=['stage-cloud-left','stage-cloud-right','stage-tree-left','stage-tree-right','stage-manor','gate-fence-left','gate-fence-right','gate-pillar-left','gate-pillar-right','gate-leaf-left','gate-leaf-right','stage-border','stage-cluster-left'].map(at);
  order.push(Number(opening.match(/\.pmo-stage-dove-1\{[^}]*--soar-at:([\d.]+)s/)[1]));
  order.slice(1).forEach((time,index)=>assert.ok(time>order[index],`piece ${index+1} follows the one before it`));
  assert.match(opening,/\.pmo-stage-manor\{--in:pmo-zoom/,'the house zooms in');
  assert.match(blade,/\$pmClock = 6700;/);assert.ok(6.7>order.at(-1),'the words come last');
  assert.match(opening,/@keyframes pmo-draw\{0%\{stroke-dashoffset:var\(--length\)/,'names are drawn by a pen');
  assert.match(opening,/\[data-arrival=pending\][^{]*\{animation-play-state:paused!important\}/,'nothing starts before the renderer is ready');
  assert.match(opening,/:not\(\[data-assembled\],\[data-opening-motion=reduced\]\) \.pmo-in\{animation/,'a tap or reduced motion shows the finished cover');
  assert.match(opening,/prefers-reduced-motion:no-preference/);
  assert.match(script,/\[data-opening-assembles\]/);
  assert.match(script,/closest\?\.\('\[data-opening-button\]'\)\) return;/,'a press on the button is never lost to the completion');
});

const {shotAt,sinkFor,CHANGE,REST}=load(fileURLToPath(new URL('src/lib/useFilm.ts',theme)));
const {motionOf}=load(fileURLToPath(new URL('src/lib/breeze.ts',theme)));

test('the page is a film: one shared sky, garlands and flower bed, six gardens, and every section a shot of its own',()=>{
  const html=render(structuredClone(sample)),ground=html.slice(html.indexOf('class="pm-paintings"'),html.indexOf('data-scroll-reader'));
  assert.deepEqual([...ground.matchAll(/data-pm-painting="(\w+)"/g)].map(match=>match[1]),['manor','grove','dell','park','arbour','gate']);
  assert.equal((ground.match(/data-show="on"/g)||[]).length,1,'one garden stands before the script runs');
  for(const [part,count] of [['pm-painting-sky',1],['pm-stage-cloud-right',1],['pm-composition pm-foot',1],['pm-crown',1],['class="pm-passing"',1]])assert.equal(ground.split(part).length-1,count,`${part} is shared, never repeated per garden`);
  const shots=[...html.matchAll(/class="pm-scene" data-pm-scene="(\w+)"/g)].map(match=>match[1]);
  assert.equal(shots.length,(html.match(/class="pm-hold/g)||[]).length);
  assert.deepEqual(shots.slice(0,2),['manor','manor'],'the greeting goes on in the cover picture');
  assert.equal(shots.at(-1),'manor','the farewell returns to it');
  assert.match(html.slice(html.indexOf('data-slide-id="akad"')),/data-pm-scene="grove"[\s\S]*?data-pm-scene="park"/,'the date, then the venue over the park');
  assert.match(html.slice(html.indexOf('data-slide-id="rsvp"')),/data-pm-scene="gate"/);
});

test('shots are fixed to the screen, nothing scrolls past, and a change only moves opacity and transforms',()=>{
  assert.match(css,/\[data-film=on\] \[data-scroll-reader\]\{overflow:hidden!important/);
  assert.match(css,/\[data-film=on\] \.pm-hold\{position:fixed;/);
  assert.match(css,/\[data-pm-live=on\]>\.pm-hold\{pointer-events:auto\}/,'only the shot on screen takes taps');
  assert.doesNotMatch(css,/pm-sweep|mask-position|scroll-snap/);
  for(const name of ['leave','arrive','fade-out','pass','in-far','in-rise','in-grow','in-camera','in-close'])assert.match(css.match(new RegExp(`@keyframes pm-${name}\\{[^\\n]*`))[0].replace(/[{}%\d]|from|to|var\(--way,\d?\)/g,' '),/^@keyframes[\s\w-]*?(?:\s*(?:opacity|transform):[^;]*;?)+\s*$/,name);
  const exits=[...css.matchAll(/animation:pm-(?:leave|fade-out) ([\d.]+)s/g)].map(match=>Number(match[1])*1000);
  assert.equal(exits.length,2);exits.forEach(time=>assert.ok(time<=CHANGE,'the old shot is gone before it is put away'));
  assert.ok(REST<CHANGE);
});

test('every garden comes in plane by plane, and the gate stays shut until a reply has been sent',()=>{
  for(const kind of ['manor','park','arbour','gate'])assert.match(css,new RegExp(`\\.pm-painting-${kind}:is\\(\\[data-show=on\\],\\[data-show=out\\]\\)[^{]*\\{[^}]*animation:pm-`),kind);
  assert.match(css,/\.pm-painting:is\(\[data-show=on\],\[data-show=out\]\) \.pm-view-tree\{[^}]*animation:pm-in-grow/);
  assert.match(css,/\[data-pm-gate=open\] \.pm-view-gate \.pm-gate-leaf\{transform:rotateY/);
  assert.doesNotMatch(css,/\[data-show=on\] \.pm-view-gate \.pm-gate-leaf\{transform/);
});

test('leaves, petals and pool water move; stone, iron and dry ground stay still',()=>{
  const [leaf]=motionOf(90,140,50,255,false),[petal]=motionOf(235,150,170,255,false);
  assert.ok(leaf>.9&&petal>.9);
  assert.deepEqual([...motionOf(236,224,204,255,true)],[0,0],'ivory stone');
  assert.deepEqual([...motionOf(80,82,86,255,false)],[0,0],'iron');
  assert.deepEqual([...motionOf(90,150,150,255,true)],[0,1],'water inside the pool');
  assert.equal(motionOf(90,150,150,255,false)[1],0,'the same paint elsewhere is not water');
  assert.deepEqual([...motionOf(90,140,50,0,false)],[0,0]);
});

test('a shot begins when its start is reached, and long words push the garden down',()=>{
  const starts=[0,250,500];
  assert.deepEqual([0,160,166,249,400,9999].map(top=>shotAt(starts,top,844)),[0,0,1,1,1,2]);
  assert.equal(sinkFor(200,844,440),0);assert.equal(sinkFor(420,844,440),30);assert.equal(sinkFor(2000,844,440),253);
});

test('every reveal pose is styled and motion respects reduced motion, "no animation" and the package',()=>{
  const html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-pm-reveal="([^"]+)"/g)].map(match=>match[1]));
  for(const kind of kinds){
    if(kind==='fade')assert.ok(css.includes(':not([data-pm-reveal=type],[data-pm-reveal=write]){opacity:0}'),kind);
    else assert.ok(css.includes(`[data-pm-reveal=${kind}]`),kind);
  }
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)/);
  assert.match(css,/\[data-animation=off\] \[data-pm-state\]\{opacity:1!important/);
  assert.match(css,/\[data-animation=off\] :is\(\.pm-ch,\.pm-calendar li,\.pm-calendar-heart\)\{opacity:1!important/,'typed letters and the calendar show at once without animation');
  assert.match(html,/data-motion-authored/);
  assert.match(html,/data-ambient="on"/);assert.match(html,/class="pm-petals"/);
  const content=structuredClone(sample);content.entitlements.customStyle=false;
  const plain=render(content);
  assert.match(plain,/data-ambient="off"/);assert.doesNotMatch(plain,/class="pm-petals"/);
  assert.match(render(structuredClone(sample),{style:{animation:false}}),/data-animation="off"/);
});

test('attire keeps custom guidance and offers safe named colours once, without extra keyboard stops',()=>{
  const content=structuredClone(sample);content.dressCode={theme:'Soft <sky>',description:'Busana pilihan keluarga.',colors:[{name:'Biru',hex:'#A9D9E6'},{name:'Peony keluarga',hex:'#EBB3C2'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(fileURLToPath(new URL('src/components/sections/DressCodeSection.tsx',theme))).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;sky&gt;','Busana pilihan keluarga.','Peony keluarga','Neon'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);assert.match(html,/role="group"/);assert.doesNotMatch(html,/<button|aria-pressed|Unsafe|javascript:/);
});

test('the reception keeps its own heading when the ceremony is hidden',()=>{
  const solo=structuredClone(sample);solo.sections.enabled.akad=false;
  const html=render(solo);
  assert.match(html,/pm-agenda-solo/);assert.doesNotMatch(html,/class="pm-countdown"/);
});
