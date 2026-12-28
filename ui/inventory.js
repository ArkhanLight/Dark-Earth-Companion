// The link belongs to this view. Only explicit user actions can request writes.
const liveBag=makeLiveBag(payload=>window.__TAURI__.core.invoke('inventory',payload));
function makeLiveBag(invoke){
 const weapons=new Set([5,6,7,8,17,23,26,27,28,30,32,35,37,38,39,47,53,55,57,58,59,61,62,63,66,67,68,72,73,76,78,79,80,83,91,92]);
 const catalog=arr(obj).map(Number).filter(n=>n>0&&n<=99&&n!==69);
 const category=id=>weapons.has(id)?'weapons':'items';
 const name=id=>obj[id]||'Object '+id;
 const iconFor=id=>gallery.thumb('item',id,true)||`<span class="ivId">#${num(id)}</span>`;
 let live=null,root=null,filter='all',timer=0,drag=0,pending=false,reading=null,serial=0;
 const ask=(action,item=0,quantity=0,revision=live?.revision||'')=>invoke({action,item,quantity,revision});
 function stop(){
  if(!root)return;
  serial++;clearInterval(timer);pending=false;reading=null;drag=0;
  ask('disconnect').catch(()=>{});
  root=null;live=null
 }
 function message(text,error=false){
  if(!root)return;
  const el=$('ivMessage');el.textContent=text;el.classList.toggle('ivError',error)
 }
 function card(r){
  const n=r.id,title=esc(name(n)),edit=live.enabled&&r.editable;
  const change=(action,symbol,word,limit)=>`<button data-iv="${action}" aria-label="${word} ${title}" ${!edit||limit?'disabled':''}>${symbol}</button>`;
  return `<article class="ivRow" data-object="${n}">
    <button class="ivInspect" data-iv="inspect" title="Inspect ${title}">${iconFor(n)}<span>${title}<small>${r.broken?'Broken':r.equipped?'In hand':'#'+num(n)}</small></span></button>
    ${edit?`<div class="ivStepper">${change('minus','−','Decrease',r.qty<=1)}
     <input aria-label="Quantity of ${title}" inputmode="numeric" maxlength="2" value="${r.qty}" data-qty="${n}" autocomplete="off">
     ${change('plus','+','Increase',r.qty>=99)}</div>`:`<span class="ivAmount">× ${r.qty}</span>`}
   </article>`
 }
 function drawGroup(group){
   const list=(live?.rows||[]).filter(r=>category(r.id)===group),label=group==='weapons'?'Weapons':'Items';
   const el=$('iv-'+group),top=el.querySelector('.ivContents')?.scrollTop||0;
   el.innerHTML=`<header><h3>${label} <small>${live?.room?list.length:'–'}</small></h3>${group==='weapons'?'<small>Includes ammunition</small>':''}</header>
    <div class="ivContents">${list.map(card).join('')||`<div class="ivEmpty">${live?.paused&&!live.room?'Waiting for the game':!live?'Connect to see your '+label.toLowerCase():live.enabled?'Drop a '+(group==='weapons'?'weapon or ammunition':'new item')+' here':'No '+label.toLowerCase()+' carried'}</div>`}</div>`;
   el.querySelector('.ivContents').scrollTop=top
 }
 function draw(){
  if(!root)return;
  const on=live?.enabled;
  $('ivConnection').innerHTML=`<span class="ivStatus ${live?.paused?'paused':live?'online':''}">${live?.paused?'Connected · Paused':live?(on?'Editing on':'Read only')+' · '+esc(places[live.room]||'Dark Earth'):'Disconnected'}</span>
   ${live?`<button class="chip" data-iv="disconnect">Disconnect</button><button class="chip ivPrimary" ${live.paused?'disabled':''} data-iv="${on?'disable':'enable'}">${on?'Lock editing':'Enable editing'}</button>`:
    APP.path?'<button class="chip ivPrimary" data-iv="connect">Connect to game</button>':'<button class="chip ivPrimary" data-iv="options">Choose game folder</button>'}`;
  $('ivHint').textContent=live?.paused?(live.room?'Showing the last inventory from '+(places[live.room]||'Dark Earth')+'. ':'')+live.message:live?on?'Drag up from the catalog or click + to add one. Enter a quantity from 1 to 99 and press Enter.':'Your inventory updates while you play. Enable editing to add objects and adjust quantities.':
   APP.path?'Connect to Dark Earth 1.1 to see what Arkhan carries. Reading starts when your game is loaded.':'Choose your English Dark Earth 1.1 installation in Options to connect.';
  $('ivUndo').hidden=!(on&&live.undo);
  if(on&&live.undo)$('ivUndo').textContent='↶ Undo · '+name(live.undo);
  drawGroup('weapons');drawGroup('items');drawCatalog()
 }
 function drawCatalog(){
   const q=$('ivFind').value;
   const list=catalog.filter(i=>(filter==='all'||category(i)===filter)&&find([i,name(i)].join(' '),q));
   $('ivCatalog').innerHTML=list.map(n=>{
    const row=live?.rows.find(r=>r.id===n),can=!!live?.enabled&&(!row||row.editable&&row.qty<99);
    const label=esc(name(n));
    return `<div data-object="${n}" class="ivTile" draggable="${can}" title="${can?'Drag to inventory or click +':'Inspect '+label}">
     <button class="ivInspect" data-iv="inspect" aria-label="Inspect ${label}">${iconFor(n)}<span>${label}<small>#${num(n)} · ${weapons.has(n)?'Weapons':'Items'}${row?' · × '+row.qty:''}</small></span></button>
     ${can?`<button data-iv="add" class="ivAdd" aria-label="Add ${label}">+</button>`:''}</div>`
   }).join('')||'<p class="ivEmpty">No matching objects.</p>';
   $('ivCount').textContent=list.length
 }
 function refresh(){
   if(!live||pending||reading||document.hidden)return;
   const epoch=serial;
   reading=ask('read').then(data=>{
     if(epoch!==serial||!root||pending||data.revision===live?.revision)return;
     if(!data.paused&&(drag||document.activeElement?.dataset.qty))return;
     if(data.paused)endDrag();
     $('ivConfirm').close();
     const resumed=live?.paused;
     live=data;draw();message(live.paused?'Editing locked while paused.':resumed?'Reading resumed. Enable editing again to make changes.':'Inventory refreshed from the game.')
   }).catch(err=>{
     if(epoch!==serial||!root||pending)return;
     $('ivConfirm').close();endDrag();live=null;draw();message(String(err),true)
   }).finally(()=>{if(serial===epoch)reading=null})
 }
 async function request(action,id=0,qty=0){
   if(pending||!root)return;
   const epoch=serial;
   pending=true;root.setAttribute('aria-busy','true');
   try{
    if(reading)await reading;
    if(epoch!==serial)return;
    const data=await ask(action,id,qty);
    if(epoch!==serial)return;
    live=data;
    draw();
    const status={connect:'Connected to Dark Earth. Changes in the game appear here automatically.',disconnect:'Disconnected.',enable:'Editing on. Changes apply immediately to your game.',disable:'Editing locked.',undo:'Last edit reversed in the game.'};
    message(live?.paused?(action==='set'||action==='undo'?'Edit skipped. Try again when reading resumes.':'Editing locked while paused.'):action==='set'?name(id)+' · Quantity '+qty+' verified in the game.':status[action]);
    if(action==='set'&&!live.paused)$('iv-'+category(id)).querySelector('[data-object="'+id+'"]')?.scrollIntoView({block:'nearest'})
   }catch(e){
    if(epoch!==serial)return;
    // A switch to the game menu can race an edit. Refresh once, never replay the edit.
    const fresh=live&&action!=='disconnect'?await ask('read').catch(()=>null):null;
    if(epoch!==serial)return;
    live=fresh;draw();message(String(e),true)
   }finally{
     if(epoch===serial){pending=false;root?.removeAttribute('aria-busy')}
   }
 }
 function update(id,value){
    if(!live?.enabled||pending)return;
    const row=live.rows.find(r=>r.id===id);
    const n=Number(value);
    if(!/^\d{1,2}$/.test(String(value))||!Number.isInteger(n)||n<1||n>99||row&&!row.editable){
      message('Choose a quantity from 1 to 99 for a usable object.',true);drawGroup(category(id));return
    }
    if(row?.qty!==n)request('set',id,n)
 }
 function click(e){
  const button=e.target.closest('[data-iv]');if(!button||pending)return;
  const action=button.dataset.iv,id=Number(button.closest('[data-object]')?.dataset.object);
  if(action==='options')settings.open(false);
  else if(action==='inspect')openNote('item',id);
  else if(action==='enable')$('ivConfirm').showModal();
  else if(action==='confirm'){$('ivConfirm').close();request('enable')}
  else if(action==='cancel')$('ivConfirm').close();
  else if(action==='filter'){
    filter=button.dataset.kind;
    root.querySelectorAll('[data-kind]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    drawCatalog();$('ivCatalog').scrollTop=0
  }else if(['minus','plus','add'].includes(action)){
    const qty=live?.rows.find(r=>r.id===id)?.qty||0;
    update(id,qty+(action==='minus'?-1:1))
  }else request(action)
 }
 function endDrag(){
  drag=0;
  root?.querySelectorAll('.ivTarget').forEach(x=>x.classList.remove('ivTarget'))
 }
 function render(){
  stop();filter='all';serial++;
  main.innerHTML=`<div id="ivView">
    <div class="ivHead"><h2>Live inventory</h2><div id="ivConnection"></div></div>
    <p id="ivHint"></p>
    <div class="ivBag">
     <section data-drop="weapons" id="iv-weapons"></section>
     <section data-drop="items" id="iv-items"></section>
    </div>
    <div class="ivFeedback"><span role="status" id="ivMessage"></span><button data-iv="undo" id="ivUndo" hidden></button></div>
    <div class="ivShelf">
     <h3>Object catalog <small id="ivCount"></small></h3>
     <div class="ivFilters">${['all','weapons','items'].map(k=>`<button data-iv="filter" data-kind="${k}" aria-pressed="${k==='all'}">${k[0].toUpperCase()+k.slice(1)}</button>`).join('')}</div>
     <input type="search" id="ivFind" placeholder="Find by name or number" aria-label="Find an object">
    </div>
    <div id="ivCatalog"></div>
    <dialog id="ivConfirm" aria-labelledby="ivConfirmTitle"><h2 id="ivConfirmTitle">Edit the running game?</h2>
      <p>Save in a separate game slot first. Adding quest items early or changing their quantities can disrupt story events.</p>
      <p>Keep the in-game inventory closed while editing. Changes apply immediately. They persist if you save in Dark Earth.</p>
      <div><button class="chip" data-iv="cancel" autofocus>Cancel</button><button class="chip ivPrimary" data-iv="confirm">Enable editing</button></div>
    </dialog>
   </div>`;
  root=$('ivView');draw();
  root.addEventListener('click',click);
  $('ivFind').addEventListener('input',()=>{drawCatalog();$('ivCatalog').scrollTop=0});
  root.addEventListener('keydown',e=>{
    const id=Number(e.target.dataset.qty);if(!id)return;
    if(e.key==='Enter'||e.key==='Escape'){
      e.preventDefault();e.stopPropagation();
      if(e.key==='Enter')update(id,e.target.value);
      e.target.value=live.rows.find(r=>r.id===id).qty;e.target.blur()
    }
  });
  root.addEventListener('focusin',e=>{if(e.target.dataset.qty)e.target.select()});
  root.addEventListener('focusout',e=>{if(e.target.dataset.qty&&live)e.target.value=live.rows.find(r=>r.id===+e.target.dataset.qty)?.qty??''});
  root.addEventListener('dragstart',e=>{
    const el=e.target.closest('.ivTile[draggable=true]');
    if(!el||pending||!live?.enabled){e.preventDefault();return}
    drag=Number(el.dataset.object);e.dataTransfer.effectAllowed='copy';e.dataTransfer.setData('text/plain',name(drag));
    $('iv-'+category(drag)).classList.add('ivTarget')
  });
  root.addEventListener('dragend',endDrag);
  root.addEventListener('dragover',e=>{
    if(drag&&e.target.closest('[data-drop]')){e.preventDefault();e.dataTransfer.dropEffect='copy'}
  });
  root.addEventListener('drop',e=>{
    e.preventDefault();
    const id=drag;endDrag();
    if(!id||!live?.enabled||!e.target.closest('[data-drop]'))return;
    update(id,(live.rows.find(r=>r.id===id)?.qty||0)+1)
  });
  timer=setInterval(refresh,1400)
 }
 return {render,stop}
}
