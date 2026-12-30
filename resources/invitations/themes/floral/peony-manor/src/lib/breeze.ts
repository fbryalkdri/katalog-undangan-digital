/**
 * The garden's wind and water. Painted pictures stay one image each, but a small shader bends their leaves and petals
 * in a passing breeze and lets their water shimmer. What may move is read from the picture itself: a coarse map marks
 * green and pink paint as foliage and, inside the given pool, blue-green paint as water, so stone, iron and paths stay
 * perfectly still. One WebGL context serves all pictures and copies each result to that picture's own canvas, 30 times
 * a second and only while its garden is on screen. Without WebGL, or on a device too slow for it, the plain
 * image stays and only the falling water is drawn over it; without motion that water is a still picture.
 */
export type Pool={x:number;y:number;width:number;height:number;round?:boolean};
/** A fall of water as a curve in the picture's own pixels: start, bend, end; `width` of the stream. */
export type Stream={from:[number,number];bend:[number,number];to:[number,number];width:number;ring?:number};
export type Breeze={wind?:number;pool?:Pool;streams?:readonly Stream[]};
type Leaf=Breeze&{image:HTMLImageElement;canvas:HTMLCanvasElement;context:CanvasRenderingContext2D;stage:Element|null;art?:WebGLTexture;map?:WebGLTexture};

const VERTEX='attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FRAGMENT=`precision highp float;uniform sampler2D art,map;uniform float t,wind;varying vec2 v;
void main(){
  vec4 m=texture2D(map,v);
  float gust=.62+.38*sin(t*.41-v.x*2.6);
  vec2 bend=vec2(sin(t*1.15+v.x*9.+v.y*5.)+.45*sin(t*2.1+v.x*23.-v.y*11.),.5*sin(t*.95+v.x*13.+v.y*7.))*wind*gust*m.r;
  bend+=vec2(sin(v.y*210.+t*1.9)+.6*sin(v.y*120.-t*1.3+v.x*30.),.35*sin(v.x*70.+t*1.5))*.0019*m.g;
  vec4 c=texture2D(art,v+bend);
  float glint=sin(v.x*95.+t*1.1+sin(v.y*60.+t))*sin(v.y*340.-t*1.7+v.x*18.);
  c.rgb=min(c.rgb+pow(max(glint,0.),5.)*.5*m.g*c.a,vec3(c.a));
  gl_FragColor=c;
}`;

/** How strongly a painted pixel (0–255, unpremultiplied) moves: [as foliage or petal, as water]. */
export function motionOf(r:number,g:number,b:number,alpha:number,inPool:boolean):[number,number]{
  if(alpha<40)return [0,0];
  if(inPool&&b>r*1.04&&g>r)return [0,1];
  const green=g>=r*.97&&g>b*1.1?Math.min(1,(g-b)/70):0,pink=r>g*1.08&&b>g*.97?Math.min(1,(r-g)/45):0;
  return [Math.max(green,pink),0];
}

const leaves=new Set<Leaf>();
let plain=false;
let gl:WebGLRenderingContext|null=null,board:HTMLCanvasElement|null=null,frame=0,last=0,clock=0,failed=false,quality=1,slow=0;
let spots:{t:WebGLUniformLocation|null;wind:WebGLUniformLocation|null}={t:null,wind:null};

function start():boolean{
  if(gl)return true;
  if(failed)return false;
  board=document.createElement('canvas');gl=board.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  if(!gl){failed=true;return false;}
  const program=gl.createProgram()!;
  for(const [kind,source] of [[gl.VERTEX_SHADER,VERTEX],[gl.FRAGMENT_SHADER,FRAGMENT]] as const){const shader=gl.createShader(kind)!;gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);}
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){failed=true;gl=null;return false;}
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.bindAttribLocation(program,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(program,'p'),2,gl.FLOAT,false,0,0);
  gl.uniform1i(gl.getUniformLocation(program,'art'),0);gl.uniform1i(gl.getUniformLocation(program,'map'),1);
  spots={t:gl.getUniformLocation(program,'t'),wind:gl.getUniformLocation(program,'wind')};
  board.addEventListener('webglcontextlost',()=>{failed=true;gl=null;simplify();});
  return true;
}
/** From now on: plain pictures, with only the water still falling. */
function simplify(){plain=true;for(const leaf of leaves){delete leaf.canvas.dataset.live;leaf.context.clearRect(0,0,leaf.canvas.width,leaf.canvas.height);if(!leaf.streams)leaves.delete(leaf);}}
function texture(source:TexImageSource):WebGLTexture{
  const made=gl!.createTexture()!;gl!.bindTexture(gl!.TEXTURE_2D,made);
  gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
  gl!.texImage2D(gl!.TEXTURE_2D,0,gl!.RGBA,gl!.RGBA,gl!.UNSIGNED_BYTE,source);
  for(const [key,value] of [[gl!.TEXTURE_MIN_FILTER,gl!.LINEAR],[gl!.TEXTURE_MAG_FILTER,gl!.LINEAR],[gl!.TEXTURE_WRAP_S,gl!.CLAMP_TO_EDGE],[gl!.TEXTURE_WRAP_T,gl!.CLAMP_TO_EDGE]] as const)gl!.texParameteri(gl!.TEXTURE_2D,key,value);
  return made;
}
/** The coarse motion map, softened so moving petals never tear away from still stone. */
function mapOf(leaf:Leaf):HTMLCanvasElement{
  const {naturalWidth:w,naturalHeight:h}=leaf.image,width=120,height=Math.max(1,Math.round(width*h/w)),small=document.createElement('canvas');
  small.width=width;small.height=height;
  const context=small.getContext('2d',{willReadFrequently:true})!;context.drawImage(leaf.image,0,0,width,height);
  const pixels=context.getImageData(0,0,width,height),data=pixels.data,pool=leaf.pool;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4,px=(x+.5)/width*w,py=(y+.5)/height*h;
    const inside=!!pool&&(pool.round?((px-pool.x-pool.width/2)/(pool.width/2))**2+((py-pool.y-pool.height/2)/(pool.height/2))**2<=1:px>=pool.x&&px<=pool.x+pool.width&&py>=pool.y&&py<=pool.y+pool.height);
    const [leafy,wet]=motionOf(data[i]!,data[i+1]!,data[i+2]!,data[i+3]!,inside);
    data[i]=leafy*255;data[i+1]=wet*255;data[i+2]=0;data[i+3]=255;
  }
  context.putImageData(pixels,0,0);
  const soft=document.createElement('canvas');soft.width=width;soft.height=height;
  const out=soft.getContext('2d')!;out.fillStyle='#000';out.fillRect(0,0,width,height);
  [[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx,dy],index)=>{out.globalAlpha=1/(index+1);out.drawImage(small,dx!,dy!);});
  return soft;
}

/** Falling water: a pale ribbon with two sets of quicker strands sliding down it, and rings where it lands. */
function pour(context:CanvasRenderingContext2D,streams:readonly Stream[],scale:number,time:number){
  context.save();context.scale(scale,scale);context.lineCap='round';
  streams.forEach((stream,index)=>{
    const {from,bend,to,width,ring=0}=stream,sway=Math.sin(time*1.3+index*1.7)*width*.22;
    for(let wave=0;wave<(ring?3:0);wave++){
      const age=(time*.55+wave/3+index*.21)%1;
      context.globalAlpha=(1-age)*.7;context.strokeStyle='#FFFFFF';context.lineWidth=1.6;
      context.beginPath();context.ellipse(to[0],to[1],ring*(.18+age),ring*(.18+age)*.26,0,0,Math.PI*2);context.stroke();
    }
    const strand=(shift:number,line:number,alpha:number,color:string,dash:number[],speed:number)=>{
      context.globalAlpha=alpha;context.strokeStyle=color;context.lineWidth=line;context.setLineDash(dash);context.lineDashOffset=-time*speed-index*13;
      context.beginPath();context.moveTo(from[0]+shift,from[1]);context.quadraticCurveTo(bend[0]+shift,bend[1],to[0]+shift+sway*.4,to[1]);context.stroke();
    };
    strand(0,width,.34,'#DDF3F7',[],0);
    strand(-width*.22,width*.42,.72,'#FFFFFF',[width*2.6,width*1.1,width*1.2,width*.9],150);
    strand(width*.24,width*.28,.85,'#FFFFFF',[width*.9,width*1.7],205);
    context.setLineDash([]);
    /* Drops leaping where the fall meets the pool. */
    if(ring)for(let drop=0;drop<5;drop++){
      const age=(time*1.5+drop*.37+index*.19)%1,side=((drop*47+index*31)%19)/9.5-1;
      context.globalAlpha=(1-age)*.9;context.fillStyle='#FFFFFF';context.beginPath();
      context.arc(to[0]+side*ring*.42*age,to[1]-Math.sin(age*Math.PI)*ring*.5*(.5+Math.abs(side)*.5),1.7,0,Math.PI*2);context.fill();
    }
  });
  context.restore();
}

function overlay({image,canvas,context,streams}:Leaf,time:number){
  const width=Math.max(1,Math.min(image.naturalWidth,Math.round(image.offsetWidth*1.5))),height=Math.round(width*image.naturalHeight/image.naturalWidth);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  context.clearRect(0,0,width,height);pour(context,streams!,width/image.naturalWidth,time);
  if(!canvas.dataset.live)canvas.dataset.live='water';
}
function draw(leaf:Leaf,time:number){
  const {image,canvas,context}=leaf;
  if(!leaf.art){leaf.art=texture(image);leaf.map=texture(mapOf(leaf));}
  const width=Math.max(1,Math.round(Math.min(image.naturalWidth,image.offsetWidth*Math.min(devicePixelRatio||1,2)*1.2)*quality)),height=Math.max(1,Math.round(width*image.naturalHeight/image.naturalWidth));
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  if(board!.width<width)board!.width=width;
  if(board!.height<height)board!.height=height;
  gl!.viewport(0,board!.height-height,width,height);
  gl!.activeTexture(gl!.TEXTURE0);gl!.bindTexture(gl!.TEXTURE_2D,leaf.art);gl!.activeTexture(gl!.TEXTURE1);gl!.bindTexture(gl!.TEXTURE_2D,leaf.map!);gl!.activeTexture(gl!.TEXTURE0);
  gl!.uniform1f(spots.t,time);gl!.uniform1f(spots.wind,leaf.wind??.0045);
  gl!.enable(gl!.SCISSOR_TEST);gl!.scissor(0,board!.height-height,width,height);gl!.clearColor(0,0,0,0);gl!.clear(gl!.COLOR_BUFFER_BIT);gl!.drawArrays(gl!.TRIANGLES,0,3);
  context.clearRect(0,0,width,height);context.drawImage(board!,0,0,width,height,0,0,width,height);
  if(leaf.streams)pour(context,leaf.streams,width/image.naturalWidth,time);
  if(canvas.dataset.live!=='all')canvas.dataset.live='all';
}
function tick(now:number){
  frame=requestAnimationFrame(tick);
  if(document.hidden||now-last<31)return;
  const gap=now-last;last=now;clock+=Math.min(gap,60)/1000;
  if(document.querySelector('dialog[open]'))return;
  let drawn=0;
  for(const leaf of leaves)if(leaf.image.complete&&leaf.image.naturalWidth&&leaf.stage?.getAttribute('data-show')!=='off'){if(!plain&&!start())simplify();if(!plain)draw(leaf,clock);else if(leaf.streams)overlay(leaf,clock);drawn++;}
  /* A device that cannot keep up gets slightly coarser pictures first, then the still ones. */
  if(drawn)slow=Math.max(0,slow+(gap>80&&gap<600?2:-1));
  if(slow>60&&!plain&&!('pmBreeze' in document.documentElement.dataset)){slow=0;if(quality<1)simplify();else quality=.75;}
}
/** Brings one picture to life for as long as it is mounted; `still` only paints its water once. */
export function stir(image:HTMLImageElement,canvas:HTMLCanvasElement,breeze:Breeze,still=false):()=>void{
  const context=canvas.getContext('2d');
  if(!context)return()=>{};
  const leaf:Leaf={...breeze,image,canvas,context,stage:canvas.closest('[data-show]')};
  if(still||matchMedia('(prefers-reduced-motion: reduce)').matches){
    if(!breeze.streams)return()=>{};
    const once=()=>overlay(leaf,1.3);
    if(image.complete&&image.naturalWidth)once();else image.addEventListener('load',once,{once:true});
    return()=>image.removeEventListener('load',once);
  }
  if(plain&&!breeze.streams)return()=>{};
  leaves.add(leaf);if(!frame)frame=requestAnimationFrame(tick);
  return()=>{leaves.delete(leaf);if(gl){if(leaf.art)gl.deleteTexture(leaf.art);if(leaf.map)gl.deleteTexture(leaf.map);}if(!leaves.size){cancelAnimationFrame(frame);frame=0;}};
}
