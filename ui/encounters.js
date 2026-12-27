// An animation, a damaging hit and an NPC response are different observations.
// Only confirmed responses affect other choices. No weapon, exit or visit
// automatically clears a warning. Profiles can share a script counter.
const encounters=(()=>{
 const profiles=D.combat,entries=Object.entries(profiles);
 const scene=p=>Number(p.slot.split('.')[0]);
 const actions={hit:'Hit',miss:'Missed',try:'Unsure',draw:'Drew weapon',stow:'Put away',leave:'Left',return:'Returned'};
 const byCue=new Map(),byScene=new Map();
 for(const [key,p] of entries){
  if(!byScene.has(scene(p)))byScene.set(scene(p),new Set());
  for(const s of p.steps)for(const k of s.cues){
   byScene.get(scene(p)).add(k);
   if(!byCue.has(k))byCue.set(k,[]);
   byCue.get(k).push({key,p,s})
  }
 }
 function reason(k,n){
  const all=byCue.get(k)||[];
  const local=all.filter(x=>scene(x.p)===+n);
  const rows=local.length?local:all;
  if(!rows.length)return '';
  const variants=uniq(rows.map(x=>x.s.title));
  if(variants.length>1)return 'Possible triggers · '+variants.join(' / ');
  return rows[0].p.name+' · '+variants[0]+' · '+rows[0].s.body
 }
 const keys=n=>Array.from(byScene.get(n)||[]);
 function event(id){
  if(typeof id!=='string'||!id.startsWith('e:'))return;
  const match=/^e:([a-z]+):([a-z]+):([1-9]\d{0,8})$/.exec(id);
  if(!match)return;
  const [,key,code,seq]=match;
  if(!Object.hasOwn(profiles,key))return;
  const p=profiles[key],step=p.steps.find(s=>'s'+s.code===code);
  if(!step&&!Object.hasOwn(actions,code))return;
  const action=step?'Saw “'+step.title+'”':code==='try'?'Attempted attack · contact unclear':actions[code];
  return {id,key,code,seq:+seq,p,step,label:p.name+' · '+action,scene:scene(p),kind:'event'}
 }
 function nextId(ids,key,code){
  const next=ids.reduce((m,id)=>Math.max(m,event(id)?.seq||0),0)+1;
  return 'e:'+key+':'+code+':'+next
 }
 function changes(history){
  const map=new Map();
  function change(e,ids,reason){
   for(const id of ids.split(' '))map.set(id,{id,type:'changed',reason,source:[e.id]})
  }
  for(const e of history){
   if(!e.step)continue;
   switch(e.key+'.'+e.step.code){
    case 'lodar.second':
     change(e,'71.2','Lodar turned on you. In dark stance at the Wreck, listen for the stomach-wound account instead of the Konkalite story. You still need the counter.');break;
    case 'disguise.square':case 'companion.square':
     change(e,'30.1 30.2 31.1 31.2','Fighting Kalhi in the square also sets Danrys’s hostility. Check his response before asking him to work.');break;
    case 'danrys.third':case 'danrys.hostile':
     change(e,'30.1 31.1 31.2','Danrys fought you. On returning, he may warn you or immediately resume combat. Only a confirmed death closes his services.');break;
    case 'danrys.back':
     change(e,'30.1 31.1 31.2','Danrys accepted your return but remembers two attacks. A further attack can restart combat.');break;
    case 'cabaret.again':case 'cabaret.hit':
     change(e,'68.2 68.3','Delia can remember the Silver Reed confrontation. A further attack in the square can end the escort.');break;
    case 'delia.second':
     change(e,'68.2 69.1','You lost Delia as an escort in the square. Check whether she can still reach Bogdaran.');break;
    case 'sadak.barred':
     change(e,'39.1 40.1','Sadak ordered the door blocked. Confirm a refusal at the door separately.');break;
   }
  }
  return map
 }
 function open(key){
  const p=profiles[key];
  if(!p)return;
  if(view!=='explorer'||!main.querySelector('[data-encounter="'+key+'"]'))go('explorer',scene(p));
  else if(panel.open)closePanel();
  const el=main.querySelector('[data-encounter="'+key+'"]');
  if(el){
   el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary').focus({preventScroll:true})
  }
 }
 function links(kind,id){
  const list=entries.filter(([,p])=>kind==='person'?[p.actor,...(p.also||[])].some(a=>playRules.canonical(a)===playRules.canonical(id)):p.rooms.includes(+id));
  if(!list.length)return '';
  return `<nav class="encLinks" aria-label="Warnings and combat"><b>Warnings &amp; combat</b>${list.map(([key,p])=>`<button class="runJump" onclick="encounters.open('${key}')">${esc(p.name)} ↗</button>`).join('')}</nav>`
 }
 function cue(k){
  const [speaker,text]=sub(k);
  return `<div class="encCue"><div>${pop('line',k,esc(paths.speakerName(k)||speaker||k)+' ↗','link sm')} ${APP.path&&text?esc(text):''}</div>${voice.button(k)}</div>`
 }
 function panel(key,p){
  const shown=new Set();
  const lines=s=>s.cues.filter(k=>{
   if(shown.has(k))return false;
   shown.add(k);return true
  }).map(cue).join('');
  const steps=p.steps.map(s=>`<li data-response="${s.code}" class="${['end','fight','lost'].includes(s.stage)?'danger':''}">
   <div class="encHead"><b>${esc(s.title)}</b><button type="button" class="encSaw" data-enc-code="s${s.code}" hidden>Observed</button></div>
   <div>${esc(s.body)}</div>${lines(s)}</li>`).join('');
  return `<details class="encGuide" data-encounter="${key}">
   <summary>${icon('down')}<span>Warnings &amp; combat · ${esc(p.name)}</span><small data-enc-total></small></summary>
   <div class="encBody"><div class="encSide"><div class="encNote">${esc(p.note)}</div><div class="encTracker"></div></div>
   <ol>${steps}</ol></div></details>`
 }
 function panels(slot){return entries.filter(([,p])=>p.slot===slot).map(([k,p])=>panel(k,p)).join('')}
 function summary(key,events){
  const p=profiles[key],all=events.filter(e=>e.p.group===p.group);
  const count=code=>all.filter(e=>e.code===code).length;
  const hits=count('hit'),misses=count('miss'),unclear=count('try'),tries=hits+misses+unclear;
  const last=all.at(-1),observed=all.filter(e=>e.step);
  // A return to a living Danrys can set the escort counter to two.
  // Threats in the cabaret can spend Delia’s warning without a swing.
  const relevant=e=>e.p.group===p.group&&e.step?.stage&&e.step.stage!=='aim';
  const carried=e=>e.key==='danrys'&&e.code==='sback'&&p.group==='escort'||
   e.key==='cabaret'&&e.step?.stage==='alert'&&key==='delia';
  const progress=events.findLast(e=>relevant(e)||carried(e));
  const inherited=progress&&carried(progress);
  const stage=inherited?(key==='delia'?'1':'2'):progress?.step.stage;
  const weapon=all.findLast(e=>['draw','stow'].includes(e.code))?.code;
  const swing=all.findLastIndex(e=>['hit','miss','try'].includes(e.code));
  const whenAttacking=all.slice(0,swing).findLast(e=>['draw','stow'].includes(e.code))?.code;
  const since=events.slice(progress?events.indexOf(progress)+1:0).filter(e=>e.p.group===p.group&&['hit','miss','try'].includes(e.code)).length;
  const has=c=>p.steps.some(s=>s.code===c);
  let advice='';
  if(stage==='end')advice='Game over observed. If you reload a save, undo the events after that save or switch runs.';
  else if(stage==='verbal')advice=key==='lorytalk'?'Repeating the dark exchange can trigger the shooting.':'Repeating the threat can bring Maor over.';
  else if(stage==='alert')advice='Delia can carry this warning into the escort.';
  else if(stage==='fight')advice=key==='bedroom'?'Kalhi called for help. The shooting can follow without another attack.':key==='danrys'?'On returning, check whether he warns you or fights immediately.':'The confrontation escalated. Check the outcome before recording a death.';
  else if(stage==='lost')advice='Escort lost. Confirm a death separately.';
  else if(inherited)advice=key==='delia'?'The Silver Reed confrontation can count as her first warning.':'The forge return set Kalhi’s count to two. One more attack can provoke a fight.';
  else if(key==='bedroom'&&stage==='1')advice='The first warning counts. A repeat with a weapon can trigger the shooting. Unarmed, the frightened response can repeat.';
  else if(key==='phedoria'&&observed.some(e=>e.step.stage==='aim'))advice='Another aimed threat can be lethal. The ordinary attack count is separate.';
  else if(stage==='2'&&has('third'))advice='Two warnings confirmed. The next registered attack can start a fight.';
  else if(stage==='1'&&has('second'))advice='Check the repeat response on the next registered attack.';
  else if(since&&has('first')&&['hit','miss','try'].includes(last?.code))advice='Check the reaction you saw below. An attempt can register without damage.';
  else if(last?.code==='draw'&&has('stow'))advice='See what happens if you put the weapon away before combat.';
  else if(last?.code==='return')advice='Check the return response. Leaving alone does not clear recorded warnings.';
  // Include misses in the provisional count, never in the durable script facts.
  let suggested=[];
  if(since&&has('first')&&['hit','miss','try'].includes(last?.code)&&(!stage||stage==='1'||stage==='2')){
   const count=Number(stage||0)+since;
   if(count===1)suggested=['first'];
   else if(key==='bedroom')suggested=whenAttacking==='draw'?['armed']:whenAttacking==='stow'?['bare']:['bare','armed'];
   else if(count===2||key==='captive')suggested=['second'];
   else if(count===3&&has('third'))suggested=has('square')?['third','square']:['third'];
   suggested=suggested.filter(has);
   if(suggested.length){
    const labels=suggested.map(c=>p.steps.find(s=>s.code===c).title).join(' / ');
    advice=(since===1?'If that swing registered':'If all '+since+' swings registered')+' · '+labels+'. Confirm what you saw below.'
   }
  }
  return {all,tries,hits,misses,unclear,observed,last,advice,weapon,suggested}
 }
 function tracker(key,stats,dead){
  const {all,tries,hits,misses,unclear,last,advice,weapon}=stats;
  const btn=(code,label)=>`<button data-enc-code="${code}" type="button" ${dead?'disabled':''}>${label}</button>`;
  const recent=all.slice(-4).map(e=>esc(e.step?.title||actions[e.code])).join(' → ');
  return `<div class="encLog">
   <div class="encCount" aria-live="polite"><b>${tries} ${tries===1?'attempt':'attempts'}</b><span>${hits} ${hits===1?'hit':'hits'} · ${misses} ${misses===1?'miss':'misses'}${unclear?' · '+unclear+' unsure':''}</span>${weapon?'<span>Last weapon action · '+actions[weapon]+'</span>':''}</div>
   ${dead?'<div class="encAdvice">Death recorded. Undo that entry to log more actions.</div>':
    `<div class="encBar">${btn('hit','+ Hit')}${btn('miss','+ Miss')}${btn('try','+ Unsure')}</div><div class="encBar">${btn('draw','Draw')}${btn('stow','Sheathe')}${btn('leave','Leave')}${btn('return','Return')}</div>`}
   ${last?'<div class="encTrail">Recent · '+recent+'</div>':''}
   ${advice?'<div class="encAdvice">'+esc(advice)+'</div>':''}
   <small>Log each swing once. Choose Unsure if contact is unclear. “Saw this” confirms a response without adding a swing.${profiles[key].group==='escort'?' The escort and disguise share this count.':''}</small>
  </div>`
 }
 function paint(root,active,state){
  root.querySelectorAll('[data-encounter]').forEach(el=>{
   const key=el.dataset.encounter,p=profiles[key],stats=summary(key,state.history);
   const dead=state.facts.has('dead:'+playRules.canonical(p.actor));
   const total=el.querySelector('[data-enc-total]');
   total.textContent=active&&stats.all.length?stats.tries+(stats.tries===1?' attempt':' attempts')+' · '+stats.observed.length+' seen':'';
   const host=el.querySelector('.encTracker');
   const focused=host.contains(document.activeElement)?document.activeElement.dataset.encCode:null;
   host.innerHTML=active?tracker(key,stats,dead):'<small>Attacks can register before damage. <button class="runJump" onclick="playthrough.show()">Track attempts &amp; reactions →</button></small>';
   if(focused)host.querySelector('[data-enc-code="'+focused+'"]')?.focus({preventScroll:true});
   el.querySelectorAll('.encSaw').forEach(button=>{
    const count=stats.observed.filter(e=>e.key===key&&e.code===button.dataset.encCode).length;
    button.hidden=!active;button.disabled=dead&&button.dataset.encCode!=='sdeath';
    button.textContent=count?'✓ Seen ×'+count+'  +':'Saw this';
    button.title='Record the response without adding an attack';
    button.setAttribute('aria-label',button.textContent+' · '+button.closest('li').querySelector('b').textContent);
    const row=button.closest('li');
    row.classList.toggle('observed',active&&!!count);
    row.classList.toggle('suggested',active&&!dead&&stats.suggested.includes(row.dataset.response))
   })
  })
 }
 function check(evaluate){
  // Exercise the same parser, journal order and rule evaluation used on screen.
  const test=(ok,key)=>{if(!ok)throw Error('combat · '+key)};
  const state=(...ids)=>evaluate(ids.map((id,i)=>id.startsWith('dead:')?id:'e:'+id+':'+(i+1)));
  for(const [key,p] of entries){
   test(people[p.actor]&&(p.also||[]).every(a=>people[a])&&p.rooms.every(r=>places[r]),key);
   test(D.play.order.flat().includes(scene(p))&&(!p.slot.includes('.')||playRules.records.has(p.slot)),key);
   test(new Set(p.steps.map(s=>s.code)).size===p.steps.length,key);
   for(const s of p.steps){
    test(s.cues.every(k=>dialogs[k]?.[1]?.length),key+'.'+s.code);
    const sample=state(key+':s'+s.code);
    test(sample.history[0]?.step===s,key+'.'+s.code);
    for(const id of sample.status.keys())test(playRules.records.has(id),id)
   }
  }
  test(!event('e:bedroom:constructor:1')&&!event('e:unknown:hit:1')&&!event('e:danrys:hit:-1'),'invalid entry');
  const first=state('bedroom:draw','bedroom:saim','bedroom:miss');
  test(summary('bedroom',first.history).suggested[0]==='first','weapon targeting');
  const later=state('bedroom:miss','bedroom:sfirst','bedroom:draw','bedroom:hit');
  const bed=summary('bedroom',later.history);
  test(bed.tries===2&&bed.hits===1&&bed.misses===1&&bed.suggested[0]==='armed','repeat attack');
  test(summary('bedroom',evaluate(['2.4']).history).tries===0,'older log');
  test(summary('disguise',state('companion:try').history).tries===1,'escort');
  test(summary('zedsquare',state('zedhall:hit').history).tries===0,'separate rooms');
  test(!state('lodar:hit','lodar:hit').status.has('71.2'),'attempts alone');
  test(state('lodar:ssecond').status.get('71.2')?.type==='changed','wound');
  test(state('danrys:sthird','danrys:sback').status.get('31.1')?.source[0]==='e:danrys:sback:2','return');
  test(state('danrys:sthird','dead:9').status.get('31.1')?.type==='locked','death precedence')
 }
 return {panels,keys,reason,event,nextId,changes,links,open,paint,summary,check}
})();
