// Folder changes rebuild the native search and media indexes. Theme changes are instant.
const settings=(()=>{
 let box,busy=false;
 const theme=()=>local.get('theme','dark')==='light'?'light':'dark';
 function apply(mode){
  document.documentElement.dataset.theme=mode;
  window.__TAURI__.core.invoke('title_theme',{light:mode==='light'}).catch(console.error);
  box?.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
 }
 function init(){
  box=document.createElement('dialog');
  box.id='preferences';box.className='desk';box.setAttribute('aria-labelledby','settingsTitle');
  document.body.append(box);
  box.addEventListener('cancel',e=>{if(busy||APP.first)e.preventDefault()});
  apply(theme())
 }
 function open(first){
  document.body.classList.remove('drawer');
  const current=APP.path||APP.hint;
  const partial=APP.path&&(!APP.disc2||!APP.voices||APP.models<190||APP.films<31||APP.backgrounds<407);
  box.innerHTML=`<form id="setup">
   <div class="prefHead"><div class="prefSeal">${sunRing}</div><div>
    <div class="micro">Dark Earth Companion &nbsp;·&nbsp; ${APP.version}</div>
    <h2 id="settingsTitle">${first?'Connect your game':'Options'}</h2></div>
    ${first?'':'<button type="button" class="prefClose" aria-label="Close options">×</button>'}
   </div>
   <div class="prefGroup">
    <label for="gamePath">Game folder</label>
    <p>Choose the main English PC 1.1 folder containing <b>datas</b>, <b>objets</b> and <b>persos</b>. Keep the second disc files in <b>Disk 2</b> inside it.</p>
    <div class="pathEntry"><input id="gamePath" type="text" spellcheck="false" autocomplete="off" placeholder="C:\\Games\\Dark Earth" aria-describedby="folderInfo"><button type="button" id="browseFolder">Browse…</button></div>
    <div id="folderInfo" role="status"></div>
    ${APP.path?`<div class="foundFiles"><span>${APP.models} models</span><span>${APP.backgrounds} backgrounds</span><span>${APP.films} cutscenes</span></div>`:''}
    ${partial?'<p class="prefWarning">Some media is missing. Check the game folder, including Disk 2, then save it again.</p>':''}
   </div>
   <div class="prefGroup appearance"><div><b>Theme</b><p>Saved on this computer.</p></div>
    <div class="themeSwitch" role="group" aria-label="Theme">
     <button type="button" data-mode="dark"><span aria-hidden="true">☾</span> Dark</button><button type="button" data-mode="light"><span aria-hidden="true">☀</span> Light</button>
    </div>
   </div>
   ${first?'':`<div class="prefGroup updateGroup">
    <div><label><input id="updateAuto" type="checkbox"> Check for updates at startup</label>
     <p>You choose whether to download each update and when to restart.</p>
     <p id="updateStatus" role="status"></p></div>
    <button id="updateAction" type="button">Check now</button>
   </div>`}
   <p class="prefNote">${first?'The guide works on its own. Connect your game for dialogue, voices, artwork and films.':'Saving the folder reloads the guide. Your bookmarks stay on this computer.'} Game files stay unchanged. Live inventory can edit the running game if you enable editing.</p>
   <div class="prefActions">
    <button type="button" id="skipFolder">${first?'Use guide only':APP.path?'Disconnect folder':'Close'}</button>
    <button type="submit" class="prefSave">${first?'Open companion':'Save folder'} &nbsp;→</button>
   </div>
  </form>`;
  $('gamePath').value=current;
  if(first&&!APP.path&&APP.hint)$('folderInfo').textContent='Check this folder or browse for another installation.';
  box.querySelector('.prefClose')?.addEventListener('click',()=>box.close());
  box.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{local.set('theme',b.dataset.mode);apply(b.dataset.mode)});
  $('browseFolder').onclick=()=>send(null,'Choosing a folder…');
  $('skipFolder').onclick=()=>!first&&!APP.path?box.close():send('','Opening guide…');
  $('setup').onsubmit=e=>{
   e.preventDefault();
   const path=$('gamePath').value.trim().replace(/^"|"$/g,'').trim();
   if(!path){result(null,'Enter a game path or choose Browse.');$('gamePath').focus();return}
   send(path,'Checking your game files…')
  };
  $('gamePath').oninput=()=>{$('folderInfo').textContent=''};
  apply(theme());box.showModal();updates.options();
  (current?box.querySelector('.prefSave'):$('browseFolder')).focus()
 }
 function setBusy(on){
  busy=on;
  box.querySelectorAll('button,input').forEach(el=>el.disabled=on)
 }
 async function send(path,status){
  if(busy)return;
  setBusy(true);
  $('folderInfo').className='';$('folderInfo').textContent=status;
  try{
   if(path===null)result(await window.__TAURI__.core.invoke('choose_folder'));
   else {await window.__TAURI__.core.invoke('save_folder',{path});location.reload()}
  }catch(e){result(null,String(e))}
 }
 function result(path,error){
  setBusy(false);
  if(path)$('gamePath').value=path;
  $('folderInfo').className=error?'prefWarning':'';
  $('folderInfo').textContent=error||'';
  (path?box.querySelector('.prefSave'):$('gamePath')).focus()
 }
 return {init,open,result,locked:()=>!!box?.open}
})();
