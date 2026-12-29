
const $=s=>document.querySelector(s),c=$('canvas'),g=c.getContext('2d'),tau=Math.PI*2,keys='awsedftgyhujk',sets=[[66,880,52,3.3],[52,1160,43,3.9],[38,715,47,2.4]]
let sliders=['Torção','Volta','Dureza','Ressonância'].map((name,i)=>{
let box=document.createElement('div');box.innerHTML='<label>'+name+'<output></output></label><input aria-label="'+name+'" type=range min="'+[0,80,0,.4][i]+'" max="'+[100,2000,100,6][i]+'" step="'+[1,5,1,.1][i]+'">';$('#params').append(box);let s=box.lastChild;s.oninput=ev=>{box.querySelector('output').value=s.value+[' %',' ms',' %',' s'][i];if(ev){changeShape(i);updateFX()}};return s})
let faces=[],mesh=[],w,h,ctx,out,bus,record=false,events=[],start,timeout
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let scope,samples,material=0
const layers=Array.from({length:3},()=>document.createElement('canvas'))
const tint=[1,0,0],palette=[[255,183,128],[155,221,255],[246,142,146]]
let accent='#ffb780',previousPaint=0
function composite(now){
 const factor=reduce.matches?1:1-Math.exp(-Math.min(36,now-previousPaint||16)/82)
 previousPaint=now
 let moving=false
 for(let i=0;i<3;i++){
  const gap=blend[i]-tint[i]
  if(Math.abs(gap)<.001)tint[i]=blend[i]
  else{tint[i]+=gap*factor;moving=true}
 }
 if(moving)schedule()
 const rgb=palette[0].map((_,i)=>Math.round(tint.reduce((a,b,j)=>a+b*palette[j][i],0))).join(',')
 accent='rgb('+rgb+')'
 document.body.style.setProperty('--a',accent)
 document.body.style.setProperty('--rgb',rgb)
 g.clearRect(0,0,w,h);g.save();g.globalCompositeOperation='lighter'
 for(let i=0;i<3;i++)if(tint[i]>.0001){g.globalAlpha=tint[i];g.drawImage(layers[i],0,0,w,h)}
 g.restore()
}
function particles(v,now){
 const amount=grains[0].value/100*(.23+.77*sliders[0].value/100)
 if(!amount||v.preview||reduce.matches)return
 const n=Math.ceil(amount*(8+grains[1].value*.74)),spread=grains[3].value/100
 g.save();g.fillStyle=accent;g.globalCompositeOperation='lighter'
 for(let i=0;i<n;i++){
  const age=(now/(340+3*grains[2].value)+i*.618)%1
  const [x,y]=point(v,v.turn+(i%2?1:-1)*age*(.025+spread*.21))
  g.globalAlpha=.76*Math.sin(Math.PI*age)*(v.id?1:Math.max(0,1-v.age/v.duration))
  g.beginPath();g.arc(x+Math.cos(i*17)*age*23,y+Math.sin(i*17)*age*23,1+(i%4)*.37,0,tau);g.fill()
 }
 g.restore()
}
const paints=[['#ffb780',23,78],['#9bddff',199,65],['#f68e92',354,50]]
function signal(){
 if(!scope||reduce.matches||w<700)return
 scope.getFloatTimeDomainData(samples)
 let len=Math.min(175,(w-h*1.52)/2-33)
 if(len<50)return
 g.save();g.lineWidth=1.35;g.strokeStyle=accent;g.globalAlpha=.72
 for(let side=0;side<2;side++){
  g.beginPath()
  for(let i=0;i<256;i++){
   let x=i/255,amp=Math.sin(Math.PI*x)*Math.tanh(samples[i+side*256]*6)
   g.lineTo((side?w-26-len:26)+x*len,h*.51-amp*36)
  }
  g.stroke()
 }
 g.restore()
}
let bands=[],waves=[],frame=0,rebuild=false
function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
function changeShape(i){
 if(i!==1)rebuild=true
 if(i===1||i===3){
 waves=waves.filter(v=>!v.preview)
 if(!waves.some(v=>v.id))pulse(.08,1,true,.77)
 }
 schedule()
}
const cycle=document.querySelector('#cycle'),cycleText=document.querySelector('#phase')
function turns(v,now){
 const seconds=v.clock?Math.max(0,ctx.currentTime-v.anchor):Math.max(0,now-v.time)/1000
 return v.offset+1000*seconds/v.period
}
// On the double cover, (a+1,u) projects to (a,-u) in the ribbon chart.
function point(v,d){
 const q=v.at+d,lap=Math.floor(q),pos=(q-lap)*200,i=Math.min(199,Math.floor(pos)),r=pos-i
 const a=mesh[i],b=mesh[i+1],u=v.u*(lap%2?-1:1)
 return [(1-r)*(a.x+a.dx*u)+r*(b.x+b.dx*u),(1-r)*(a.y+a.dy*u)+r*(b.y+b.dy*u)]
}
function orbit(v){
 const d=reduce.matches?0:v.turn,fade=v.id?1:Math.max(0,1-v.age/v.duration)
 const [x,y]=point(v,d)
 g.save();g.globalAlpha=.84*fade;g.strokeStyle=accent
 g.lineWidth=1.8;g.lineCap='round'
 if(!reduce.matches){
  g.beginPath()
  for(let i=0;i<36;i++){const a=point(v,d-Math.min(.135,d)*i/35);g.lineTo(...a)}
  g.stroke()
 }
 g.shadowBlur=9;g.shadowColor=g.strokeStyle;g.fillStyle='white'
 g.beginPath();g.arc(x,y,3.3,0,tau);g.fill();g.restore()
}
function pulse(at,strength,preview=false,u=0,id=0,when=null){
 waves.push({at,strength,preview,u,id,time:performance.now(),period:+sliders[1].value,duration:1000*sliders[3].value,
 clock:when!==null,anchor:when,offset:0})
 if(waves.length>10)waves.shift()
 schedule()
}
function paint(now){
 frame=0
 if(rebuild){rebuild=false;draw()}
 if(!w||!bands.length)return
 composite(now)
 waves=waves.filter(v=>v.id||now-v.time<v.duration)
 const active=waves.findLast(v=>v.id)||waves.at(-1)
 cycle.hidden=!active
 if(!active)return
 const d=turns(active,now)%2
 cycleText.textContent=d<1?'1.ª volta':'2.ª volta'
 if(!reduce.matches)cycle.style.setProperty('--pos',(50*d)+'%')
 signal()
 let levels=new Float32Array(200)
 for(let v of waves){
 let age=Math.max(0,now-v.time),life=v.id?Math.min(.38,age/650):age/v.duration,amp=v.strength*(1-life)**1.4
 v.age=age;v.turn=turns(v,now);let front=v.at+(reduce.matches?0:v.turn)
 let tail=.04+v.duration/28000
 for(let i=0;i<200;i++){
 let gap=(front-i/200+2)%1
 let local=Math.abs(i/200-v.at)
 levels[i]+=amp*(.76*Math.exp(-Math.min(gap/tail,(1-gap)/.024))+.85*Math.exp(-age/86-48*Math.min(local,1-local)))
 }}
 particles(active,now)
 g.save();g.globalCompositeOperation='lighter';g.fillStyle=accent
 for(let i=0;i<200;i++)if(levels[i]>.003){g.globalAlpha=Math.min(.56,levels[i]*.78);g.fill(bands[i])}
 g.restore()
 for(let v of waves){
  if(v.id||v===active)orbit(v)
  let age=(now-v.time)/260
  if(v.preview||age>1||age<0)continue
  let m=mesh[Math.min(199,Math.floor(v.at*200))],x=m.x+m.dx*v.u,y=m.y+m.dy*v.u
  g.save();g.globalAlpha=(1-age)**2;g.fillStyle='white';g.strokeStyle=accent
  g.shadowColor=g.strokeStyle;g.shadowBlur=12;g.beginPath();g.arc(x,y,3.4,0,tau);g.fill()
  if(!reduce.matches){g.beginPath();g.arc(x,y,6+age*19,0,tau);g.stroke()}
  g.restore()
 }
 schedule()
}
function draw(){
 if(!w)return
 g.clearRect(0,0,w,h)
 const tw=sliders[0].value/100,hard=sliders[2].value/100,ring=sliders[3].value/6
 const R=Math.min(w/3.1,h/2.06),width=.45-.16*hard
 mesh=[];bands=[];faces=[]
 for(let i=0;i<200;i++){
  const a=i*tau/200,ca=Math.cos(a),sa=Math.sin(a),b=a/2+.5+1.65*tw*Math.sin(2*a+.25)
  let dx=width*Math.cos(b)*ca,dy=width*(Math.cos(b)*sa*.53-Math.sin(b)*.85)
  mesh.push({x:w/2+R*(ca*.98+sa*.0954),y:h*.485+R*(sa*.5194-ca*.18),dx:R*(dx*.98+dy*.18),dy:R*(dy*.98-dx*.18),depth:sa*.85})
 }
 mesh.push({...mesh[0],dx:-mesh[0].dx,dy:-mesh[0].dy})
 for(let i=0;i<200;i++){
  const p=mesh[i],q=mesh[i+1],poly=new Path2D()
  poly.moveTo(p.x-p.dx,p.y-p.dy);poly.lineTo(q.x-q.dx,q.y-q.dy)
  poly.lineTo(q.x+q.dx,q.y+q.dy);poly.lineTo(p.x+p.dx,p.y+p.dy);poly.closePath()
  bands.push(poly)
  faces.push({i,poly,d:p.depth,x:Math.min(p.x-Math.abs(p.dx),q.x-Math.abs(q.dx)),X:Math.max(p.x+Math.abs(p.dx),q.x+Math.abs(q.dx)),y:Math.min(p.y-Math.abs(p.dy),q.y-Math.abs(q.dy)),Y:Math.max(p.y+Math.abs(p.dy),q.y+Math.abs(q.dy))})
 }
 faces.sort((a,b)=>a.d-b.d)
 for(let material=0;material<3;material++){
 g.clearRect(0,0,w,h)
 for(const face of faces){
  let a=face.i*tau/200,m=mesh[face.i],b=a/2+.5+1.65*tw*Math.sin(2*a+.25)
  let shine=Math.abs(Math.sin(b)*Math.cos(a*.5)+.46*Math.cos(b)*Math.sin(a*1.5))
  let v=15+11*face.d+26*shine+hard*5+ring*5
  let grad=g.createLinearGradient(m.x-m.dx,m.y-m.dy,m.x+m.dx,m.y+m.dy)
  for(let k=0;k<=8;k++){
   let q=k/4-1,spec=Math.exp(-((q-.67*Math.cos(2.5*a))**2)*(material===2?3:12))
   let L=Math.min(94,v+spec*(material===2?15:35)+q*8*Math.sin(b)+8*Math.abs(q))
   grad.addColorStop(k/8,'hsl('+(paints[material][1]+q*6*Math.sin(b))+' '+(paints[material][2]-hard*12)+'% '+L+'%)')
  }
  g.fillStyle=grad
  g.fill(face.poly);g.strokeStyle=g.fillStyle;g.lineWidth=.72;g.stroke(face.poly)
 }
 for(let j=-20;j<=20;j++){
  const u=j/20,rim=Math.abs(j)===20
  g.beginPath()
  for(let i=0;i<=200;i++){let p=mesh[i];g.lineTo(p.x+p.dx*u,p.y+p.dy*u)}
  g.strokeStyle=rim?'rgba(255,230,193,'+(.45+.53*ring)+')':j%2?'rgba(10,9,12,.37)':'rgba(255,250,242,'+(.19+.14*hard)+')'
  if(material===1&&rim)g.strokeStyle='#d5faff';g.lineWidth=rim?1+ring*1.35:.82;g.stroke()
 }
 const still=layers[material]
 if(still.width!==c.width||still.height!==c.height){still.width=c.width;still.height=c.height}
 let bg=still.getContext('2d');bg.clearRect(0,0,c.width,c.height);bg.drawImage(c,0,0)
 }
 schedule()
}
function locate(x,y){
 for(let k=faces.length-1;k>=0;k--){
  let m=faces[k]
  if(x<m.x||x>m.X||y<m.y||y>m.Y||!g.isPointInPath(m.poly,x*c.width/w,y*c.height/h))continue
  let p=mesh[m.i],q=mesh[m.i+1],dx=(p.dx+q.dx)*.5,dy=(p.dy+q.dy)*.5
  let u=((x-(p.x+q.x)*.5)*dx+(y-(p.y+q.y)*.5)*dy)/(dx*dx+dy*dy||1)
  return {i:m.i,u:Math.min(1,Math.max(-1,u))}
 }
}
new ResizeObserver(()=>{w=c.clientWidth;h=c.clientHeight;let k=Math.min(devicePixelRatio,2);c.width=w*k;c.height=h*k;g.setTransform(k,0,0,k,0,0);draw()}).observe(c)
function reset(){material=Math.min(2,$("#preset").selectedIndex);document.body.dataset.p=material;sliders.forEach((s,i)=>{s.value=sets[$('#preset').selectedIndex][i];s.oninput()});rebuild=true;schedule()}
const field=$('#field'),weightKeys=[...$('#weights').children],vertices=[[120,32],[32,146],[208,146]]
let blend=[1,0,0],link=.55
function mixLabels(blend){
 const values=blend.map(v=>Math.round(v*100)),m=blend.indexOf(Math.max(...blend))
 values[m]+=100-values.reduce((a,b)=>a+b)
 return blend.every(v=>v===1/3)?['33⅓%','33⅓%','33⅓%']:values.map(v=>v+'%')
}
function positionMix(){
 const x=120+88*(blend[2]-blend[1]),y=146-114*blend[0]
 $('#cursorMix').setAttribute('transform','translate('+x+' '+y+')')
 for(const line of $('#rays').children){line.setAttribute('x2',x);line.setAttribute('y2',y)}
 const labels=mixLabels(blend),m=blend.indexOf(Math.max(...blend))
 weightKeys.forEach((b,i)=>{b.textContent=labels[i];b.title=['Cobre','Vidro','Pele'][i]+' · '+b.textContent})
 $('#preset').selectedIndex=blend[m]>.99999?m:3
 material=m;document.body.dataset.p=m;schedule()
}
function mixTo(v){
 const safe=v.map(x=>Number.isFinite(x)?Math.max(0,x):0),sum=safe.reduce((x,y)=>x+y)
 if(!sum)return
 blend=safe.map(x=>x/sum);positionMix();updateFX(true)
}
function setPoint(x,y,snap=true){
 let a=(146-y)/114,b=(1-a-(x-120)/88)/2
 let v=[a,b,1-a-b]
 if(Math.min(...v)<0){
  let best=Infinity
  vertices.forEach(([X,Y],i)=>{
   const j=(i+1)%3,dx=vertices[j][0]-X,dy=vertices[j][1]-Y
   const h=Math.min(1,Math.max(0,((x-X)*dx+(y-Y)*dy)/(dx*dx+dy*dy)))
   const d=(X+h*dx-x)**2+(Y+h*dy-y)**2
   if(d<best){best=d;v=[0,0,0];v[i]=1-h;v[j]=h}
  })
 }
 if(snap)v=v.map(z=>z<.036?0:z)
 const total=v[0]+v[1]+v[2]
 mixTo(v.map(z=>z/total))
}
function movePoint(e){
 const pt=new DOMPoint(e.clientX,e.clientY).matrixTransform(field.getScreenCTM().inverse())
 setPoint(pt.x,pt.y)
}
let mixFinger=null,mixFrame=0,mixEvent
field.onpointerdown=e=>{if(mixFinger!==null)return;e.preventDefault();mixFinger=e.pointerId;field.setPointerCapture(e.pointerId);movePoint(e)}
field.onpointermove=e=>{
 if(mixFinger!==e.pointerId)return
 mixEvent=e
 if(!mixFrame)mixFrame=requestAnimationFrame(()=>{mixFrame=0;movePoint(mixEvent)})
}
field.onpointerup=field.onpointercancel=field.onlostpointercapture=e=>{
 if(e.pointerId!==mixFinger)return
 if(mixFrame){cancelAnimationFrame(mixFrame);mixFrame=0;movePoint(mixEvent)}
 mixFinger=null
}
field.onkeydown=e=>{
 let delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
 if(delta){e.preventDefault();const step=e.shiftKey?9:2;setPoint(120+88*(blend[2]-blend[1])+step*delta[0],146-114*blend[0]+step*delta[1],false)}
 if(['1','2','3'].includes(e.key))weightKeys[+e.key-1].click()
}
weightKeys.forEach((b,i)=>b.onclick=()=>mixTo(vertices.map((_,j)=>+(i===j))))
$('#centre').onclick=()=>mixTo([1/3,1/3,1/3])
$('#couple').oninput=e=>{link=e.target.value/100;$('#coupleVal').value=e.target.value+' %';updateFX(true)}
$('#preset').onchange=()=>{
 const i=$('#preset').selectedIndex
 if(i===3){$('#centre').click();return}
 reset();syncBeat();weightKeys[i].click();updateFX()
}
reset();positionMix()

function master(ac){
 const input=ac.createBiquadFilter(),comp=ac.createDynamicsCompressor()
 input.type='highpass';input.frequency.value=18;input.Q.value=-3
 comp.threshold.value=-8;comp.knee.value=7;comp.ratio.value=7;comp.attack.value=.001;comp.release.value=.095
 input.connect(comp)
 // Unity below the knee, smooth headroom for overlapping voices and glissandi.
 const trim=ac.createGain(),ceiling=ac.createWaveShaper()
 trim.gain.value=.25
 ceiling.curve=Float32Array.from({length:8193},(_,i)=>{
  const x=(i-4096)/1024,a=Math.abs(x)
  return a<.64?x:Math.sign(x)*(.64+.30*Math.tanh((a-.64)/.30))
 })
 comp.connect(trim).connect(ceiling).connect(ac.destination)
 // Finite stereo response. Early reflections and a diffuse, dark tail.
 const space=ac.createConvolver(),wet=ac.createGain(),damp=ac.createBiquadFilter()
 const ir=ac.createBuffer(2,Math.ceil(ac.sampleRate*.46),ac.sampleRate)
 let state=1837351
 for(let ch=0;ch<2;ch++){
  const a=ir.getChannelData(ch)
  let sum=0
  for(let i=0;i<a.length;i++){
   const t=i/ac.sampleRate
   state=(Math.imul(state,1664525)+1013904223)>>>0
   a[i]=(state/2147483648-1)*Math.min(1,Math.max(0,(t-.012)/.023))*Math.exp(-t*14.8)
   sum+=a[i]*a[i]
  }
  const norm=.75/Math.sqrt(sum)
  for(let i=0;i<a.length;i++)a[i]*=norm
  for(const [ms,k] of (ch?[[16,.36],[27,-.23],[44,.17]]:[[12,.35],[23,.22],[39,-.18]]))a[Math.round(ac.sampleRate*ms/1000)]+=k
 }
 space.normalize=false;space.buffer=ir;wet.gain.value=.18
 damp.frequency.value=4800;damp.Q.value=-4
 input.connect(damp).connect(space).connect(wet).connect(comp)
 if(ac===ctx){scope=ac.createAnalyser();scope.fftSize=512;samples=new Float32Array(512);ceiling.connect(scope)}
 return input
}
function decode(x){
 const raw=atob(x[3]),data=new Float32Array(raw.length/2)
 for(let i=0;i<data.length;i++)data[i]=((raw.charCodeAt(2*i)|raw.charCodeAt(2*i+1)<<8)<<16)/2147483648
 x[3]=null
 return {root:x[0],loop:x[2],data}
}
const library=[globalThis.banks,globalThis.colours,globalThis.contacts].map(bank=>bank.map(row=>row.map(decode)))
const takes=new Uint8Array(128)
let sink=null,waiting=[],lastClock=-1,stalls=0,silence=0,mode=''
function flash(n){
 const key=document.getElementById('p'+n)
 if(key){clearTimeout(key.symTimer);key.classList.add('respond')
 key.symTimer=setTimeout(()=>key.classList.remove('respond'),560)}
}
function send(e,time=ctx.currentTime){
 const m={...e,time}
 if(sink)sink(m)
 else waiting.push(m)
}
function attach(ac,node,deliver,name){
 if(ctx!==ac){node.disconnect();return}
 bus?.disconnect()
 bus=node;node.connect(out);sink=deliver;mode=name
 const lag=waiting.length?Math.max(0,ac.currentTime-waiting[0].time):0
 for(const e of waiting){e.time+=lag;deliver(e)}
 waiting=[]
}
function compatible(ac){
 if(ac!==ctx)return
 const core=new Mobius20(ac.sampleRate,library),node=ac.createScriptProcessor(1024,0,2)
 core.flash=flash
 node.onaudioprocess=e=>core.render(e.outputBuffer.getChannelData(0),e.outputBuffer.getChannelData(1),Math.round(e.playbackTime*ac.sampleRate))
 attach(ac,node,m=>core.push(m,m.time),'compatível')
}
function restore(){
 for(const n of held.values()){
  n.when=ctx.currentTime
  send({...n.event,...params()})
  if(n.last)send({gesture:n.id,args:n.last})
 }
}
function boot(force=false){
 const old=ctx
 if(old&&old.state!=='closed')old.close().catch(()=>{})
 const ac=ctx=new AudioContext({latencyHint:'interactive'})
 out=master(ac);bus=null;sink=null;waiting=[];mode='';silence=stalls=0;lastClock=-1
 if(old)restore()
 if(force||!ac.audioWorklet){compatible(ac);return}
 const fallback=()=>{if(ctx===ac&&!sink)compatible(ac)}
 const wake=setTimeout(fallback,1700)
 ac.audioWorklet.addModule('motor20.js').then(()=>{
  if(ac!==ctx||sink)return
  const node=new AudioWorkletNode(ac,'mobius20',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]})
  node.onprocessorerror=()=>{
   if(ac!==ctx)return
   if(!sink)fallback()
   else if(bus===node){compatible(ac);restore()}
  }
  node.port.onmessage=({data})=>{
   if(ac!==ctx)return
   if(data.ok&&!sink){clearTimeout(wake);attach(ac,node,m=>node.port.postMessage(m),'worklet')}
   if(data.flash)flash(data.flash)
  }
  node.port.postMessage({library})
 }).catch(fallback)
}
function ready(){
 if(!ctx||ctx.state==='closed')boot()
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
}
document.addEventListener('pointerdown',ready,{capture:true,passive:true})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ctx)ready()})
$('#recover').onclick=()=>{if(record)rec.click();releaseAll();boot(true);ready();$('#status').textContent='ÁUDIO · MODO COMPATÍVEL'}
setInterval(()=>{
 if(!ctx||document.hidden||!sink)return
 stalls=ctx.currentTime===lastClock?stalls+1:0;lastClock=ctx.currentTime
 if(!held.size||+$('#vol').value===0){silence=0;return}
 scope.getFloatTimeDomainData(samples)
 silence=samples.some(v=>Math.abs(v)>1e-7)?0:silence+1
 if(stalls===1&&ctx.state!=='running')ready()
 if(stalls>=4||silence>=5){
  if(!stalls&&mode==='worklet'){compatible(ctx);restore();silence=0}
  else if(!record){boot(true);ready()}
 }
},250)
const grains=[...document.querySelectorAll('#grainControls input')]
function granular(){return grains.map((x,i)=>+x.value/(i===1||i===2?1:100))}
function params(){return {s:sliders.map(x=>+x.value),vol:+$('#vol').value/100,blend:blend.slice(),link,gr:granular(),sym:+$('#sym').value/100}}
grains.forEach((s,i)=>s.oninput=()=>{
 s.previousElementSibling.querySelector('output').value=s.value+[' %','/s',' ms',' %',' %',' %'][i]
 $('#grainLabel').textContent=grains[0].value+' %'
 updateFX()
})
const held=new Map()
let serial=0
function release(token,delay=0){
 const note=held.get(token)
 if(!note)return
 held.delete(token)
 const when=Math.max(note.when,ctx.currentTime+delay)
 send({off:note.id},when)
 if(record&&note.recorded)log({off:note.id},when)
 const pad=document.getElementById('p'+note.n)
 if(pad)pad.classList.remove('on')
 for(const w of waves)if(w.id===note.id){w.id=0;w.time=performance.now()-300;w.duration=640;w.strength*=.55}
}
function updateFX(mixOnly=false){
 mixOnly=mixOnly===true
 if(!ctx)return
 if(!held.size&&!record)return
 const e={fx:true,mixOnly,...params()},s=e.s,t=ctx.currentTime
 send(e,t)
 if(!mixOnly)for(const w of waves)if(w.id){const k=Math.max(t,w.anchor)
 w.offset+=(k-w.anchor)*1000/w.period;w.anchor=k;w.period=s[1];w.duration=s[3]*1000}
 if(record&&events.length)log(e,t)
}
$('#vol').oninput=updateFX
$('#params').append($('#symControl').content)
const sym=$('#sym')
sym.oninput=()=>{
 $('#symValue').value=sym.value+' %'
 if(!+sym.value)document.querySelectorAll('.respond').forEach(k=>k.classList.remove('respond'))
 if(!ctx)return
 const amount=+sym.value/100
 send({symChange:true,amount})
 if(record&&events.length)log({symChange:true,amount})
}
function releaseAll(){fingers.clear();separation=0;for(const key of held.keys())release(key)}
window.addEventListener('blur',releaseAll)
document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseAll()})
function log(e,when=ctx.currentTime){if(record){if(!events.length)start=when;e.t=when-start;events.push(e)}}
function hit(n,v,u,at,delay=0,token=null){
ready();if(n<21||n>108)return;let e={n,v,u,seed:Math.random()*4294967296>>>0,s:sliders.map(s=>+s.value),p:material,blend:blend.slice(),link,sym:+sym.value/100,vol:$('#vol').value/100}
if(token!==null)release(token,delay)
for(const [key,note] of held)if(note.n===n&&!(mpe.checked&&String(token).startsWith("midi:")&&key.startsWith("midi:")))release(key,delay)
e.id=token===null?0:++serial
e.mpe=!!(mpe.checked&&String(token).startsWith('midi:'));e.take=takes[n]++&1;e.gr=granular()
const when=ctx.currentTime+delay
send(e,when);log(e,when)
if(e.id)held.set(token,{event:e,when,n,id:e.id,recorded:record,glide(t,...args){this.last=args;send({gesture:e.id,args},t)}})
pulse(at??(n>=low&&n<=high?(n-low+.5)/(high-low+1):(n-21+.5)/88),.35+.65*v,false,u,e.id,when)
let pad=document.getElementById('p'+n);if(pad){pad.classList.add('on');clearTimeout(pad.timer);if(!e.id)pad.timer=setTimeout(()=>pad.classList.remove('on'),85)}
$('#note').textContent=['Dó','Dó♯','Ré','Mi♭','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Si♭','Si'][n%12]+(Math.floor(n/12)-1)+'  ·  '+(440*2**((n-69)/12)).toFixed(1)+' Hz'
}
$('#damp').onclick=()=>{releaseAll();waves=[];schedule();if(ctx){send({mute:true});if(events.length)log({mute:true})}}
let low,high,reg=$('#reg'),span=$('#span'),piano=$('nav')
const nameOf=n=>['Dó','Dó♯','Ré','Ré♯','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Lá♯','Si'][n%12]+(Math.floor(n/12)-1)
// A pointer can cross several keys between two browser events.
const gestures=new Map()
function keyboardGeometry(){
 const frame=piano.getBoundingClientRect()
 const keys=Array.from(piano.children,b=>{
  const r=b.getBoundingClientRect()
  return {n:Number(b.id.slice(1)),black:b.classList.contains('black'),l:r.left-frame.left,r:r.right-frame.left,h:r.height}
 }).sort((a,b)=>Number(b.black)-Number(a.black))
 return {keys,xs:[...new Set(keys.flatMap(k=>[k.l,k.r]))],ys:[...new Set([0,...keys.map(k=>k.h)])]}
}
function keyAt(geo,x,y){
 if(y<0)return
 return geo.keys.find(k=>x>=k.l&&x<k.r&&y<k.h)
}
function traverse(state,x,y,time,fire){
 const {geo}=state,dx=x-state.x,dy=y-state.y
 const cuts=[0,1]
 if(dx)for(const edge of geo.xs){const t=(edge-state.x)/dx;if(t>0&&t<1)cuts.push(t)}
 if(dy)for(const edge of geo.ys){const t=(edge-state.y)/dy;if(t>0&&t<1)cuts.push(t)}
 cuts.sort((a,b)=>a-b)
 const notes=[]
 function sample(t){
  const posY=state.y+t*dy,k=keyAt(geo,state.x+t*dx,posY)
  if(k&&k.n!==state.n)notes.push([k.n,Math.max(.15,1-posY/k.h)])
  state.n=k?.n
 }
 for(let i=1;i<cuts.length;i++)if(cuts[i]>cuts[i-1])sample((cuts[i]+cuts[i-1])/2)
 sample(1)
 const spacing=Math.min(.012,Math.max(.004,(time-state.time)/1000))/Math.max(1,notes.length)
 notes.forEach(([n,v],i)=>fire(n,v,i*spacing))
 Object.assign(state,{x,y,time})
}
function moveKeys(e){
 const s=gestures.get(e.pointerId)
 if(!s)return
 const r=piano.getBoundingClientRect()
 const token='ptr'+e.pointerId
 traverse(s,e.clientX-r.left,e.clientY-r.top,e.timeStamp,(n,v,delay)=>hit(n,v,.75,undefined,delay,token))
 if(s.n===undefined)release(token)
}
piano.onpointerdown=e=>{
 if(e.button!==0)return
 e.preventDefault()
 const r=piano.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
 const geo=keyboardGeometry(),key=keyAt(geo,x,y)
 if(!key)return
 gestures.set(e.pointerId,{geo,x,y,n:key.n,time:e.timeStamp})
 piano.setPointerCapture(e.pointerId)
 hit(key.n,Math.max(.15,1-y/key.h),.75,undefined,0,'ptr'+e.pointerId)
}
piano.onpointermove=e=>{
 if(e.pointerType==='mouse'&&!(e.buttons&1)){endPointer(e);return}
 moveKeys(e)
}
function endPointer(e){release('ptr'+e.pointerId);gestures.delete(e.pointerId)}
piano.onpointerup=e=>{moveKeys(e);endPointer(e)}
piano.onpointercancel=piano.onlostpointercapture=endPointer
function clearPointers(){for(const id of gestures.keys())endPointer({pointerId:id})}
window.addEventListener('resize',clearPointers)
window.addEventListener('blur',clearPointers)
function layout(){
 clearPointers()
 let oct=+span.value;reg.max=8-oct;reg.disabled=oct===8
 low=+reg.value===0?21:12*(1+Number(reg.value));high=oct===8?108:low+12*oct
 $('#down').disabled=+reg.value===0;$('#up').disabled=+reg.value===8-oct
 $('#bounds').textContent=nameOf(low)+' – '+nameOf(high)
 let ns=Array.from({length:high-low+1},(_,i)=>low+i),black=n=>[1,3,6,8,10].includes(n%12),width=100/ns.filter(n=>!black(n)).length,k=0
 piano.replaceChildren()
 for(let n of ns){let b=document.createElement('button'),acc=black(n)
 b.className=acc?'black':'';b.id='p'+n;b.setAttribute('aria-label',nameOf(n));b.style.left=(k-(acc?.32:0))*width+'%';b.style.width=width*(acc?.64:1)+'%'
 if(!acc){if((n%12===0||n===21)&&piano.clientWidth*width>2700)b.textContent=nameOf(n);k++}

 b.onclick=e=>{if(!e.detail)hit(n,.78,.75)};piano.append(b)}
}
function shift(delta){reg.value=Number(reg.value)+delta;layout()}
$('#down').onclick=()=>shift(-1);$('#up').onclick=()=>shift(1);reg.oninput=layout
span.onchange=()=>{if(+span.value!==8&&reg.disabled)reg.value=0;let restore=reg.disabled&&+span.value!==8;layout();if(restore){reg.value=3;layout()}}
layout()
onkeydown=e=>{if(e.target.matches?.("input:not([type=range]),select,textarea,audio")||e.code==='Space'&&e.target.closest?.('#studio button,#studio summary'))return;if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;let key=e.key.toLowerCase(),i=keys.indexOf(key);if(i>=0)hit((+span.value===8?60:low)+i,.8,.75,undefined,0,'kbd'+e.code);if(key==='z'||key==='x')shift(key==='z'?-1:1);if(e.code==='Space'){e.preventDefault();$('#damp').click()}}
onkeyup=e=>release('kbd'+e.code)
const fingers=new Map()
let separation=0
function ribbonPoint(e){
 const r=c.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top
 const p=locate(x,y)
 if(!p)return
 const a=mesh[p.i],b=mesh[p.i+1]
 const dx=b.x-a.x+p.u*(b.dx-a.dx),dy=b.y-a.y+p.u*(b.dy-a.dy)
 const cross=dx*a.dy-dy*a.dx
 const frac=Math.abs(cross)<.01?.5:((x-a.x)*a.dy-(y-a.y)*a.dx)/cross
 return {x,y,u:p.u,pos:(p.i+Math.min(1,Math.max(0,frac)))/200}
}
function tension(){
 if(fingers.size!==2){separation=0;return 0}
 const [a,b]=fingers.values(),d=Math.max(15,Math.hypot(a.x-b.x,a.y-b.y))
 if(!separation)separation=d
 return Math.max(-2,Math.min(2,4*Math.log2(d/separation)))
}
function express(){
 const stretch=tension()
 for(const a of fingers.values()){
  const note=held.get(a.key)
  if(!note)continue
  const n=Math.max(21,Math.min(108,a.pitch+stretch))
  const t=ctx.currentTime,args=[n-a.root,a.side*a.u-a.origin,a.spin,a.force]
  note.glide(t,...args)
  if(record&&note.recorded)log({gesture:note.id,args},t)
  const wave=waves.find(w=>w.id===note.id)
  if(wave){wave.at=a.pos;wave.u=a.u}
  const cents=Math.round((n-Math.round(n))*100)
  $('#note').textContent=nameOf(Math.round(n))+(cents?' '+(cents>0?'+':'')+cents+' ¢':'')+' · '+(440*2**((n-69)/12)).toFixed(1)+' Hz'
 }
}
c.onpointerdown=e=>{
 if(e.button!==0)return
 const p=ribbonPoint(e);if(!p)return
 e.preventDefault()
 c.setPointerCapture(e.pointerId)
 const key='fita'+e.pointerId,root=Math.min(high,low+Math.floor(p.pos*(high-low+1)))
 const v=e.pointerType==='pen'&&e.pressure>0?.2+.8*e.pressure:.84
 hit(root,v,p.u,p.pos,0,key)
 fingers.set(e.pointerId,{...p,root,key,side:1,origin:p.u,pitch:root,range:high-low+1,spin:0,force:1,v,theta:null,time:e.timeStamp})
 tension()
}
function ribbonMove(e){
 const a=fingers.get(e.pointerId)
 if(!a)return
 const p=ribbonPoint(e);if(!p)return
 const x=p.x-a.x,y=p.y-a.y,d=Math.hypot(x,y)
 if(d<.6&&e.pointerType!=='pen')return
 const turns=Math.round(p.pos-a.pos),shift=p.pos-a.pos-turns
 const dt=Math.max(1,e.timeStamp-a.time)
 if(Math.abs(shift)>.17&&d<20)return
 const angle=Math.atan2(y,x)
 const turn=a.theta===null?0:Math.atan2(Math.sin(angle-a.theta),Math.cos(angle-a.theta))
 a.spin=Math.min(1,a.spin*Math.exp(-dt/105)+(Math.abs(turn)<1.9?Math.abs(turn)*.48:0))
 if(turns)a.side*=-1
 a.pitch=Math.max(21,Math.min(108,a.pitch+shift*a.range))
 a.force=e.pointerType==='pen'&&e.pressure>0?Math.min(1.7,(.2+.8*e.pressure)/a.v):1
 Object.assign(a,p,{theta:angle,time:e.timeStamp})
 express()
}
c.onpointermove=e=>{const a=fingers.get(e.pointerId);if(!a)return
 a.pending=e
 if(!a.frame)a.frame=requestAnimationFrame(()=>{a.frame=0;ribbonMove(a.pending)})}
function lift(e){
 const a=fingers.get(e.pointerId);if(!a)return
 if(a.frame){cancelAnimationFrame(a.frame);ribbonMove(a.pending)}
 fingers.delete(e.pointerId);release(a.key);express()
}
c.onpointerup=c.onpointercancel=c.onlostpointercapture=lift
function midiFile(list,bpm){
 const bytes=[],data=[],lastCC=new Map(),active=new Map(),used=new Set()
 const be=(v,n)=>Array.from({length:n},(_,i)=>(v>>>(8*(n-1-i)))&255)
 function vlq(n){let out=[n&127];while(n>>>=7)out.unshift(128|(n&127));return out}
 const ticks=t=>Math.max(0,Math.round(t*bpm*960/60))
 let last=0
 function msg(time,...a){const now=Math.max(last,ticks(time));data.push(...vlq(now-last),...a);last=now}
 msg(0,255,81,3,...be(Math.round(60000000/bpm),3))
 const seven=x=>Math.max(0,Math.min(127,Math.round(x*127)))
 function cc(t,c,v){const n=seven(v);if(lastCC.get(c)!==n){msg(t,176,c,n);lastCC.set(c,n)}}
 function auto(e){
  const [a,b,c,d]=e.s
  const values=[a/100,(b-80)/5920,c/100,(d-.4)/5.6,...e.blend,e.link,e.sym,e.vol,e.gr[0],(e.gr[1]-4)/60,(e.gr[2]-25)/215,...e.gr.slice(3)]
  values.forEach((v,i)=>cc(e.t,i<10?20+i:102+i-10,v))
 }
 function end(id,t){
  const x=active.get(id);if(!x)return
  msg(t,128+x.ch,x.n,0);msg(t,224+x.ch,0,64);msg(t,208+x.ch,0);msg(t,176+x.ch,74,64)
  active.delete(id)
 }
 const events=[]
 let serial=-1
 for(const e of list){
  if(e.n&& !e.id){const id=serial--;events.push({...e,id},{off:id,t:e.t+.082})}
  else events.push(e)
 }
 events.sort((a,b)=>a.t-b.t)
 const poly=new Set();let max=1
 for(const e of events){if(e.n)poly.add(e.id);if(e.off)poly.delete(e.off);if(e.mute)poly.clear();max=Math.max(max,poly.size)}
 const expressive=events.some(e=>e.gesture)
 const multi=expressive||max>1&&events.some(e=>e.mpe)
 if(multi)for(const [k,v] of [[101,0],[100,6],[6,15],[101,127],[100,127]])msg(0,176,k,v)
 for(const e of events){
  const t=e.t
  if(e.s)auto(e)
  if(e.n){
   let ch=0
   if(multi){
    if(active.size>=15)end(active.keys().next().value,t)
    ch=1;while([...active.values()].some(x=>x.ch===ch))ch++
    if(!used.has(ch)){
     for(const [k,v] of [[101,0],[100,0],[6,48],[38,0],[101,127],[100,127]])msg(t,176+ch,k,v)
     used.add(ch)
    }
   }
   msg(t,144+ch,e.n,Math.max(1,seven(e.v)));active.set(e.id,{ch,n:e.n})
  }else if(e.off)end(e.off,t)
  else if(e.mute)for(const id of active.keys())end(id,t)
  else if(e.symChange)cc(t,28,e.amount)
  else if(e.gesture&&active.has(e.gesture)){
   const ch=active.get(e.gesture).ch,[semi,u,spin,force]=e.args
   const bend=Math.max(0,Math.min(16383,Math.round(8192+semi*8192/48)))
   msg(t,224+ch,bend&127,bend>>7);msg(t,176+ch,74,seven(.5+u*.5));msg(t,208+ch,seven((force-.3)/1.4));msg(t,176+ch,1,seven(spin))
  }
 }
 for(const id of active.keys())end(id,last*60/(bpm*960)+.05)
 data.push(0,255,47,0)
 bytes.push(77,84,104,100,0,0,0,6,0,0,0,1,...be(960,2),77,84,114,107,...be(data.length,4))
 return new Uint8Array(bytes.concat(data))
}
const tempo=$('#tempo'),beat=$('#beat'),mpe=$('#mpe'),clockIn=$('#clock'),patchList=$('#patches'),patchName=$('#patchName'),midiSave=$('#midSave')
let takeBpm=120
const feedback=t=>$('#feedback').textContent=t
const controls=[...sliders,$('#couple'),sym,$('#vol'),...grains]
const minVal=[0,80,0,.4,0,0,0,0,4,25,0,0,0],maxVal=[100,6000,100,6,100,100,100,100,64,240,100,100,100]
const bpmNow=()=>Math.min(240,Math.max(40,Math.round(Number(tempo.value)||120)))
function syncBeat(){
 const bpm=bpmNow(),factor=Number(beat.value)
 tempo.value=bpm
 const lap=sliders[1]
 lap.max=6000;lap.step=1;lap.disabled=!!factor
 if(factor){lap.value=Math.round(60000*factor/bpm);lap.oninput(true)}
 $('#tempoText').textContent=bpm+' BPM · '+(factor?lap.value+' ms':'livre');rhythmHint()
}
beat.onchange=tempo.onchange=syncBeat
let taps=[]
$('#tap').onclick=()=>{
 const now=performance.now()
 if(now-taps.at(-1)>1700)taps=[]
 taps.push(now);if(taps.length>5)taps.shift()
 $('#tapHelp').textContent=taps.length===1?'Volta a tocar para definir o andamento.':'Andamento marcado. Continua a tocar para afinar o tempo.'
 if(taps.length>1){tempo.value=Math.round(60000*(taps.length-1)/(now-taps[0]));syncBeat()}
}
const storageKey='mobius.jess.presets.v1'
let patches=[]
function listPatches(){
 patchList.replaceChildren(new Option(patches.length?'Escolher som':'Sem sons guardados',''))
 patches.forEach((p,i)=>patchList.add(new Option(p.name,String(i))))
}
function validPatch(p){
 return p&&p.version===1&&typeof p.name==='string'&&p.name.length<=42&&Array.isArray(p.knobs)&&p.knobs.length===controls.length&&
 p.knobs.every((v,i)=>Number.isFinite(v)&&v>=minVal[i]&&v<=maxVal[i])&&Array.isArray(p.mix)&&p.mix.length===3&&
 p.mix.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&Math.abs(p.mix.reduce((a,b)=>a+b,0)-1)<.001&&
 Number.isInteger(p.bpm)&&p.bpm>=40&&p.bpm<=240&&[...beat.options].some(o=>o.value===p.beat)
}
try{patches=JSON.parse(localStorage.getItem(storageKey)||'[]').filter(validPatch)}catch{}
listPatches()
function currentPatch(){return {version:1,name:patchName.value.trim()||'Möbius',knobs:controls.map(x=>+x.value),mix:blend.slice(),bpm:bpmNow(),beat:beat.value}}
function applyPatch(p){
 if(!validPatch(p))throw Error()
 tempo.value=p.bpm;beat.value=p.beat;patchName.value=p.name
 controls.forEach((x,i)=>x.value=p.knobs[i])
 sliders.forEach(x=>x.oninput())
 link=+$('#couple').value/100
 $('#coupleVal').value=$('#couple').value+' %'
 sym.oninput();syncBeat();mixTo(p.mix)
 grains.forEach(x=>x.oninput());rebuild=true;schedule()
 patchName.oninput();feedback('Som aplicado · '+p.name)
}
$('#storePatch').onclick=()=>{
 const p=currentPatch()
 if(!patchName.value.trim())return feedback('Escreve um nome para o som.')
 let i=patches.findIndex(x=>x.name===p.name)
 if(i<0)i=patches.length
 const next=patches.slice();next[i]=p
 try{localStorage.setItem(storageKey,JSON.stringify(next));patches=next;listPatches();patchList.value=String(i);patchHint();patchName.oninput();feedback('Som guardado · '+p.name)}
 catch{feedback('Não foi possível guardar neste navegador. Descarrega as definições em JSON.')}
}
$('#loadPatch').onclick=()=>patchList.value===''?feedback('Seleciona um preset.'):applyPatch(patches[+patchList.value])
$('#exportPatch').onclick=()=>{
 const p=currentPatch(),a=document.createElement('a')
 a.download='Mobius-'+p.name+'.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(p)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
$('#importPatch').onclick=()=>$('#patchFile').click()
$('#patchFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return
 try{if(f.size>32768)throw Error();applyPatch(JSON.parse(await f.text()));feedback('Som importado. Guarda-o para o manteres neste navegador.')}
 catch{feedback('Escolhe um preset JSON válido do MÖBIUS.')}
 e.target.value=''
}
const channels=new Map(),clocks=new Map()
function receiveMidi(input,data,time){
 const [s,n,v]=data,ch=s&15,cmd=s&240,base='midi:'+input+':'+ch+':',id=base+n
 if(s===248&&clockIn.checked){
  const times=clocks.get(input)||[]
  if(times.length&&time-times.at(-1)>200)times.length=0
  times.push(time);clocks.set(input,times)
  if(times.length>=25){
   const b=Math.round(60000/(time-times[0]))
   if(b>=40&&b<=240&&b!==bpmNow()){tempo.value=b;syncBeat()}
   times.splice(0,24)
  }
  return
 }
 if(s>=240)return
 let state=channels.get(base)
 if(!state){state=[0,0,0,1];channels.set(base,state)}
 const member=mpe.checked&&ch>0
 function expressNote(note){
  const t=ctx.currentTime,args=state.slice()
  note.glide(t,...args)
  if(record&&note.recorded)log({gesture:note.id,args},t)
 }
 if(cmd===144&&v){
  hit(n,v/127,.93,undefined,0,id)
  if(member&&held.has(id))expressNote(held.get(id))
 }else if(cmd===128||cmd===144)release(id)
 else if(cmd===176&&(n===120||n===123)){releaseAll();channels.clear()}
 else if(member){
  if(cmd===224)state[0]=((n+128*v)-8192)*48/8192
  else if(cmd===208)state[3]=.3+1.4*n/127
  else if(cmd===176&&n===74)state[1]=(v-64)/64
  else if(cmd===176&&n===1)state[2]=v/127
  else return
  for(const [key,note] of held)if(key.startsWith(base))expressNote(note)
 }
}
$('#midi').onclick=async()=>{ready();try{
 const m=await navigator.requestMIDIAccess()
 function bind(){
  for(const key of held.keys())if(key.startsWith('midi:'))release(key)
  channels.clear();clocks.clear()
  $('#midiState').textContent=m.inputs.size?[...m.inputs.values()].map(input=>input.name||'Teclado MIDI').join(' · '):'Nenhuma entrada detetada. Liga um teclado MIDI.'
  $('#midi').textContent='Verificar ligação'
  for(const input of m.inputs.values())input.onmidimessage=e=>receiveMidi(input.id,e.data,e.timeStamp)
 }
 m.onstatechange=bind;bind()
}catch{$('#midiState').textContent='Sem acesso MIDI. Verifica a autorização e a compatibilidade do navegador.'}}
syncBeat()
let rec=$('#rec'),save=$('#save')
const studioTabs=[...document.querySelectorAll('.switches button')]
function selectPage(id,jump=false){
 for(const tab of studioTabs){
  const key=tab.getAttribute('aria-controls'),chosen=key===id
  tab.setAttribute('aria-pressed',String(chosen))
  document.getElementById(key).hidden=!chosen
 }
 if(jump)$('#studio').scrollIntoView({block:'start',behavior:reduce.matches?'instant':'smooth'})
}
studioTabs.forEach(tab=>tab.onclick=()=>selectPage(tab.getAttribute('aria-controls')))
$('#openStudio').onclick=()=>selectPage('capture',true)
$('#faster').onclick=()=>{tempo.value=bpmNow()+1;syncBeat()}
$('#slower').onclick=()=>{tempo.value=bpmNow()-1;syncBeat()}
function rhythmHint(){
 const lap=sliders[1].value
 $('#lapTime').textContent=lap+' ms'
 $('#beatHelp').textContent=+beat.value?'Cada volta dura '+lap+' ms. Muda o andamento para ajustar a duração ou escolhe Livre para usar o controlo Volta.':'Ajusta a duração no controlo Volta, acima do teclado. Escolhe uma figura para a sincronizar com o andamento.'
}
sliders[1].addEventListener('input',rhythmHint)
function patchHint(){
 const p=patchList.value===''?null:patches[+patchList.value]
 $('#loadPatch').disabled=!p
 const labels=p?mixLabels(p.mix):[]
 $('#soundHelp').textContent=p?p.bpm+' BPM · '+['Cobre','Vidro','Pele'].map((m,i)=>m+' '+labels[i]).join(' · '):patches.length?'Escolhe um som guardado e prime Aplicar.':'Quando guardares um som, podes escolhê-lo aqui.'
}
patchList.onchange=patchHint
patchName.oninput=()=>{
 const exists=patches.some(p=>p.name===patchName.value.trim())
 $('#storePatch').textContent=exists?'Atualizar som':'Guardar som'
 feedback(exists?'Para guardares uma nova versão, escolhe outro nome.':'')
}
patchHint();rhythmHint()
let recStart=0,timerUI
function timerLabel(){
 const seconds=Math.min(60,Math.floor((performance.now()-recStart)/1000))
 $('#counter').textContent=(seconds===60?'01:00':'00:'+String(seconds).padStart(2,'0'))+' / 01:00'
}
function takeStatus(){
 const btn=$('#recordHere')
 btn.disabled=rec.disabled
 btn.textContent=record?'■ Parar':rec.disabled?'A preparar…':currentTake?'● Nova gravação':'● Gravar'
 btn.classList.toggle('live',record)
 $('#openStudio').hidden=!currentTake||record||rec.disabled
 $('#takeState').textContent=record?'A gravar':rec.disabled?'A preparar ficheiros':currentTake?'Gravação pronta':'Pronto para gravar'
 $('#counter').hidden=!!currentTake&&!record
 $('#recordHelp').textContent=record?'Toca no teclado ou na fita. Prime Parar quando terminares.':currentTake?'Para ouvir o som original, escolhe WAV. Para editar notas e gestos num programa de música, escolhe MIDI. O ZIP inclui os dois.':'Prime Gravar, toca e prime Parar. A gravação começa na primeira nota e inclui os movimentos da fita e dos controlos.'
 clearInterval(timerUI)
 if(record){recStart=performance.now();timerLabel();timerUI=setInterval(timerLabel,250)}
 else if(!currentTake)$('#counter').textContent='00:00 / 01:00'
}
$('#recordHere').onclick=()=>rec.click()
$('#waveHere').onclick=()=>save.click()

// Store without recompression so the PCM and MIDI bytes remain identical.
function bundle(files){
 const table=new Uint32Array(256)
 for(let i=0;i<256;i++){
  let c=i
  for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1
  table[i]=c
 }
 const body=[],directory=[]
 let offset=0,bytes=0
 const now=new Date(),date=((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate()
 const time=(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1)
 for(const [name,data] of files){
  const filename=new TextEncoder().encode(name)
  let crc=-1
  for(let i=0;i<data.length;i++)crc=(crc>>>8)^table[(crc^data[i])&255]
  const header=new Uint8Array(30),a=new DataView(header.buffer)
  a.setUint32(0,0x04034b50,true);a.setUint16(4,20,true)
  a.setUint16(10,time,true);a.setUint16(12,date,true)
  a.setUint32(14,~crc,true);a.setUint32(18,data.length,true);a.setUint32(22,data.length,true)
  a.setUint16(26,filename.length,true)
  const entry=new Uint8Array(46),d=new DataView(entry.buffer)
  d.setUint32(0,0x02014b50,true);d.setUint16(4,20,true);entry.set(header.subarray(4,30),6)
  d.setUint32(42,offset,true)
  body.push(header,filename,data);directory.push(entry,filename)
  offset+=30+filename.length+data.length;bytes+=46+filename.length
 }
 const tail=new Uint8Array(22),t=new DataView(tail.buffer)
 t.setUint32(0,0x06054b50,true);t.setUint16(8,files.length,true);t.setUint16(10,files.length,true)
 t.setUint32(12,bytes,true);t.setUint32(16,offset,true)
 return new Blob([...body,...directory,tail],{type:'application/zip'})
}
let currentTake=null,revision=0
const transferHint=msg=>$('#transferHint').textContent=msg
function linkFile(a,blob,name){
 const old=a.getAttribute('href')
 a.href=URL.createObjectURL(blob)
 if(name)a.download=name
 if(old&&old.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(old),90000)
 a.hidden=false
}
function showTake(take){
 currentTake=take
 const {wav,mid,zip,info}=take
 const player=$('#listen audio'),prior=player.getAttribute('src')
 player.pause();player.src=URL.createObjectURL(wav)
 if(prior)setTimeout(()=>URL.revokeObjectURL(prior),90000)
 linkFile(save,wav.slice(0,wav.size,'application/octet-stream'),wav.name)
 linkFile(midiSave,mid.slice(0,mid.size,'application/octet-stream'),mid.name)
 linkFile($('#zipTake'),zip,wav.name.replace(/\.wav$/,'.zip'))
 $('#listen').hidden=false
 $('#takeInfo').textContent=info
 $('#takeName').textContent=wav.name+' · '+(wav.size/1048576).toFixed(2).replace('.',',')+' MB'
 $('#fileSave').hidden=typeof window.showSaveFilePicker!=='function'
 let can=false
 try{can=!!navigator.canShare?.({files:[wav]})&&!!navigator.share}catch{}
 $('#shareTake').hidden=!can
 $('#keepTake').hidden=!window.indexedDB
 transferHint('');takeStatus()
}
function publishTake(arr,midBytes,info){
 const name='Mobius-'+new Date().toISOString().replace(/[-:]/g,'').replace('T','-').slice(0,15)
 const wav=new File([arr],name+'.wav',{type:'audio/wav'})
 const mid=new File([midBytes],name+'.mid',{type:'audio/midi'})
 const zip=bundle([[wav.name,new Uint8Array(arr)],[mid.name,midBytes]])
 revision++
 showTake({wav,mid,zip,info})
}
save.onclick=()=>transferHint('Procura '+currentTake.wav.name+' em Transferências. Se não aparecer, experimenta o ZIP ou abre o instrumento no navegador.')
$('#zipTake').onclick=()=>transferHint('O ZIP contém a gravação WAV e o ficheiro MIDI. Extrai os dois depois de transferires.')
$('#fileSave').onclick=async()=>{
 const file=currentTake.wav
 try{
  const handle=await window.showSaveFilePicker({suggestedName:file.name,types:[{description:'Áudio WAV',accept:{'audio/wav':['.wav']}}]})
  const stream=await handle.createWritable()
  await stream.write(file);await stream.close()
  const saved=await handle.getFile()
  if(saved.size!==file.size)throw Error()
  transferHint('Ficheiro guardado · '+saved.name)
 }catch(e){transferHint(e.name==='AbortError'?'Operação cancelada. A gravação continua disponível.':'Não foi possível escrever nessa pasta. Experimenta Transferir WAV ou ZIP.')}
}
$('#shareTake').onclick=async()=>{
 const file=currentTake.wav
 try{await navigator.share({files:[file],title:file.name});transferHint('Confirma a gravação na aplicação que escolheste.')}
 catch(e){transferHint(e.name==='AbortError'?'Partilha cancelada. A gravação continua disponível.':'Partilha indisponível. Experimenta o ZIP.')}
}
function localTake(data){
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('mobius-take-v1',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('audio')
  req.onerror=()=>reject(req.error)
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('audio',data===undefined?'readonly':'readwrite'),s=tx.objectStore('audio')
   const work=data===undefined?s.get('last'):data===null?s.delete('last'):s.put(data,'last')
   tx.oncomplete=()=>{db.close();resolve(work.result)}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 })
}
$('#keepTake').onclick=async()=>{
 const t=currentTake
 try{await localTake(t);$('#localActions').hidden=false;transferHint('Cópia guardada neste navegador. Podes recuperá-la ao voltar a abrir o MÖBIUS.')}
 catch{transferHint('Sem espaço ou permissão para guardar neste navegador. Tenta o ZIP.')}
}
$('#restoreTake').onclick=async()=>{
 try{const t=await localTake();if(t&&!record){showTake(t);transferHint('Cópia recuperada deste navegador.')}}
 catch{transferHint('Não foi possível abrir a cópia.')}
}
$('#clearTake').onclick=async()=>{
 try{await localTake(null);$('#localActions').hidden=true;transferHint('Cópia removida deste navegador. A gravação aberta continua disponível.')}
 catch{transferHint('Não foi possível remover a cópia.')}
}
localTake().then(t=>{
 if(!t)return
 $('#localActions').hidden=false
 if(!revision&&!record){showTake(t);transferHint('Gravação recuperada deste navegador.')}
}).catch(()=>{})
rec.onclick=async()=>{
ready();record=!record;rec.classList.toggle('on',record);rec.textContent=record?'■ Parar':'● Gravar'
if(record){takeStatus();takeBpm=bpmNow();$('#listen audio').pause();$('#listen').hidden=true;midiSave.hidden=true;for(const note of held.values())note.recorded=false;events=[];save.hidden=true;timeout=setTimeout(()=>rec.click(),60000);return}
clearTimeout(timeout);if(!events.length){
 if(currentTake)showTake(currentTake)
 takeStatus();$('#takeState').textContent='Sem notas. Toca depois de premires Gravar.';$('#status').textContent='SEM NOTAS GRAVADAS'
 return
}
rec.disabled=true;takeStatus();$('#status').textContent='A EXPORTAR…'
try{
const stopTime=Math.max(ctx.currentTime-start,events[events.length-1].t)
for(const note of held.values())if(note.recorded)events.push({off:note.id,t:stopTime})
const midBytes=midiFile(events,takeBpm)
let duration=.1,tail=.1
for(const e of events){
 if(e.s)tail=e.s[3]+.095
 if(e.sym)duration=Math.max(duration,e.t+2)
 duration=Math.max(duration,e.t+(e.mute?.1:e.off?Math.min(1.75,tail):e.fx?0:tail))
}
const rate=44100,ac=new OfflineAudioContext(2,Math.ceil(rate*(duration+.46)),rate),o=master(ac)
const pcm=ac.createBuffer(2,ac.length,rate),engine=new Mobius20(rate,library)
const l=pcm.getChannelData(0),r=pcm.getChannelData(1)
events.sort((a,b)=>a.t-b.t)
for(const e of events)engine.push(e,e.t)
for(let i=0;i<l.length;i+=16384){
 engine.render(l.subarray(i,i+16384),r.subarray(i,i+16384),i)
 if(i%65536===0)await new Promise(resolve=>setTimeout(resolve,0))
}
const src=ac.createBufferSource();src.buffer=pcm;src.connect(o);src.start()
let buf=await ac.startRendering(),size=buf.length*4,arr=new ArrayBuffer(44+size),dv=new DataView(arr)
function str(i,s){for(let j=0;j<s.length;j++)dv.setUint8(i+j,s.charCodeAt(j))}
str(0,'RIFF');str(8,'WAVEfmt ');str(36,'data')
for(let [i,v] of [[4,36+size],[16,16],[24,rate],[28,rate*4],[40,size]])dv.setUint32(i,v,true)
for(let [i,v] of [[20,1],[22,2],[32,4],[34,16]])dv.setUint16(i,v,true)
for(let j=0;j<2;j++){let data=buf.getChannelData(j);for(let i=0;i<data.length;i++)dv.setInt16(44+4*i+j*2,Math.max(-1,Math.min(1,data[i]))*32767,true)}
const noteCount=events.filter(e=>e.n).length,changes=events.filter(e=>e.fx||e.gesture||e.symChange).length
const info=takeBpm+' BPM · '+noteCount+(noteCount===1?' nota · ':' notas · ')+changes+(changes===1?' evento de automação':' eventos de automação')
publishTake(arr,midBytes,info)
$('#status').textContent='WAV · 44,1 kHz'
}catch{if(currentTake)showTake(currentTake);$('#status').textContent='ERRO AO EXPORTAR A NOVA GRAVAÇÃO'}finally{rec.disabled=false;takeStatus();if(currentTake&&$('#studio').getBoundingClientRect().top<innerHeight&&$('#studio').getBoundingClientRect().bottom>0)selectPage('capture')}
}
