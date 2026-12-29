(()=>{
 const button=document.querySelector('#installApp'),panel=document.querySelector('#setupApp'),hint=panel.querySelector('p'),offline=panel.querySelector('output')
 let request=null
 const display=matchMedia('(display-mode: standalone)')
 const sync=()=>button.hidden=display.matches||navigator.standalone===true
 sync()
 display.addEventListener?.('change',sync)
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  request=event
  if(panel.open)panel.close()
 })
 window.addEventListener('appinstalled',()=>{button.hidden=true;panel.close();request=null})
 panel.addEventListener('keydown',e=>e.stopPropagation())
 button.addEventListener('keydown',e=>e.stopPropagation())
 button.onclick=async()=>{
  if(request){
   const prompt=request
   request=null
   try{await prompt.prompt();await prompt.userChoice;return}catch{}
  }
  const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
  hint.textContent=apple?'Abre esta página no Safari. Toca em Partilhar, depois em «Adicionar ao ecrã principal» e confirma em «Adicionar».':/Android/.test(navigator.userAgent)?'Abre esta página no Chrome. No menu ⋮ escolhe «Adicionar ao ecrã principal» e depois «Instalar», se disponível.':'Abre esta página no Chrome ou Edge. Procura o ícone de instalação na barra de endereços ou a opção de instalar a aplicação no menu do navegador.'
  panel.showModal()
 }
 if('serviceWorker' in navigator&&window.isSecureContext&&window.top===window.self){
  offline.textContent='A preparar os sons para tocar sem Internet…'
  navigator.serviceWorker.register('./sw.js?palette=27b',{updateViaCache:'none'}).then(()=>navigator.serviceWorker.ready).then(()=>offline.textContent='Sons disponíveis sem Internet neste navegador.').catch(()=>offline.textContent='Não foi possível guardar os sons para utilização sem Internet.')
 }
})()
