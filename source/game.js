import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id), pi=Math.PI,V=T.Vector3,vec=(...a)=>new V(...a),clamp=T.MathUtils.clamp
const icon=(id,d)=>$(id).insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>')
icon('help','M8 6H16Q20 6 21 11L22 17Q22 22 17 17L15 15H9L7 17Q2 22 2 17L3 11Q4 6 8 6M6 11H10M8 9V13M16 12h.1M18 10h.1')
icon('full','M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')
icon('view','M2 7H7L9 4H15L17 7H22V20H2ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0')
icon('pause','M8 5V19M16 5V19')
icon('left','M15 5L8 12L15 19');icon('right','M9 5L16 12L9 19');icon('nitro','M14 2L4 14H11L10 22L20 9H13Z')
let blocked=false, platformPause=false, adOpen=false, background=false, muted=false
let unlocked=false, lastMix=-1, audioCtx, bus, activeSong, previousCourse=-1
// All sounds come from licensed MP3s. Only the long music tracks use media
// elements. Decode each short sample once so a hit never seeks a URL mid-race.
const music=['audio/slacumen.mp3','audio/pyro.mp3'].map((url,i)=>{
 const song=new Audio()
 song.preload='auto';song.loop=true; song.volume=i?.38:.32; song.src=url
 return song
})
const clips={
 engine:['audio/engine.mp3',.23], ui:['audio/ui.mp3',.55],
 ready:['audio/ready.mp3',.68], go:['audio/go.mp3',.8],
 boost:['audio/boost.mp3',.39], jump:['audio/jump.mp3',.5],
 ring:['audio/ring.mp3',.73], lap:['audio/lap.mp3',.63],
 hit:['audio/hit.mp3',.66], wreck:['audio/wreck.mp3',.78],
 land:['audio/land.mp3',.43], finish:['audio/finish.mp3',.8]
}
const firstMix={engine:.052,boost:.15,jump:.17,ring:.25,wreck:.38,land:.19,ready:.29,go:.32,hit:.32,lap:.32,finish:.34}
const buffers={},voices={},bytes={}
for(const [name,[url]] of Object.entries(clips)){
 bytes[name]=fetch(url).then(res=>{if(!res.ok)throw Error(name);return res.arrayBuffer()}).catch(()=>null)
}
function silence(){return muted||blocked||platformPause||adOpen||background||document.hidden}
function stopClip(name){
 const node=voices[name]
 if(!node)return
 node.stop()
 delete voices[name]
}
function playSample(name){
 if(!unlocked||silence()||!buffers[name]||state==='paused')return
 stopClip(name)
 const source=audioCtx.createBufferSource(),volume=audioCtx.createGain()
 source.buffer=buffers[name]
 source.loop=name==='engine'||name==='boost'
 volume.gain.value=(course===0?firstMix[name]:undefined)??clips[name][1]
 source.connect(volume);volume.connect(bus)
 voices[name]=source
 source.onended=()=>{if(voices[name]===source)delete voices[name];source.disconnect();volume.disconnect()}
 source.start()
}
function syncSound(force=false){
 const race=state==='race', quiet=silence()||!unlocked||state==='paused'
 const key=(quiet?1:0)|(race?2:0)|(boost?4:0)|(lock>0?8:0)|(course<<4)
 if(key!==lastMix||force){
  lastMix=key
  const song=music[course===0?0:1]
  if(activeSong!==song){activeSong?.pause();activeSong=song}
  if(quiet||!race)song.pause()
  else if(song.paused)song.play().catch(()=>{})
  if(bus)bus.gain.value=quiet?0:1
  if(quiet||previousCourse!==course)for(const name of Object.keys(voices))stopClip(name)
  previousCourse=course
  for(const name of ['engine','boost']){
   if(quiet||!race||lock>0||name==='boost'&&!boost)stopClip(name)
   else if(!voices[name])playSample(name)
  }
 }
 if(voices.engine){
  const rate=course===0?.82+Math.min(.65,v*.008):.8+Math.min(1.45,v*.016)
  const engine=voices.engine
  if(Math.abs((engine.lastRate||0)-rate)>.025){engine.lastRate=rate;engine.playbackRate.setTargetAtTime(rate,audioCtx.currentTime,.05)}
 }
}
function unlock(){
 if(!unlocked){
  unlocked=true
  const Context=window.AudioContext||window.webkitAudioContext
  if(Context){
   audioCtx=new Context()
   bus=audioCtx.createGain();bus.connect(audioCtx.destination)
   for(const name in bytes){
    bytes[name].then(raw=>raw&&audioCtx.decodeAudioData(raw)).then(clip=>{
     buffers[name]=clip
     if(name==='engine'||name==='boost')syncSound(true)
    }).catch(()=>console.warn('Could not decode '+name))
   }
  }
  syncSound(true)
 }
 if(audioCtx&&audioCtx.state!=='running')audioCtx.resume().catch(()=>{})
}
document.addEventListener('click',e=>{unlock();if(e.target.closest('button')&&!e.target.closest('#drive,#sound'))playSample('ui')},true)
document.addEventListener('keydown',e=>{if(['Enter','Space','KeyP','KeyW','ArrowUp'].includes(e.code))unlock()})
function speaker(){$('sound').innerHTML='';icon('sound','M3 9H7L12 5V19L7 15H3Z'+(muted?'M16 9L22 15M16 15L22 9':'M16 9Q19 12 16 15M19 6Q25 12 19 18'))}
speaker();$('sound').onclick=()=>{muted=!muted;speaker();syncSound();playSample("ui")}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
if(PLAYGAMA||!document.fullscreenEnabled)$('full').hidden=true
let record=0
if(PLAYGAMA){record=window.savedBest;blocked=bridge.platform.isAudioEnabled===false;adOpen=bridge.advertisement.interstitialState==="opened"
bridge.platform.on(bridge.EVENT_NAME.AUDIO_STATE_CHANGED,on=>{blocked=!on;syncSound()})
bridge.platform.on(bridge.EVENT_NAME.PAUSE_STATE_CHANGED,on=>{platformPause=on;if(on&&state==='race')pause();syncSound()})
bridge.advertisement.on(bridge.EVENT_NAME.INTERSTITIAL_STATE_CHANGED,value=>{adOpen=value==='opened';if(adOpen&&state==='race')pause();syncSound()})
}else try{record=+localStorage.wraithbest||0}catch{}
const clockDigits=Array.from({length:100},(_,i)=>String(i).padStart(2,'0'))
const fmt=s=>{const ms=Math.trunc(s*1000);return clockDigits[Math.floor(ms/60000)%60]+':'+clockDigits[Math.floor(ms/1000)%60]+'.'+String(ms%1000).padStart(3,'0')}
function best(){$('best').textContent=record?fmt(record):'--:--.---'}best()
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,.045,340)
scene.add(cam);scene.background=new T.Color(0x392064);scene.fog=new T.FogExp2(0x1f2960,.0068)
let track=new T.CatmullRomCurve3([[0,0],[0,-190],[85,-310],[260,-345],[375,-233],[340,-90],[211,-65],[173,43],[294,133],[320,260],[172,339],[27,260],[0,128]].map(([x,z])=>vec(x,0,z)),true)
track.arcLengthDivisions=2000
let L=track.getLength()
const point=(s,out)=>track.getPointAt(((s%L)+L)%L/L,out),side=d=>vec(-d.z,0,d.x)
const tangentScratch=vec(),axis=vec(),bendA=vec(),bendB=vec()
function dir(s,out=vec()){return point(s+1,out).sub(point(s-1,tangentScratch)).normalize()}
function at(s,x,y,out=vec()){
 dir(s,axis)
 const p=point(s,out)
 return p.set(p.x-axis.z*x,y,p.z+axis.x*x)
}
function curve(s){return dir(s-4,bendA).cross(dir(s+4,bendB)).y/-8}
let seed=49;function rand(){return(seed=seed*16807%2147483647)/2147483647}
function tex(w,h,paint){let c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const basic=o=>new T.MeshBasicMaterial(o),mesh=(p,g,m)=>{let a=new T.Mesh(g,m);p.add(a);return a},group=p=>{let g=new T.Group;p.add(g);return g}
const white='#efffff',pink='#ff1fa9',cyan='#39edff',dark='#090c22'
let batch=[]
function block(x,y,z,w,h,l,c,r=0){let b=new T.BoxGeometry(w,h,l);b.rotateY(r);b.translate(x,y,z);let col=new T.Color(c),arr=[];for(let i=0;i<24;i++)arr.push(...col.toArray());b.setAttribute('color',new T.Float32BufferAttribute(arr,3));batch.push(b)}
function bake(p){mesh(p,mergeGeometries(batch),basic({vertexColors:true}));batch=[]}
function strip(a,b,h,map){let v=[],uv=[],idx=[],n=Math.ceil(L/2)
for(let i=0;i<=n;i++){for(let k of [a,b])v.push(...at(L*i/n,k,h).toArray());uv.push(0,i/n*110,1,i/n*110);let j=i*2;if(i)idx.push(j-2,j-1,j,j,j-1,j+1)}
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);mesh(scene,g,basic({map,side:T.DoubleSide}))}
const loadTex=name=>{const t=new T.TextureLoader().load(name);t.colorSpace=T.SRGBColorSpace;t.userData.src=name;return t}
const skyline=loadTex('SKYDATA'),facades=loadTex('TOWERDATA'),paint=loadTex('REARDATA')
let sky,asphalt,mirror=new T.PerspectiveCamera(),quality=1,frames=0,stamp=0,slow=0,fast=0
const rt=(depth=true)=>new T.WebGLRenderTarget(8,8,{depthBuffer:depth}),reflection=rt(),mainRT=rt(),bloom=rt(false),blur=rt(false)
const screen=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
let quad=mesh(screen,new T.PlaneGeometry(2,2),basic({}))
function fx(body,params={},vertex='gl_Position=vec4(position.xy,0.,1.);'){
return new T.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(params).map(([k,value])=>[k,{value}])),vertexShader:'varying vec2 st; varying vec4 clip;void main(){st=uv;'+vertex+'clip=gl_Position;}',fragmentShader:'varying vec2 st;varying vec4 clip;'+body})}
const bright=fx(`uniform sampler2D src;
void main(){vec3 c=texture2D(src,st).rgb;gl_FragColor=vec4(max(vec3(0.),c-.33)*1.48,1.);}`,{src:mainRT.texture})
const smear=fx(`uniform sampler2D src;uniform vec2 stepUV;
void main(){vec3 c=texture2D(src,st).rgb*.18;
for(int i=1;i<5;i++){float n=float(i);vec2 d=n*stepUV;c+=(texture2D(src,st+d).rgb+texture2D(src,st-d).rgb)*(.165-.025*n);}
gl_FragColor=vec4(c,1.);}`,{src:bloom.texture,stepUV:new T.Vector2()})
const grade=fx(`uniform sampler2D src,halo; uniform float speed,t;
void main(){vec2 r=st-.5;float edge=dot(r,r);vec3 c=texture2D(src,st).rgb;
c+=texture2D(halo,st).rgb*1.12;
c*=1.06-.94*edge;
if(speed>0. && edge>.056){
 float angle=atan(r.y,r.x)*15.278875;
 float seed=fract(floor(angle)*.61803);
 float d=abs(fract(angle)-.5);
 float shaft=1.-smoothstep(.012,.085,d);
 float travel=fract(sqrt(edge)*1.7-t*(1.25+seed)+seed*31.);
 float spark=smoothstep(.43,.93,travel)*(1.-smoothstep(.94,1.,travel));
 float mask=smoothstep(.056,.27,edge)*speed;
 vec3 tint=mix(vec3(.035,.48,1.),vec3(1.,.018,.3),step(.65,seed));
 c+=mask*tint*(shaft*spark*.84+.025);
}
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,{src:mainRT.texture,halo:bloom.texture,speed:0,t:0})
// Force actual draws at startup. Three's compile() alone does not upload
// vertex attributes, texture data or instance buffers until the first draw.
function warmCircuit(){
 const target=new T.WebGLRenderTarget(4,4)
 const flags=[]
 scene.traverse(o=>{
  flags.push([o,o.visible,o.frustumCulled])
  o.visible=true;o.frustumCulled=false
 })
 try{
  renderer.setRenderTarget(target)
  renderer.render(scene,cam)
 }finally{
  renderer.setRenderTarget(null)
  target.dispose()
  for(const [o,visible,cull] of flags){o.visible=visible;o.frustumCulled=cull}
 }
}
function pipeline(){
sky.position.copy(cam.position)
mirror.copy(cam,false);mirror.position.y*=-1;mirror.rotation.x*=-1;mirror.rotation.z*=-1
asphalt.visible=false
renderer.setRenderTarget(reflection);renderer.render(scene,mirror);asphalt.visible=true
renderer.setRenderTarget(mainRT);renderer.render(scene,cam)
function pass(m,target){quad.material=m;renderer.setRenderTarget(target);renderer.render(screen,ortho)}
pass(bright,bloom)
let u=smear.uniforms;u.src.value=bloom.texture;u.stepUV.value.set(1.35/bloom.width,0);pass(smear,blur)
u.src.value=blur.texture;u.stepUV.value.set(0,1/bloom.height);pass(smear,bloom)
grade.uniforms.speed.value=overdrive?1.45:boost?1:jump?.42:0;grade.uniforms.t.value=elapsed;pass(grade,null)
}
function monitor(t){
if(!stamp)stamp=t
frames++
if(t-stamp<1250)return
let rate=frames*1000/(t-stamp);stamp=t;frames=0
if(location.search.includes('fps=1'))$('fps').textContent=Math.round(rate)+' FPS'
slow=rate<29?slow+1:0;fast=rate>45?fast+1:0
if(slow>=2&&quality>.56||fast>=5&&quality<1){quality=clamp(quality+(slow?-.13:.08),.56,1);slow=fast=0;resize()}
}
let course=0,built=-1,tour=false,points=[],history=[],turbs=[],chosen=0,expert=false
let titles=['Shinjuku Loop','Jade Dynasty','Solar Vale'],drivers=['YOU','ION','JET','VEX','SOL','KAI'],maps=[track,
new T.CatmullRomCurve3([[0,0],[0,-167],[57,-284],[172,-294],[204,-185],[315,-170],[361,-75],[269,-8],[148,-46],[118,46],[237,104],[350,101],[364,208],[260,291],[126,239],[16,276],[-36,196],[0,92]].map(([x,z])=>vec(x,0,z)),true),
new T.CatmullRomCurve3([[0,0],[0,-234],[113,-333],[314,-314],[428,-219],[398,-61],[305,70],[382,192],[266,341],[53,355],[-82,254],[-53,128]].map(([x,z])=>vec(x,0,z)),true)]
const keysBest=['wraithbest','jade3','solar3'],records=[record,0,0]
try{for(let i of [1,2])records[i]=Number(PLAYGAMA?window.extraBest[i-1]:localStorage.getItem(keysBest[i]))||0}catch{}
const fir=loadTex('FIRDATA'),jade=loadTex('JADEDATA'),vale=loadTex('VALEDATA')
let images=[skyline,jade,vale]
function choose(){
state='select';clear();$('home').hidden=$('hud').hidden=$('overlay').hidden=true;$('pick').hidden=false
if(renderer)renderer.domElement.hidden=true
$('courses').innerHTML=''
titles.forEach((name,i)=>{
let b=document.createElement('button');b.className='course';b.id='route'+i
b.style.backgroundImage='linear-gradient(0deg,#030513fa 0%,#06071982 37%,transparent 78%),url('+images[i].userData.src+')'
b.innerHTML='<small>0'+(i+1)+'　/　'+['URBAN','TECHNICAL','HIGH SPEED'][i]+'</small><div><h3>'+name+'</h3><span>'+(maps[i].getLength()/1000).toFixed(2)+' KM　 ·　 '+(records[i]?fmt(records[i]):'NO RECORD')+'</span></div>'
b.onclick=()=>launch(i,false);$('courses').append(b)})
$('route'+chosen).focus({preventScroll:true})}
$('back').onclick=home;$('cup').onclick=()=>launch(0,true)
$('difficulty').onclick=()=>{expert=!expert;$('difficulty').textContent=expert?'AI　/　EXPERT':'AI　/　SPORT'}
function launch(i,champ){course=chosen=i;tour=champ;points=Array(6).fill(0);history=[];start()}
function result(pb){
let order=[0,1,2,3,4,5].sort((a,b)=>{let A=cars[a],B=cars[b];return (A.finish||Infinity)-(B.finish||Infinity)||B.s-A.s})
rank=order.indexOf(0)+1
let data='<p>'+titles[course]+'　<b>'+fmt(elapsed)+'</b> '+(pb?' • PB':'')+'</p><p>'+kills+' KOs　 '+hits+' RINGS　 '+slides+' DRIFTS</p><p>'+perfect+' PERFECT LANDINGS　 '+nearMisses+' NEAR MISSES</p>'
const other=order[rank===1?1:0],opponent=cars[other]
const margin=opponent.finish?Math.abs(elapsed-opponent.finish).toFixed(3)+' S':Math.max(1,Math.round(3*L-opponent.s))+' M'
data+='<p><b>'+margin+'</b> '+(rank===1?'AHEAD OF ':'BEHIND ')+drivers[other]+'</p>'
if(!tour){panel(rank===1?'Victory':'Finish • P'+rank,data,['Race again',start],['Circuits',choose],['Main menu',home]);return}
order.forEach((id,k)=>points[id]+=[10,7,5,3,2,1][k])
history.push(rank)
let table=[0,1,2,3,4,5].sort((a,b)=>points[b]-points[a]||order.indexOf(a)-order.indexOf(b))
data+='<p>RACE '+(course+1)+' / 3　 •　 FINISH P'+rank+'</p><div class=table>'+table.map((i,j)=>'<span '+(!i?'style="color:#51faff"':'')+'>'+(j+1)+'　'+drivers[i]+'　'+points[i]+'</span>').join('')+'</div>'
panel(course===2?(table[0]===0?'Cup champion':'Cup • P'+(table.indexOf(0)+1)):'Cup standings',data,course===2?['Race the cup again',()=>launch(0,true)]:['Next • '+titles[course+1],()=>{course++;start()}],['Circuits',choose])}
function rebuild(){
let keep=[...images,fir,paint,facades,glow]
for(let ob of [...scene.children])if(ob!==cam&&!ob.isLight){
ob.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();if(o.material){if(o.material.map&&!keep.includes(o.material.map))o.material.map.dispose();o.material.dispose()}})
scene.remove(ob)}
asphalt?.material.uniforms.noiseMap.value.dispose()
fish=[];jet=[];trails=[];turbs=[];trackMap=null;seed=49+course
track=maps[course];track.arcLengthDivisions=2000;track.updateArcLengths();L=track.getLength()
ramps=(course===0?[[78,0],[431,-4.5],[815,4.5],[1190,-4.5],[1570,4.5],[1823,0]]:course===1?[[95,4.3],[.22*L,-4],[.39*L,4],[.57*L,0],[.74*L,4],[L-188,-4]]:[[116,-4],[.21*L,4],[.41*L,-4],[.56*L,4],[.72*L,0],[L-201,4]]).map(([s,x])=>({s,x}))
scene.fog=new T.FogExp2([0x1f2960,0x125058,0xecbb9c][course],[.0068,.006,.0046][course])
city();cars=[pink,cyan,'#ff573d','#ae66ff','#ffcc17','#59ffb6'].map(c=>({obj:car(c)}))
landmarks();details();ribbons();setupFX();warmCircuit();built=course}
function landscape(){
let city=course===1,trees=[],blossoms=[]
sky.rotation.y=city?-.79:-.71
let mat=basic({vertexColors:true,side:T.DoubleSide}),shapes=[]
function shape(g,x,y,z,c,r=0){
g.rotateY(r);g.translate(x,y,z)
let colors=[],col=new T.Color(c)
for(let i=0;i<g.attributes.position.count;i++)colors.push(col.r,col.g,col.b)
g.setAttribute('color',new T.Float32BufferAttribute(colors,3));if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,j)=>j));shapes.push(g)}
function roof(x,y,z,r,col){
let g=new T.CylinderGeometry(.29*r,r,r*.32,8,2,true),p=g.attributes.position
for(let k=0;k<p.count;k++)if(p.getY(k)<0)p.setY(k,p.getY(k)+r*.11)
shape(g,x,y,z,col)
shape(new T.CylinderGeometry(r,r,.13,8),x,y-r*.06,z,'#ff9f36')}
function tower(x,z,h){
for(let i=0;i<h;i++){
let y=-3+i*5,w=6-i*.42
shape(new T.CylinderGeometry(w,w,5,8),x,y,z,'#451528')
shape(new T.CylinderGeometry(w+.05,w+.05,1.9,8),x,y+.35,z,'#ff7822')
for(let j=0;j<16;j++){let a=j*pi/8;shape(new T.BoxGeometry(.22,2.2,.22),x+Math.sin(a)*w,y+.4,z+Math.cos(a)*w,'#431120')}
roof(x,y+2.47,z,w*1.54,'#082e34')}
shape(new T.ConeGeometry(1.1,6,8),x,h*5+2,z,'#ed9c38')}
for(let i=0;i<Math.floor(L/32);i++){
let s=i*32
for(let a of [-1,1]){
let pos=at(s,a*(city?22+rand()*9:24+rand()*15),0)
if(city){
if(i%3===1||i%5===0)tower(pos.x,pos.z,2+Math.floor(rand()*5))
for(let j=0;j<5;j++){
let p=at(s+4*j,a*(11+rand()*6),0)
let ht=rand()*3
for(let z=0;z<44;z++)blossoms.push(p.x+rand()*3-1.5,ht+rand()*1.7,p.z+rand()*3-1.5)}
for(let j=0;j<3;j++){
let p=at(s+j*9,a*(14+rand()*22),0)
shape(new T.CylinderGeometry(.32,.29,.8,6),p.x,rand()*24+5,p.z,j%2?'#ff5322':'#ffb92b')}
}else{
for(let j=0;j<3;j++){
let q=at(s+j*11,a*(18+rand()*6),0),h=(rand()*8+6)*(i%6>3?.38:1)
let t=new T.PlaneGeometry(h*1.26,h);t.rotateY(yaw(s)-a*(.5+rand()*.46));t.translate(q.x,h*.5-.73,q.z);trees.push(t)}
if((i%6===1&&a===1)||(i%10===0&&a===-1)){
shape(new T.CylinderGeometry(.46,1.36,28,9),pos.x,11,pos.z,'#eee6d9')
let g=group(scene);g.position.set(pos.x,25,pos.z);g.rotation.y=yaw(s)-a*.63
let blades=[]
for(let j=0;j<3;j++){let b=new T.ConeGeometry(.64,14,4);b.translate(0,7,0);b.rotateZ(j*2*pi/3);blades.push(b)}
turbs.push(mesh(g,mergeGeometries(blades),basic({color:'#ffe7db'})))}
}}
if(i%12===11){mesh(scene,mergeGeometries(shapes),mat);shapes=[]}}
if(shapes.length)mesh(scene,mergeGeometries(shapes),mat)
if(city){
let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(blossoms,3));scene.add(new T.Points(g,new T.PointsMaterial({map:glow,color:0xff73a5,size:.79,alphaTest:.18,transparent:true})))
}else{
mesh(scene,mergeGeometries(trees),basic({map:fir,side:T.DoubleSide,alphaTest:.42}))
let ground=mesh(scene,new T.PlaneGeometry(1400,1400),basic({color:'#baa046'}));ground.rotation.x=-pi/2;ground.position.y=-2.7
for(let a of [-1,1]){
let field=tex(512,512,c=>{c.fillStyle='#6a732a';c.fillRect(0,0,512,512);for(let i=0;i<27000;i++){c.fillStyle=['#b1bb38','#d89b0a','#6c7428','#fadb41','#ffb130'][i%5];c.fillRect(rand()*512,rand()*512,2+rand()*5,1+rand()*6)}})
strip(a*9,a*30,-.39,field)}}
}
let fxPool=[],kills=0,hull=100,shake=0,lock=0,ghost=0,spin=0,knock=0,lastHit=0,wallCool=0
function setupFX(){
fxPool=[]
for(let k=0;k<4;k++){
let g=group(scene),fire=group(g)
for(let j=0;j<11;j++){let flame=mesh(fire,new T.IcosahedronGeometry(.37+rand()*.37,1),basic({color:j%3===0?0xffdd66:0xff4511,transparent:true,depthWrite:false}));flame.position.set(rand()*1.63-.8,rand()*1.27-.3,rand()*1.34-.67)}
let flare=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xffb737}));g.add(flare)
let bits=new T.InstancedMesh(new T.BoxGeometry(),basic({}),38);bits.instanceMatrix.setUsage(T.DynamicDrawUsage);bits.frustumCulled=false;g.add(bits)
let data=Array.from({length:38},(_,i)=>{bits.setColorAt(i,new T.Color(['#ff5b14','#ffe391','#fff7cb','#21182e'][i%4]));return [rand()*2-1,rand()+.2,rand()*2-1]})
let shock=mesh(g,new T.RingGeometry(.67,1,48),fx(`uniform float fade;
 void main(){float r=length(st-.5)*2.;float glow=smoothstep(.68,.96,r)*(1.-smoothstep(.96,1.,r));gl_FragColor=vec4(1.,.32,.025,fade*glow);}`,{fade:1},'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);'))
 shock.rotation.x=-pi/2;shock.position.y=.12
 Object.assign(shock.material,{side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 g.visible=false;fxPool.push({g,shock,fire,flare,bits,data,t:9})}}
function bang(s,y,h,big){
let f=fxPool.reduce((a,b)=>a.t>b.t?a:b)
f.g.position.copy(at(s,y,h+.62));f.t=0;f.big=big;f.fly=dir(s,f.fly).multiplyScalar(big?Math.min(63,v*.89):v*.45);f.g.visible=true
playSample(big?'wreck':'hit')}
const piece=new T.Object3D()
function effects(dt){
for(let f of fxPool){
if(!f.g.visible)continue
let t=f.t+=dt,m=f.big?1:.4;f.g.position.addScaledVector(f.fly,dt*Math.exp(-2*t))
if(t>m){f.g.visible=false;continue}
}}
function drawEffects(){
for(const f of fxPool){
if(!f.g.visible)continue
const t=f.t,m=f.big?1:.4,a=1-t/m
f.shock.visible=f.big&&t<.46;f.shock.scale.setScalar(1+18*t);f.shock.material.uniforms.fade.value=Math.max(0,1-t/.46)
f.fire.position.y=1.76*t;f.flare.position.y=1.8*t;f.flare.scale.setScalar((f.big?15:4)*(1-a*a+.27));f.flare.material.opacity=a*.67
f.fire.scale.setScalar(m*3.14*Math.sin(Math.sqrt(t/m)*pi));f.fire.children.forEach((o,i)=>{o.material.opacity=a*.9;o.rotation.x=t*(i+1)});f.fire.rotation.y=t*5
for(let j=0;j<f.data.length;j++){
let [u,w,z]=f.data[j],size=j%4===3?.46:.093
piece.position.set(t*u*16,Math.max(-.5,t*w*16-18*t*t),t*z*19)
piece.rotation.set(w*t*9,u*t*18,z*t*10);piece.scale.set(size*a,size*a,.84*a*m);piece.updateMatrix();f.bits.setMatrixAt(j,piece.matrix)}
f.bits.instanceMatrix.needsUpdate=true}}
function hurt(amount,sign){
if(ghost>0||lock>0)return
if(shieldReady){
 shieldReady=false;ghost=.85;tell('SHIELD BLOCK',.8);playSample('land');return
}
shake=.24;hull=Math.max(0,hull-amount);lastHit=elapsed
spin=sign*.55;knock=sign*10
if(!hull){
bang(dist,x,alt,true);lock=1.12;ghost=3.3;v*=.4;overdrive=turbo=0;charge=.55;drift=0;jump=null;alt=vy=pitch=0;landingTap=false;tell('REBOOTING',1.1)
}else bang(dist+1,x,alt,false)}
function contact(b,gap){
if(ghost>0||b.cool>0||b.wreck>0||Math.abs(gap)>4.14||Math.abs(b.x-x)>2.16||Math.abs(alt-b.height)>1.18)return
let sign=x>b.x?1:-1,closing=(v-b.v)*Math.sign(gap),side=Math.max(0,-sign*sideSpeed)
let power=Math.max(0,closing)+side*.85
b.cool=.7;b.shove=-sign*(7+side*.65);b.spin=-sign*.82
if(boost&&gap>-.4&&v>42||power>26&&gap>0||drifting&&side>7.8){
b.surge=b.burst=0;b.wreck=1.45;b.cool=3.15;b.v*=.38;b.take=null;b.height=b.pitch=0;kills++
bang(b.s,b.x,alt,true);shake=.155;charge=clamp(charge+.3,0,1);tell('K.O.  +30% NITRO',.84);v*=.96;return}
if(gap>0&&v>b.v){b.v+=Math.min(6,closing*.27);v=Math.max(12,v-closing*.71)}
if(gap<0&&closing>0){v+=Math.min(4,closing*.24);b.v=Math.max(14,b.v-closing*.68)}
hurt(Math.min(46,11+power*1.35),sign)
if(!lock&&!ghost)tell('IMPACT',.35)}
function updateDamage(dt){
shake=Math.max(0,shake-dt);wallCool=Math.max(0,wallCool-dt);ghost=Math.max(0,ghost-dt)
knock*=Math.exp(-6*dt);spin*=Math.exp(-4.3*dt)
if(lock>0){lock=Math.max(0,lock-dt);x*=Math.exp(-3*dt);if(!lock){hull=100;v=36;landingChain=0;tell('BACK ONLINE',.9)}}
else if(elapsed-lastHit>5)hull=Math.min(100,hull+dt*4)}
function city(){
let dome=new T.SphereGeometry(300,80,32)
let uv=dome.attributes.uv
for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2,clamp((uv.getY(i)-.5)*(course?2.22:2.25)+(course?.51:.36),.01,.995))
images[course].wrapS=T.RepeatWrapping;sky=mesh(scene,dome,basic({map:images[course],side:T.BackSide,fog:false}))
let road=tex(1024,1024,c=>{
let img=c.createImageData(1024,1024)
for(let i=0;i<img.data.length;i+=4){let j=i/4,u=j%1024,k=j>>10;img.data[i]=rand()*255;img.data[i+1]=128+42*Math.sin(k*.34+Math.sin(u*.14))+rand()*80-40;img.data[i+2]=rand()*56;img.data[i+3]=255}
c.putImageData(img,0,0)
c.fillStyle='#8080da'
for(let x of [21,998,256,512,768])for(let j=0;j<2;j++)c.fillRect(x,j*512,6,x==21||x==998?512:158)
for(let i=0;i<24;i++)for(let x of [0,1008])c.fillRect(x,i*43,16,21)
})
road.anisotropy=4
strip(-9,9,0,road)
asphalt=scene.children.at(-1)
asphalt.material=fx(`uniform sampler2D puddle,noiseMap;uniform float zone;
void main(){
vec2 uv=clip.xy/clip.w*.5+.5;
vec3 rough=texture2D(noiseMap,st).rgb;
float grain=texture2D(noiseMap,st*0.144).x-.5;
vec2 n=(rough.xy-.5)*vec2(.012,.041)+vec2(grain*.018,grain*.026);
vec3 light=texture2D(puddle,vec2(uv.x,1.-uv.y)+n).rgb;
float side=pow(abs(st.x-.5)*2.,4.);
vec3 edge=mix(vec3(.68,.005,.21),vec3(.004,.34,.55),st.x)*side;
vec3 c=vec3(.004,.005,.017)+rough.b*vec3(.102,.153,.23)+edge*(.24+.28*grain)+light*(.58+grain*.54);
if(zone>1.5)c=vec3(.08,.064,.07)+rough.b*.42+light*.09+side*vec3(.14,.045,.008);
else if(zone>.5)c=vec3(.007,.013,.014)+rough.b*.17+light*.48+side*vec3(.21,.037,.006);
gl_FragColor=vec4(c,1.);}`,{zone:course,noiseMap:road,puddle:reflection.texture},'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);')
road.colorSpace=T.NoColorSpace
if(course)landscape();else{let towers=[],n=0
let samples=Array.from({length:Math.ceil(L/8)},(_,k)=>point(k*8))
function tower(x,z,w,h,kind,r=0){
let g=new T.BoxGeometry(w,h,w),uv=g.attributes.uv
for(let i=0;i<uv.count;i++){let section=i<8?3:kind;uv.setXY(i,(section+.01+.98*uv.getX(i))/4,.01+uv.getY(i)*.87)}
g.rotateY(r);g.translate(x,h*.5-9,z);towers.push(g)
let foot=new T.BoxGeometry(w,65,w),fuv=foot.attributes.uv
for(let i=0;i<fuv.count;i++)fuv.setXY(i,.755+fuv.getX(i)*.24,fuv.getY(i)*.9)
foot.rotateY(r);foot.translate(x,-41.5,z);towers.push(foot)
block(x,h-9,z,w+.2,.28,w+.2,kind%2?cyan:pink,r);block(x,h-8,z,w*.74,2,w*.74,dark,r)
if(rand()<.55){block(x,h-4,z,.25,11,.25,dark);block(x,h+1.6,z,.55,.6,.55,'#ff1144')}
}
for(let i=-5;i<17;i++)for(let j=-16;j<16;j++){
let x=i*24+rand()*5,z=j*24+rand()*5
let gap=Math.min(...samples.map(p=>Math.hypot(p.x-x,p.z-z)))
if(gap<24||gap>135||rand()<.48||z<0&&z>-186&&Math.abs(x)<54)continue
tower(x,z,13+rand()*9,22+rand()**2*72,[0,1,1,3,3,2][Math.floor(rand()*6)])
}
tower(-27,-36,21,56,0);tower(27,-53,22,54,2);tower(-44,-82,23,78,1);tower(40,-127,24,83,3)
facades.anisotropy=4;mesh(scene,mergeGeometries(towers),basic({map:facades,color:0xc9dcff}));bake(scene)
let signs=['東京','NEON','夜行','WRAITH','高速','APEX'].map((s,i)=>basic({map:tex(512,160,c=>{c.fillStyle='#100935';c.fillRect(0,0,512,160);c.strokeStyle=c.fillStyle=i%2?pink:cyan;c.lineWidth=10;c.strokeRect(0,0,512,160);c.font='italic 900 91px sans-serif';c.textAlign='center';c.shadowColor=c.fillStyle;c.shadowBlur=20;c.fillText(s,256,113,475)})}))
var boards=signs,nSigns=0}
let N=Math.ceil(L/5)
for(let i=0;i<N;i++){
let s=i*L/N,d=dir(s),r=Math.atan2(-d.x,-d.z)
for(let a of [-1,1]){
let p=at(s,a*9.35,0),c=course===1?(a<0?"#ff3724":"#ffb83c"):course===2?(i%2?"#f76521":"#ffe9ba"):a<0?pink:cyan
block(p.x,.52,p.z,.65,1.15,5.9,dark,r);block(p.x,1.13,p.z,.68,.09,5.85,c,r);block(p.x,.48,p.z,.71,.18,3.8,c,r)
if(course===1&&i%3===1){block(p.x,2,p.z,.14,4,.14,"#381418",r);block(p.x,4,p.z,.69,1.04,.69,"#ff4213",r);block(p.x,4,p.z,.72,.67,.72,"#ffa02e",r)}
if(!course&&i%7===1&&s>80){const h=ramps.some(o=>delta(s,o.s)>0&&delta(s,o.s)<160)?13.6:8
 block(p.x,h/2,p.z,.22,h,.22,'#343465',r);block(p.x,h-2,p.z,.26,3,.26,c,r);let q=at(s,a*7.7,0);block(q.x,h,q.z,3.6,.14,.43,white,r)}
if(!course&&i>32&&i%19===0&&Math.abs(curve(s))<.01){let m=mesh(scene,new T.PlaneGeometry(16,5),boards[(nSigns++)%6]);m.position.copy(at(s,a*17,6));m.rotation.y=r-a*.9}
}
if(!course&&s>974&&s<1100){block(point(s).x,12.8,point(s).z,21,.34,.42,i%2?pink:cyan,r)}
if(i%4===0&&Math.abs(curve(s))>.009){
let a=curve(s)>0?-1:1,p=at(s,a*9.93,0)
block(p.x,1.99,p.z,2,1.25,.16,dark,r)
for(let j=-3;j<=3;j++){let q=at(s,a*9.93+a*(Math.abs(j)*.155-.24),0);block(q.x,2+j*.142,q.z,.63,.155,.22,"#ffbe32",r)}}
if(i%27===26)bake(scene)
}
let r=Math.atan2(-dir(0).x,-dir(0).z)
for(let j=0;j<24;j++)for(let k=0;k<2;k++){let p=at(.75*k,(j-11.5)*.75,0);block(p.x,.02,p.z,.75,.02,.75,(j+k)%2?white:dark,r)}
for(let a of [-1,1]){let p=at(0,a*9,0);block(p.x,4,p.z,.5,8,.6,course===2?"#ff8531":course===1?"#ff3523":pink,r)}
bake(scene)
}
const glow=tex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.32,'#ffffff99');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
function car(color){
let p=group(scene),tint=new T.Color(color)
let shell=new T.PlaneGeometry(1,1,42,48),pos=shell.attributes.position,uv=shell.attributes.uv
for(let i=0;i<pos.count;i++){
let u=uv.getX(i)*2-1,v=uv.getY(i),q=Math.max(0,(v-.705)/.295),z=2.12-2.5*q-.29*u*u-.14*Math.pow(1-v,4)
pos.setXYZ(i,u*1.29,Math.min(1.075,(v-.05)*1.55)+q*.04,z)}
shell.computeVertexNormals()
let lacquer=fx(`uniform sampler2D coat;uniform vec3 tint;uniform float player;
void main(){
vec3 c=texture2D(coat,st).rgb;
if(c.g>max(c.r,c.b)*1.28+.027)discard;
c.g=min(c.g,max(c.b,c.r)*1.1);
float lights=smoothstep(.14,.68,c.r);
c=mix(c,c.b*tint*1.4+lights*tint*2.+vec3(.03)*c.r,1.-player);
gl_FragColor=vec4(c,1.);}`,{coat:paint,tint,player:color===pink?1:0},'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);')
mesh(p,shell,lacquer)
let shape=new T.SphereGeometry(1,24,12);shape.scale(1.07,.34,2.08);shape.translate(0,.45,-.23)
mesh(p,shape,new T.MeshPhongMaterial({color:color===pink?0x151530:tint,specular:0x87dfff,shininess:16}))
let glass=mesh(p,new T.SphereGeometry(1,18,8),basic({color:0x101429}));glass.scale.set(.72,.39,1.13);glass.position.set(0,.69,-.38)
// Exactly the same four tires and rim meshes, two submissions per car.
const tires=new T.InstancedMesh(new T.CylinderGeometry(.367,.367,.33,18),basic({color:0x050510}),4)
const rims=new T.InstancedMesh(new T.TorusGeometry(.234,.021,5,20),basic({color}),4)
p.add(tires,rims)
let wheelIndex=0
for(let a of [-1,1]){
for(let z of [-1.38,1.37]){
tires.setMatrixAt(wheelIndex,new T.Matrix4().makeRotationZ(pi/2).setPosition(a*.925,.369,z))
rims.setMatrixAt(wheelIndex++,new T.Matrix4().makeRotationY(pi/2).setPosition(a*1.095,.37,z))}
block(a*1.01,.29,0,.045,.035,2.16,color)
block(a*.72,.46,-2.02,.5,.056,.06,cyan)
let sprite=new T.Sprite(new T.SpriteMaterial({map:glow,color,blending:T.AdditiveBlending,depthWrite:false,opacity:.56}));sprite.position.set(a*.64,.66,2.2);sprite.scale.set(1.68,.31,1);p.add(sprite)}
bake(p)
let shadow=mesh(p,new T.PlaneGeometry(4.7,6.5),basic({color:0x010112,map:glow,transparent:true,depthWrite:false}));shadow.rotation.x=-pi/2;shadow.position.set(0,.075,1.12);shadow.renderOrder=2
let pool=mesh(p,new T.PlaneGeometry(4.7,7),basic({color,map:glow,transparent:true,opacity:.51,blending:T.AdditiveBlending,depthWrite:false}));pool.rotation.x=-pi/2;pool.position.set(0,.055,.65)
shadow.userData.ground=pool.userData.ground=true;return p}
let cockpit=group(cam),wheel=group(cockpit),revBar,boostBar
function interior(){
 // Build the cockpit in screen-height units and batch the fixed panels separately
 // from the steering assembly. All pieces have actual depth in camera space.
 const ink='#080d1c',rubber='#12162b',metal='#333c5c',silver='#697496'
 let parts=[]
 function add(g,x,y,z,color,angle=0){
  g.rotateZ(angle);g.translate(x,y,z)
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  const a=[],n=g.attributes.normal,c=new T.Color(color)
  for(let i=0;i<n.count;i++){
   const light=color===pink||color===cyan||color===white?1:.65+.33*n.getY(i)+.21*n.getZ(i)+.17*n.getX(i)
   a.push(c.r*light,c.g*light,c.b*light)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(a,3));parts.push(g)
 }
 const bar=(x,y,z,w,h,d,c,r)=>add(new T.BoxGeometry(w,h,d),x,y,z,c,r)
 function plate(coords,z,c,b=.003,d=.01){
  const s=new T.Shape()
  coords.forEach(([x,y],k)=>k?s.lineTo(x,y):s.moveTo(x,y));s.closePath()
  add(new T.ExtrudeGeometry(s,{depth:d,bevelSegments:1,bevelSize:b,bevelThickness:b}),0,0,z-d,c)
 }
 function flush(parent){
  mesh(parent,mergeGeometries(parts),basic({vertexColors:true,side:T.DoubleSide,fog:false}));parts=[]
 }
 for(const a of [-1,1]){
  const panel=(points,z,c,b)=>plate(points.map(([x,y])=>[x*a,y]),z,c,b)
  panel([[0,-.31],[.21,-.296],[.43,-.242],[1.7,-.19],[1.7,-.78],[0,-.78]],-1.26,ink)
  panel([[.21,-.316],[.43,-.256],[1.67,-.195],[1.67,-.248],[.43,-.275]],-1.24,metal)
  bar(.887*a,-.234,-1.2,1.01,.004,.007,a<0?pink:cyan,.05*a)
  bar(.867*a,-.246,-1.199,1.01,.002,.007,silver,.05*a)
  for(let i=0;i<21;i++)bar((.466+i*.021)*a,-.312+.0013*i,-1.19,.012,.06,.01,metal,-.48*a)
  panel([[.36,-.34],[.66,-.318],[1.6,-.29],[1.6,-.65],[.32,-.65]],-1.14,rubber)
  bar(.76*a,-.35,-1.13,.77,.006,.008,a<0?pink:cyan,.068*a)
 }
 flush(cockpit)
 for(const a of [-1,1]){
  const panel=(points,z,c,b)=>plate(points.map(([x,y])=>[x*a,y]),z,c,b)
  // Forged spokes, rim, thumb switches and paddle shifters
  panel([[.06,.036],[.208,.125],[.269,.109],[.253,-.05],[.1,-.11]],-.01,metal,.008)
  panel([[.067,.02],[.211,.108],[.245,.097],[.236,-.029],[.086,-.082]],.003,ink)
  panel([[.085,.016],[.214,.092],[.222,.082],[.092,.001]],.012,a<0?pink:cyan,.0008)
  panel([[.177,.102],[.19,.17],[.226,.182],[.25,.073]],-.028,silver)
  bar(.263*a,.017,0,.051,.235,.044,rubber,-.1*a)
  bar(.193*a,-.089,0,.192,.043,.043,metal,.51*a)
  for(let k=0;k<3;k++){
   const u=(.133+k*.026)*a,h=-.015+k*.012
   add(new T.CylinderGeometry(.013,.014,.008,10).rotateX(pi/2),u,h,.015,silver)
   add(new T.CylinderGeometry(.009,.01,.009,10).rotateX(pi/2),u,h,.021,[pink,cyan,'#ff922d'][k])
  }
  const pad=(x,y,z,w,h,l,c,r=0)=>add(new T.SphereGeometry(1,14,9).scale(w,h,l),x*a,y,z,c,r*a)
  pad(.342,-.125,.034,.081,.186,.062,ink,.42)
  pad(.274,.04,.022,.07,.104,.06,rubber,.13)
  for(let k=0;k<4;k++){
   let h=.133-k*.031
   pad(.262+k*.004,h,.014,.055,.024,.044,ink,.22)
   pad(.276+k*.005,h+.005,.042,.037,.016,.019,k===0?silver:metal,.22)
   bar((.269+.005*k)*a,h+.006,.062,.026,.003,.003,k===0?cyan:silver,.22*a)
  }
  panel([[.234,.069],[.298,.103],[.335,.052],[.321,-.016],[.28,-.036],[.233,-.005]],.081,metal,.006)
  panel([[.244,.057],[.293,.089],[.321,.049],[.307,-.006],[.274,-.017],[.246,.005]],.09,ink)
  for(let k=0;k<3;k++)bar((.276+k*.013)*a,.032+.006*k,.096,.007,.037,.004,k===2?white:cyan,-.53*a)
  pad(.226,.047,.074,.03,.067,.031,metal,.56)
  pad(.214,.071,.086,.022,.035,.02,rubber,.56)
  for(let k=0;k<5;k++)pad(.299+.006*k,-.049-.014*k,.052,.075,.014,.06,[ink,pink,rubber,silver,ink][k],.34)
 }
 plate([[-.13,.094],[.13,.094],[.093,-.11],[-.093,-.11]],.026,metal,.009)
 plate([[-.122,.086],[.122,.086],[.087,-.104],[-.087,-.104]],.042,ink)
 for(let k=-8;k<=8;k++)bar(.012*k,.07,.05,.009,.01,.005,'#222a4e')
 plate([[-.043,.026],[0,-.027],[.043,.026],[0,.006]],.056,pink,.001)
 for(let k=0;k<3;k++)bar(0,-.051-k*.009,.05,.104-.015*k,.003,.004,silver)
 flush(wheel)
 revBar=mesh(wheel,new T.BoxGeometry(.204,.009,.004).translate(.102,0,0),basic({color:cyan}))
 revBar.position.set(-.102,.07,.057)
 boostBar=mesh(wheel,new T.BoxGeometry(.154,.004,.004).translate(.077,0,0),basic({color:pink}))
 boostBar.position.set(-.077,-.069,.059)
}
function instruments(){
 const fy=2*Math.tan(cam.fov*pi/360),fit=Math.min(1,cam.aspect*1.12)
 cockpit.scale.set(fy,fy,1)
 wheel.scale.set(fit,fit,fit)
 wheel.position.set(0,-.38+(1-fit)*.038-landing*.032,-1)
 wheel.rotation.z=clamp(-steer*.39-curve(dist+7)*6,-.47,.47)
 revBar.scale.x=.06+v*.0098;boostBar.scale.x=Math.max(.001,charge)
}
let exhausted=false;let renderer,cars=[],mode=0,state='home',elapsed,dist,v,x,steer,charge,boost,notice='',until=0,rank,last,lap,keys={},touch={}
function init(){
renderer=new T.WebGLRenderer({antialias:false,alpha:false});document.body.prepend(renderer.domElement)
scene.add(new T.HemisphereLight(0xa6bfff,0xea2dff,2));let sun=new T.DirectionalLight(0xffb4fb,2.5);sun.position.set(-3,5,-4);scene.add(sun)
interior();resize()}
function resize(){if(!renderer)return;cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?78:60;renderer.setPixelRatio(quality*Math.min(devicePixelRatio,2,Math.sqrt((document.body.classList.contains("touch")?1220000:2190000)/innerWidth/innerHeight)));renderer.setSize(innerWidth,innerHeight);cam.updateProjectionMatrix()
let w=renderer.domElement.width,h=renderer.domElement.height
mainRT.setSize(w,h);reflection.setSize(w>>2,h>>2);bloom.setSize(w>>2,h>>2);blur.setSize(w>>2,h>>2)}
window.onresize=resize
function clear(){keys={};touch={};for(let e of document.querySelectorAll('.on'))e.classList.remove('on')}
function start(){
$('pick').hidden=true;record=records[course];unlock();{try{if(!renderer)init();if(course!==built){built=-1;rebuild()}}catch(e){console.error(e);return panel('3D unavailable','<p>Enable WebGL 2 and reload in a supported browser.</p>',['Close',home])}}
$('overlay').hidden=$('home').hidden=true;$('hud').hidden=renderer.domElement.hidden=false
 resetRun();kills=lock=ghost=spin=knock=shake=wallCool=lastHit=0;hull=100;for(let f of fxPool)f.g.visible=false;$('fps').textContent='';rank=6;elapsed=-3;dist=v=x=steer=until=0;lap=1;charge=1;notice='';boost=false
cars.forEach((a,i)=>{a.s=i*8;a.x=i%2?-3:3;a.v=a.shove=a.spin=a.cool=a.wreck=a.finish=0})
last=performance.now();stamp=frames=0;state='race';clear();syncSound(true);playSample('ready');render()}
function panel(title,body,...actions){
clear();$('overlay').hidden=false;$('box').innerHTML='<h2>'+title+'</h2>'+body
actions.forEach(([s,f],i)=>{let b=document.createElement('button');b.textContent=s.toUpperCase();b.onclick=f;if(!i)b.className='primary';$('box').append(b)})}
function home(){state='home';$('pbLabel').textContent=titles[course].toUpperCase()+' PB';best();$('pick').hidden=true;$('overlay').hidden=$('hud').hidden=true;$('home').hidden=false;if(renderer)renderer.domElement.hidden=true}
function help(back){panel('Controls','<p><b>TAKEDOWN</b>　Boost into rivals to wreck them and regain 30% nitro. Avoid walls. Hull repairs after five clean seconds.</p><p><b>NEAR MISS</b>　Pass within about a metre of a rival without touching to trigger 1.65 s of overdrive and regain 20% nitro. Rivals can do it too.</p><p><b>SHIELD</b>　Two perfect landings in a row protect your hull from the next hit. Impacts can still slow you down.</p><p><b>CUP</b>　Earn 10, 7, 5, 3, 2 or 1 point per race. Final race order breaks ties.</p><p><b>STEER</b>　◀ ▶ / A D / left stick. Auto-gas is on. Hold W, ↑ or RT for extra throttle.</p><p><b>DRIFT</b>　Steer and brake into bends for 0.4 s, then release for a boost. Brake with S, ↓, Shift or LT.</p><p><b>JUMP</b>　Line up with gold ramps above 85 km/h. Steer through the ring to earn nitro and a speed burst. Tap nitro when prompted just before landing for a second boost.</p><p><b>NITRO</b>　⚡ / Space / gamepad A. Draft behind rivals to recharge.</p><p><b>CAMERA</b>　Camera / C / Y　 <b>PAUSE</b>　Ⅱ / P / Start</p>',['Back',back])}
function pause(){if(state!=='race'&&state!=='paused')return;state='paused';syncSound();panel('Race paused','',['Resume',resume],['Controls',()=>help(pause)],['Sound '+(muted?'off':'on'),()=>{$('sound').click();pause()}],['Restart',start],['Main menu',home])}
function resume(){if(platformPause||adOpen)return;unlock();stamp=frames=0;last=performance.now();state='race';syncSound(true);$('overlay').hidden=true}
function tell(s,t=1){notice=s;until=elapsed+t}
function camera(){if(state==='race'){mode=(mode+1)%3;tell(['CHASE','COCKPIT','BUMPER'][mode]);render()}}
$('start').onclick=choose;$('pause').onclick=pause;$('view').onclick=camera;$('help').onclick=()=>help(home)
function leave(){background=true;if(state==='race')pause();syncSound()}
function enter(){background=false;if(unlocked)unlock();syncSound()}
window.onblur=leave;window.onfocus=enter;window.onpagehide=leave;window.onpageshow=enter
document.onvisibilitychange=()=>document.hidden?leave():enter()
for(let id of ['left','right','nitro','brake']){
let b=$(id);b.onpointerdown=e=>{if(id==='nitro'&&canLand())landingTap=true;b.setPointerCapture(e.pointerId);touch[id]=true;b.classList.add('on')};b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{touch[id]=false;b.classList.remove('on')}}
window.oncontextmenu=e=>e.preventDefault()
const touchDevice=PLAYGAMA?['mobile','tablet'].includes(bridge.device.type):matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
document.body.classList.toggle('touch',touchDevice)
if(!PLAYGAMA)
window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')document.body.classList.add('touch')})
window.onkeydown=e=>{if(e.repeat)return;
if(e.code==='Enter'&&state==='race'){e.preventDefault();return}
if(e.code==='Space'&&state==='race'&&canLand())landingTap=true;
if(state==='select'){
if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();chosen=(chosen+(['ArrowLeft','ArrowUp'].includes(e.code)?2:1))%3;$('route'+chosen).focus()}
return}
if(e.code==='Enter'&&state==='done'&&document.activeElement===document.body){e.preventDefault();$('box').querySelector('button').click();return}
if(e.code==='KeyR'&&!tour&&state==='done'){start();return}
if(e.code==='Enter'&&state==='home'&&$('overlay').hidden&&document.activeElement===document.body){e.preventDefault();choose();return}
if(!PLAYGAMA&&['KeyA','KeyD','KeyW','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code))document.body.classList.remove('touch')
if(state==='race'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
if(e.code==='KeyP'){if(!$('overlay').hidden&&$('box').querySelector('h2').textContent==='Controls')$('box').querySelector('button').click();else state==='paused'?resume():pause()}if(e.code==='KeyC')camera();keys[e.code]=true;if(state==='race'&&e.code==='Space')e.preventDefault()}
window.onkeyup=e=>keys[e.code]=false
let ramps=[{s:78,x:0},{s:431,x:-4.5},{s:815,x:4.5},{s:1190,x:-4.5},{s:1570,x:4.5},{s:1823,x:0}]
const here=s=>(s%L+L)%L,delta=(a,b)=>here(a-b+L/2)-L/2,yaw=s=>Math.atan2(-dir(s).x,-dir(s).z)
let fish=[],stars,jet=[],arch=[],streak,trackMap
function koi(s,offset,scale,mirrorFish){
const g=group(scene);g.position.copy(at(s,offset,13));g.rotation.y=yaw(s)+.24;g.scale.set(scale*(mirrorFish?-1:1),scale,scale)
const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{t:{value:0},cold:{value:+mirrorFish}},
vertexShader:`uniform float t; varying vec2 v;varying vec3 p;
void main(){v=uv;p=position;vec3 q=p;q.z+=sin(p.x*.34-t*1.8)*pow(max(.0,p.x+7.)*.062,2.)*3.;q.y+=.46*sin(.42*p.x+t*1.9)*smoothstep(-5.,8.,p.x);
gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
fragmentShader:`varying vec2 v;varying vec3 p; uniform float t,cold;
void main(){vec2 a=v*vec2(22.,18.);a.x+=mod(floor(a.y),2.)*.5;float scale=length(fract(a)-.5);
float edge=smoothstep(.34,.49,scale);float patternSpot=smoothstep(.3,.54,sin(p.x*1.1+sin(p.y*1.6))+sin(p.z*1.2+p.y));
vec3 ink=mix(vec3(1.,.042,.006),vec3(1.,.57,.18),patternSpot);
ink=mix(ink,ink.bgr,cold);
float fin=step(1.1,v.x);float lines=step(.76,fract(14.*v.y+v.x*1.7));
vec3 result=mix(ink*(.72+edge*.42)+edge*.17,ink*(.43+lines*.86),fin);
float scan=.76+.24*sin(gl_FragCoord.y*2.+t*4.);
gl_FragColor=vec4(result*scan,.58);}`})
let body=new T.SphereGeometry(1,44,24),b=body.attributes.position,u=body.attributes.uv
for(let i=0;i<b.count;i++){let x=b.getX(i),y=b.getY(i),z=b.getZ(i),w=1-x*.55;b.setXYZ(i,x*7,2.25*y*w,1.85*z*w);u.setXY(i,(x+1)*.5,(y+1)*.5)}
mesh(g,body,mat)
function fin(a,b,c,d){let f=new T.PlaneGeometry(1,1,16,12),p=f.attributes.position,u=f.attributes.uv
for(let i=0;i<p.count;i++){let t=u.getX(i),r=u.getY(i),v=vec(...a).lerp(vec(...b),t).lerp(vec(...c).lerp(vec(...d),t),r);v.y+=Math.sin(t*pi)*.45;p.setXYZ(i,...v.toArray());u.setX(i,t+2)}
mesh(g,f,mat)}
for(let k of [-1,1]){
fin([5,.46*k,0],[11,4.6*k,.8],[6,0,0],[9,0,0])
fin([-4,0,k*1.6],[2,-3,k*4],[-1,0,k*1.6],[4,-1,k*2])
let e=mesh(g,new T.SphereGeometry(.31,12,10),basic({color:dark}));e.position.set(-5.37,.48,k*1.81)
let m=mesh(g,new T.TorusGeometry(.34,.071,6,20),basic({color:white}));m.position.copy(e.position);m.position.z+=k*.14
let whiskers=new T.CatmullRomCurve3([vec(-6.75,-.33,.58*k),vec(-7.44,-1.35,1.3*k),vec(-6.4,-3.3,2.3*k),vec(-3.9,-4,2*k)])
mesh(g,new T.TubeGeometry(whiskers,20,.04,5),basic({color:'#ffe594'}))}
fin([-3,2,0],[5,.83,0],[0,3.6,0],[4,1.7,0])
fish.push({s,g,mat})}
function landmarks(){
if(!course){koi(14,-.4,.69,false);koi(570,0,1.3,true);koi(1490,2,1.6,false)}
let texRamp=tex(512,1024,c=>{
c.fillStyle='#090f21';c.fillRect(0,0,512,1024)
for(let i=0;i<1024;i+=12){c.fillStyle='#2b283d';c.fillRect(0,i,512,2)}
for(let a of [0,484]){c.fillStyle='#ffad24';c.fillRect(a,0,28,1024);c.fillStyle=white;c.fillRect(a+12,0,4,1024)}
for(let i=0;i<5;i++){let h=190*i+38;c.beginPath();c.moveTo(49,h+89);c.lineTo(256,h);c.lineTo(463,h+89);c.strokeStyle=i%2?'#ff8222':'#ffe399';c.lineWidth=56;c.stroke()}})
for(let [j,r] of ramps.entries()){
let geo=new T.PlaneGeometry(1,1,1,22),pos=geo.attributes.position,uv=geo.attributes.uv
for(let i=0;i<pos.count;i++){let t=uv.getY(i);pos.setXYZ(i,...at(r.s+22*t,r.x+5.7*(uv.getX(i)-.5),.04+3*t*t).toArray())}
mesh(scene,geo,basic({map:texRamp,side:T.DoubleSide}))
for(let a of [-1,1])for(let i=0;i<11;i++){let h=3*((2*i+1)/22)**2,p=at(r.s+2*i+1,r.x+2.79*a,0);block(p.x,h*.5,p.z,.14,h+.09,2.18,i%2?dark:'#fb6820',yaw(r.s+2*i))}
let gate=group(scene);gate.position.copy(at(r.s+54,r.x,7.3));gate.rotation.y=yaw(r.s+54)
for(let [rad,w,color] of [[3,.11,'#ffac0c'],[2.84,.047,white],[3.23,.075,'#fb4b0e']])mesh(gate,new T.TorusGeometry(rad,w,5,56),basic({color}))
for(let i=0;i<12;i++){let a=i*pi/6;block(3.5*Math.sin(a),3.5*Math.cos(a),0,.26,.26,.18,'#ffe474')}
let trim=batch.splice(-12);mesh(gate,mergeGeometries(trim),basic({vertexColors:true}));r.gate=gate
}
bake(scene)
if(!course)for(let [s,count] of [[21,4],[375,4],[1390,9],[1770,4]]){
for(let i=0;i<count;i++){
let z=s+i*12,r=yaw(z)
for(let a of [-1,1]){
let p=at(z,10.4*a,0)
block(p.x,5.4,p.z,.72,11,.73,'#bf1f20',r)
block(p.x,4.3,p.z,.78,7.8,.78,'#37152a',r)
block(p.x,4.3,p.z,.82,5.6,.18,'#ff4934',r)
let lamp=at(z,8.15*a,0)
block(lamp.x,8.1,lamp.z,.1,2,.1,dark,r)
block(lamp.x,7.23,lamp.z,.74,1.23,.67,'#ff5423',r)
block(lamp.x,7.23,lamp.z,.77,.81,.71,'#ffb435',r)}
let p=point(z);for(let [h,w,c] of [[9,24,'#e83e1d'],[10.46,26,'#ff3512'],[11,28,dark],[11.36,28,'#ff9160']])block(p.x,h,p.z,w,h===11.36?.11:.48,1.12,c,r)
}bake(scene)}
if(!course)for(let k=0;k<2;k++){
let tunnel=group(scene),arr=[]
for(let i=0;i<=34;i++){
let s=(k?1620:640)+i*5
if(k&&i<19)continue
let p=point(s),r=yaw(s),c=k?'#ff236b':i%4?'#1268e8':'#62fdff'
let t=new T.TorusGeometry(11.6,.16,4,8,pi);t.rotateY(r);t.translate(p.x,0,p.z);arr.push(t)
for(let a of [-1,1]){let q=at(s,10.1*a,0);block(q.x,3.2,q.z,.5,6.4,5.95,'#081639',r);block(q.x,4,q.z,.65,.36,5.8,c,r);block(q.x,2.35,q.z,.76,1,.29,c,r)}
block(p.x,11.9,p.z,23,.36,6,dark,r)}
mesh(tunnel,mergeGeometries(arr),basic({color:k?pink:cyan}));bake(tunnel)}
let cloud=new T.BufferGeometry(),v=[]
for(let i=0;i<850;i++)v.push((rand()-.5)*90,rand()*30,(rand()-.5)*90)
cloud.setAttribute('position',new T.Float32BufferAttribute(v,3));stars=new T.Points(cloud,new T.PointsMaterial({color:'#ffc277',size:.096,transparent:true,opacity:.88,blending:T.AdditiveBlending,depthWrite:false}));scene.add(stars)
for(let k of [-1,1]){
let f=mesh(cars[0].obj,new T.ConeGeometry(.136,1,12),fx(`void main(){
 float edge=pow(max(0.,sin(st.y*3.14159)),.5);
 vec3 tint=mix(vec3(.025,.1,1.),vec3(.05,.91,1.),1.-st.y);
 gl_FragColor=vec4(tint+pow(1.-st.y,5.),(1.-st.y)*.89+.11*edge);
}`,{},'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);'));f.material.transparent=true;f.material.blending=T.AdditiveBlending;f.material.depthWrite=false;f.rotation.x=pi/2;f.position.set(k*.15,.39,2.14);jet.push(f)}
}
function animateWorld(){for(let blade of turbs)blade.rotation.z=elapsed*.62;
for(let {s,g,mat} of fish){g.visible=Math.abs(delta(s,dist))<142;if(g.visible){mat.uniforms.t.value=elapsed;g.position.y=(s===14?6.4:12.4)+Math.sin(elapsed*1.42+s)*(s===14?.46:1.55);g.rotation.z=.09*Math.cos(elapsed+s)}}
for(let r of ramps){r.gate.visible=Math.abs(delta(r.s+54,dist))<190&&r!==caught;r.gate.rotation.z=elapsed*.76}
stars.position.set(Math.round(cam.position.x/30)*30,Math.sin(elapsed)*.8,Math.round(cam.position.z/30)*30)
for(let f of jet){f.visible=!!boost;f.scale.y=1.2+.55*Math.sin(elapsed*53);f.position.z=2.07+f.scale.y*.5}
}
let landingTap=false,wasNitro=false,perfect=0,pad={},lastPad={},jump=null,caught=null,alt=0,vy=0,pitch=0,drift=0,slip=0,turbo=0,hits=0,jumps=0,slides=0,sideSpeed=0,landing=0,drifting=false
function resetRun(){
shieldReady=false;landingChain=nearMisses=overdrive=perfect=0;landingTap=wasNitro=false;jump=caught=null;alt=vy=pitch=drift=slip=turbo=hits=jumps=slides=sideSpeed=landing=0;drifting=exhausted=false
for(let c of cars){c.height=c.vy=c.pitch=0;c.take=null;c.fire=true;c.fuel=1;c.burst=c.surge=c.nextPass=c.from=0;c.tight=false;c.clean=true}}
function readPad(){
let gp
try{gp=Array.from(navigator.getGamepads?.()||[]).find(p=>p&&p.mapping==='standard')}catch{}
if(!gp){pad={};lastPad={};return}
let b=i=>gp.buttons[i]?.pressed
pad={go:b(0),cam:b(3),pause:b(9),turn:Math.abs(gp.axes[0])>.13?gp.axes[0]:+b(15)-b(14),brake:b(6)||b(1),gas:b(7)}
if(pad.go&&!lastPad.go){if(!$('overlay').hidden)$('box').querySelector('button')?.click();else if(state==='home')choose();else if(state==='select')document.activeElement.click()}
if(state==='select'){
if(Math.abs(pad.turn)>.45&&!(Math.abs(lastPad.turn)>.45)){chosen=(chosen+Math.sign(pad.turn)+3)%3;$('route'+chosen).focus()}
if(pad.cam&&!lastPad.cam)$('difficulty').click()
if(pad.pause&&!lastPad.pause)$('cup').click()
lastPad=pad;return}
if(pad.cam&&!lastPad.cam)camera()
if(pad.pause&&!lastPad.pause)state==='paused'?resume():pause()
lastPad=pad
}
function drawMap(){
if(!trackMap){
let canvas=$('map'),c=canvas.getContext('2d');trackMap=c
let bg=document.createElement('canvas');bg.width=280;bg.height=360
let m=bg.getContext('2d');m.lineJoin='round';m.beginPath()
for(let i=0;i<=260;i++){let p=point(i*L/260);m.lineTo(62+p.x*.445,180+p.z*.46)}
m.strokeStyle='#060822ab';m.lineWidth=19;m.stroke();m.strokeStyle='#dbeaffea';m.lineWidth=7;m.stroke()
for(let r of ramps){let p=point(r.s);m.fillStyle='#ffac24';m.fillRect(57+p.x*.445,175+p.z*.46,10,10)}
c.bg=bg}
let c=trackMap;c.clearRect(0,0,280,360);c.drawImage(c.bg,0,0)
for(let i=5;i>=0;i--){let p=point(cars[i].s);c.beginPath();c.arc(62+p.x*.445,180+p.z*.46,i?7:12,0,pi*2);c.fillStyle=i?'#fd2298':cyan;c.fill();c.strokeStyle='#050525';c.lineWidth=2;c.stroke()}}
function seek(s){let t=here(s);return ramps.find(r=>r.s>=t)||ramps[0]}
function canLand(){return jump&&vy<0&&alt<4.45&&!landingTap}
function flight(dt,prev){
if(!jump){
for(let r of ramps)if(delta(prev,r.s)<=0&&delta(dist,r.s)>0&&Math.abs(x-r.x)<2.71&&v>23){jump=r;caught=null;break}
}
if(!jump){pitch*=1-9*dt;return}
let u=delta(dist,jump.s)
if(u<22){
alt=3*(u/22)**2;pitch=.25*u/22;x=clamp(x,jump.x-2.7,jump.x+2.7)
return}
if(delta(prev,jump.s)<22){
landingTap=false;jumps++;vy=10+.074*v;v=Math.max(49,v);playSample('jump')
}
vy-=26*dt;alt+=vy*dt;pitch+=(clamp(vy*.017,-.18,.26)-pitch)*dt*7
if(u>=54&&delta(prev,jump.s)<54&&Math.hypot(x-jump.x,alt+.57-7.3)<2.78){
caught=jump;hits++;turbo=1.5;charge=Math.min(1,charge+.42);playSample('ring');tell('RING BOOST',.48)}
if(alt<=0){alt=vy=0;landing=.24;pitch=0;if(landingTap){
 perfect++;turbo=Math.min(2.4,turbo+1.18)
 if(!shieldReady&&++landingChain===2){
  shieldReady=true;landingChain=0;tell('SHIELD READY',1.06)
 }else tell('PERFECT LANDING',1.06)
 playSample('ring')
}else{landingChain=0;if(caught!==jump)tell('LANDED',.42);playSample('land')}jump=null;landingTap=false}
}
const SPORT_SKILL=[0,.08,.36,.65,.94,1]
// Rivals spend a finite nitro tank. Traffic, rings and clean passes refill it.
// A trailing driver gets faster recharge, never a position adjustment.
function rival(b,i,dt){
 if(b.finish)return
 b.cool=Math.max(0,b.cool-dt);b.shove*=Math.exp(-4*dt);b.spin*=Math.exp(-3.4*dt)
 if(b.wreck>0){
  b.wreck=Math.max(0,b.wreck-dt)
  if(!b.wreck){b.x=clamp(b.x,-5,5);b.v=36;b.fuel=1}
  return
 }
 const r=seek(b.s),gapR=here(r.s-b.s),behind=dist-b.s
 const skill=expert?.69+i*.062:SPORT_SKILL[i]
 const corner=Math.abs(curve(b.s+22))
 const attempt=gapR<136&&(ramps.indexOf(r)*7+i*3+Math.floor(b.s/L)*3+course)%10<3+skill*7
 let line=attempt?r.x:(i%2?-3:3)+Math.sin(b.s/47+i)*2.4
 let draft=false,nearest=32
 // Commit to the open side of a slower car before getting to its bumper.
 for(let j=0;j<6;j++){
  const o=cars[j]
  if(o===b||o.finish||o.wreck||(!j&&(ghost||lock)))continue
  const gap=j?o.s-b.s:behind,ox=j?o.x:x
  if(gap< -5||gap>nearest||Math.abs(b.height-(j?o.height:alt))>1.2)continue
  if(gap>4&&gap<26&&Math.abs(ox-b.x)<2)draft=true
  if(gap>5&&b.v<(j?o.v:v)-2)continue
  if(Math.abs(ox-line)<2.5||Math.abs(ox-b.x)<2.45){
   const side=Math.abs(ox)>4?-Math.sign(ox):b.x>=ox?1:-1
   line=ox+side*2.85;nearest=gap
  }
 }
 if(!b.take)b.x=clamp(b.x+(clamp((line-b.x)*4,-7-skill*4,7+skill*4)+b.shove)*dt,-7.56,7.56)
 b.burst=Math.max(0,b.burst-dt);b.surge=Math.max(0,b.surge-dt)
 const chase=clamp(behind/100,0,1),lead=clamp((-behind-14)/110,0,1)
 if(b.fuel<=0)b.fire=false
 if(b.fuel>.24&&(corner<.01||behind>18||b.s>3*L-220))b.fire=true
 const firing=b.fire&&b.burst<=0&&b.surge<=0
 b.fuel=clamp(b.fuel+dt*(firing?-.32:.047+(draft?.2:0)+chase*.23),0,1)
 const fast=firing||b.burst>0||b.surge>0
 // Top contenders ease off with a clear lead. Jade's tighter turns need extra braking.
 const pace=fast?88:61+skill*7
 const target=b.surge>0?96:pace-Math.min(14,corner*760)*(fast?.24:1)*(1.3-skill)
  -(1-skill)*(expert?7:14)-(expert?12:17)*lead
  -(1-chase)*((expert?.45:1.6)+(course===1?2.5:0)) + chase*(expert?3:2)
 b.v+=clamp(target-b.v,-13*dt,dt*(fast?(elapsed<4?19:25):16))
 for(let j=1;j<6;j++){
  const o=cars[j]
  if(o!==b&&!o.finish&&!o.wreck&&o.s>b.s&&o.s-b.s<6&&Math.abs(o.x-b.x)<2.2&&Math.abs(b.height-o.height)<1.25){
   b.v=Math.min(b.v,o.v)
   if(!b.take)b.x=clamp(b.x+(b.x>o.x?1:-1)*dt*6,-7.54,7.54)
  }
 }
 if(!b.take&&gapR<=b.v*dt&&Math.abs(b.x-r.x)<2.69&&b.v>23)b.take=r
 const old=b.s
 b.s+=b.v*dt
 if(b.s>=L*3)b.finish=elapsed-dt*(b.s-L*3)/(b.s-old)
 if(b.take){
  const t=delta(b.s,b.take.s)
  if(t<22){b.height=3*(t/22)**2;b.pitch=t*.011;b.vy=10+b.v*.074}
  else{
   b.vy-=26*dt;b.height+=b.vy*dt;b.pitch=b.vy*.014
   if(t>=54&&delta(old,b.take.s)<54&&Math.hypot(b.x-b.take.x,b.height-6.73)<2.78){
    b.burst=1.5;b.fuel=Math.min(1,b.fuel+.42)
   }
   if(b.height<=0){
    if((i+ramps.indexOf(b.take)*3+Math.floor(b.s/L))%5<skill*(expert?5:3))b.burst+=1.18
    b.take=null;b.height=b.pitch=0
   }
  }
 }
}
let nearMisses=0,overdrive=0,shieldReady=false,landingChain=0
function cleanPass(b){
 const gap=b.s-dist
 if(b.wreck||b.cool||ghost||lock||b.finish||elapsed<b.nextPass){b.from=0;return}
 if(Math.abs(gap)>4.2){
  const side=Math.sign(gap)
  if(b.from===-side&&b.tight&&b.clean){
   b.nextPass=elapsed+5
   if(side<0){
    nearMisses++;overdrive=1.65;charge=Math.min(1,charge+.2)
    tell('NEAR MISS  +20%',.9);playSample('ring')
   }else{b.surge=1.65;b.fuel=Math.min(1,b.fuel+.2)}
  }
  b.from=side;b.tight=false;b.clean=true
 }else{
  const lateral=Math.abs(b.x-x)
  if(lateral<=2.16||Math.abs(b.height-alt)>1.18)b.clean=false
  if(Math.abs(gap)<1.5&&lateral<3.55)b.tight=true
 }
}
function tick(dt){
if(platformPause||adOpen)return
let prev=elapsed;elapsed+=dt
if(Math.floor(prev)!==Math.floor(elapsed)&&elapsed<=.1)playSample(elapsed>0?'go':'ready')
if(elapsed<0)return
updateDamage(dt)
let a=+(!!(touch.right||keys.ArrowRight||keys.KeyD))-+(!!(touch.left||keys.ArrowLeft||keys.KeyA))||pad.turn||0,brake=touch.brake||keys.ArrowDown||keys.KeyS||pad.brake||keys.ShiftLeft||keys.ShiftRight
steer+=(a-steer)*dt*10
let bend=curve(dist+7),draft=false
for(let i=1;i<6;i++){
let b=cars[i]
rival(b,i,dt)
if(b.finish||b.wreck)continue
let gap=delta(b.s,dist)
if(gap>4&&gap<26&&Math.abs(b.x-x)<2&&!jump)draft=true
contact(b,gap)}
if(lock>0){boost=false;v*=Math.exp(-2*dt);sideSpeed=0;return}
overdrive=Math.max(0,overdrive-dt);landing=Math.max(0,landing-dt);turbo=Math.max(0,turbo-dt)
drifting=!!(brake&&!jump&&v>29&&Math.abs(a)>.25&&Math.abs(bend)>.002)
if(drifting)drift+=dt
else if(drift){if(drift>.37&&Math.abs(x)<7.7&&!jump){slides++;turbo=Math.max(turbo,Math.min(1.25,drift*1.32));tell('DRIFT BOOST',.85);playSample('ring')}drift=0}
slip+=((drifting?steer:0)-slip)*dt*6
if(charge<=0)exhausted=true;if(charge>.2)exhausted=false
let nitroDown=!!(touch.nitro||keys.Space||pad.go)
if(nitroDown&&!wasNitro&&canLand())landingTap=true
wasNitro=nitroDown
let firing=!exhausted&&!brake&&(touch.nitro||keys.Space||pad.go)&&charge>0&&turbo<=0&&!overdrive
boost=!!firing||turbo>0||overdrive>0
charge=clamp(charge+dt*(firing?-.32:drifting?.27:draft?.245:.047),0,1)
let gas=keys.KeyW||keys.ArrowUp||pad.gas
let accel=drifting?-5:brake&&!jump?-37:boost?25:v>(gas?66:61)?-13:(gas?17:14)*(1-v/(gas?71:66))
v=clamp(v+accel*dt,0,overdrive?96:boost?88:Math.max(v,gas?66:61))
sideSpeed+=((steer*Math.min(jump?7:drifting?8:12,v*.35)-bend*v*v*(jump?.016:drifting?.075:.123))-sideSpeed)*dt*(drifting?5:12)
x+=(sideSpeed+knock)*dt
if(Math.abs(x)>7.76){
let sign=-Math.sign(x);x=clamp(x,-7.76,7.76)
if(wallCool===0&&v>35&&Math.abs(sideSpeed)>2.2&&!jump){wallCool=.63;hurt(Math.min(51,Math.abs(sideSpeed)*1.8+v*.25),sign);sideSpeed=sign*8;v*=.78;if(!lock&&!ghost)tell('BARRIER',.42)}
else sideSpeed=0
overdrive=drift=turbo=0;if(v>28)v=Math.max(28,v-dt*68)}
let old=dist
dist+=v*dt/(1-clamp(x*bend,-.11,.11));flight(dt,old);rank=1;for(let i=1;i<6;i++){cleanPass(cars[i]);if(cars[i].s>dist)rank++}
if(draft&&!boost&&elapsed>1&&elapsed>until)tell('SLIPSTREAM',.15)
if(dist>=lap*L){
if(lap<3){lap++;tell(lap===3?'FINAL LAP':'LAP 2',1.7);playSample('lap')}
else{state='done';syncSound();cars[0].s=dist;cars[0].finish=elapsed-dt*(dist-L*3)/(dist-old);elapsed=cars[0].finish;let pb=!record||elapsed<record;if(pb){record=records[course]=elapsed;best();if(PLAYGAMA)bridge.storage.set([keysBest[course]],[String(record)]).catch(()=>{});else try{localStorage.setItem(keysBest[course],String(record))}catch{}}
if(PLAYGAMA)bridge.advertisement.showInterstitial();playSample('finish');result(pb)}}}
const uiText={}
function show(id,value){if(uiText[id]!==value){$(id).textContent=value;uiText[id]=value}}
const rearMarkers=Array.from({length:5},()=>{
 const marker=document.createElement('em');marker.textContent='▲';marker.hidden=true;$('radar').append(marker);return marker
})
function render(){
let first=mode===1;
cars[0].s=dist;cars[0].x=x;cars[0].obj.visible=!mode&&!lock
cars.forEach(({obj,s,x},i)=>{if(i)obj.visible=!cars[i].wreck&&s<3*L&&Math.abs(delta(s,dist))<144
if(!obj.visible)return
if(i&&cars[i].cool>0&&cars[i].wreck===0&&cars[i].cool>.7&&Math.floor(elapsed*10)%3===0){obj.visible=false;return}
at(s,x,i?cars[i].height:alt,obj.position);obj.rotation.set(i?cars[i].pitch:pitch,yaw(s)-(i?0:steer*.09+slip*.29),i?0:-steer*.036-slip*.051,'YXZ')
obj.rotation.y+=i?cars[i].spin:spin;obj.children.forEach(o=>{if(o.userData.ground){o.visible=obj.position.y<.32}})})
cockpit.visible=first;
let d=dir(dist),h=[2.42,1.23,.68][mode]+alt-.17*Math.sin(landing/.24*pi)
cam.position.copy(at(dist,x,h)).addScaledVector(d,[-6.86-(jump?.08*alt:0),.38,2.38][mode])
cam.lookAt(at(dist+22,x+steer*.54,mode?h-.9+pitch*3-alt*.31:-1.09+alt*.61+pitch*3))
cam.rotateZ(-steer*.022-Math.min(.035,Math.max(-.035,curve(dist)*v*.042)));cam.fov+=( (cam.aspect<1?78:60)+(boost?7:0)-cam.fov)*.18;cam.updateProjectionMatrix();if(first)instruments()
if(shake>0){cam.rotateZ(shake*.12*Math.sin(elapsed*90));cam.position.y+=shake*.4*Math.sin(elapsed*118)}
$('flash').style.opacity=shake*3;$('health').style.width=hull+'%';const hud=$('hud')
if(hud.classList.contains('armored')!==shieldReady)hud.classList.toggle('armored',shieldReady)
if(hud.classList.contains('surge')!==!!overdrive)hud.classList.toggle('surge',!!overdrive)
show('status',(lock?'REBOOT':ghost?'PROTECTED':shieldReady?'SHIELD':'HULL '+Math.ceil(hull)+'%')+'　'+kills+' KO')
animateWorld();animateRibbons();drawEffects();pipeline();drawMap()
show('pos',(rank||6)+'/6');show('lap',lap+'/3');show('time',fmt(Math.max(0,elapsed)).slice(0,-1));show('speed',Math.round(v*3.6));$('fill').style.width=charge*100+'%'
const launchUI=$('launch'),count=elapsed<0?Math.ceil(-elapsed):elapsed<.8?'GO':0
if(launchUI.hidden===!!count)launchUI.hidden=!count
if(count){
 const label=String(count)
 if(uiText.digits!==label){
  show('digits',label);launchUI.dataset.step=label
  for(let a of $('digits').getAnimations?.()||[])a.cancel()
  $('digits').animate?.([{transform:'scale(1.36) skewX(-10deg)',opacity:.35},{transform:'scale(1) skewX(-10deg)',opacity:1}],{duration:205,easing:'ease-out'})
 }
 show('zone',titles[course].toUpperCase())
}
if(hud.classList.contains('pov')!==first)hud.classList.toggle('pov',first)
if(hud.classList.contains('thrust')!==boost)hud.classList.toggle('thrust',boost)
show('msg',elapsed<.8?'':elapsed<until?notice:drifting?'DRIFT '+Math.floor(100*Math.min(1,drift/.37))+'%':'')
let next=seek(dist),gap=here(next.s-dist),need=next.x-x
let hint=lap===3&&next.s<here(dist)&&!jump?'':jump&&elapsed>until&&delta(dist,jump.s)<54?'◎  AIR RING':!jump&&gap<152?(Math.abs(need)<2.65?'▲  RAMP':need<0?'◀  RAMP':'RAMP  ▶')+'　'+Math.ceil(gap-.001)+' M':''
if(elapsed<.8)hint=''
if(canLand())hint=pad.go!==undefined?'TAP  A':document.body.classList.contains('touch')?'TAP  ⚡':'TAP  SPACE'
if(landingTap)hint='✓  LOCKED'
if(lock)hint=''
for(let i=1;i<6;i++){
 const b=cars[i],d=delta(b.s,dist),marker=rearMarkers[i-1]
 const hidden=!!b.wreck||!!b.finish||d>=0||d<=-17
 if(marker.hidden!==hidden)marker.hidden=hidden
 if(!hidden)marker.style.left=clamp(50+(b.x-x)*5,6,94)+'%'
}
if($('hint').textContent!==hint)$('hint').innerHTML=hint?'<span>'+hint+'</span>':''}
requestAnimationFrame(loop)
function loop(t){requestAnimationFrame(loop);readPad()
syncSound()
if(state!=='race')return
monitor(t);let dt=Math.min(.2,(t-last)/1000);last=t;
while(dt>0&&state==='race'){let step=Math.min(dt,.015);tick(step);effects(step);dt-=step}render()}
let trails=[];const ribbonPoint=vec()
function ribbons(){
for(let k of [-1,1]){
let geo=new T.PlaneGeometry(1,1,1,18),g=mesh(scene,geo,fx(`uniform float slide;
void main(){float fade=(1.-st.y)*pow(1.-abs(st.x*2.-1.),1.7);gl_FragColor=vec4(mix(vec3(.12,.88,1.),vec3(1.,.07,.24),slide),fade*.88);}`,{slide:0},'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);'))
for(let j=0;j<19;j++){geo.attributes.uv.setY(2*j,j/18);geo.attributes.uv.setY(2*j+1,j/18)}
geo.attributes.position.setUsage(T.DynamicDrawUsage)
g.frustumCulled=false;g.material.side=T.DoubleSide;g.material.transparent=true;g.material.blending=T.AdditiveBlending;g.material.depthWrite=false;trails.push({k,g})}}
function animateRibbons(){
for(let {k,g} of trails){
g.visible=!mode&&!lock&&(boost||drifting)
if(!g.visible)continue
g.material.uniforms.slide.value=drifting||overdrive?1:0
let pos=g.geometry.attributes.position,uv=g.geometry.attributes.uv
for(let j=0;j<19;j++){
let f=j/18,back=2.1+f*(drifting?3.7:overdrive?8:5.4)
let p=at(dist-back,x+k*.73+back*(slip*.23+steer*.08)-sideSpeed*.034*f,Math.max(.18,alt+.63-back*pitch),ribbonPoint)
for(let t=0;t<2;t++)pos.setXYZ(2*j+t,p.x,p.y+(t-.5)*(.23+.58*f),p.z)
}
pos.needsUpdate=true}}
// Batch track furniture into one set of solid meshes and one sign atlas per circuit.
function details(){
 const accent=[cyan,'#ffa334','#28ebff'][course],second=[pink,'#ff3922','#ff6134'][course]
 const steel=['#222641','#472031','#464856'][course],trim=['#725588','#c87738','#e2d7b3'][course]
 const signs=[],arrays=[],name=['SHINJUKU','JADE DYNASTY','SOLAR VALE'][course]
 const atlas=tex(1024,512,c=>{
  for(let row=0;row<4;row++){
   c.save();c.translate(0,128*row)
   const g=c.createLinearGradient(0,0,1024,0)
   g.addColorStop(0,second);g.addColorStop(.32,'#0b0c23');g.addColorStop(.68,'#0b0c23');g.addColorStop(1,accent)
   c.fillStyle=g;c.fillRect(0,0,1024,128);c.fillStyle='#090917';c.fillRect(12,7,1000,112)
   for(let a of [-1,1])for(let k=0;k<5;k++){
    const x=512+a*(469-k*31)
    c.beginPath();c.moveTo(x,22);c.lineTo(x-a*19,64);c.lineTo(x,105)
    c.strokeStyle=a<0?second:accent;c.lineWidth=15;c.stroke()
   }
   c.textAlign='center';c.fillStyle=white;c.font='italic 900 74px o, sans-serif'
   c.fillText([name,'SECTOR   02','SECTOR   03','NIGHT  CIRCUIT'][row],512,91,595)
   for(let y=0;y<128;y+=5){c.fillStyle='#06001945';c.fillRect(0,y,1024,2)}c.restore()
  }
 })
 const span=(p,q,w,h,color)=>{
  const d=q.clone().sub(p),center=q.clone().add(p).multiplyScalar(.5)
  block(0,0,0,w,h,d.length(),color)
  const geo=batch.at(-1)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,0,1),d.normalize()))
  geo.translate(center.x,center.y,center.z)
 }
 function sign(s,x,h,r,w,row){
  const g=new T.PlaneGeometry(w,w/8),uv=g.attributes.uv,p=at(s,x,h)
  for(let k=0;k<4;k++)uv.setY(k,(3-row+.01+uv.getY(k)*.98)/4)
  g.rotateY(r);g.translate(p.x,p.y,p.z);signs.push(g)
 }
 for(let i=0;i<3;i++){
  let s=i*L/3
  // Keep every beam well above a jump, including the elevated chase camera.
  const h=ramps.some(r=>delta(s,r.s)>-5&&delta(s,r.s)<157)?16:8.9
  const rot=yaw(s),p=point(s)
  sign(s+.15,0,h,rot,19,i)
  for(const a of [-1,1]){
   const q=at(s,10*a,0),color=a<0?second:accent
   block(q.x,h/2,q.z,1.15,h+2.5,1.35,steel,rot)
   block(q.x,h/2,q.z,.26,h+2.6,1.45,color,rot)
   for(let k=0;k<4;k++)block(q.x,h-1.84-.46*k,q.z,1.27,.21,1.49,color,rot)
   span(at(s,10*a,h+3.2),at(s,5*a,h+1.4),.16,.16,trim)
   block(p.x,h+a*1.31,p.z,22,.24,.6,steel,rot)
   block(p.x,h+a*1.32,p.z,20,.083,.76,color,rot)
  }
 }
 const steps=Math.floor(L/46)
 for(let i=0;i<steps;i++){
  const s=i*L/steps+26,r=yaw(s)
  for(const a of [-1,1]){
   const color=a<0?second:accent
   function part(offset,y,w,h,d,c,angle=0){
    const q=at(s,offset*a,y)
    block(q.x,y,q.z,w,h,d,c,r+angle*a)
   }
   if(!course){
    // Stacked luminous shop pylons and suspended service lines.
    part(12,5,.54,11,.54,steel)
    part(12,8,.76,5.9,.76,color)
    part(12,8,.78,4.9,.78,steel)
    for(let j=0;j<6;j++)part(12,6.1+j*.73,.85,.33,.85,j===5?white:color)
    if(i%4===0)sign(s,14.6*a,4.7,r-a*1.18,12,3)
    for(let j=0;j<2;j++){
     let mid=at(s+23,a*(12+.5*j),6.7+j)
     span(at(s,12*a,9+j),mid,.075,.075,steel)
     span(mid,at(s+L/steps,12*a,9+j),.075,.075,steel)
    }
   }else if(course===1){
    part(10.85,6,.28,12,.28,steel)
    part(10.85,11,.52,.32,.52,trim)
    part(10.85,11.7,.38,.62,.38,accent)
    if(a===1&&i%2===0){
     const high=ramps.some(o=>delta(s,o.s)>-7&&delta(s,o.s)<150)
     const h=high?17:11
     if(high)for(let k of [-1,1])part(10.85*k,14,.27,6,.27,steel)
     let prev=at(s,-10.85,h)
     for(let j=-4;j<=5;j++){
      let u=j*2.17,y=h-1.35+.054*j*j,p=at(s,u,y)
      span(prev,p,.059,.06,steel);prev=p
      if(j===5)break
      part(u,y-.25,.045,.55,.045,steel)
      part(u,y-.85,.58,.88,.56,j%2?second:accent)
      for(let k of [-1,1])part(u,y-.85+.4*k,.46,.116,.46,steel)
      part(u,y-1.44,.092,.42,.092,second)
     }
    }
   }else{
    // Cantilevered solar arrays, warning beacons and paired race pylons.
    part(12,2,.38,5,.4,steel)
    part(12,4.55,.54,.25,.5,accent)
    part(12,3.5,.49,.8,.49,trim)
    if(i%4===0){
     part(11.2,5,.6,10,.74,steel)
     for(let j=0;j<5;j++)part(11.2,6.3+j*.78,.67,.41,.81,j%2?accent:second)
     sign(s,14*a,5,r-a*1.18,11,3)
    }else{
     for(let k=-2;k<=2;k++){
      const p=at(s+k*3.7,14*a,2)
      block(p.x,1.55,p.z,.24,3,.24,steel,r)
      for(let j=0;j<3;j++){
       const q=at(s+k*3.7,(12.5+j*1.43)*a,0)
       block(q.x,2.4+j*.54,q.z,1.45,.13,3.6,j===1?'#304661':'#1a304e',r)
       block(q.x,2.5+j*.54,q.z,.05,.04,3.61,trim,r)
      }
     }
    }
   }
  }
  if(i%12===11){arrays.push(mergeGeometries(batch));batch=[]}
 }
 for(const a of arrays)mesh(scene,a,basic({vertexColors:true}))
 if(batch.length)bake(scene)
 mesh(scene,mergeGeometries(signs),basic({map:atlas,side:T.DoubleSide}))
}
