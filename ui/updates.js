// Rust owns the release URL, the signature check and the portable EXE swap.
const updates=(()=>{
 const invoke=(cmd,args)=>window.__TAURI__.core.invoke(cmd,args);
 let notice,phase='idle',version='',message='',dismissed=false;
 const transferring=()=>phase==='downloading'||phase==='installing';
 const busy=()=>phase==='checking'||transferring();
 const offered=()=>phase==='found'||phase==='deferred';
 const ready=()=>phase==='ready'||phase==='blocked';
 function draw(){
  const show=!dismissed&&['found','downloading','ready','failed','blocked','installing'].includes(phase);
  if(notice){
   const titles={found:'Update available',downloading:'Downloading update',ready:'Update ready',failed:'Update paused',blocked:'Restart paused',installing:'Restarting companion'};
   const action=$('applyUpdate'),later=$('laterUpdate');
   notice.dataset.phase=phase;
   $('updateTitle').textContent=titles[phase]||'Updates';
   $('updateMessage').textContent=message;
   $('updateBuild').textContent='Dark Earth Companion'+(version?' · '+version:'');
   action.hidden=busy();
   action.textContent=offered()?'Update':ready()?'Restart to update':'Retry';
   later.hidden=transferring();
   later.textContent=phase==='failed'?'Dismiss':'Later';
   $('updateButtons').hidden=transferring();
   $('updateTransfer').hidden=!transferring();
   if(show&&!notice.open)notice.showModal();
   if(!show&&notice.open)notice.close();
   if(show&&transferring())$('updateTitle').focus({preventScroll:true});
  }
  if($('updateStatus')){
   $('updateStatus').textContent=message||'Check GitHub for a newer version.';
   $('updateStatus').title=version?'Version '+version:'';
   $('updateAction').disabled=busy();
   $('updateAction').textContent=ready()?'Restart to update':busy()?'Please wait…':offered()?'Update':'Check now';
  }
 }
 function change(next,text){
  phase=next;message=text;
  draw()
 }
 function dismiss(){
  if(transferring())return;
  dismissed=true;
  if(phase==='found')change('deferred','Version '+version+' is available. Choose Update to download it.');
  else draw()
 }
 function transfer(bytes=0,total=null){
  const bar=$('updateMeter'),amount=$('updateAmount');
  if(total>0){
   const percent=Math.min(100,Math.floor(100*bytes/total));
   bar.value=percent;
   amount.textContent=percent+'%';
   if(bytes>=total)$('updateMessage').textContent='Verifying the update signature…'
  }else{
   bar.removeAttribute('value');
   amount.textContent=bytes?(bytes/1000000).toFixed(1)+' MB':''
  }
 }
 async function start(manual=false){
  if(SELF_TEST||busy()||ready())return;
  dismissed=false;
  change('checking','Checking GitHub…');
  try{
   version=await invoke('check_update');
   if(!version){change('current','You have the latest version.');return}
   if(!manual&&!local.get('automaticUpdates',true)){
    change('deferred','Version '+version+' is available. Choose Update to download it.');return
   }
   // A check only reads release metadata. The Update button starts the transfer.
   change('found','Download and verify the new version now? You can choose when to restart.')
  }catch(e){
   if(!manual)dismissed=true;
   change('failed',String(e))
  }
 }
 async function download(){
  dismissed=false;
  transfer();
  change('downloading','The guide will be available again after verification.');
  try{
   const progress=new window.__TAURI__.core.Channel();
   progress.onmessage=([bytes,total])=>{if(phase==='downloading')transfer(bytes,total)};
   await invoke('download_update',{progress});
   change('ready','Version '+version+' verified. Restart the companion to finish updating.')
  }catch(e){change('failed',String(e))}
 }
 async function action(){
  if(busy())return;
  if(offered()){await download();return}
  if(!ready()){await start(true);return}
  dismissed=false;transfer();
  change('installing','The companion will reopen in a moment.');
  try{await invoke('restart_updated')}
  catch(e){change('blocked',String(e))}
 }
 function options(){
  if(!$('updateAction'))return;
  $('updateAction').onclick=action;
  $('updateAuto').checked=local.get('automaticUpdates',true);
  $('updateAuto').onchange=e=>local.set('automaticUpdates',e.target.checked);
  draw()
 }
 function init(){
  if(SELF_TEST||APP.first)return;
  notice=document.createElement('dialog');
  notice.id='updateNotice';
  notice.setAttribute('aria-labelledby','updateTitle');
  notice.setAttribute('aria-describedby','updateMessage');
  notice.innerHTML=`<div class="updateHead"><span>${sunRing}</span><div><div id="updateBuild"></div>
    <h2 tabindex="-1" id="updateTitle">Updates</h2></div></div>
   <p role="status" id="updateMessage"></p>
   <div id="updateTransfer" hidden><progress id="updateMeter" max="100" aria-label="Update progress"></progress><span id="updateAmount"></span></div>
   <div id="updateButtons"><button type="button" id="laterUpdate">Later</button><button id="applyUpdate" type="button"></button></div>`;
  document.body.append(notice);
  notice.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  // Native modality handles pointer and tab focus. Stop document shortcuts
  // (including underlying Options, search and model viewers) while it is open.
  window.addEventListener('keydown',e=>{
   if(!notice.open)return;
   e.stopImmediatePropagation();
   if(e.altKey||e.ctrlKey)e.preventDefault()
  },true);
  $('laterUpdate').onclick=dismiss;
  $('applyUpdate').onclick=action;
  if(local.get('automaticUpdates',true))start()
 }
 return {init,options}
})();
