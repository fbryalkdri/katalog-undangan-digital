import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {staticDressCodeRuntime} from './static-dress-code-runtime.mjs';

const theme=new URL('../resources/invitations/themes/minimalist/coeur-griffonne-scroll/',import.meta.url);
const base='/assets/renderers/coeur-griffonne-scroll';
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
    const resolved=path.resolve(path.dirname(file),name),target=[resolved,resolved+'.ts',resolved+'.tsx',resolved+'.mjs',resolved+'.json'].find(candidate=>fs.existsSync(candidate)&&fs.statSync(candidate).isFile());
    if(!target)throw Error('Missing '+name);return load(target);
  }
  vm.runInNewContext(code,{module,exports:module.exports,require,URL,URLSearchParams,Intl,console,Math,process:{env:{NEXT_PUBLIC_RENDERER_BASE:base}}},{filename:file});return module.exports;
}
const source=file=>fileURLToPath(new URL(file,theme));
const Master=load(source('src/components/MasterInvitation.tsx')).default;
const render=(config,props={})=>renderToStaticMarkup(React.createElement(Master,{config,mode:'catalog',guest:'Keluarga',videoUrl:sample.demoVideo,submitResponse:async()=>{},...props}));
const {revealDelays,REVEAL}=load(source('src/lib/useDoodleMotion.ts'));
const {deal,canPlay,MAX_PAIRS}=load(source('src/components/sections/MemoryGame.tsx'));
const {chipCode}=load(source('src/components/sections/DressCodeSection.tsx'));
const css=fs.readFileSync(new URL('src/app/globals.css',theme),'utf8');
const opening=fs.readFileSync(new URL('public/opening.css',theme),'utf8');
const slots=['cg-frame-ribbon','cg-heart','cg-heart-couple','cg-bow','cg-couple-dance','cg-venue','cg-table','cg-bouquet','cg-glasses','cg-envelope','cg-candle','cg-hands','cg-vinyl','cg-tonearm','cg-bubble','cg-seal','cg-sparkles','cg-icon-rings','cg-icon-cloche','cg-icon-cake','cg-icon-music'];

test('Coeur Griffonné exposes all fourteen Warisan sections, without capping the gallery',()=>{
  const content=structuredClone(sample);
  content.gallery=Array.from({length:40},(_,i)=>({src:`/photo-${i}.jpg`,alt:`Photo ${i}`}));
  assert.equal(visibleSections(content,'/video.webm').length,14);
  assert.equal(visibleConfig(content).gallery.length,40);
});

test('lower package rights cannot be enabled through section flags or media',()=>{
  const content=structuredClone(sample);
  Object.keys(content.entitlements).forEach(key=>content.entitlements[key]=false);
  content.entitlements.photos=15;
  const result=visibleConfig(content);
  assert.deepEqual(result.loveStory,[]);assert.deepEqual(result.rundown,{akad:[],resepsi:[]});assert.equal(result.giftShipping,null);
  const ids=visibleSections(content,'/video.webm');
  for(const id of ['lovestory','resepsi','dresscode','video','rundown','turut'])assert.ok(!ids.includes(id),id);
});

test('every hand-drawn slot is an original render, shipped locally, transparent and checksummed',async()=>{
  const sharp=runtime('sharp'),manifest=JSON.parse(fs.readFileSync(new URL('assets.manifest.json',theme),'utf8'));
  for(const name of slots){
    const file=new URL(`public/images/${name}.webp`,theme),entry=manifest.assets[`images/${name}.webp`],meta=await sharp(fileURLToPath(file)).metadata();
    assert.ok(entry,name);assert.equal(entry.status,'rendered',name);assert.equal(entry.licenseStatus,'contoh-owned',name);
    assert.match(entry.source,/^Original ImageGen illustration for Coeur Griffonné/,name);
    assert.equal(entry.sha256,createHash('sha256').update(fs.readFileSync(file)).digest('hex'),name);
    assert.deepEqual([entry.width,entry.height],[meta.width,meta.height],name);assert.ok(meta.hasAlpha,name);
  }
  const stationery=fs.readFileSync(new URL('src/components/Stationery.tsx',theme),'utf8');
  for(const name of slots){const [width,height]=manifest.assets[`images/${name}.webp`]?[manifest.assets[`images/${name}.webp`].width,manifest.assets[`images/${name}.webp`].height]:[0,0];assert.ok(stationery.includes(`'${name}':[${width},${height}]`),`${name} size map`);}
  for(const font of ['type/Prata-latin.woff2','type/Caveat-latin.woff2'])assert.equal(manifest.assets[font].licenseStatus,'ofl-1.1',font);
  for(const licence of ['Prata-OFL.txt','Caveat-OFL.txt'])assert.ok(fs.existsSync(new URL('public/type/'+licence,theme)),licence);
  assert.doesNotMatch(JSON.stringify(manifest.assets),/behance|mianouri|Terbet/i);
  for(const media of [sample.music.src,sample.demoVideo,...sample.gallery.map(photo=>photo.src),sample.sectionPhotos.cover[0].src,sample.sectionPhotos.video[0].src,sample.couple.bride.photo,sample.couple.groom.photo,...sample.loveStory.map(chapter=>chapter.image)])
    assert.ok(fs.existsSync(new URL('public/'+media.replace(base+'/',''),theme)),media);
});

test('Prata and Caveat are declared under their own names, outside any /fonts/ path the build rewrites',()=>{
  for(const sheet of [css,opening]){
    assert.match(sheet,/@font-face\{font-family:"Prata";[^}]*\/assets\/renderers\/coeur-griffonne-scroll\/type\/Prata-latin\.woff2/);
    assert.match(sheet,/@font-face\{font-family:"Caveat";[^}]*\/assets\/renderers\/coeur-griffonne-scroll\/type\/Caveat-latin\.woff2/);
    assert.doesNotMatch(sheet,/\/fonts\//);
  }
  assert.equal(sample.theme.typography.displayFont,'Prata');
});

test('all sections render in both languages with the reference set pieces and no foreign media',()=>{
  for(const locale of ['id','en']){
    const config={...structuredClone(sample),locale},html=render(config);
    assert.equal((html.match(/data-slide-id=/g)||[]).length,14);
    for(const id of config.sections.order)assert.ok(html.includes(`data-slide-id="${id}"`),id);
    for(const tone of ['cg-gallery cg-tone-blush cg-scalloped','cg-rsvp cg-tone-wine cg-scalloped','cg-footnote cg-tone-wine cg-scalloped'])assert.ok(html.includes(tone),tone);
    for(const art of slots)assert.ok(html.includes(`/images/${art}.webp`)||art==='cg-heart-couple'&&html.includes('cg-heart-couple'),art);
    for(const [label,pattern] of [['ribbon frame cover',/class="cg-cover-photo"/],['record player',/class="cg-player"/],['play button',/class="cg-play" aria-pressed="false"/],['volume',/aria-label="(?:Keraskan suara|Volume up)"/],
      ['mini record',/class="cg-mini-record"/],['confetti layer',/class="cg-confetti"/],['countdown',/class="cg-countdown"/],['colour chips',/class="cg-chips"/],['programme heart',/class="cg-programme-heart"/],
      ['memory board',/class="cg-memory-board"/],['polaroids',/class="cg-polaroid"/],['stamp',/class="cg-stamp"/],['video',/<video[^>]*controls=""/],['account',/<section class="cg-account"/],
      ['form',/<form/],['radio',/<input[^>]*type="radio"/],['calendar link',/calendar\.google\.com/],['instagram',/instagram\.com\/alika.contoh/],['audio',/<audio[^>]*src="\/assets\/renderers\/coeur-griffonne-scroll\/audio\/cg-music-box\.wav"/]])assert.match(html,pattern,label);
    assert.doesNotMatch(html,/src=""|Dibuat oleh|Made by|Created by|behance|mianouri|\/assets\/renderers\/(?!coeur-griffonne-scroll)/i);
    assert.ok(html.includes(locale==='en'?'No response is sent':'Konfirmasi tidak dikirim'));
    assert.match(html,locale==='en'?/We(?:&#x27;|')re getting married/:/Kami menikah/);
    assert.ok(html.includes(locale==='en'?'Find all the matching pairs':'Temukan semua pasangan'));
  }
});

test('public customer media stays empty and hostile names and URLs are safely rendered',()=>{
  const c=structuredClone(sample);c.gallery=[];c.sectionPhotos={};c.music={src:'',file:''};
  c.couple.bride={...c.couple.bride,name:'<script>alert(1)</script>',photo:'',instagram:'javascript:alert(1)'};
  c.couple.groom.photo='';c.loveStory=[];c.sections.enabled.lovestory=false;
  c.events.akad.mapsUrl='javascript:alert(1)';c.events.resepsi.mapsUrl='javascript:alert(1)';
  const html=render(c,{mode:'public',videoUrl:null});
  assert.doesNotMatch(html,/src=""|<script|javascript:|cg-demo-|<audio|<video|class="cg-player"|class="cg-mini-record"|class="cg-memory-board"/);
  assert.match(html,/&lt;script&gt;/);assert.match(html,/data-slide-id="rsvp"/);
});

test('the memory game deals two shuffled cards per photograph, at most six pairs, and needs two photographs',()=>{
  let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const cards=[...deal(6,random)];
  assert.equal(cards.length,12);
  const counts=cards.reduce((map,card)=>map.set(card.photo,(map.get(card.photo)??0)+1),new Map());
  assert.deepEqual([...counts.values()],Array(6).fill(2));assert.equal(new Set(cards.map(card=>card.key)).size,12);
  assert.notDeepEqual(cards.map(card=>card.photo),[0,0,1,1,2,2,3,3,4,4,5,5]);
  assert.equal(MAX_PAIRS,6);assert.equal(canPlay(1),false);assert.equal(canPlay(2),true);
  const c=structuredClone(sample);c.gallery=Array.from({length:9},(_,i)=>({src:`/customer/${i}.webp`,alt:`Foto ${i}`}));
  const html=render(c),board=html.split('class="cg-memory-board"')[1].split('class="cg-memory-message"')[0];
  assert.equal((board.match(/class="cg-tile"/g)||[]).length,12);
  assert.match(board,/aria-label="Kartu 1, tertutup"/);assert.doesNotMatch(board,/aria-pressed/);
  c.gallery=[{src:'/customer/solo.webp',alt:'Solo'}];
  const single=render(c);
  assert.doesNotMatch(single,/class="cg-memory-board"/);assert.match(single,/class="cg-photo-grid"/);
});

test('colour chips stay static figures with a stable code, unsafe colours are dropped',()=>{
  assert.equal(chipCode('#F5D0C7'),chipCode('#F5D0C7'));assert.match(chipCode('#700909'),/^\d{2}-\d{4}$/);
  const content=structuredClone(sample);content.dressCode={theme:'Soft <blush>',description:'Busana pilihan keluarga.',colors:[{name:'Blush',hex:'#F5D0C7'},{name:'Mocha keluarga',hex:'#6F5B45'},{name:'Unsafe',hex:'url(javascript:alert(1))'}],avoid:['Neon']};
  const Dress=load(source('src/components/sections/DressCodeSection.tsx')).default;
  const html=renderToStaticMarkup(React.createElement(Dress,{config:content,locale:'en'}));
  for(const text of ['Soft &lt;blush&gt;','Busana pilihan keluarga.','Mocha keluarga','Neon'])assert.ok(html.includes(text),text);
  assert.equal((html.match(/data-dress-swatch="true"/g)||[]).length,2);
  assert.doesNotMatch(html,/aria-pressed|Unsafe|javascript:|TCX|PANTONE/);
});

test('the cover is assembled like a scrapbook page and falls back to the initial without a safe photo',()=>{
  const Cover=load(source('src/components/sections/CoverSection.tsx'));
  for(const heroSrc of ['',undefined,'javascript:alert(1)']){
    const html=renderToStaticMarkup(React.createElement(Cover.default,{couple:sample.couple,weddingDate:sample.weddingDate,heroSrc,locale:'id'}));
    assert.match(html,/data-has-photo="false"/);assert.match(html,/cg-photo-fallback/);assert.doesNotMatch(html,/src=""|javascript:/);
  }
  const {COVER_STAGES}=Cover,cover=render(structuredClone(sample)).split('data-slide-id="greeting"')[0];
  assert.match(cover,new RegExp(`class="cg-cover-photo" data-cg-reveal="toss" data-cg-at="${COVER_STAGES.photo}"`));
  assert.match(cover,new RegExp(`cg-hooray" data-cg-reveal="write" data-cg-at="${COVER_STAGES.hooray}"`));
  assert.match(cover,new RegExp(`cg-married" data-cg-reveal="write" data-cg-at="${COVER_STAGES.married}"`));
  assert.ok(COVER_STAGES.heart<COVER_STAGES.photo&&COVER_STAGES.photo<COVER_STAGES.frame&&COVER_STAGES.frame<COVER_STAGES.hooray&&COVER_STAGES.married<COVER_STAGES.names);
});

test('each card lands its words first, then its doodles, with the shared stagger and caps',()=>{
  const delays=(...args)=>[...revealDelays(...args)];
  assert.deepEqual(delays(['content','content','ornament','ornament']),[0,140,360,500]);
  const many=delays(Array.from({length:12},(_,i)=>i<8?'content':'ornament'));
  assert.equal(Math.max(...many.slice(0,8)),REVEAL.firstCap);assert.equal(many[8],REVEAL.leadCap+REVEAL.gap);
});

test('every reveal kind is styled, the four signatures included, and motion respects reduced motion and the switch',()=>{
  const html=render(structuredClone(sample));
  const kinds=new Set([...html.matchAll(/data-cg-reveal="([^"]+)"/g)].map(match=>match[1]));
  for(const kind of ['rise','fall','left','right','zoom-in','fade','write','stick','toss','draw'])assert.ok(kinds.has(kind),kind);
  for(const kind of kinds)assert.ok(css.includes(`[data-cg-reveal=${kind}]`),kind);
  assert.match(css,/\[data-cg-reveal=write\]\[data-cg-state=pending\]\{opacity:1;clip-path:inset\(-40% 108% -40% -8%\)/);
  assert.match(css,/\[data-cg-reveal=stick\]\{transition-timing-function:var\(--cg-bounce\)/);
  assert.match(css,/\.cg-squiggle\[data-cg-reveal=draw\]\[data-cg-state=pending\] path\{stroke-dashoffset:1\}/);
  assert.match(css,/@media \(prefers-reduced-motion:reduce\)\{[^@]*\.cg-confetti\{display:none\}/);
  assert.match(css,/\[data-animation=off\] \[data-cg-state\]\{opacity:1!important/);
  assert.match(html,/data-motion-authored/);
});

test('the programme heart follows the scroll and inks the moments it has passed',()=>{
  const html=render(structuredClone(sample)),count=sample.rundown.akad.length+sample.rundown.resepsi.length;
  assert.match(html,new RegExp(`class="cg-programme" style="--cg-count:${count}"`));
  assert.equal((html.match(/style="--cg-at:/g)||[]).length,count);
  assert.match(css,/\.cg-programme-heart\{[^}]*top:calc\(10px \+ \(100% - 20px\)\*var\(--cg-progress\)\)/);
  assert.match(css,/\.cg-programme-ink\{[^}]*clip-path:inset\(0 -4px calc\(\(1 - var\(--cg-progress\)\)\*100%\) -4px\)/);
});

test('Warisan keeps the doodles boiling, while lower tiers and private previews stay still',()=>{
  assert.match(render(structuredClone(sample)),/data-ambient="on"/);
  const content=structuredClone(sample);content.entitlements.customStyle=false;
  assert.match(render(content),/data-ambient="off"/);
  assert.match(render(structuredClone(sample),{mode:'private'}),/data-ambient="off"/);
  assert.match(render(structuredClone(sample),{style:{animation:false}}),/data-animation="off"/);
  for(const rule of [/@keyframes cg-boil/,/\[data-ambient=on\] \.cg-boil>img\{animation:cg-boil/,/\[data-cg-visible=false\] :is\(\.cg-boil>img,\.cg-record-disc>img,\.cg-programme-heart\)/,/\.cg-player\[data-playing=true\] \.cg-record-disc>img\{animation:cg-spin/])assert.match(css,rule);
});

test('the reception keeps its own heading when the ceremony is hidden',()=>{
  const solo=structuredClone(sample);solo.sections.enabled.akad=false;
  const html=render(solo);
  assert.match(html,/cg-agenda-second cg-agenda-solo/);assert.doesNotMatch(html,/class="cg-countdown"/);
});

test('the opening drops the dancing heart in and peels the page away',()=>{
  assert.match(opening,/\[data-state=leaving\]\{transform:translate3d\(0,-115%,0\) rotate\(-5deg\)/);
  assert.match(opening,/transition:transform 1\.1s var\(--cgo-pull\)/);
  assert.match(opening,/\.cgo-heart\{animation:cgo-drop/);
  assert.match(opening,/prefers-reduced-motion:reduce/);
  const blade=fs.readFileSync(new URL('../resources/views/components/coeur-griffonne-opening-scene.blade.php',import.meta.url),'utf8');
  for(const part of ['cg-heart-couple.webp','data-coeur-griffonne-opening','data-opening-button disabled'])assert.ok(blade.includes(part),part);
});

test('the story is a pile of polaroids that keeps every chapter in the page, a plain column until motion lays them together',()=>{
  const html=render(structuredClone(sample)).split('data-slide-id="lovestory"')[1].split('data-slide-id=')[0];
  assert.equal((html.match(/class="cg-polaroid"/g)||[]).length,sample.loveStory.length);
  for(const chapter of sample.loveStory)for(const text of [chapter.chapter,chapter.year,chapter.description,chapter.image])assert.ok(html.includes(text),text);
  assert.doesNotMatch(html,/data-print-pile="on"/);assert.match(css,/\[data-print-pile=on\] \.cg-pile-hold\{position:sticky\}/);
});
