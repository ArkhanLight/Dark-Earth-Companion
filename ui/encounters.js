// An animation, a damaging hit and an NPC response are different observations.
// Only confirmed responses affect other choices. No weapon, exit or visit
// automatically clears a warning. Profiles can share a script counter.
const encounters=(()=>{
 const profiles=D.combat,entries=Object.entries(profiles);
 const scene=p=>Number(p.slot.split('.')[0]);
 const actions={hit:'Hit',miss:'Missed',draw:'Drew weapon',stow:'Put away',leave:'Left area',return:'Returned to area'};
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
  if(!step&&code!=='try'&&!Object.hasOwn(actions,code))return;
  const action=step?'Saw “'+step.title+'”':code==='try'?'Attack from an older log':actions[code];
  return {id,key,code,seq:+seq,p,step,label:p.name+' · '+action,scene:scene(p),kind:'event'}
 }
 const isSwing=code=>code==='hit'||code==='miss';
 // Version 1.2.0 appended a new ID on every click, including repeated
 // observations. Keep the latest one so the last confirmed branch still wins.
 function uniqueResponses(ids){
  const latest=new Map();
  for(const id of ids){
   const e=event(id);
   if(e?.step)latest.set(e.key+':'+e.code,id)
  }
  const keep=new Set(latest.values());
  return ids.filter(id=>keep.has(id)||!event(id)?.step)
 }
 function withoutAttempts(ids,key){
  const group=profiles[key].group;
  return ids.filter(id=>{
   const e=event(id);
   return e?.p.group!==group||(!isSwing(e.code)&&e.code!=='try')
  })
 }
 function toggleId(ids,key,code){
  const existing=ids.find(id=>{
   const e=event(id);
   return e?.step&&e.key===key&&e.code===code
  });
  if(existing)return existing;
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
 function timedStep(key,s){
  if(!s.follows)return '';
  const detail=key==='bedroom'?' After Phedoria’s final line the game starts timer 39 (750 game units).':'';
  return `<span class="encScript" title="${esc(s.followNote+detail)}"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><path d="M8 4v4l3 2"/></svg> Automatic <span>· No further attack</span></span>`
 }
 function panel(key,p){
  const shown=new Set();
  const lines=s=>s.cues.filter(k=>{
   if(shown.has(k))return false;
   shown.add(k);return true
  }).map(cue).join('');
  const steps=p.steps.map(s=>`<li data-response="${s.code}" class="${['end','fight','lost'].includes(s.stage)?'danger':''}">
   <div class="encHead"><b>${esc(s.title)}</b><button type="button" class="encSaw" data-enc-code="s${s.code}" hidden>Observed</button></div>
   ${timedStep(key,s)}<div>${esc(s.body)}</div>${lines(s)}</li>`).join('');
  return `<details open class="encGuide" data-encounter="${key}">
   <summary>${icon('down')}<span>Warnings &amp; combat · ${esc(p.name)}</span><small data-enc-total></small></summary>
   <div class="encBody"><div class="encSide"><div class="encNote">${esc(p.note)}</div><div class="encTracker"></div></div>
   <ol>${steps}</ol></div></details>`
 }
 function panels(slot){return entries.filter(([,p])=>p.slot===slot).map(([k,p])=>panel(k,p)).join('')}
 function summary(key,events){
  const p=profiles[key],all=events.filter(e=>e.p.group===p.group&&e.code!=='try');
  const count=code=>all.filter(e=>e.code===code).length;
  const hits=count('hit'),misses=count('miss'),tries=hits+misses;
  const last=all.at(-1),observed=all.filter(e=>e.step);
  const away=all.findLast(e=>e.key===key&&['leave','return'].includes(e.code))?.code==='leave';
  // A return to a living Danrys can set the escort counter to two.
  // Threats in the cabaret can spend Delia’s warning without a swing.
  const relevant=e=>e.p.group===p.group&&e.step?.stage&&e.step.stage!=='aim';
  const carried=e=>e.key==='danrys'&&e.code==='sback'&&p.group==='escort'||
   e.key==='cabaret'&&e.step?.stage==='alert'&&key==='delia';
  const progress=events.findLast(e=>relevant(e)||carried(e));
  const inherited=progress&&carried(progress);
  const stage=inherited?(key==='delia'?'1':'2'):progress?.step.stage;
  const weapon=all.findLast(e=>['draw','stow'].includes(e.code))?.code;
  const since=events.slice(progress?events.indexOf(progress)+1:0).filter(e=>e.p.group===p.group&&isSwing(e.code));
  const ending=p.steps.find(s=>s.follows);
  const completed=observed.some(e=>e.step.stage==='end');
  const alternate=observed.some(e=>e.step.code==='death');
  const has=c=>p.steps.some(s=>s.code===c);
  let advice='',suggested=[],follow=null;
  // A dialogue or timer can advance the scene with no further input. Never
  // write a suggested reaction, damage or death to the player's history.
  if(completed)advice='Game over observed. If you reload a save, undo the later events or switch runs.';
  else if(alternate)advice='You recorded a separate death reaction. Confirm the character’s death separately.';
  else if(ending&&progress?.key===key&&ending.follows.includes(progress.step.code)){
   follow=ending;
   advice=ending.followNote
  }else if(stage==='fight')advice=key==='danrys'?'On returning, check whether he warns you or fights immediately.':'Combat started. Check the outcome before recording a death.';
  else if(stage==='lost')advice='Escort lost. Confirm a death separately.';
  else if(last?.code==='leave')advice='Earlier warnings can still apply on return.';
  else if(last?.code==='return'&&has('back'))suggested=['back'];
  else if(last?.code==='stow'&&has('stow'))suggested=['stow'];
  else if(last?.code==='draw'&&has('draw'))suggested=['draw'];
  else if(isSwing(last?.code)&&since.length){
   // A miss might still reach the target's attack handler. Stop at the
   // last documented reaction rather than inventing further attack stages.
   const count=Number(['1','2'].includes(stage)?stage:0)+since.length;
   if(has('first')){
    if(count===1)suggested=['first'];
    else if(key==='bedroom'){
     // Check the weapon at each repeat swing, not what is in hand now.
     const repeats=new Set(since.slice(stage==='1'?0:1)),weapons=new Set();
     let held;
     for(const e of all){
      if(e.code==='draw'||e.code==='stow')held=e.code;
      if(repeats.has(e))weapons.add(held)
     }
     suggested=weapons.has('draw')?['armed']:weapons.has(undefined)?['bare','armed']:['bare']
    }else if(count>=3&&has('third'))suggested=has('square')?['third','square']:['third'];
    else if(has('second'))suggested=['second']
   }else if(has('fight'))suggested=['fight'];
   else if(key==='cabaret')suggested=['hit'];
   else if(key==='rylsadhar')suggested=['uniform','alert'];
   else if(key==='sadak')suggested=['incident'];
   else advice='Use the reaction you saw. No attack threshold is established for this encounter.';
   if(suggested.length){
    const labels=suggested.map(c=>p.steps.find(s=>s.code===c).title).join(' / ');
    advice=(since.length===1?'If that swing registered':'If the swings registered')+' · '+labels+'.';
    if(ending?.follows.some(c=>suggested.includes(c))){
     follow=ending;
     if(key==='bedroom')advice=suggested.includes('bare')?'An unarmed repeat can scare Kalhi. An armed repeat can trigger her cry for help.':'If a second attack registered while armed, Kalhi can cry for help.';
     advice+=' '+ending.followNote
    }else if(key==='captive')advice='The repeat response can play again. There is no new warning stage.';
    else if(key==='jedar'&&count>2)advice='The last documented warning is the second. Zed’s involvement depends on the equipped weapon.'
   }
  }else if(stage==='verbal'){
   advice=key==='lorytalk'?'Repeating the dark exchange can trigger the shooting.':'Repeating the threat can bring Maor over.';
   if(has('again'))suggested=['again']
  }else if(stage==='alert')advice='Delia can carry this warning into the escort.';
  else if(inherited)advice=key==='delia'?'The Silver Reed confrontation can count as her first warning.':'The forge return set Kalhi’s count to two. One more attack can provoke a fight.';
  else if(key==='bedroom'&&stage==='1')advice='The first warning counts. An armed repeat can trigger the shooting. Unarmed, the frightened response can repeat.';
  else if(key==='phedoria'&&last?.step?.stage==='aim')advice='Another aimed threat can be lethal. Aiming has a separate counter from attacks.';
  else if(stage==='2'&&has('third'))advice='Two warnings confirmed. The next registered attack can start a fight.';
  else if(stage==='1'&&has('second'))advice='Check the repeat response on the next registered attack.';
  if(follow)suggested.push(follow.code);
  return {all,tries,hits,misses,observed,last,advice,weapon,suggested,follow,away}
 }
 function tracker(key,stats,dead,canUndoReset){
  const {all,tries,hits,misses,last,advice,weapon,away}=stats;
  const shared=profiles[key].group==='escort';
  const resetHint=shared?'Clear hits and misses across Kalhi’s shared escort counter. Keep reactions and visits.':'Clear hits and misses here. Keep reactions and visits.';
  const reset=canUndoReset?'<button class="encReset" type="button" data-enc-code="undo">↶ Undo reset</button>':
   `<button class="encReset" type="button" data-enc-code="reset" title="${resetHint}" ${tries?'':'disabled'}>Reset attempts</button>`;
  const btn=(code,label)=>`<button data-enc-code="${code}" type="button" ${dead?'disabled':''}>${label}</button>`;
  const recent=all.filter((e,i)=>!['leave','return'].includes(e.code)||all[i-1]?.code!==e.code).slice(-4).map(e=>esc(e.step?.title||actions[e.code])).join(' → ');
  return `<div class="encLog">
   <div class="encCount" aria-live="polite"><b>${tries} ${tries===1?'attempt':'attempts'}</b>${reset}<span>${hits} ${hits===1?'hit':'hits'} · ${misses} ${misses===1?'miss':'misses'}</span>${weapon?'<span>Last weapon action · '+actions[weapon]+'</span>':''}</div>
   ${dead?'<div class="encAdvice">Death recorded. Undo that entry to log more actions.</div>':
    `<div class="encBar">${btn('hit','+ Hit')}${btn('miss','+ Miss')}</div><div class="encBar">${btn('draw','Draw')}${btn('stow','Sheathe')}${away?btn('return','Return to area'):btn('leave','Leave area')}</div>`}
   ${last?'<div class="encTrail">Recent · '+recent+'</div>':''}
   ${advice?'<div class="encAdvice">'+esc(advice)+'</div>':''}
   <small>${away?'Choose “Return to area” when you come back in the game. Your warnings stay recorded.':'Log each swing once. Select “Seen” again to uncheck it.'}${shared?' Reset applies to the shared escort count.':''}</small>
  </div>`
 }
 function paint(root,active,state){
  root.querySelectorAll('[data-encounter]').forEach(el=>{
   const key=el.dataset.encounter,p=profiles[key],stats=summary(key,state.history);
   const dead=state.facts.has('dead:'+playRules.canonical(p.actor));
   const aftermath=dead&&key==='rylsadhar';
   const total=el.querySelector('[data-enc-total]');
   total.textContent=active&&stats.tries?stats.tries+(stats.tries===1?' attempt':' attempts'):'';
   const host=el.querySelector('.encTracker');
   const focused=host.contains(document.activeElement)?document.activeElement.dataset.encCode:null;
   host.innerHTML=active?tracker(key,stats,dead,state.resetGroup===p.group):'<small>Attacks can register before damage. <button class="runJump" onclick="playthrough.show()">Track attempts &amp; reactions →</button></small>';
   if(focused){
    const focusCode=({reset:'undo',undo:'reset',leave:'return',return:'leave'})[focused]||focused;
    host.querySelector('[data-enc-code="'+focusCode+'"]')?.focus({preventScroll:true})
   }
   el.querySelectorAll('.encSaw').forEach(button=>{
    const seen=stats.observed.some(e=>e.key===key&&e.code===button.dataset.encCode);
    button.hidden=!active;button.disabled=!seen&&dead&&button.dataset.encCode!=='sdeath'&&!(aftermath&&['sdanger','send'].includes(button.dataset.encCode));
    button.textContent=seen?'✓ Seen':'Saw this';
    button.title=seen?'Uncheck this response':'Mark this response without adding an attack';
    button.setAttribute('aria-pressed',String(seen));
    button.setAttribute('aria-label','Saw this · '+button.closest('li').querySelector('b').textContent);
    const row=button.closest('li');
    const follows=active&&(!dead||aftermath)&&stats.follow?.code===row.dataset.response;
    row.classList.toggle('following',follows);
    row.classList.toggle('observed',active&&seen);
    row.classList.toggle('suggested',active&&(!dead||aftermath)&&stats.suggested.includes(row.dataset.response))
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
  const old=['2.2','e:bedroom:hit:1','e:bedroom:sfirst:2','e:bedroom:miss:3','e:bedroom:sfirst:4','e:bedroom:try:5','e:zedhall:hit:6','e:bedroom:return:7'];
  const ids=uniqueResponses(old);
  test(ids.length===7&&toggleId(ids,'bedroom','sfirst')==='e:bedroom:sfirst:4','old repeated reactions');
  test(toggleId(ids,'bedroom','hit')==='e:bedroom:hit:8','repeatable swings');
  test(withoutAttempts(ids,'bedroom').join(' ')==='2.2 e:bedroom:sfirst:4 e:zedhall:hit:6 e:bedroom:return:7','reset attempts only');
  test(withoutAttempts(['e:companion:try:1','e:disguise:hit:2','e:bedroom:hit:3'],'forge').join(' ')==='e:bedroom:hit:3','shared counter');
  test(summary('bedroom',state('bedroom:leave').history).away&&!summary('bedroom',state('bedroom:leave','bedroom:return').history).away,'return to area');
  const first=state('bedroom:draw','bedroom:saim','bedroom:miss');
  test(summary('bedroom',first.history).suggested[0]==='first','weapon targeting');
  const later=state('bedroom:miss','bedroom:sfirst','bedroom:draw','bedroom:hit');
  const bed=summary('bedroom',later.history);
  test(bed.tries===2&&bed.hits===1&&bed.misses===1&&bed.suggested[0]==='armed','repeat attack');
  test(summary('bedroom',evaluate(['2.4']).history).tries===0,'older log');
  test(summary('disguise',state('companion:hit').history).tries===1,'escort');
  test(summary('bedroom',state('bedroom:try').history).tries===0,'legacy entry excluded');
  const suggest=(key,...codes)=>summary(key,state(...codes.map(code=>key+':'+code)).history);
  const five=suggest('bedroom','draw','miss','miss','hit','miss','miss');
  test(five.tries===5&&five.follow?.code==='end'&&!five.observed.length,'armed repeat leads to shot');
  test(suggest('bedroom','sarmed').suggested.join()==='end','cry starts shot without another input');
  test(!suggest('bedroom','stow','miss','hit','miss').follow,'unarmed repeat');
  test(!suggest('bedroom','sarmed','send','hit').suggested.length,'confirmed outcome stays final');
  test(suggest('danrys','hit','miss','hit','hit').suggested[0]==='third','forge excess attempts');
  test(suggest('phedoria','saim','hit').suggested.join()==='first','aim separate from swings');
  for(const [key,p] of entries){
   for(const end of p.steps.filter(s=>s.stage==='end')){
    test(end.follows?.length&&end.followNote,key+' follow-up data');
    for(const code of end.follows){
     const result=suggest(key,'s'+code);
     test(result.follow===end&&result.suggested.join()===end.code&&result.tries===0,key+'.'+code+' automatic follow-up');
     test(!suggest(key,'s'+code,'s'+end.code).follow,key+' confirmed end')
    }
   }
   for(const n of [1,2,3,5]){
    const log=suggest(key,...Array(n).fill('hit'));
    test(log.tries===n&&log.suggested.every(c=>p.steps.some(s=>s.code===c)),key+' swing progression')
   }
  }
  test(summary('zedsquare',state('zedhall:hit').history).tries===0,'separate rooms');
  test(!state('lodar:hit','lodar:hit').status.has('71.2'),'attempts alone');
  test(state('lodar:ssecond').status.get('71.2')?.type==='changed','wound');
  test(state('danrys:sthird','danrys:sback').status.get('31.1')?.source[0]==='e:danrys:sback:2','return');
  test(state('danrys:sthird','dead:9').status.get('31.1')?.type==='locked','death precedence')
 }
 return {panels,keys,reason,event,toggleId,withoutAttempts,uniqueResponses,changes,links,open,paint,summary,check}
})();
