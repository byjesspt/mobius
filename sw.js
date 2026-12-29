const prefix='jess-mobius-'+self.registration.scope+'-', current=prefix+'27b'
const files=['index.html','install.js','manifest.webmanifest','icon192.png','icon512.png','mask512.png','instrumento.js?v=25','motor20.js','contactos.js','timbres-1.js','timbres-2.js','timbres-3.js','cor-0.js','cor-1.js','cor-2.js']
const root=self.registration.scope,paths=new Set(files.map(x=>new URL(x,root).href))
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const store=await caches.open(current)
 await Promise.all(files.map(async file=>{
  const res=await fetch(['index.html','install.js'].includes(file)?file+'?palette=27b':file,{cache:'reload',redirect:'error'})
  if(!res.ok||file!=='index.html'&&/text\/html/.test(res.headers.get('content-type')))throw Error(file)
  await store.put(file,res)
 }))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==current)await caches.delete(key)
 await clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 if(req.mode==='navigate')url.search=''
 if(url.href===root+'mobius-27.html'||url.href===root+'install.js?palette=27b')url.href=root+(url.pathname.endsWith('.html')?'index.html':'install.js')
 const key=url.href===root?root+'index.html':url.href
 if(paths.has(key))e.respondWith(caches.open(current).then(c=>c.match(key)).then(r=>r||fetch(req)))
})
