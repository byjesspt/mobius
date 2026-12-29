'use strict';
// Same bounded renderer for the audio thread, compatibility path and WAV.
class Mobius20 {
 constructor(sr,data){
  this.sr=sr;this.data=data;this.voices=[];this.queue=[];this.time=0
  this.grains=Array.from({length:48},()=>({left:0}))
  this.modes=[];this.sym=0;this.next=0
  this.window=Float32Array.from({length:1025},(_,i)=>Math.sin(Math.PI*i/1024)**2)
 }
 push(e,t){
  const at=Math.round(t*this.sr)
  let i=this.queue.length
  while(i&&this.queue[i-1].at>at)i--
  this.queue.splice(i,0,{at,e})
 }
 off(v,fast=false){
  v.down=false
  const d=fast?.012:Math.min(1.7,.085+v.e.s[3]*(.26*v.b[0]+.31*v.b[1]+.19*v.b[2]))
  v.fade=Math.min(v.fade,Math.exp(-7/(this.sr*d)))
  v.hold=fast?0:Math.max(0,.045*this.sr-v.age)
 }
 event(e){
  if(e.mute){for(const v of this.voices)this.off(v,true);this.modes.length=0;for(const g of this.grains)g.left=0;return}
  if(e.symChange){this.sym=e.amount;return}
  if(e.fx||e.gesture||e.off){
   for(const v of this.voices)if(v.down){
    if(e.off===v.id)this.off(v)
    else if(e.gesture===v.id)v.args=e.args
    else if(e.fx)v.e=e
   }
   return
  }
  const n=e.n,f=440*2**((n-69)/12),z=Math.min(21,Math.round((n-22)/4))
  this.sym=e.sym
  let best=0,hz=0,responder
  for(const a of this.voices){
   if(a.n===n&&!e.mpe){this.off(a,true);continue}
   for(let i=1;i<=8;i++){
    const h=a.f*a.pitch*i,j=Math.round(h/f)
    if(j<1||j>8||h>6000)continue
    const err=1200*Math.log2(h/(f*j)),q=a.env*a.v*Math.exp(-err*err/288)/(i*j)**.58
    if(q>best){best=q;hz=h;responder=a.n}
   }
  }
  if(best>.02&&e.sym){
   const w=2*Math.PI*hz/this.sr
   if(this.modes.length>=8)this.modes.shift()
   this.modes.push({c:Math.cos(w),s:Math.sin(w),x:1,y:0,a:.17*best*e.vol*e.v,decay:Math.exp(-6/this.sr/(.18+.23*e.s[3])),age:0})
   this.flash?.(responder)
  }
  const parts=[]
  for(let i=0;i<3;i++){
   const take=e.take,kind=i===2?(n<39?0:n<54?1:2):e.seed%3
   const a=this.data[0][i][z*2+take],b=this.data[1][i][z],c=this.data[2][i][kind*2+take]
   parts.push({a,b,c,x:0,y:0,ix:0,iy:0,val:0,r:0,h:0})
  }
  // Oldest released voices yield first. Keep a short fade for displaced notes.
  if(this.voices.length>=16){
   let victim=null
   for(const a of this.voices)if(!victim||(!a.down&&victim.down)||(!a.down&&!victim.down&&a.env<victim.env))victim=a
   this.off(victim,true)
   if(this.voices.length>=20)this.voices.splice(this.voices.indexOf(victim),1)
  }
  this.voices.push({e,n,f,id:e.id,v:e.v,u:e.u,parts,age:0,phase:0,env:1,fade:1,hold:0,down:!!e.id,
   b:e.blend.slice(),pitch:1,force:1,vol:e.vol,link:e.link,wet:e.gr[0],args:[0,0,0,1],pan:0,lp:0,grainIn:0,seed:e.seed,
   step:32000/this.sr*2**((n-parts[0].a.root)/12),power:(.11+.89*e.v**1.08)*Math.max(.49,Math.min(1.34,(300/f)**.205))})
 }
 rand(v){v.seed=(Math.imul(v.seed,1664525)+1013904223)>>>0;return v.seed/4294967296}
 grain(v,amt){
  let g
  for(let i=0;i<48;i++){const a=this.grains[(i+this.next)%48];if(!a.left){g=a;this.next=(i+this.next+1)%48;break}}
  if(!g)return
  const r=this.rand(v),i=r<v.b[0]?0:r<v.b[0]+v.b[1]?1:2
  const p=v.parts[i],s=this.rand(v)<.38?p.b:p.a
  const [,density,ms,scatter,space,colour]=v.e.gr
  g.buf=s.data;g.loop=s.loop
  g.len=g.left=Math.round(.001*ms*this.sr*(.88+.24*this.rand(v)))
  g.pos=Math.max(0,Math.min(g.buf.length-2,(s===p.a?p.x:p.y)+(this.rand(v)-.5)*scatter*30000))
  g.inc=v.step*v.pitch*2**((this.rand(v)-.5)*colour*.17)
  const pan=(this.rand(v)-.5)*space*1.8
  const gain=amt*v.env*v.power*v.vol*.78/Math.sqrt(Math.max(1,density*ms*.0006))
  g.l=gain*Math.sqrt(1-pan);g.r=gain*Math.sqrt(1+pan)
 }
 block(L,R,start,end){
  const dt=end-start,sr=this.sr,k=1-Math.exp(-dt/(.016*sr))
  for(let vi=this.voices.length-1;vi>=0;vi--){
   const v=this.voices[vi],e=v.e,parts=v.parts,b=v.b,t=v.age/sr
   if(v.env<.0009){this.voices.splice(vi,1);continue}
   if(!v.id&&t>.08&&v.fade===1)this.off(v)
   const twist=e.s[0]/100,hard=e.s[2]/100,speed=e.s[1]/1000
   const motion=Math.cos(v.phase),edge=Math.min(1,Math.abs(v.u+v.args[1])),spin=v.args[2]
   v.phase+=Math.PI*dt/sr/speed
   v.pitch+=(2**(v.args[0]/12)-v.pitch)*k;v.force+=(v.args[3]-v.force)*k
   v.link+=(e.link-v.link)*k;v.vol+=(e.vol-v.vol)*k;v.wet+=(e.gr[0]-v.wet)*k
   const amt=v.wet*(.23+.77*twist),freq=v.f*v.pitch
   if(amt>.001&&v.env>.035&&(v.grainIn-=dt)<=0){
    this.grain(v,amt);v.grainIn=sr/e.gr[1]*(.77+.46*this.rand(v))
   }
   let energy=1
   for(let i=0;i<3;i++){
    const p=parts[i]
    b[i]+=(e.blend[i]-b[i])*k;energy-=b[i]*b[i]
    p.gain=b[i]**.55*(i===0?.96:i===1?.86:1.06)
    p.mix=(.12+.55*twist+.42*spin)*(.66+.26*v.v+.27*edge)*(1-motion*twist*edge*.85)*(.52+.48*Math.exp(-t/speed))*(1-.82*Math.exp(-t/(speed*.16)))
    const bend=(i===0?9:i===1?2:39)*(v.v-.44)*Math.exp(-t/.05)
    p.ix=v.step*v.pitch*2**(bend/1200)
    p.iy=v.step*v.pitch*(1+.002*(i-1)*Math.exp(-t/speed))
    p.touch=(i===0?.36:i===1?.25:.48)*(.1+1.5*(.57*v.v+.43*hard)**2)*(.72+.5*edge)
    const w=2*Math.PI*Math.min(sr*.38,freq*(i===0?1.75:i===1?2:1.41))/sr
    const radius=Math.exp(-w/(i===2?23:62))
    p.a1=2*radius*Math.cos(w);p.a2=radius*radius;p.inj=(1-radius)*Math.sin(w)
    p.send=b[i]*v.link*1.65
   }
   const pan=Math.max(-.8,Math.min(.8,.0024*(v.n-60)+.12*v.u+.16*v.args[1]+motion*.14*twist*v.u))
   const power=v.power*v.vol*v.force*(1-.36*amt)*(1-.18*energy*v.link)*(.96+.04*motion*edge)
   const l=power*Math.sqrt(1-pan),r=power*Math.sqrt(1+pan)
   const cutoff=Math.min(14800,(1.73*freq+330+7200*(.61*hard+.29*v.v+.10*edge)**2)*2**(v.args[1]+spin*.45-.42*motion*twist*edge))
   const alpha=1-Math.exp(-2*Math.PI*cutoff/sr),touchRate=32000/sr*(.8+.22*v.v+.09*edge)
   for(let j=start;j<end;j++){
    let sum=0
    for(let i=0;i<3;i++){
     const p=parts[i],a=p.a.data,h=p.b.data
     if(p.gain>.0001){
      const x=p.x|0,y=p.y|0,z=(v.age*touchRate)|0
      const u=a[x]+(p.x-x)*(a[x+1]-a[x]),d=h[y]+(p.y-y)*(h[y+1]-h[y])
      p.val=(u+d*p.mix+(z<p.c.data.length?p.c.data[z]*p.touch:0))*p.gain
      sum+=p.val
     }else p.val=0
     p.x+=p.ix;p.y+=p.iy
     if(p.x>=a.length-1)p.x-=a.length-1-p.a.loop
     if(p.y>=h.length-1)p.y-=h.length-1-p.b.loop
    }
    let wet=0
    for(let i=0;i<3;i++){
     const p=parts[i],val=(sum-p.val)*p.inj+p.a1*p.r-p.a2*p.h
     p.h=p.r;p.r=val;wet+=val*p.send
    }
    v.lp+=alpha*(sum+wet-v.lp)
    const val=v.lp*v.env*Math.min(1,v.age/(sr*.0015))
    L[j]+=val*l;R[j]+=val*r
    if(v.hold>0)v.hold--;else v.env*=v.fade
    v.age++
   }
  }
  for(let i=this.modes.length-1;i>=0;i--){
   const m=this.modes[i]
   for(let j=start;j<end;j++){
    const x=m.x*m.c-m.y*m.s;m.y=m.y*m.c+m.x*m.s;m.x=x
    const v=m.y*m.a*this.sym*Math.min(1,m.age++/(sr*.02));m.a*=m.decay;L[j]+=v;R[j]+=v
   }
   if(m.a<.00001)this.modes.splice(i,1)
  }
  for(let i=0;i<48;i++){
   const g=this.grains[i]
   if(!g.left)continue
   for(let j=start;j<end&&g.left;j++){
    const x=g.pos|0,a=g.buf
    const u=(a[x]+(g.pos-x)*(a[x+1]-a[x]))*this.window[(1024*g.left/g.len)|0]
    L[j]+=u*g.l;R[j]+=u*g.r;g.left--;g.pos+=g.inc
    if(g.pos>=a.length-1)g.pos-=a.length-1-g.loop
   }
  }
  for(let j=start;j<end;j++){
   if(!Number.isFinite(L[j]+R[j]))L[j]=R[j]=0
  }
 }
 render(L,R,frame){
  L.fill(0);R.fill(0)
  for(let j=0;j<L.length;){
   while(this.queue.length&&this.queue[0].at<=frame+j)this.event(this.queue.shift().e)
   const end=Math.min(j+128,L.length,this.queue.length?this.queue[0].at-frame:L.length)
   this.block(L,R,j,end);j=end
  }
 }
}
globalThis.Mobius20=Mobius20
if(typeof AudioWorkletProcessor!=='undefined'){
 registerProcessor('mobius20',class extends AudioWorkletProcessor{
  constructor(){
   super()
   this.port.onmessage=({data})=>{
    if(data.library){
     this.core=new Mobius20(sampleRate,data.library)
     this.core.flash=n=>this.port.postMessage({flash:n})
     this.port.postMessage({ok:true})
    }else if(this.core)this.core.push(data,data.time)
   }
  }
  process(inputs,outputs){
   if(this.core)this.core.render(outputs[0][0],outputs[0][1],currentFrame)
   return true
  }
 })
}
