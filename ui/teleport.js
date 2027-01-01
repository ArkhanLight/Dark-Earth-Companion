// Browsing a room never moves Arkhan. Only the explicit Teleport button
// issues a move. Polling, navigation and arrival checks are read-only.
const travelDesk=(()=>{
 const ask=(action,target=0,revision='')=>window.__TAURI__.core.invoke('teleport',{action,target,revision});
 let session=null;
 function stop(){
  clearInterval(session?.timer);
  session=null
 }
 function render(preferred){
  stop();
  const here=session={};
  main.innerHTML='<p class="intro">Checking room files…</p>';
  here.ready=start(here,Number(preferred)).catch(e=>{
   if(session===here)main.innerHTML='<p class="intro">'+esc(e)+'</p>'
  })
 }
 async function start(here,preferred){
  const list=await ask('list');
  if(session!==here)return;
  const rooms=list.rooms,byId=new Map(rooms.map(r=>[r.id,r]));
  const sorted=rooms.slice().sort((a,b)=>Number(b.available)-Number(a.available)||places[a.id].localeCompare(places[b.id]));
  let linked=list.linked,live=null,busy='',polling=false,pending=null;
  let selected=byId.get(preferred)||(D.roomguide[preferred]?{id:preferred}:sorted[0]);
  const installed=list.installed;
  liveBag.syncLink(linked);
  main.innerHTML=`<div id="travelDesk">
    <div class="row"><h2>Teleport</h2><div class="travelLink">
     <span id="travelStatus"></span><button class="chip" id="travelConnect"></button>
    </div></div>
    ${settings.wineHint()}
    <p class="intro">Choose a destination to preview its entrance. Only the Teleport button moves Arkhan in the game.</p>
    <div class="travelGrid">
     <section class="travelPicker">
      <div class="travelCount"><b>Destinations</b><span>${installed?rooms.filter(r=>r.available).length+' of '+rooms.length+' ready':rooms.length+' entrances'}</span></div>
      <input type="search" placeholder="Find a destination…" aria-label="Find a destination">
      <div id="travelList" aria-label="Destinations"></div>
     </section>
     <section class="travelPanel">
      <div id="travelPreview"></div>
      <div class="travelBody">
       <div id="travelDoor"></div>
       <p id="travelCaution"></p>
       <button class="chip" id="travelGo" disabled></button>
       <p role="status" id="travelMessage"></p>
      </div>
     </section>
    </div>
    <p class="sm">Scripted transitions and special areas are excluded. Your playthrough log stays unchanged.</p>
   </div>`;
  const connect=$('travelConnect'),move=$('travelGo'),menu=$('travelList'),preview=$('travelPreview');
  const search=$('travelDesk').querySelector('input'),status=$('travelStatus');
  const note=(s='',error=false)=>{
   $('travelMessage').textContent=s;
   $('travelMessage').classList.toggle('travelWarning',error)
  };
  function controls(){
   const at=live?.room,arrived=at===selected.id;
   const locked=!!busy||!!pending;
   const label=!installed?'Choose a game folder':linked?'Disconnect':'Connect to game';
   status.textContent=!installed?'Guide only':at?'Arkhan is in '+places[at]:linked?'Connected':'Disconnected';
   status.classList.toggle('online',!!at);
   connect.textContent=label;connect.disabled=locked;
   move.disabled=locked||!live?.revision||!selected.available||arrived;
   move.textContent=pending||busy==='move'?'Travelling…':arrived?'Already here':'Teleport to '+places[selected.id];
   menu.inert=locked;search.disabled=locked;
   for(const el of menu.querySelectorAll('button')){
    const id=+el.dataset.destination;
    el.setAttribute('aria-pressed',String(id===selected.id));
    el.classList.toggle('isHere',at===id)
   }
  }
  function showMenu(){
   const matches=sorted.filter(r=>find(room(r.id),search.value));
   menu.innerHTML=matches.map(r=>`<button data-destination="${r.id}">
       <small>${lbl(r.id)}</small><span>${esc(places[r.id])}</span>
       ${installed&&!r.available?'<small>'+(r.onDisc?'Disk 2':'Missing files')+'</small>':''}</button>`).join('')||'<p class="sm">No matching rooms.</p>';
   controls()
  }
  function showRoom(){
   const {id,from,available,onDisc}=selected;
   current=[view,id,'',''];
   const image=CAMERAS[id]?.[0];
   preview.innerHTML=image?'<img alt="'+esc(places[id])+' preview" src="/gallery/'+esc(image)+'.gif">':'';
   $('travelDoor').innerHTML=`<div class="cap">Destination · ${lbl(id)}</div>
     <h3>${esc(places[id])}</h3>
     ${from?'<p>Enter from <strong>'+esc(places[from])+'</strong></p>':''}`;
   $('travelCaution').innerHTML=!from?'This location has no supported entrance. Choose a destination from the list.':
    !installed?'Select the English PC 1.1 folder in Options to use Teleport.':
    onDisc?`<b>Found on Disk 2.</b> The guide can preview this room from Disk 2. For teleporting, the game looks for <b>datas/${lbl(id)}</b> in the main folder. Travel is disabled while those files are outside the game’s search path.`:
    !available?`<b>Incomplete installation.</b> Check the files in <b>datas/${lbl(id)}</b> and the matching <b>LIEU${num(id)}.DLL</b> next to the game executable.`:
    '<b>Save in a separate slot first.</b> Entering a room can start events, skip choices or leave you stuck. Reload that save to go back.';
   note(live?.message);
   controls()
  }
  function display(data){
   const lastWarning=live?.message;
   live=data;linked=!!data;liveBag.syncLink(linked);
   if(pending){
    if(live?.room===pending.id){
     note('Arrived in '+places[live.room]+'.'+(live.message?' '+live.message:''));
     pending=null
    }else if(Date.now()>pending.deadline){
     note('Arrival could not be confirmed. Check Dark Earth before continuing. The request will not be repeated.',true);
     pending=null
    }
   }else if(lastWarning!==live?.message){
    note(live?.message)
   }
   controls()
  }
  async function refresh(){
   if(session!==here||polling||busy||!linked)return;
   polling=true;
   try{
    const data=await ask('status');
    if(session===here&&!busy)display(data)
   }catch(e){
    if(session===here&&!busy){pending=null;display(null);note(String(e),true)}
   }finally{polling=false}
  }
  connect.onclick=async()=>{
   if(!installed){settings.open(false);return}
   if(busy||pending)return;
   busy='connect';controls();
   try{
    const data=linked?await window.__TAURI__.core.invoke('inventory',{action:'disconnect',item:0,quantity:0,revision:''}):await ask('connect');
    if(session!==here)return;
    note();display(data)
   }catch(e){
    if(session===here){display(null);note(String(e),true)}
   }finally{busy='';if(session===here)controls()}
  };
  move.onclick=async()=>{
   if(move.disabled||busy||pending||!live?.revision)return;
   busy='move';controls();note('Requesting a room change…');
   try{
    const response=await ask('move',selected.id,live.revision);
    if(session!==here)return;
    pending={id:response.requested,deadline:Date.now()+12000};
    note('Waiting for Dark Earth to load '+places[selected.id]+'.')
   }catch(e){
    if(session===here)note(String(e),true)
   }finally{
    busy='';
    if(session===here){controls();refresh()}
   }
  };
  menu.onclick=e=>{
   const button=e.target.closest('button');
   if(!button||busy||pending)return;
   selected=byId.get(+button.dataset.destination);showRoom()
  };
  search.oninput=showMenu;
  showMenu();showRoom();
  const active=menu.querySelector('[aria-pressed=true]');
  if(active)menu.scrollTop=active.offsetTop-(menu.clientHeight-active.offsetHeight)/2;
  here.timer=setInterval(refresh,850);
  refresh()
 }
 return {render,stop,ready:()=>session?.ready}
})();
