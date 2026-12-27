// Manual input is separate from the rule evaluation. Only a recorded fact
// changes a run. Looking at a scene, listening or simulating never counts.
const playthrough=(()=>{
 const {records,effects,implies,canonical,lifeTests}=playRules;
 const record=id=>records.get(id)||encounters.event(id);
 const key='sparta.playthrough.v1';
 const labels={locked:'Locked',changed:'Changed',open:'Possible',need:'Needs a check'};
 const rank={locked:4,need:3,open:2,changed:1};
 const journal=number=>({number,ids:[],undo:[],redo:[]});
 const empty=()=>({active:false,run:0,runs:[journal(1)],nextNumber:2});
 // The selected index can move when another run is deleted. Its visible
 // number stays fixed, including for runs created before version 1.2.2.
 function numberRuns(data){
  let next=1;
  for(const r of data.runs){
   if(!Number.isSafeInteger(r.number)||r.number<next)r.number=next;
   next=r.number+1
  }
  if(!Number.isSafeInteger(data.nextNumber)||data.nextNumber<next)data.nextNumber=next
 }
 function withoutActiveRun(data){
  const runs=data.runs.filter((_,i)=>i!==data.run);
  let nextNumber=data.nextNumber;
  if(!runs.length)runs.push(journal(nextNumber++));
  return {...data,runs,nextNumber,run:Math.min(data.run,runs.length-1)}
 }
 let db=empty(),state,dialog,tab='log',feedback='',first=false;
 const run=()=>db.runs[db.run];
 const byScene=new Map();
 for(const r of records.values()){
  if(!byScene.has(r.scene))byScene.set(r.scene,[]);
  byScene.get(r.scene).push(r)
 }
 function evaluate(ids){
  const done=new Set(ids),facts=new Map(),status=new Map();
  for(const id of ids){
   facts.set(id,id);
   for(const derived of implies[id]||[])facts.set(derived,id)
  }
  for(const rule of effects){
   const ok=rule.condition.every(id=>facts.has(id));
   if(rule.type==='need'?ok:!ok)continue;
   const source=rule.condition.map(k=>facts.get(k)).filter(Boolean);
   const item={...rule,source};
   const prev=status.get(rule.id);
   if(!prev||rank[item.type]>rank[prev.type]||rank[item.type]===rank[prev.type]&&source.length>=prev.source.length)status.set(rule.id,item)
  }
  const history=ids.map(encounters.event).filter(Boolean);
  // Only derive an action if the observation establishes it. A generic check
  // from an earlier version does not imply a number of swings or warnings.
  for(const e of history){
   const attack=['hit','miss','try'].includes(e.code);
   const id=({bedroom:'2.4',danrys:'30.2'})[e.key];
   if(id&&!facts.has(id)&&(attack||['saim','sthreat','sfirst','ssecond','sthird','sarmed','sbare'].includes(e.code)))facts.set(id,e.id)
  }
  for(const [id,change] of encounters.changes(history)){
   if(!status.has(id)||status.get(id).type==='changed')status.set(id,change)
  }
  return {facts,done,status,history}
 }
 function restoreIds(ids){
  return encounters.uniqueResponses(uniq(ids.filter(id=>record(id))))
 }
 function init(){
  try{
   const stored=JSON.parse(localStorage.getItem(key));
   if(stored?.runs?.[stored.run]&&stored.runs.every(r=>Array.isArray(r.ids)&&Array.isArray(r.undo)&&Array.isArray(r.redo))){
    db=stored;db.run=Number(db.run);numberRuns(db);
    for(const r of db.runs)r.ids=restoreIds(r.ids)
   }
  }catch{feedback='Could not read the previous log.'}
  state=evaluate(run().ids);
  dialog=document.createElement('dialog');
  dialog.className='desk';dialog.id='runJournal';dialog.setAttribute('aria-labelledby','runTitle');
  document.body.append(dialog);
  dialog.addEventListener('close',()=>{first=false});
  document.addEventListener('click',e=>{
   const button=e.target.closest('[data-enc-code]');
   if(!db.active||!button||button.disabled)return;
   const key=button.closest('[data-encounter]').dataset.encounter;
   const code=button.dataset.encCode,profile=D.combat[key];
   if(code==='reset'){
    const ids=encounters.withoutAttempts(run().ids,key);
    if(ids.length!==run().ids.length)commit(ids,'Attempts reset · '+profile.name,profile.group);
    return
   }
   if(code==='undo'){
    if(state.resetGroup===profile.group)step();
    return
   }
   toggle(encounters.toggleId(run().ids,key,code))
  });
  document.addEventListener('change',e=>{
   const id=e.target.dataset.logId;
   if(id)toggle(id)
  })
 }
 function persist(resetGroup){
  state=evaluate(run().ids);
  state.resetGroup=resetGroup;
  try{localStorage.setItem(key,JSON.stringify(db))}
  catch{feedback='Storage is full. Changes apply only in this window.'}
  refresh()
 }
 function toggle(id){
  if(!db.active||!record(id))return;
  const r=run(),done=state.done.has(id);
  if(!done&&(state.status.get(id)?.type==='locked'||state.facts.has(id)))return;
  commit(done?r.ids.filter(k=>k!==id):[...r.ids,id],(done?'Removed · ':'Recorded · ')+record(id).label)
 }
 function commit(ids,message,resetGroup){
  const r=run();
  r.undo.push(r.ids);r.undo=r.undo.slice(-100);r.redo=[];
  r.ids=ids;
  const next=evaluate(ids);
  const affected=new Set([...state.status.keys(),...next.status.keys()]);
  const count=[...affected].filter(k=>!next.done.has(k)&&!next.facts.has(k)&&state.status.get(k)?.reason!==next.status.get(k)?.reason).length;
  feedback=message+(count?'  ·  '+count+' '+(count===1?'change':'changes'):'');
  persist(resetGroup)
 }
 function step(redo=false){
  const r=run(),from=redo?r.redo:r.undo,to=redo?r.undo:r.redo;
  if(!from.length)return;
  to.push(r.ids);r.ids=restoreIds(from.pop());
  feedback=redo?'Last change restored.':'Last change undone.';
  persist()
 }
 function choose(index){
  if(!db.runs[index])return;
  db.run=+index;feedback='';persist()
 }
 function create(copy){
  const r=journal(db.nextNumber++);
  if(copy)r.ids=[...run().ids];
  db.runs.push(r);db.run=db.runs.length-1;
  feedback=copy?'Copied your checks. The original run is unchanged.':'Started an empty run. Your last run is saved.';
  tab='log';persist()
 }
 function deleteRun(){
  if(!db.active||!dialog.open||$('deleteRunPrompt'))return;
  const target=run(),next=withoutActiveRun(db);
  const prompt=document.createElement('dialog');
  prompt.id='deleteRunPrompt';
  prompt.setAttribute('aria-labelledby','deleteRunTitle');
  prompt.setAttribute('aria-describedby','deleteRunDetails');
  const after=db.runs.length===1?'A new empty run will take its place.':'Your other runs will stay unchanged.';
  prompt.innerHTML=`<h2 id="deleteRunTitle">Delete Run ${target.number}?</h2>
   <div id="deleteRunDetails"><p>This permanently removes this run’s log and undo history. ${after}</p>
   <p>Your Dark Earth save files are safe.</p></div>
   <p class="deleteError" role="alert"></p>
   <div class="deleteActions"><button type="button" autofocus id="cancelDelete">Cancel</button><button type="button" id="confirmDelete">Delete run</button></div>`;
  document.body.append(prompt);
  prompt.addEventListener('close',()=>prompt.remove(),{once:true});
  $('cancelDelete').onclick=()=>prompt.close();
  $('confirmDelete').onclick=()=>{
   if(!prompt.open||run()!==target)return;
   // Only replace the visible journal once the new list is saved.
   try{localStorage.setItem(key,JSON.stringify(next))}
   catch{
    prompt.querySelector('.deleteError').textContent='Couldn’t save the change. Your run is still here.';
    return
   }
   db=next;tab='log';state=evaluate(run().ids);
   feedback='Deleted Run '+target.number+' · Now tracking Run '+run().number;
   prompt.close();refresh();
   dialog.querySelector('.journalBody').scrollTop=0;
   dialog.querySelector('select').focus()
  };
  prompt.showModal()
 }
 function enable(on){
  db.active=on;feedback='';first=false;
  if(dialog.open)dialog.close();
  persist()
 }
 function effectList(){
  return [...state.status.values()].filter(s=>!state.done.has(s.id)&&!state.facts.has(s.id)&&s.type!=='need').sort((a,b)=>rank[b.type]-rank[a.type])
 }
 function lineText(k){
  if(!db.active)return '';
  const seen=(lifeTests.get(k)||[]).filter(t=>state.facts.has('dead:'+t.actor));
  if(!seen.length)return '';
  const blocked=seen.find(t=>t.required);
  return blocked?'Locked in this run · '+D.characters[blocked.actor]+' must be alive':'Death check met · '+D.characters[seen[0].actor]
 }
 function line(k){
  return lifeTests.has(k)?`<span class="runLine" data-run-line="${k}">${esc(lineText(k))}</span>`:''
 }
 const title=n=>paths.name(n);
 function jumpTo(n,id){
  if(dialog.open)dialog.close();
  const event=encounters.event(id);
  if(event){encounters.open(event.key);return}
  go('explorer',n);
  if(id){
   const el=main.querySelector('[data-log-id="'+id+'"]')?.closest('.answer,.runCheck');
   if(el){
    const row=el.closest('.answer')||el;
    row.classList.add('emphasis');row.scrollIntoView({block:'center'})
   }
  }
 }
 function jumpButton(n,s,id=''){
  return `<button type="button" class="runJump" onclick="playthrough.jumpTo(${n},'${id}')">${esc(s)} ↗</button>`
 }
 function control(id,compact=false){
  const r=record(id);if(!r)return '';
  const done=state.done.has(id),derived=!done&&state.facts.has(id);
  const e=state.status.get(id),blocked=e?.type==='locked',disabled=!done&&(blocked||derived);
  const text=compact?(done?'Recorded':derived?'Confirmed':blocked?'Locked':r.kind==='story'?'Seen':'Mark done'):r.label;
  const auto=derived&&encounters.event(state.facts.get(id));
  const reason=auto&&compact?'From the combat log':derived?'From “'+record(state.facts.get(id)).label+'”.':e?.reason;
  const mode=done||derived?'done':e?.type||'idle';
  const after=done&&blocked?'Closed now':!compact&&blocked?'Locked':!done&&!derived&&!blocked&&e?labels[e.type]:'';
  return `<div class="runCheck" data-mode="${mode}">
   <label><input type="checkbox" data-log-id="${id}" aria-label="${esc(r.label)}" ${done||derived?'checked':''} ${disabled?'disabled':''}><span>${esc(text)}</span></label>
   ${after?'<span class="runState">'+after+'</span>':''}
   ${reason&&(!done||blocked)?'<div class="runWhy">'+esc(reason)+'</div>':''}
  </div>`
 }
 const actId=(n,j)=>n+'.'+(j+1);
 function row(n,j){return `<div class="logSlot" data-action-log="${actId(n,j)}"></div>`}
 const sceneFacts=n=>{
  const list=(byScene.get(n)||[]).filter(r=>r.kind==='fact').map(r=>r.id);
  const deaths=({16:[87],24:[55],30:[9],39:[6],47:[23],55:[13],56:[65],59:[15,26],68:[10,8],70:[86]})[n]||[];
  return [...list,...deaths.map(a=>'dead:'+a)]
 };
 const statusBanner=()=>`<button type="button" class="runLaunch" onclick="playthrough.show()">${db.active?'✓ My playthrough · '+run().ids.length:'Track my choices'}</button>`;
 function toolbar(){
  if(!db.active)return statusBanner();
  const affected=effectList();
  const active=run().ids.at(-1),summary=feedback||(active?'Last · '+record(active).label:'Check actions as you play.');
  return `${statusBanner()}
    <button class="runInfo" type="button" onclick="playthrough.show('changes')">${affected.length?affected.length+' affected '+(affected.length===1?'choice':'choices')+' →':'View changes →'}</button>
    <button type="button" class="runUndo" onclick="playthrough.step()" ${run().undo.length?'':'disabled'}>↶ Undo</button>
    <small role="status">${esc(summary)}</small>`
 }
 function facts(n){
  const ids=sceneFacts(n);
  if(!db.active||!ids.length)return '';
  return `<div class="runFacts"><div><b>What actually happened?</b><small>Check only outcomes you saw.</small></div><div>${ids.map(id=>control(id)).join('')}</div></div>`
 }
 function scope(kind,id){
  return `${encounters.links(kind,id)}<div class="scopeLog" data-scope-kind="${kind}" data-scope-id="${+id}"></div>`
 }
 function contextual(kind,raw,isOpen){
  if(!db.active)return statusBanner();
  const person=kind==='person',id=person?canonical(raw):+raw;
  const head=person?(id===1?[]:['met:'+id,'dead:'+id]):['visit:'+id];
  const rows=[...records.values()].filter(r=>r.scene&&(person?r.actors:r.places).includes(id));
  const groups=uniq(rows.map(r=>r.scene)).sort((a,b)=>D.play.order.flat().indexOf(a)-D.play.order.flat().indexOf(b));
  const count=rows.filter(r=>state.done.has(r.id)).length;
  const list=groups.map(n=>`<section>${jumpButton(n,title(n))}${rows.filter(r=>r.scene===n).map(r=>control(r.id)).join('')}</section>`).join('');
  return `<div class="scopeTop">${statusBanner()}${head.map(k=>control(k)).join('')}</div>
   ${list?`<details class="runRelated" ${isOpen?'open':''}><summary>Related choices · ${count} recorded</summary>
   <div class="runScroll">${list}</div></details>`:''}`
 }
 function paint(root=document){
  encounters.paint(root,db.active,state);
  root.querySelectorAll('[data-run-line]').forEach(x=>x.textContent=lineText(x.dataset.runLine));
  root.querySelectorAll('[data-progress-bar]').forEach(x=>x.innerHTML=toolbar());
  root.querySelectorAll('[data-progress-facts]').forEach(x=>x.innerHTML=facts(+x.dataset.progressFacts));
  root.querySelectorAll('[data-action-log]').forEach(x=>{
   const id=x.dataset.actionLog;
   x.innerHTML=db.active?control(id,true):'';
   x.closest('.answer')?.classList.toggle('runClosed',db.active&&!state.done.has(id)&&state.status.get(id)?.type==='locked')
  });
  root.querySelectorAll('[data-scope-kind]').forEach(x=>{
   const top=x.querySelector('.runScroll')?.scrollTop||0;
   x.innerHTML=contextual(x.dataset.scopeKind,x.dataset.scopeId,!!x.querySelector('details[open]'));
   const list=x.querySelector('.runScroll');if(list)list.scrollTop=top
  });
  root.querySelectorAll('.indexScene[data-scene]').forEach(x=>{
   const rows=byScene.get(+x.dataset.scene)||[];
   const done=rows.filter(r=>state.done.has(r.id)).length;
   const locked=rows.filter(r=>!state.done.has(r.id)&&state.status.get(r.id)?.type==='locked').length;
   const affected=rows.some(r=>!state.done.has(r.id)&&['changed','open'].includes(state.status.get(r.id)?.type));
   x.querySelector('.runDot')?.remove();
   if(db.active&&(done||locked||affected)){
    x.insertAdjacentHTML('beforeend',`<small class="runDot" title="${done} recorded · ${locked} locked">${done?'✓ '+done:''}${locked?(done?' · ':'')+locked+' locked':affected?' ↗':''}</small>`)
   }
  })
 }
 function refresh(){
  const focused=document.activeElement,origin=focused.closest('[data-scope-kind],[data-action-log],[data-progress-facts],#runJournal'),id=focused.dataset.logId;
  paint();if(dialog.open)draw();
  if(id&&origin)origin.querySelector('[data-log-id="'+id+'"]')?.focus({preventScroll:true})
 }
 function show(which='log'){
  tab=which;first=!db.active;draw();
  if(!dialog.open)dialog.showModal();
 }
 function draw(){
  const scroll=dialog.querySelector('.journalBody')?.scrollTop||0;
  const heading=`<header class="journalHead"><h2 id="runTitle">My playthrough</h2><button aria-label="Close playthrough" onclick="this.closest('dialog').close()">×</button></header>`;
  if(first){
   dialog.innerHTML=heading+`<div class="runIntro">
    <p>Mark what you did in Path explorer, Locations or Characters. All three views share one log. Expand Warnings &amp; combat to count individual swings and confirm reactions.</p>
    <p>Locked choices stay readable. Possible means you met a known requirement. An unmarked option may still have conditions the guide can’t verify.</p>
    <p>The log stays on this computer. Loading a game save won’t rewind it. Use Undo or copy your run before trying another route.</p>
    <button type="button" class="runLaunch" onclick="playthrough.enable(true)">${run().ids.length?'Resume tracking':'Start tracking'} →</button></div>`;return
  }
  const r=run(),changes=effectList();
  const history=[...r.ids].reverse().map(id=>{
   const a=record(id);
   return `<section>${a.scene?jumpButton(a.scene,title(a.scene),a.id):'<small>'+esc(a.kind==='visit'?'Location':'Character')+'</small>'}${control(id)}</section>`
  }).join('');
  const groups=new Map();
  for(const change of changes){
   const key=JSON.stringify([change.source,change.type,change.reason]);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(change)
  }
  const impact=[...groups.values()].map(group=>{
   const {type,reason,source}=group[0];
   const links=group.map(({id})=>{
    const d=records.get(id);
    return `<li>${jumpButton(d.scene,title(d.scene),id)}<span>${esc(d.label)}</span></li>`
   }).join('');
   const why=source.map(k=>esc(record(k).label)).join(' + ');
   return `<section data-mode="${type}"><span class="runState">${labels[type]} · ${group.length}</span><b>${why}</b><p>${esc(reason)}</p><ul class="runLinks">${links}</ul></section>`
  }).join('');
  dialog.innerHTML=heading+`<div class="runTools"><select aria-label="Active playthrough" onchange="playthrough.choose(this.value)">${db.runs.map((r,j)=>'<option value="'+j+'" '+(j===db.run?'selected':'')+'>Run '+r.number+' · '+r.ids.length+(r.ids.length===1?' check':' checks')+'</option>').join('')}</select><button onclick="playthrough.create(true)" title="Keep this run and continue in a copy">Copy run</button><button onclick="playthrough.create(false)">New run</button><button type="button" class="runDelete" onclick="playthrough.deleteRun()" aria-haspopup="dialog">Delete run</button></div>
    <div class="runTabs"><button aria-pressed="${tab==='log'}" onclick="playthrough.show('log')">Recorded · ${r.ids.length}</button><button aria-pressed="${tab==='changes'}" onclick="playthrough.show('changes')">What changed · ${changes.length}</button></div>
    <p class="runNote">${tab==='log'?'Newest first. Uncheck a mistake or undo checks after reloading a save.':'Locks apply to specific actions. Possible means a known requirement is met. Other conditions can still apply.'}</p>
    <div class="journalBody">${(tab==='changes'?impact:history)||'<p class="runNote">'+(tab==='log'?'Check an action or an outcome in the guide to start your log.':'No later changes identified from the recorded facts.')+'</p>'}</div>
    <div class="runBottom"><button onclick="playthrough.step()" ${r.undo.length?'':'disabled'}>↶ Undo</button><button onclick="playthrough.step(true)" ${r.redo.length?'':'disabled'}>Redo ↷</button><button onclick="playthrough.enable(false)">Hide tracking</button></div>`;
  dialog.querySelector('.journalBody').scrollTop=scroll
 }
 function check(){
  const nodes=[...records.values()].filter(r=>r.kind==='action'||r.kind==='story');
  encounters.check(evaluate);
  const old={run:1,runs:[{ids:['2.1']},{ids:['2.2']},{ids:['4.1']}]};
  numberRuns(old);
  const cut=withoutActiveRun(old);
  if(old.runs.length!==3||cut.runs.length!==2||cut.runs[cut.run].number!==3||cut.runs[0]!==old.runs[0])throw Error('delete active run');
  const one=withoutActiveRun(cut),fresh=withoutActiveRun(one);
  if(one.run!==0||fresh.runs.length!==1||fresh.runs[0].number!==4||fresh.runs[0].ids.length||fresh.runs[0].undo.length||fresh.runs[0].redo.length)throw Error('replace final run');
  if(nodes.length!==250||!lifeTests.size)throw Error('playthrough coverage');
  const facts=new Set([...records.keys(),...Object.values(implies).flat()]);
  for(const [id] of Object.entries(implies))if(!records.has(id))throw Error('unknown action '+id);
  for(const e of effects){
   if(!records.has(e.id)||!e.condition.every(k=>facts.has(k)))throw Error('invalid rule '+e.id)
  }
  for(const [ids,id,expected] of [
   [['2.1'],'2.2','locked'],[['4.2'],'4.1','changed'],[['30.2'],'31.1',undefined],
   [['dead:9'],'31.1','locked'],[['53.3'],'37.2','locked'],[['dead:9'],'31.3','changed'],
   [['14.3'],'14.2','locked'],[['14.3'],'36.1','changed'],[['14.3'],'37.2','need'],
   [['turnedAway'],'37.2','open'],[['turnedAway','dead:9'],'37.2','locked'],
   [['39.3'],'71.1','locked'],[['39.3'],'40.2','locked'],[['39.3'],'45.1','changed'],
   [['48.1'],'51.2',undefined],[['zed'],'51.2','locked'],[['father'],'48.2','locked'],
   [['hospital'],'48.1','open'],[['43.2'],'48.2','locked'],[['56.3'],'56.2','locked'],
   [['dead:9','rock','power','pattern'],'77.3','open'],[[],'31.1',undefined]
  ])if(evaluate(ids).status.get(id)?.type!==expected)throw Error('rule for '+id);
 }
 return {init,row,line,scope,check,paint,show,step,enable,create,deleteRun,choose,jumpTo,locked:()=>!!dialog?.open}
})();
