// Folder changes rebuild the native search and media indexes. Theme changes are instant.
const settings=(()=>{
 let box,busy=false,timer=0;
 const colors={jade:'Jade',blue:'Ocean',violet:'Violet',amber:'Amber',rose:'Rose',sage:'Sage'};
 function color(name){
  if(!Object.hasOwn(colors,name))name='jade';
  document.documentElement.dataset.color=name;
  box?.querySelectorAll('[data-swatch]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.swatch===name)));
  if($('colorName'))$('colorName').textContent=colors[name]
 }
 const chosen=()=>local.get('color','jade');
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
  box.addEventListener('close',()=>clearTimeout(timer));
  apply(theme());color(chosen())
 }
 const wineHint=()=>windowsHost?'':'<p class="wineHint">Run Dark Earth in the same Wine prefix. <button class="chip" type="button" onclick="settings.open(false,true)">Wine connection</button></p>';
 async function wineOptions(action){
  const area=$('wineSettings'),status=$('wineStatus');
  if(!area||busy)return;
  if(action!=='show')setBusy(true);
  try{
   const info=await window.__TAURI__.core.invoke('wine_options',{action});
   if(!area.isConnected)return;
   $('wineRunner').textContent=info.runner||'Choose your Wine executable';
   $('winePrefix').textContent=info.prefix||'Choose the folder containing drive_c';
   $('wineReset').hidden=!info.custom;
   status.textContent=!info.built?'This build does not include the game link.':info.ready?'Start the game, load a save and click Connect in either live tool.':'Choose your Wine program and an existing game prefix.';
   if(info.changed){
    liveBag.syncLink(false);
    if(current[0]==='inventory')liveBag.render();
    if(current[0]==='teleport')travelDesk.render(current[1])
   }
  }catch(e){status.textContent=String(e)}
  finally{if(action!=='show')setBusy(false)}
 }
 function open(first,wine=false){
  document.body.classList.remove('drawer');
  clearTimeout(timer);
  const current=APP.path||APP.hint||'';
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
    ${partial?'<p class="prefWarning">Some media is missing. Check the game folder, including Disk 2, then select the folder again.</p>':''}
   </div>
   ${first||windowsHost?'':`<details class="prefGroup wineSettings" id="wineSettings" ${wine?'open':''}>
    <summary>Wine connection</summary>
    <p>For Live inventory and Teleport, use the same Wine program and prefix as Dark Earth. For Proton, choose its <b>files/bin/wine</b> and the game’s <b>pfx</b> folder. Changing either disconnects the game.</p>
    <div><span>Wine program<small id="wineRunner"></small></span><button type="button" data-wine="runner">Choose program…</button></div>
    <div><span>Wine prefix<small id="winePrefix"></small></span><button type="button" data-wine="prefix">Choose folder…</button></div>
    <p role="status" id="wineStatus"></p>
    <button id="wineReset" data-wine="reset" type="button" hidden>Use automatic detection</button>
   </details>`}
   <div class="prefGroup appearance"><div><b>Theme</b><p>Saved on this computer.</p></div>
    <div class="themeSwitch" role="group" aria-label="Theme">
     <button type="button" data-mode="dark"><span aria-hidden="true">☾</span> Dark</button><button type="button" data-mode="light"><span aria-hidden="true">☀</span> Light</button>
    </div>
   </div>
   <div class="prefColors">
    <div><b>Theme color</b><div id="colorName" aria-live="polite"></div></div>
    <div class="swatches" role="group" aria-label="Theme color">
     ${Object.entries(colors).map(([id,name])=>`<button type="button" class="swatch" data-swatch="${id}" title="${name}" aria-label="${name}"><span aria-hidden="true">✓</span></button>`).join('')}
    </div>
   </div>
   ${first||!windowsHost?'':`<div class="prefGroup updateGroup">
    <div><label><input id="updateAuto" type="checkbox"> Check for updates at startup</label>
     <p>You choose whether to download each update and when to restart.</p>
     <p id="updateStatus" role="status"></p></div>
    <button id="updateAction" type="button">Check now</button>
   </div>`}
   ${first?`<p class="prefNote">Use the guide on its own or select your game for dialogue, voices, artwork and films.</p>
   <div class="prefActions">
    <button type="button" id="skipFolder">Use guide only</button>
    <button type="submit" class="prefSave">Open companion &nbsp;→</button>
   </div>`:'<p class="prefNote">Changes save automatically. Choosing a new game folder reloads the guide. Your bookmarks and runs stay on this computer.</p>'}
  </form>`;
  const input=$('gamePath');
  if(!windowsHost)input.placeholder=macHost?'/Users/you/Games/Dark Earth':'/home/you/Games/Dark Earth';
  input.value=current;
  if(first&&!APP.path&&APP.hint)$('folderInfo').textContent='Check this folder or browse for another installation.';
  const path=()=>input.value.trim().replace(/^"|"$/g,'').trim();
  function save(){
   clearTimeout(timer);timer=0;
   if(!path()){result(null,'Enter a game path or choose Browse.');return}
   if(!first&&path()===APP.path)return;
   send(path(),'Checking your game files…')
  }
  box.querySelector('.prefClose')?.addEventListener('click',()=>{
   if(timer&&path()&&path()!==APP.path)save();
   else box.close()
  });
  box.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{local.set('theme',b.dataset.mode);apply(b.dataset.mode)});
  box.querySelectorAll('[data-swatch]').forEach(b=>b.onclick=()=>{local.set('color',b.dataset.swatch);color(b.dataset.swatch)});
  $('browseFolder').onclick=()=>send(null,'Choosing a folder…');
  if(first)$('skipFolder').onclick=()=>send('','Opening guide…');
  $('setup').onsubmit=e=>{e.preventDefault();save()};
  input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();save()}};
  input.oninput=()=>{
   clearTimeout(timer);timer=0;
   $('folderInfo').textContent='';
   if(!first&&path()&&path()!==APP.path)timer=setTimeout(save,850)
  };
  apply(theme());color(chosen());box.showModal();updates.options();
  (first&&current?box.querySelector('.prefSave'):$('browseFolder')).focus();
  if($('wineSettings')){
   box.querySelectorAll('[data-wine]').forEach(b=>b.onclick=()=>wineOptions(b.dataset.wine));
   wineOptions('show');
   if(wine)$('wineSettings').scrollIntoView({block:'nearest'})
  }
 }
 function setBusy(on){
  busy=on;
  box.querySelectorAll('button,input').forEach(el=>el.disabled=on);
  if(!on)updates.options()
 }
 async function send(path,status){
  if(busy)return;
  clearTimeout(timer);timer=0;
  setBusy(true);
  $('folderInfo').className='';$('folderInfo').textContent=status;
  try{
   if(path===null){
    path=await window.__TAURI__.core.invoke('choose_folder');
    if(!path||APP.first){result(path);return}
    $('gamePath').value=path;
    $('folderInfo').textContent='Checking your game files…'
   }
   await window.__TAURI__.core.invoke('save_folder',{path});
   location.reload()
  }catch(e){result(null,String(e))}
 }
 function result(path,error){
  setBusy(false);
  if(path)$('gamePath').value=path;
  $('folderInfo').className=error?'prefWarning':'';
  $('folderInfo').textContent=error||'';
  (path&&APP.first?box.querySelector('.prefSave'):$('gamePath')).focus()
 }
 return {init,open,result,wineHint,locked:()=>!!box?.open}
})();
