
// Desktop chrome, navigation and integrated path explorer. Native data services
// are provided by the sparta protocol in src/assets.rs.
const hub=$('hub'), glyphs={
 fold:'M3 4H21V20H3ZM9 4V20',left:'M15 5L8 12L15 19',right:'M9 5L16 12L9 19',down:'M6 9L12 15L18 9',
 close:'M5 5L19 19M19 5L5 19',look:'M17 17L21 21M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5',
 marks:'M5 3H19V21L12 16L5 21Z',pin:'M14 3L21 10M16 5L9 10L6 10L4 12L12 20L14 18V15L19 8M8 16L3 21',
 explorer:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12 M16.5 7.5L13.5 13.5L7.5 16.5L10.5 10.5Z',
 home:'M3 4H10V11H3ZM14 4H21V11H14ZM3 15H10V21H3ZM14 15H21V21H14Z',
 journey:'M12 6C9 4 5 4 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20',
 brain:'M12 5Q8 0 6 6Q1 7 4 12Q0 17 6 18Q8 23 12 19Q16 23 18 18Q24 17 20 12Q23 7 18 6Q16 0 12 5V19M4 12Q9 11 8 15M20 12Q15 11 16 15M8 8Q9 10 12 9',
 timeline:'M4 8V3M4 8H9M4 8A9 9 0 1 1 3 14M12 7V12L16 15',
 fx:'M12 11C2 -3 -1 9 6 13C0 19 8 23 12 15C16 23 24 19 18 13C25 9 22 -3 12 11M12 11L10 5M12 11L14 5V6',
 ties:'M15 5A3 3 0 1 1 9 5A3 3 0 1 1 15 5 M8 18A3 3 0 1 1 2 18A3 3 0 1 1 8 18 M22 18A3 3 0 1 1 16 18A3 3 0 1 1 22 18M10 8L6 15M14 8L18 15M8 18H16',
 saves:'M4 3H16L21 8V21H3V3ZM8 3V10H16V3M7 21V15H17V21',
 secrets:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
 people:'M16 7A4 4 0 1 1 8 7A4 4 0 1 1 16 7M4 21Q4 14 12 14T20 21',
 rooms:'M19 10C19 15 12 22 12 22S5 15 5 10A7 7 0 1 1 19 10ZM14.5 10A2.5 2.5 0 1 1 9.5 10A2.5 2.5 0 1 1 14.5 10',
 items:'M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22M8 4L17 9',
 films:'M3 5H21V19H3ZM7 5V19M17 5V19M3 10H7M3 14H7M17 10H21M17 14H21M10 9L14 12L10 15Z',
 line:'M3 4H21V17H10L5 21V17H3ZM7 9H17M7 13H14',
 routes:'M12 21V15Q12 11 5 9V3M12 15Q12 11 19 9V3M2 6L5 3L8 6M16 6L19 3L22 6',
 world:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M2 12H22M12 2Q3 12 12 22Q21 12 12 2',
 after:'M6 15C-1 9 5 2 12 2S25 10 18 15V20H6ZM9 11H10M14 11H15M10 17V20M14 17V20',
 raw:'M8 6L2 12L8 18M16 6L22 12L16 18M14 4L10 20',
 trace:'M5 19H17A4 4 0 0 0 17 11H7A3 3 0 0 1 7 5H19M15 2L19 5L15 8M7 19A2 2 0 1 1 3 19A2 2 0 1 1 7 19',
 arrow:'M4 12H20M14 6L20 12L14 18',previous:'M4 12H20M10 6L4 12L10 18',
 link:'M8 12H16M10 6H7A6 6 0 0 0 7 18H10M14 6H17A6 6 0 0 1 17 18H14',
};
const icon=k=>`<svg aria-hidden="true" class="di" viewBox="0 0 24 24"><path d="${glyphs[k]}"/></svg>`;
const sunRing=`<svg viewBox="-25 -25 50 50" fill="none" stroke="currentColor" aria-hidden="true">${Array.from({length:24},(_,n)=>`<path d="M-1 -16L0 -${n%2?20:24}L1 -16Z" transform="rotate(${n*15})"/>`).join('')}<circle r="14"/><circle r="11.5" stroke-dasharray="1 2"/></svg>`;
const navGroups=[
 ['Explore','explorer','journey','brain','timeline'],
 ['Game world','people','rooms','items','line','films'],
 ['Tools','fx','raw','saves']
];
const titles={...views,rooms:'Locations',people:'Characters',raw:'Evidence',fx:'Consequences'};
const windowsHost=APP.platform==='windows',macHost=APP.platform==='macos';
if(!windowsHost){
 delete views.teleport;
 delete views.inventory;
}
const families={
 rooms:windowsHost?[['rooms','Location guide'],['teleport','Teleport']]:[],
 items:windowsHost?[['items','Catalog'],['inventory','Live inventory']]:[],
 journey:[['journey','Chapter guide'],['routes','All choices'],['home','Main routes']],
 timeline:[['timeline','Timeline'],['world','Story events']],
 people:[['people','Characters & loot'],['ties','Relationships']],
 fx:[['fx','Butterfly effect'],['after','After a death']],
 raw:[['raw','Scene checks'],['secrets','Secrets']]
};
function parentView(key){
 return arr(families).find(p=>families[p].some(([k])=>k===key))||key
}
function switchView(k){
 if(k==='teleport'&&view==='rooms')go(k,current[1]||32);
 else if(k==='rooms'&&view==='teleport')go(k,current[1]||32);
 else if(k==='explorer')paths.resume();
 else if(k==='journey'&&view==='explorer')go(k,Math.min(6,paths.chapterFor(activeScene)));
 else if(k==='journey'&&view==='routes')go(k,current[1]);
 else if(k!==view)go(k)
}
function sectionNav(next){
 const parent=parentView(next);
 $('viewTitle').textContent=titles[parent];
 const sections=families[parent]||[];
 document.body.classList.toggle('hasSections',!!sections.length);
 $('subnav').innerHTML=sections.map(([key,label])=>`<button data-section="${key}" onclick="switchView('${key}')" ${next===key?'aria-current="page"':''}>${label}</button>`).join('');
 const sel=document.querySelector('[data-tab="'+parent+'"]');
 document.querySelectorAll('#railnav [aria-current]').forEach(el=>el.removeAttribute('aria-current'));sel.setAttribute('aria-current','page');
 sel.scrollIntoView({block:'nearest'})
}
let lastPath=null;
const kindLabel={card:'Scene',item:'Item',person:'Character',room:'Location',line:'Dialogue',film:'Film',flag:'State field'};
const local={get(k,d){try{return JSON.parse(localStorage.getItem('sparta.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('sparta.'+k,JSON.stringify(v))}catch{}}};
let activeScene=2,marked=new Set(local.get('marks',[]).filter(n=>GRAPH[n])),trail=[],future=[],current=null,serial=0;
function chromeInit(){
 $('seal').innerHTML=sunRing;
 for(const [id,key] of Object.entries({fold:'fold',prevView:'left',nextView:'right',hubClose:'close',marks:'marks',onTop:'pin'}))$(id).innerHTML=icon(key);
 $('look').innerHTML=icon('look')+'<span>Search everything</span><kbd>'+(macHost?'⌘ K':'Ctrl K')+'</kbd>';
 if(macHost)$('fold').title='Toggle sidebar (⌘ B)';
 $('sections').innerHTML=navGroups.map(([name,...keys])=>{
 const body=keys.map(k=>`<button data-tab="${k}" title="${titles[k]}" onclick="document.body.classList.remove('drawer');switchView('${k}')">${icon(k)}<span>${titles[k]}</span></button>`).join('');
 return `<div class="navset" role="group" aria-label="${name}"><div class="micro">${name}</div>${body}</div>`
 }).join('');
 const slim=matchMedia('(max-width: 1080px)');
 const resize=()=>{document.body.classList.toggle('slim',slim.matches||local.get('slim',false));document.body.classList.remove('drawer')};
 resize();slim.addEventListener('change',resize);
 $('fold').onclick=()=>{if(slim.matches)document.body.classList.toggle('drawer');else local.set('slim',document.body.classList.toggle('slim'));window.dispatchEvent(new Event('resize'))};
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#railnav,#fold'))document.body.classList.remove('drawer')});
 $('onTop').onclick=async()=>{let on=$('onTop').getAttribute('aria-pressed')!=='true';await window.__TAURI__.core.invoke('pin_window',{pinned:on});$('onTop').setAttribute('aria-pressed',String(on));$('onTop').title=on?'Turn off always on top':'Keep window on top'};
 hub.addEventListener('click',e=>{if(e.target===hub&&!settings.locked()){const r=hub.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hub.close()}});
 hub.addEventListener('close',()=>{serial++});
}
const remember={brain,journey,fx,ties:kin};
function snapshot(){
 if(!current)return null;
 if(panel.open&&stack.length)stack[stack.length-1][2]=panel.scrollTop;
 const inputs={};
 if(view!=='saves')main.querySelectorAll('input[id],select[id]').forEach(x=>{if(x.type!=='file')inputs[x.id]=x.type==='checkbox'?x.checked:x.value});
 return {args:current,indexScroll:main.querySelector('.indexScroll')?.scrollTop,y:scrollY,inputs,page,camera:main.querySelector('de-room')?.at,notes:view==='saves'?[]:structuredClone(stack),detail:structuredClone(remember[view]?.snapshot()),opened:[...main.querySelectorAll('details')].map(e=>e.open),secret:$('fsecret')?[...$('fsecret').querySelectorAll('button')].findIndex(x=>x.getAttribute('aria-pressed')==='true'):-1}
}
function restore(s){
 if(s.detail)remember[view].resume(s.detail);
 if(view==='timeline')fieldbook.seek(+s.inputs.fslider);
 if(view==='secrets'&&s.secret>=0)$('fsecret').querySelectorAll('button')[s.secret].click();
 for(let [k,v] of Object.entries(s.inputs)){
  const el=$(k);if(!el||!main.contains(el))continue;
  if(el.type==='checkbox')el.checked=v;else el.value=v;
  if($('res'))state[k]=v
 }
 if($('res')){page=s.page;update()}
 if(view==='rooms'){updateRoom();if(s.camera)main.querySelector('de-room')?.show(s.camera)}
 if(view==='after')updateAfter();
 if(view==='timeline')fieldbook.refine();
 if(view==='secrets')fieldbook.investigate();
 main.querySelectorAll('details').forEach((el,i)=>{if(i<s.opened.length)el.open=s.opened[i]});
 if(s.indexScroll!==undefined&&main.querySelector('.indexScroll'))main.querySelector('.indexScroll').scrollTop=s.indexScroll;
 if(s.notes.length){stack=s.notes;renderNote()}
 scrollTo(0,s.y)
}
function travel(dir){
 const from=dir<0?trail:future,to=dir<0?future:trail;if(!from.length)return;
 const s=from.pop();to.push(snapshot());navigate(s.args);restore(s)
}
function go(next,ch=0,place='',q=''){
 if(next==='explorer')ch=Number(ch)||activeScene;
 if(current){trail.push(snapshot());if(view==='explorer')lastPath={...trail.at(-1),notes:[]};if(trail.length>80)trail.shift();future=[]}
 navigate([next,ch,place,q])
}
function navigate(args){
 if(view==='inventory')liveBag.stop();
 if(view==='teleport')travelDesk.stop();
 let [next,ch]=args;current=args;voice.stop();
 if(panel.open)closePanel();if(hub.open)hub.close();
 document.body.classList.remove('drawer');
 sectionNav(next);
 document.body.classList.toggle('inExplorer',next==='explorer');
 if(next==='explorer'){
  view=next;
  document.body.classList.remove('brainmode','deepmode');
  activeScene=GRAPH[ch]?ch:2;
  paths.render(activeScene,args[2])
 }else guideView(...args);
 playthrough.paint(main);
 $('prevView').disabled=!trail.length;$('nextView').disabled=!future.length;
 window.scrollTo(0,0);
 if(next==='explorer'&&args[2]==='dialogue'){
  const lines=main.querySelector('.scriptCues');lines.open=true;lines.scrollIntoView({block:'start'})
 }else if(next==='explorer')main.querySelector('.emphasis')?.scrollIntoView({block:'nearest'})
}
document.addEventListener('keydown',e=>{
 if($('ivConfirm')?.open){e.stopImmediatePropagation();return}
 if(playthrough.locked()){e.stopImmediatePropagation();return}
 if(settings.locked()){if(e.key==='Escape'||e.ctrlKey||e.altKey)e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();$('preferences').querySelector('.prefClose')?.click()}return}
 const shortcut=macHost?e.metaKey:e.ctrlKey;
 if(shortcut&&e.key.toLowerCase()==='k'){e.preventDefault();if(!panel.open)finder();return}
 if(shortcut&&e.key.toLowerCase()==='b'){e.preventDefault();$('fold').click();return}
 if(e.key==='Escape'&&hub.open){e.preventDefault();e.stopImmediatePropagation();hub.close();return}
 if(e.altKey&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();if(panel.open)stack.length>1?previous():closePanel();else travel(e.key==='ArrowLeft'?-1:1)}
},true);


const shortName=i=>D.nodes[i][0];
const jump=i=>`go('explorer',${i})`;
const edgesFor=i=>GRAPH[i].edges.map(j=>D.links[j]);
const crossReference=(type,key)=>type==='line'&&cin[key]?'':paths.inContext(type,key);
function sheet(title,html){
 $('hubTitle').textContent=title;$('hubBody').innerHTML=html;hub.showModal();$('hubBody').scrollTop=0
}
function bookmark(i){
 if(marked.has(i))marked.delete(i);else marked.add(i);
 local.set('marks',[...marked]);$('saveMark')?.setAttribute('aria-pressed',String(marked.has(i)));
 if(hub.open)listMarks()
}
function bookmarks(){
 sheet('Bookmarked scenes','<div id="markList"></div>');listMarks()
}
function listMarks(){
 $('markList').innerHTML=[...marked].map(n=>`<div class="xmarked"><button onclick="${jump(n)}"><span class="micro">${num(n)} / ${esc(chapter[cards[n-1][0]])}</span><b>${esc(cards[n-1][2])}</b></button><button onclick="bookmark(${n})" aria-label="Remove bookmark">${icon('close')}</button></div>`).join('')||'<p class="xblank">Use the bookmark in a scene’s banner to keep it here. Only the scene number is stored on this PC.</p>'
}
function finder(){
 sheet('Search everything',`<label class="xfind">${icon('look')}<input id="xq" autocomplete="off" placeholder="Character, item, scene, dialogue or ID…" aria-label="Search all guides"></label>
 <div class="xfilters"><select id="xtype" aria-label="Filter results"><option value="all">All results</option>${arr(kindLabel).map(k=>`<option value="${k}">${kindLabel[k]}</option>`).join('')}</select><span id="xcount" aria-live="polite"></span></div><div id="xhits"></div>`);
 const q=$('xq');q.focus();let timer;
 q.oninput=()=>{clearTimeout(timer);serial++;timer=setTimeout(()=>{if(q.isConnected&&hub.open)searchAll()},90)};
 $('xtype').onchange=searchAll;
 $('hubBody').onkeydown=e=>{
  if(!$('xhits'))return;
  const rows=[...$('xhits').querySelectorAll('button')],i=rows.indexOf(document.activeElement);
  if(e.target===q&&e.key==='Enter'){e.preventDefault();clearTimeout(timer);searchAll().then(()=>{if(q.isConnected&&hub.open)$('xhits').querySelector('button')?.click()})}
  if((e.key==='ArrowDown'||e.key==='ArrowUp')&&e.target.id!=='xtype'){e.preventDefault();if(e.key==='ArrowUp'&&i<=0)q.focus();else rows[Math.min(rows.length-1,e.key==='ArrowUp'?i-1:i+1)]?.focus()}
 };
 return searchAll()
}
async function searchAll(){
 const q=$('xq').value.trim(),scope=$('xtype').value,ticket=++serial;
 let hits;
 try{
  if(!q&&scope==='all'){
   hits={rows:[43,24,55,70,65,80].map(i=>['card',i,cards[i-1][2],chapter[cards[i-1][0]]])}
  }else hits=await (await fetch('/query?'+new URLSearchParams({q,scope}))).json()
 }catch{if($('xhits'))$('xhits').innerHTML='<p class="xblank">Could not read the local search index.</p>';return}
 if(ticket!==serial||!$('xhits'))return;
 $('xcount').textContent=hits.total===undefined?'Suggested scenes':hits.total>80?'First 80 of '+hits.total+' · Narrow the search':hits.total+' matches';
 $('xhits').innerHTML=hits.rows.map(([kind,k,title,note])=>`<button onclick="pickHit('${kind}','${k}')"><span class="micro">${kindLabel[kind]}</span><span><b>${esc(title)}</b><small>${esc(note)}</small></span>${icon('right')}</button>`).join('')||'<p class="xblank">No matches. Try a shorter name or another category.</p>';
 $('xhits').scrollTop=0
}
function pickHit(kind,k){
 if(kind==='card'){go('explorer',+k);return}
 openNote(kind==='film'?'line':kind,k)
}
function tracePanel(i){
 const dest=i===54?82:(i>54&&i<83?82:54);
 sheet('Trace a connection',`<div class="tracestart"><div class="micro">From · ${num(i)}</div>${esc(cards[i-1][2])}</div><label class="xfield">To scene<select id="xtarget">${cards.map((c,j)=>i===j+1?'':`<option value="${j+1}" ${j+1===dest?'selected':''}>${num(j+1)} · ${esc(c[2])}</option>`).join('')}</select></label>
 <label class="xcheck"><input type="checkbox" id="xforward" checked> Follow story direction only</label><div id="xroute"></div>
 <p class="xblank">One shortest chain per approach. Links can cross incompatible choices. Turn off direction to include comparisons and reverse links.</p>`);
 $('xtarget').onchange=$('xforward').onchange=()=>drawTrace(i);
 return drawTrace(i)
}
async function drawTrace(i){
 const to=$('xtarget').value,mode=$('xforward').checked?'forward':'any',id=++serial;
 let routes;
 try{routes=await (await fetch('/trace?'+new URLSearchParams({from:i,to,mode}))).json()}
 catch{if($('xroute'))$('xroute').innerHTML='<p class="xblank">Could not read the local connections.</p>';return}
 if(id!==serial||!$('xroute'))return;
 const out=$('xroute');
 if(!routes?.length){out.innerHTML='<p class="xblank">No chain in this direction. Try including all links.</p>';return}
 out.innerHTML=(routes.length>1?'<label class="xfield">Approach<select id="via">'+routes.map((r,j)=>'<option value="'+j+'">'+(r.length===1?'Direct':'Via '+esc(shortName(r[r.length-1][0])))+' · '+r.length+(r.length===1?' link':' links')+'</option>').join('')+'</select></label>':'')+'<div id="xhops"></div>';
 const draw=j=>{$('xhops').innerHTML=routes[j].map(([p,e,n])=>{
  const [a,b,k,t]=D.links[e],rev=p!==a&&k!=='r';
  return `<div class="xhop"><span class="micro">${rev?'Reverse · ':''}${{c:'Condition or consequence',s:'Suggested order',r:'Comparison'}[k]}</span><p>${esc(t)}</p><button onclick="${jump(n)}">${num(n)} · ${esc(shortName(n))} ${icon('arrow')}</button></div>`
 }).join('')};
 if($('via'))$('via').onchange=e=>draw(+e.target.value);
 draw(0)
}
$('content').addEventListener('error',e=>{
 if(e.target instanceof HTMLAudioElement&&!e.target.hidden&&e.target.nextElementSibling)e.target.nextElementSibling.textContent='Voice file unavailable. Check your game folder and the second disc files.'
},true);
playthrough.init();settings.init();chromeInit();go('explorer',2);if(APP.first)settings.open(true);
async function nativeCheck(){
 try{
  localStorage.setItem('sparta.check','ok');
  if(localStorage.getItem('sparta.check')!=='ok')throw Error('journal storage');
  localStorage.removeItem('sparta.check');
  settings.open(true);
  if(!$('skipFolder')||!$('browseFolder')||!$('preferences').open)throw Error('first launch options');
  $('preferences').close();
  settings.open(false);
  if(!$('preferences').open||$('gamePath').value!==APP.path)throw Error('options path');
  if($('skipFolder')||$('preferences').querySelector('.prefSave'))throw Error('automatic folder settings');
  const color=document.documentElement.dataset.color;
  if(!local.get('color',null)&&color!=='jade')throw Error('default theme color');
  const swatches=$('preferences').querySelectorAll('[data-swatch]');
  if(swatches.length!==6)throw Error('theme color count');
  for(const swatch of swatches){
   swatch.click();
   if(document.documentElement.dataset.color!==swatch.dataset.swatch||swatch.getAttribute('aria-pressed')!=='true')throw Error('theme color')
  }
  $('preferences').querySelector('[data-swatch="'+color+'"]').click();
  const mode=document.documentElement.dataset.theme;
  document.querySelector('[data-mode=light]').click();
  if(document.documentElement.dataset.theme!=='light')throw Error('light mode');
  document.querySelector('[data-mode=dark]').click();
  if(document.documentElement.dataset.theme!=='dark')throw Error('dark mode');
  document.querySelector('[data-mode='+mode+']').click();
  $('preferences').close();
  const tabs=[...$('sections').querySelectorAll('.navset > button[data-tab]')].map(b=>b.dataset.tab);
  if(tabs.length!==12||arr(views).some(k=>!tabs.includes(parentView(k))))throw Error('sidebar');
  paths.check();playthrough.check();
  if(itemLocations(25)[0]?.[0]!=='Found in'||itemLocations(25)[0][1][0]!==1)throw Error('bedroom clothing');
  if(itemLocations(43)[0][1].includes(11)||itemLocations(13)[0][0]!=='Referenced in')throw Error('item references');
  if(!profile('43','item','11').includes('Referenced in '+esc(places[11])))throw Error('item location filter');
  for(const k of arr(obj)){
   const rooms=itemLocations(k).flatMap(([,ids])=>ids).sort((a,b)=>a-b);
   if(rooms.join()!==placesOf(thing[k]||[]).join())throw Error('item location coverage '+k)
  }
  const bedroom=main.querySelector('[data-encounter=bedroom]');
  if(!bedroom?.open)throw Error('combat starts expanded');
  bedroom.querySelector('summary').click();
  if(bedroom.open)throw Error('manual combat collapse');
  main.querySelector('.nextScene').click();
  if(!main.querySelector('[data-encounter=muldar]')?.open)throw Error('next encounter starts expanded');
  if(activeScene!==4||!main.querySelector('.actorFace'))throw Error('next encounter');
  if(!main.querySelector('#response2 .cueWhen')?.textContent.includes('dark stance'))throw Error('sentry trigger');
  if(HAS_AUDIO&&(!main.querySelector('#response1 .reply [data-sound="L02D08"]')||!main.querySelector('#response2 .reply [data-sound="L02D16"]')))throw Error('sentry playback');
  travel(-1);
  if(activeScene!==2||!main.querySelector('.laterItem'))throw Error('previous encounter');
  if(main.querySelector('[data-encounter=bedroom]')?.open!==false)throw Error('restore manual collapse');
  for(const key of arr(views)){go(key);if(!main.textContent.trim())throw Error(key)}
  go('journey');journey.filter('E');
  // Exercise the real controls so fixed colors cannot pass a swatch-only test.
  const paletteChecks=(selectors,property='backgroundColor')=>{
   const root=document.documentElement.dataset;
   const targets=selectors.map(selector=>main.querySelector(selector));
   const samples=targets.map(()=>new Set());
   try{
    for(const theme of ['light','dark']){
     root.theme=theme;
     for(const swatch of swatches){
      root.color=swatch.dataset.swatch;
      targets.forEach((element,i)=>samples[i].add(getComputedStyle(element)[property]))
     }
    }
   }finally{root.theme=mode;root.color=color}
   samples.forEach((values,i)=>{
    if(values.size!==2*swatches.length)throw Error('theme coverage '+selectors[i])
   })
  };
  paletteChecks(['.jtE','.jfilters .chip:not(.active)','.jfilters .active','.jrefs .chip','.noprint']);
  go('rooms',32);
  if(windowsHost){
   switchView('teleport');
   await travelDesk.ready();
   if(current[1]!==32||!$('travelGo')?.disabled||!$('travelList').querySelector('[data-destination="32"]'))throw Error('offline teleport');
   switchView('rooms');
  }else if(families.rooms.length||families.items.length||$('updateAction'))throw Error('platform controls');
  if($('roomlist')?.value!=='32')throw Error('location selection');
  if(windowsHost){
   go('inventory');
   if(!$('ivConnection')||$('ivCatalog').children.length!==98||$('ivView').querySelector('.ivTile[draggable=true]'))throw Error('offline inventory');
   paletteChecks(['.ivTile','.ivBag>section'],'borderTopColor');
  }
  go('explorer',43);await tracePanel(43);
  if(document.querySelectorAll('.xhop').length!==2||$('via')?.options.length!==3)throw Error('trace');
  hub.close();await new Promise(r=>setTimeout(r,80));await finder();$('xq').value='Kalhi';await searchAll();
  if(!$('xhits').querySelector('button'))throw Error('search');
  hub.close();
  if($('xhits')) $('hubBody').replaceChildren();
  go('films');
  if(main.querySelectorAll('.filmTile').length!==31)throw Error('cutscene library');
  openNote('person',35);
  if(!$('content').querySelector('.proof35'))throw Error('creature conditions');
  closePanel();
  if(APP.models===190)await gallery.check();
  if(APP.films===31)await cinema.check();
  const audio=await fetch('/audio/L01D03',{headers:{Range:'bytes=0-43'}});
  if(HAS_AUDIO){
   if(!audio.ok||new TextDecoder().decode((await audio.arrayBuffer()).slice(0,4))!=='RIFF')throw Error('voice');
   go('explorer',2);
   const first=main.querySelector('#bed [data-sound="L01D03"]');
   first.click();
   const sample=main.querySelector('audio');
   if(!sample||panel.open)throw Error('inline playback');
   await new Promise((ok,fail)=>{sample.onplaying=ok;sample.onerror=fail});
   voice.stop();
   openNote('line','L39D24');
   const clip=$('content').querySelector('audio');
   await new Promise((ok,fail)=>{clip.onloadedmetadata=ok;clip.onerror=fail;clip.muted=true;clip.load()});
   if(!clip.duration)throw Error('duration');
   closePanel()
  }
  await window.__TAURI__.core.invoke('finish_check',{ok:true})
 }catch(e){console.error(e);await window.__TAURI__.core.invoke('finish_check',{ok:false,error:String(e)+' '+(e.stack||'')})}
}
if(SELF_TEST)nativeCheck();else if(windowsHost)updates.init();
