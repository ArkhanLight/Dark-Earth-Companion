// Only Rust can pick a release, verify it or replace this executable.
const updates=(()=>{
 const invoke=(cmd)=>window.__TAURI__.core.invoke(cmd);
 let toast,phase='idle',version='',message='',dismissed=false;
 const busy=()=>['checking','found','downloading','installing'].includes(phase);
 const ready=()=>phase==='ready'||phase==='blocked';
 function draw(){
  const show=!dismissed&&['found','downloading','ready','failed','blocked','installing'].includes(phase);
  const title=ready()?'Version '+version+' is ready':phase==='failed'?'Update paused':'Version '+version+' available';
  if(toast){
   toast.hidden=!show||settings.locked();
   toast.querySelector('b').textContent=title;
   toast.querySelector('p').textContent=message;
   const action=$('applyUpdate');
   action.hidden=busy();
   action.textContent=ready()?'Restart to update':'Retry';
   $('laterUpdate').textContent=ready()?'Later':'Dismiss';
  }
  if($('updateStatus')){
   $('updateStatus').textContent=message||'Check GitHub for a newer version.';
   $('updateStatus').title=version?'Version '+version:'';
   $('updateAction').disabled=busy();
   $('updateAction').textContent=ready()?'Restart to update':busy()?'Please wait…':'Check now';
  }
 }
 function change(next,text){
  phase=next;message=text;
  draw()
 }
 async function start(manual=false){
  if(SELF_TEST||busy()||ready())return;
  dismissed=false;
  change('checking','Checking GitHub…');
  try{
   version=await invoke('check_update');
   if(!version){change('current','You have the latest version.');return}
   // Announce the version before any executable bytes are requested.
   change('found','Version '+version+' will download automatically. You can keep playing.');
   await new Promise(resolve=>setTimeout(resolve,2400));
   change('downloading','Downloading and verifying version '+version+'…');
   await invoke('download_update');
   change('ready','Version '+version+' verified. Restart the companion when you’re ready.');
  }catch(e){
   if(!manual&&phase==='checking')dismissed=true;
   change('failed',String(e))
  }
 }
 async function action(){
  if(!ready()){await start(true);return}
  change('installing','Restarting the companion…');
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
  toast=document.createElement('aside');
  toast.id='updateNotice';toast.hidden=true;
  toast.setAttribute('role','status');
  toast.setAttribute('aria-live','polite');
  toast.innerHTML='<b></b><p></p><div><button id="applyUpdate" type="button"></button><button type="button" id="laterUpdate"></button></div>';
  document.body.append(toast);
  $('laterUpdate').onclick=()=>{dismissed=true;draw()};
  $('applyUpdate').onclick=action;
  $('preferences').addEventListener('close',draw);
  if(local.get('automaticUpdates',true))start()
 }
 return {init,options}
})();
