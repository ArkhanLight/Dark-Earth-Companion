
// Two independent, read-only views. The guide stores actor IDs and numbered guide entries separately.
const atlas=(()=>{
 const {characters:names,canonical,faces,sim,people:actors}=D;
 const ids=Object.keys(names).map(Number),canon=n=>+canonical[n],members=n=>Object.keys(actors).map(Number).filter(x=>canon(x)==n);
 function photo(n,size=50){
  let pid=Number(n),id=({13:12,33:12,84:27,29:27,90:17,21:20})[pid]||pid;
  return '<span class="dfoto" style="--s:'+size+'px" aria-hidden="true">'+(faces[id]?'<img alt="" draggable="false" src="'+faces[id]+'">':'<span>'+num(id)+'</span>')+'</span>'
 }
 const heading=(n)=>'<span class="dcap">'+esc(n)+'</span>';
 function proof(list){
  return list.map(k=>k.startsWith('V')?pop('flag',k,gloss[k]||k,'token'):k.startsWith('@')?pop('event',D.evidence[k],'L'+num(k.slice(1).split(':')[0])+' · '+k.split(':')[1],'token'):token(k)).join('')
 }
 const guide=i=>btn('View scene ↗',jump(i),'devlink'),map=i=>btn('Brain map ↗',"go('brain',"+i+")",'devlink');
 const mapping={};for(let k in sim)for(let i of [+k,...sim[k].other])mapping[i]=Number(k);
 const run=(i,title='Test outcomes ↗')=>mapping[i]?btn(title,"go('fx',"+i+")",'devlink'):'';
 const ties=(n,title='Relationships ↗')=>btn(title,"go('ties',"+n+")",'devlink');
 const chooser=(id,label,pairs,chosen,ev)=>'<select class="dchoose" id="'+id+'" aria-label="'+esc(label)+'" onchange="'+ev+'">'+pairs.map(([v,t])=>'<option value="'+v+'" '+(String(v)===String(chosen)?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select>';
 return {names,ids,canon,members,photo,heading,proof,guide,map,run,ties,chooser,mapping}
})();
const fx=(()=>{
 const {names,photo,heading,proof,guide,map,ties,chooser,mapping}=atlas,{sim}=D;
 const meaning={'+':['Open','#74dbc0','+'],'-':['Lost','#fa978a','−'],'~':['Changed','#e9c585','↔'],'!':['Watch for','#f2a872','!'],'>':['Another way','#9ac6fb','↗']};
 const butterfly='<svg viewBox="-61 -42 122 90" class="dbfly" aria-hidden="true">'+[-1,1].map(m=>'<g transform="scale('+m+' 1)" fill="none" stroke="#f4c778" stroke-width="1.25" stroke-linejoin="round"><path fill="#cb92321a" d="M2 5Q15 -30 56 -35 Q53 -4 33 4 Q49 12 30 31 L25 42 L23 32 Q4 32 2 5Z"/><path d="M2 5Q28 -7 33 4 M3 6 Q17 1 32 5 M4 8Q18 20 24 31 M4 7 Q24 11 33 23 M4 6L53 -33 M30 -13 Q36 -8 48 -10 M24 -18L31 -28 M3 -8Q3 -20 11 -23"/><path stroke-width=".7" d="M6 1 Q23 -25 50 -30 Q49 -11 29 1 M29 6 Q40 17 26 27Q16 32 8 15"/><circle cx="11" cy="-23" r="1.4" fill="#fed998"/><circle cx="28" cy="15" r="3" fill="#73e8ce"/></g>').join('')+'<ellipse rx="2.8" ry="15" cy="3" fill="#f3cf86"/></svg>';
 let id=30,origin=30,ans={},history=[];
 const test=(cond,a)=>cond==='-'||cond.split('/').some(q=>Array.from(q.matchAll(/([a-z])(\d)/g)).every(([,k,v])=>a[k]===Number(v)));
 function solve(i,input={}){
  const sc=sim[i],a={},live=new Set([0]),opts=[],rows=[];
  for(let ctl of sc.controls){const [k,c,t,o]=ctl;if(test(c,a)){a[k]=input[k]??0;opts.push(ctl)}}
  for(let row of sc.rules){let [key,par,cond]=row;if(live.has(par)&&test(cond,a)){rows.push(row);live.add(key)}}
  return {a,opts,rows}
 }
 function start(n){
  if(n){id=mapping[n]||30;origin=n;ans={};history=[]}
  let pairs=Object.keys(sim).map(k=>[k,num(k)+'   '+sim[k].name]);
  main.innerHTML='<section id="dfx" class="dwrap"><div class="dtop"><div class="dbrand">'+butterfly+'<div><h2>Butterfly effect</h2><span class="dmut">Change a choice to redraw its consequences.</span></div></div><div class="dselectors">'+chooser('fxpick','Scenario',pairs,id,'fx.choose(+this.value)')+btn('Reset','fx.clear()','dghost')+'</div></div><div class="dfast">'+[30,56,71,43,39,68,78].map((x,i)=>btn(['Danrys','Kalhi','Lodar','Thanandar','Sadak','Delia','The study'][i],'fx.choose('+x+')','dpill'+(x==id?' don':''))).join('')+'</div><div class="dsplit"><aside class="dsettings" id="dsettings"></aside><div class="dresults" id="dresults"></div></div>'+
  '<details class="dabout"><summary>How the simulation works</summary><p>Each of the '+pairs.length+' scenarios starts at the stated moment. The first choice sets the action. The remaining controls describe the situation or a later decision. A child result needs its parent and its own conditions. Parallel branches can be separate possibilities. Optional next steps still require the action described.</p><p>These are hand-written rules based on the guide, the local scripts and dialogue. They do not execute the game or read a live save. Each scenario is independent. Opening a linked scenario starts a new example. A choice can reveal a scene without guaranteeing that every other requirement has been met. Timers use the values in the scripts.</p></details></section>';
  paint()
 }
 function choose(k){if(+k!==id)history=[];start(+k)}
 function clear(){history=[];ans={};paint()}
 function change(k,v){
  if(ans[k]===v)return;
  history.push({...ans});if(history.length>40)history.shift();let before=solve(id,ans).rows.map(r=>r[0]);ans[k]=v;paint(before);
  let sel=$('dsettings').querySelector('[data-fx="'+k+'"][aria-pressed=true]');if(sel)sel.focus({preventScroll:true})
 }
 function undo(){if(history.length){let before=solve(id,ans).rows.map(r=>r[0]);ans=history.pop();paint(before)}}
 function paint(before=[]){
  let sc=sim[id],{opts,rows,a}=solve(id,ans);ans=a;
  let p=sc.actor,head='<div class="dportrait">'+photo(p,61)+'<div>'+heading('Scenario '+num(id))+'<h3>'+esc(sc.name)+'</h3></div></div>';
  $('dsettings').innerHTML=head+'<p class="dmut">'+esc(sc.setup)+'</p>'+
   (origin!==id?'<div class="dvia">Related to '+guide(origin)+' '+esc(cards[origin-1][2])+'</div>':'')+
   opts.map(([k,c,t,o],ix)=>'<fieldset class="dcontrol'+(!ix?' dfirst':'')+'"><legend>'+esc(t)+'</legend><div>'+o.map((s,j)=>'<button data-fx="'+k+'" aria-pressed="'+(a[k]===j)+'" onclick="fx.change(\''+k+'\','+j+')">'+esc(s)+'</button>').join('')+'</div></fieldset>').join('')+
   '<div class="dexlinks">'+guide(id)+map(id)+ties(p,names[p]+' ↗')+'</div>';
  let set=new Set(rows.map(t=>t[0])),fresh=rows.filter(t=>!before.includes(t[0])).length,gone=before.filter(x=>!set.has(x)).length;
  function branch(parent){
   let inner=rows.filter(t=>t[1]===parent);
   if(!inner.length)return '';
   return '<ul class="dtwig">'+inner.map(([k,par,c,status,ref,title,note,cues])=>{
    let [word,col,symbol]=meaning[status],to=mapping[ref],added=before.length&&!before.includes(k);
    return '<li style="--dc:'+col+'" data-rule="'+k+'"><span class="dbead">'+symbol+'</span><div class="deffect'+(added?' dadded':'')+'">'+
     '<div class="drowhead"><span class="dtag">'+word+'</span><strong>'+esc(title)+'</strong>'+guide(ref)+'</div><p>'+esc(note)+'</p>'+
     (cues.length||to&&to!=id?'<div class="dexlinks">'+proof(cues)+(to&&to!=id?btn(sim[to].name+' ↗','fx.choose('+to+')','dnext'):'')+'</div>':'')+'</div>'+branch(k)+'</li>'
   }).join('')+'</ul>'
  }
  $('dresults').innerHTML='<div class="droot"><div>'+heading('Selected action')+'<h3>'+esc(sc.controls[0][3][ans.a])+'</h3></div><div class="dchanges" aria-live="polite">'+(before.length?'+'+fresh+' shown · '+gone+' hidden':rows.length+' possible effects')+(history.length?btn('↶ Undo','fx.undo()','dghost'):'')+'</div></div>'+branch(0);
 }
 return {start,choose,clear,change,undo,solve,snapshot:()=>[id,origin,ans,history],resume:a=>{[id,origin,ans,history]=a;paint()}}
})();

const kin=(()=>{
 const {names,ids,canon,members,photo,heading,proof,guide,run,chooser}=atlas;
 const types={B:['Allies & bonds','#efc17b','Bond'],P:['Protection','#69d9b8','Protection'],R:['Death reactions','#ff9b94','Reaction'],I:['Information','#82d6ef','Information'],X:['Conflict','#f48764','Conflict'],S:['Replacements','#c5a5fa','Replacement'],D:['Actor checks','#e6c690','State check'],L:['Shared locations','#80b6c4','Shared room']};
 let focus=13,filter='all',target=0,index=0,back=[],book=null;
 const per=8,personName=i=>names[i]||people[i],col=k=>types[k][1],neighbors=(id,k)=>book[id].filter(r=>k==='all'?!'DL'.includes(r.k):k===r.k);
 function collect(){
  let b=Object.fromEntries(ids.map(i=>[i,[]])),rooms=Object.fromEntries(ids.map(i=>[i,new Set()])),byCheck=new Map();
  function add(row){b[row.a].push({...row,who:row.b});b[row.b].push({...row,who:row.a})}
  D.ties.forEach(([a,b,k,ref,label,desc,cues])=>add({a,b,k,ref,label,desc,cues}));
  ev.forEach(([i,ad,e,tests,msg,n,setup],j)=>{
   if(setup||D.other.includes(i)||i===0||!['D','P'].includes(e[0]))return;
   let a=canon(e[0]==='D'?(e[2]==='V194'?1:e[2]):e[1]);if(!names[a])return;
   rooms[a].add(i);
   for(let raw of tests.split('  ')){
    let m=raw.match(/^V([0-9a-f]+)(=2|=1|≠2|<2|≥2)$/);if(!m)continue;
    let pid=(parseInt(m[1],16)-400)/4,t=canon(pid);
    if(pid<5||!names[t]||t===a)continue;
    let key=a+'.'+t;if(!byCheck.has(key))byCheck.set(key,{a,b:t,k:'D',calls:[]});byCheck.get(key).calls.push(j)
   }
  });
  for(let row of byCheck.values()){row.calls=uniq(row.calls);add(row)}
  for(let i of ids)for(let j of ids)if(j>i){
   let common=[...rooms[i]].filter(x=>rooms[j].has(x));if(common.length)add({a:i,b:j,k:'L',common})
  }
  return b
 }
 function choices(){
  let links=new Map();
  for(let r of neighbors(focus,filter)){if(!links.has(r.who))links.set(r.who,[]);links.get(r.who).push(r)}
  return [...links].sort(([i,a],[j,b])=>filter==='L'?b[0].common.length-a[0].common.length:filter==='D'?b[0].calls.length-a[0].calls.length:0)
 }
 function push(){back.push([focus,filter,target,index]);if(back.length>60)back.shift()}
 function start(n){
  book??=collect();
  if(n&&names[canon(n)]){focus=canon(n);filter='all';target=index=0;back=[]}
  if(!neighbors(focus,filter).length)filter=neighbors(focus,'all').length?'all':neighbors(focus,'D').length?'D':'L';
  render()
 }
 function center(id){
  if(+id===focus)return;
  push();let old=focus;focus=+id;target=old;index=0;
  if(!neighbors(focus,filter).length)filter=neighbors(focus,'all').length?'all':neighbors(focus,'D').length?'D':'L';
  let at=choices().findIndex(([n])=>n===target);if(at>=0)index=Math.floor(at/per);else target=0;
  render()
 }
 function change(k){if(k===filter)return;push();filter=k;target=index=0;render()}
 function goBack(){if(back.length){[focus,filter,target,index]=back.pop();render()}}
 function turn(to){index=to;target=0;render()}
 function show(i){
  target=+i;
  let c=choices(),at=c.findIndex(([n])=>n===target);
  if(at<0)return;
  if(Math.floor(at/per)!==index){index=Math.floor(at/per);render();return}
  document.querySelectorAll('#dkgraph [data-kin]').forEach(x=>x.classList.toggle('dkinon',x.dataset.kin==target));
  document.querySelectorAll('#dklist [data-nav]').forEach(x=>x.classList.toggle('dlinkon',x.dataset.nav==target));
  $('dkdetail').innerHTML=detail(c[at]);$('dkside').scrollTop=0;
  if(innerWidth<900)$('dkdetail').scrollIntoView({block:'nearest'})
 }
 function tag(k){return '<span class="dkkey" style="--dc:'+col(k)+'">'+types[k][0]+'</span>'}
 function info(r){
  let a=names[r.a],b=names[r.b];
  if(r.k==='D'){
   let js=r.calls.slice().sort((x,y)=>Number(/V[0-9a-f]+=2( |$)/.test(ev[y][3]))-Number(/V[0-9a-f]+=2( |$)/.test(ev[x][3])));
   return '<div class="drel">'+tag('D')+'<h4>'+esc(a)+' checks '+esc(b)+'</h4><p>'+js.length+' dialogue or placement calls for '+esc(a)+' include a state test for '+esc(b)+'. This can reflect the scene setup. It does not establish a personal bond.</p><div class="dexlinks">'+js.slice(0,6).map(j=>pop('event',j,lbl(ev[j][0])+' · '+(ev[j][2][0]==='D'?ev[j][2][1]:'pose')+' ↗','devlink')).join('')+'</div><details><summary>All '+js.length+' local checks</summary><div class="dexlinks">'+js.map(j=>pop('event',j,lbl(ev[j][0])+' '+ev[j][1],'devlink')).join('')+'</div></details></div>'
  }
  if(r.k==='L')return '<div class="drel">'+tag('L')+'<p>Both have a dialogue or placement call in the same room script. They may appear on different visits, or one may be a body or an offscreen voice.</p><div class="dexlinks">'+r.common.map(i=>pop('room',i,room(i),'devlink')).join('')+'</div></div>';
  return '<div class="drel">'+tag(r.k)+'<div class="dfrom">'+esc(a)+' &nbsp;→&nbsp; '+esc(b)+'</div><h4>'+esc(r.label)+'</h4><p>'+esc(r.desc)+'</p>'+(r.cues.length?'<details class="relAudio"><summary>Dialogue &amp; references · '+r.cues.length+'</summary>'+r.cues.map(k=>dialogs[k]?voice.row(k):proof([k])).join('')+'</details>':'')+'<div class="dexlinks">'+btn('View scene · '+shortName(r.ref)+' →',jump(r.ref),'devlink')+'</div></div>'
 }
 function detail(pair){
  if(!pair)return '<div class="drel"><h3>No links in this layer</h3><p>Choose another layer or character to explore the evidence.</p></div>';
  let [n,rows]=pair;
  return '<div class="dportrait">'+photo(n,49)+'<div>'+heading('Linked with '+names[focus])+'<h3>'+esc(names[n])+'</h3></div></div><div class="dexlinks">'+btn('Center on '+names[n]+' →','kin.center('+n+')','dnext')+pop('person',n,'Actor & loot','devlink')+(D.epochs.some(e=>e[5].some(row=>row[2].some(id=>atlas.canon(id)===n)))?btn('Timeline ↗',"go('timeline','p"+n+"')",'devlink'):'')+'</div>'+rows.map(info).join('')
 }
 function orbit(pairs){
  let lines='',dots='',edges='',stars='',n=pairs.length,cx=388,cy=302;
  for(let j=0;j<90;j++){let t=j*Math.PI/45;stars+='<path d="M'+[cx+299*Math.sin(t),cy+254*Math.cos(t)].join(' ')+'L'+[cx+(j%5?302:309)*Math.sin(t),cy+(j%5?257:263)*Math.cos(t)].join(' ')+'" stroke="var(--fog)" opacity=".32"/>'}
  function face(i,x,y,s,c,central=false){
   let src=D.faces[i===13?12:i];
   return '<g transform="translate('+x+' '+y+')"><circle r="'+(s+9)+'" stroke="'+c+'" opacity=".22" fill="var(--ground)"/><circle r="'+(s+5)+'" stroke="'+c+'" opacity=".65" stroke-dasharray="'+(central?'1 5':'2 4')+'" fill="var(--pane)"/><circle r="'+(s+1)+'" fill="var(--control)" stroke="'+c+'" stroke-width="1.8"/>'+
   (src?'<g transform="scale('+s/30+')" clip-path="url(#dcut)"><image href="'+src+'" x="-65" y="-38" width="130" height="100"/></g>':'<text y="6" text-anchor="middle" fill="#f3d9a5" font-size="18">'+num(i)+'</text>')+
   '<rect y="'+(s+6)+'" x="'+(-Math.max(51,names[i].length*4.15+8))+'" rx="6" height="26" width="'+(Math.max(51,names[i].length*4.15+8)*2)+'" fill="var(--ground)" stroke="var(--stroke)"/><text y="'+(s+24)+'" font-size="15" font-weight="600" fill="#fbf4e3" text-anchor="middle">'+esc(names[i])+'</text></g>'
  }
  let pos=pairs.map(([i,all],j)=>{
   let t=(n===1?0:n===2?j*Math.PI:j*2*Math.PI/n-Math.PI/2);
   return [Math.round(cx+Math.cos(t)*282),Math.round(cy+Math.sin(t)*230)]
  });
  if(!['L','D'].includes(filter)){
   pairs.forEach(([i],j)=>pairs.slice(j+1).forEach(([v],l)=>{
    if(!neighbors(i,'all').some(r=>r.who===v))return;
    lines+='<path d="M'+pos[j].join(' ')+' Q388 302 '+pos[l+j+1].join(' ')+'" stroke="var(--fog)" opacity=".17" stroke-dasharray="3 5" fill="none"/>'
   }))
  }
  pairs.forEach(([i,all],j)=>{
   let [x,y]=pos[j],row=all[0],k=row.k,c=col(k),dx=x-cx,dy=y-cy,len=Math.hypot(dx,dy),u=dx/len,v=dy/len,
   line='M'+(cx+u*70)+' '+(cy+v*70)+'L'+(x-u*47)+' '+(y-v*47),lab=all.length===1?types[k][2]:all.length+' links',
   tx=cx+dx*.575,ty=cy+dy*.575,w=Math.max(68,lab.length*7+15);
   let arrows=k==='L'?'':(all.some(r=>r.a===focus)?' marker-end="url(#darrow)"':'')+(all.some(r=>r.b===focus)?' marker-start="url(#darrow)"':'');
   let opt='data-kin="'+i+'" class="dkin'+(i===target?' dkinon':'')+'" style="--dk:'+c+'" onclick="kin.show('+i+')"';
   edges+='<g '+opt+'><path d="'+line+'" stroke="'+c+'" '+arrows+' class="dcord"/><path d="'+line+'" stroke="transparent" stroke-width="19"/><g transform="translate('+tx+' '+ty+')"><rect x="'+(-w/2)+'" y="-11" width="'+w+'" height="22" rx="8" fill="var(--pane)" stroke="'+c+'" stroke-opacity=".44"/><text y="4" text-anchor="middle" fill="'+c+'" font-size="12.5">'+lab+'</text></g></g>';
   dots+='<g '+opt+' role="button" aria-label="Inspect '+esc(names[i])+'" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();kin.show('+i+')}" tabindex="0"><circle class="dkring" cx="'+x+'" cy="'+y+'" r="45" fill="none" stroke="'+c+'" stroke-width="2"/>'+face(i,x,y,32,c)+'</g>'
  });
  return '<svg viewBox="0 0 776 618" id="dkgraph" aria-label="Character connections around '+esc(names[focus])+'">'+
  '<defs><marker id="darrow" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto-start-reverse"><path d="M0 0 L6 3.5 L0 7Z" fill="#fff1cd"/></marker><clipPath id="dcut"><circle r="30"/></clipPath></defs>'+
  '<g fill="none" stroke="var(--accent)" opacity=".18"><ellipse cx="388" cy="302" rx="300" ry="255"/><ellipse cx="388" cy="302" rx="275" ry="228"/><circle cx="388" cy="302" r="95" stroke-dasharray="1 6"/></g>'+stars+lines+edges+dots+
  '<g role="button" style="cursor:pointer" tabindex="0" aria-label="Open central character" onclick="openNote(\'person\','+focus+')" onkeydown="if(event.key===\'Enter\')openNote(\'person\','+focus+')">'+face(focus,cx,cy,53,'#f3d191',true)+'</g></svg>'
 }
 function drawRoster(q=''){
  $('dkroster').innerHTML=ids.filter(i=>find([names[i],...members(i).map(x=>x+' '+people[x])].join(' '),q)).sort((i,j)=>names[i].localeCompare(names[j])).map(i=>'<button class="dkactor" onclick="kin.center('+i+')">'+photo(i,34)+'<span>'+esc(names[i])+'</span></button>').join('')||'<p>No matching names.</p>'
 }
 function render(){
  let pairs=choices(),np=Math.ceil(pairs.length/per),visible=pairs.slice(index*per,(index+1)*per);
  if(!visible.some(([n])=>n===target))target=visible[0]?.[0]||0;
  let labels=[['all','Story links'],...Object.keys(types).map(k=>[k,types[k][0]])],mixed=neighbors(focus,'all').length,options=ids.map(i=>[i,names[i]]).sort((a,b)=>a[1].localeCompare(b[1]));
  main.innerHTML='<section id="dkin" class="dwrap"><div class="dtop"><div><h2>Character relationships</h2><span class="dmut">'+D.ties.length+' story links · '+ids.length+' character groups · '+arr(people).length+' actor records</span></div><div class="dselectors">'+(back.length?btn('‹ Back','kin.goBack()','dghost'):'')+chooser('dwho','Central character',options,focus,'kin.center(+this.value)')+btn('Browse cast','kin.toggle()','dghost')+'</div></div>'+
   '<div id="dkdrawer" hidden><input type="search" aria-label="Find a character" placeholder="Search names or actor numbers…" oninput="kin.drawRoster(this.value)"><div id="dkroster"></div></div>'+
   '<div class="dfast dkfilters">'+labels.map(([k,t])=>{let count=neighbors(focus,k).length;return '<button class="dpill '+(filter===k?'don':'')+'" '+(!count?'disabled':'')+' onclick="kin.change(\''+k+'\')">'+(types[k]?'<i style="background:'+col(k)+'"></i>':'')+esc(t)+' '+count+'</button>'}).join('')+'</div>'+
   '<div class="dksplit"><div class="dkcanvas"><div class="dkmeta"><span>'+esc(names[focus])+' · '+pairs.length+' linked '+(pairs.length===1?'character':'characters')+'</span>'+(np>1?'<div>'+btn('‹','kin.turn('+((index-1+np)%np)+')','dghost')+' '+(index+1)+' / '+np+' '+btn('›','kin.turn('+((index+1)%np)+')','dghost')+'</div>':'')+'</div>'+
   orbit(visible)+'<div class="dklegend">'+(!mixed?'No authored story links for this record. ':'')+(filter==='L'?'Room overlap alone does not establish a meeting.':filter==='D'?'Arrow from the actor whose action checks the other actor’s state.':'Select a portrait to inspect a link. Arrows run from the subject toward the person named or affected.')+'</div></div>'+
   '<aside id="dkside"><div id="dkdetail">'+detail(visible.find(([n])=>n===target))+'</div><div class="dgroup">'+heading('On this page')+'<div id="dklist">'+visible.map(([i,rs])=>'<button data-nav="'+i+'" onclick="kin.show('+i+')" class="dlinkrow '+(i===target?'dlinkon':'')+'">'+photo(i,28)+'<span>'+esc(names[i])+'</span><small>'+esc(types[rs[0].k][2])+'</small></button>').join('')+'</div></div></aside></div>'+
   '<div class="dfoot"><div class="dexlinks">'+heading(names[focus]+' · records')+members(focus).map(i=>pop('person',i,num(i)+' '+people[i],'devlink')).join('')+(focus>4?btn('After a death →',"go('after',"+focus+")",'devlink'):'')+'</div></div>'+
   '<details class="dabout"><summary>Reading the network</summary><p>Story links describe a specific scene, a statement by a character or an alternative occupant. Select a cue to read its source and conditions. A report can be hearsay, a bluff or a character’s interpretation. Dotted lines indicate additional links between the surrounding people.</p><p>Actor checks and shared locations are separate indexes from regular scene scripts. Neither proves a social relationship. A script can move an actor offstage, test a body or use a voice without a visible character. Multiple costumes and forms share a central portrait where their identity is known. Missing portraits use the actor number. The small faces come from the game’s local portrait directory.</p></details></section>';
  if(innerWidth<=940&&$('dkin').getBoundingClientRect().top<40)window.scrollTo(0,0)
 }
 function toggle(){let el=$('dkdrawer');el.hidden=!el.hidden;if(!el.hidden){drawRoster();el.querySelector('input').value='';el.querySelector('input').focus()}}
 return {start,center,change,show,turn,goBack,toggle,drawRoster,snapshot:()=>[focus,filter,target,index,back],resume:a=>{[focus,filter,target,index,back]=a;render()}}
})();

const journey=(()=>{
 const sections=D.journey,labels={M:'Main route',C:'Choice',A:'Alternative',O:'Optional',F:'Scripted game over',N:'General risk',U:'Failure check · trigger uncertain',E:'Ending'},colors={M:'var(--accent)',C:'#865326',A:'#395e8e',O:'#675690',F:'#99372d',U:'#814b34',N:'#67574a',E:'#eacc91'};
 let at=1,kind='all';
 function start(n=0){at=n||1;kind='all';paint()}
 function select(i){at=i;kind='all';paint()}
 function filter(s){kind=s;if(s==='E'||s==='FNU')at=0;paint()}
 function row([k,title,note,ids,keys]){
  let x=ids.find(i=>D.sim[i])||ids.find(i=>atlas.mapping[i]);
  return '<article class="jrow jt'+k+'" style="--j:'+colors[k]+'"><div class="jupper">'+labels[k]+'</div><h3>'+esc(title)+'</h3><p>'+esc(note)+'</p><div class="jrefs">'+ids.map(i=>pop('card',i-1,num(i)+' · '+D.nodes[i][0],'chip mini')).join('')+(x?btn('Simulate · '+D.sim[atlas.mapping[x]].name+' ↗',"go('fx',"+x+")",'chip mini mapjump'):'')+'</div><details><summary>Evidence · '+keys.length+'</summary><div class="jrefs">'+atlas.proof(keys)+'</div></details></article>'
 }
 function paint(){
  main.innerHTML='<section id="jchap"><div class="row"><h2>Chapter guide</h2>'+btn('Print selection','window.print()','chip noprint')+'</div><p class="intro">Follow a suggested route through six chapters. Each chapter groups scenes by when they matter. Several errands can be done in a different order. The ending and deaths contain full spoilers.</p>'+
   '<div class="timeline">'+arr(sections).map(i=>'<button class="step '+(+i===at?'jselected':'')+'" onclick="journey.select('+i+')"><span class="cap">'+num(i)+' ↗</span>'+esc(chapter[i])+'</button>').join('')+'</div>'+
   '<div class="chips jfilters">'+btn('All chapters','journey.select(0)','chip '+(!at&&kind==='all'?'active':''))+
   Object.entries({all:'All sections',M:'Main route',C:'Choices',A:'Alternatives',O:'Optional',FNU:'Game overs & risks',E:'Ending'}).map(([v,t])=>btn(t,"journey.filter('"+v+"')",'chip '+(kind===v?'active':''))).join('')+'</div>'+
   (kind==='FNU'?'<p class="tip">The red entries identify specific fatal sequences. Brown entries have less certain triggers or describe a general risk. Capture can lead to escape. A different victim at the Well still leads to the same finale.</p>':'')+
   arr(sections).filter(k=>!at||+k===at).map(i=>{
    let [t,subt,entries]=sections[i],all=kind==='all',shown=entries.filter(([k])=>all||kind.includes(k)),a=shown.filter(([k])=>!'OFNU'.includes(k)),b=shown.filter(([k])=>'OFNU'.includes(k));
    if(!shown.length)return '';
    return '<div class="jsection"><div class="cap">Chapter '+num(i)+' &nbsp; / &nbsp; '+chapter[i]+'</div><h2>'+esc(t)+'</h2><p class="intro">'+esc(subt)+'</p><div class="'+(a.length&&b.length?'jgrid':'jone')+'">'+
     (a.length?'<div class="jpath">'+a.map(row).join('')+'</div>':'')+(b.length?'<div class="jextra">'+b.map(row).join('')+'</div>':'')+'</div></div>'
   }).join('')+
   ((kind==='all'||kind==='FNU')?'<div class="box jnote"><b>Shared failure conditions</b><p>Defeat in combat or full transformation can also end the game. The failure films vary with the stage of the story. The two versions of the Well sacrifice change later conversations and converge on one successful ending.</p><div class="jrefs">'+[95,94].map(i=>pop('card',i-1,D.nodes[i][0],'chip mini')).join('')+atlas.proof(['SC21','SC22','SC23','SC25'])+'</div></div>':'')+
   '<div class="row jnav">'+(at>1?btn('← '+chapter[at-1],'journey.select('+(at-1)+')','chip'):'<span></span>')+(at&&at<6?btn(chapter[at+1]+' →','journey.select('+(at+1)+')','action'):btn('Back to chapter 1','journey.select(1)','action'))+'</div></section>';
  window.scrollTo(0,0)
 }
 return {start,select,filter,snapshot:()=>[at,kind],resume:a=>{[at,kind]=a;paint()}}
})();
