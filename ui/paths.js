
// One scene reader for the chapter index, map, search, guide and bookmarks.
// The opening spans four original guide records, including a timed event.
const paths=(()=>{
 const {scenes,order}=D.play;
 const opening=[83,1,2,3],root=n=>opening.includes(+n)?2:+n;
 const idsFor=n=>root(n)===2?opening:[+n];
 const phases=order.map((rows,i)=>({rows,label:i===9?'Beyond the walls':D.epochs[i]?.[1]||'Across chapters',chapter:D.epochs[i]?.[0]||7}));
 const chapterFor=n=>n>=95?7:phases.find(p=>p.rows.includes(root(n))).chapter;
 const all=order.flat(),name=n=>root(n)===2?'Leaving the bedroom':shortName(n);
 const role={possible:'Possible reward',either:'Food option',then:'Then offer',risk:'Unsafe',fix:'Repair',uncertain:'Source uncertain',use:'Use',wear:'Wear',find:'Look for',offer:'Offer',get:'Receive',give:'Give',show:'Show',proof:'Proof',need:'Need',held:'Carried',alt:'Alternative',about:'Discuss'};
 const itemName=k=>({1:'Bogdaran’s old uniform',2:'Bow of the key',11:'Red gemstone key',18:'Left crystal',19:'Right crystal',25:'Guardian uniform',38:'Guardian saber',40:'Oiled explosive',41:'Untreated object',49:'Signed pact',71:'Diving suit',75:'Completed key',85:'Breastplate',86:'Air flask'})[k]||obj[k];
 const actorName=k=>({57:'Muldar',1:'Arkhan in uniform',2:'Infected Arkhan',3:'Advanced infection',6:'Sadak',63:'Scavenger',68:'Tower fighter',33:'Kalhi in disguise',29:'Transformed Zed',95:'Dhorkan in prison'})[k]||bodyLabel(k);
 function personChip(k){
  return `<button type="button" class="actorFace" title="View ${esc(people[k])} and model" onclick="paths.inspectRow(this,'person',${k})">${atlas.photo(k,30)}<span>${esc(actorName(k))}</span></button>`
 }
 function objectChip([action,k]){
  const label=action==='later'?'Later':role[action]||'';
  return `<button class="objectFace" title="Inspect ${esc(obj[k])} · Item ${k}" onclick="paths.inspectRow(this,'item',${k})">${gallery.thumb('item',k,true)}<span>${esc(itemName(k))}<small>${label?label+' · ':''}${k===25?'Clothing · ':''}#${k}</small></span></button>`
 }
 const fold=(title,body,more='',cls='')=>body?`<details class="readerFold ${cls}"><summary>${title}${more?'<small>'+more+'</small>':''}${icon('down')}</summary><div>${body}</div></details>`:'';
 function quote(k,actor){
  return `<div class="reply">${personChip(actor)}<span class="spoken">“${esc(sub(k)[1])}”</span>${voice.button(k)}</div>`
 }
 function row(label,details,people,items,risk,extra='',id=''){
  const scene=root(activeScene),index=scene===2?['dressed','undressed','bed','attack'].indexOf(id):Number(id.slice(8))-1;
  return `<div class="answer" ${id?'id="'+id+'"':''}>
   <div class="act"><h3>${esc(label)}</h3>${items.length?'<div class="itemTray">'+items.map(objectChip).join('')+'</div>':''}${playthrough.row(scene,index)}</div>
   <div class="result">${people.length||risk?'<div class="who">'+people.map(personChip).join('')+(risk?'<span class="fatal">Game over risk</span>':'')+'</div>':''}${details?'<p>'+esc(details)+'</p>':''}${extra}</div>
   ${encounters.panels(scene+'.'+(index+1))}
  </div>`
 }
 const headings=story=>`<div class="pairLabels"><span>${story?'Situation':'What you do'}</span><span>${story?'What happens':'What changes'}</span></div>`;
 function bedroom(){
  return `<div class="answers firstMeet">
   ${headings(false)}
   ${row('Get dressed first','',[],[['',25]],false,quote('L02D03A',84)+'<p>Take the clothing in your room before going out. Zed greets you normally.</p>','dressed')}
   ${row('Step out undressed','',[],[],false,quote('L02D02A',84)+'<div class="returnLine">If you go back inside</div>'+quote('L01D17A',12),'undressed')}
   ${row('Wait by the bed','',[],[],false,quote('L01D03',12)+'<p>Kalhi’s reminders change when you get dressed. In dark stance, she cuts your complaints short. Your assignment stays the same.</p>','bed')}
   ${row('Threaten or attack Kalhi','',[],[],false,quote('L01D41',12)+'<p>Targeting her and the first attack sound alike. Only the attack counts. <span class="fatal">Game over risk</span> Attack again with a weapon and she can call Phedoria. No further swing is needed.</p>','attack')}
  </div>
  <div class="laterItem">${objectChip(['later',1])}<p><b>Kalhi’s disguise comes later.</b> Bogdaran’s old uniform helps her pass the platform guard. It has no effect on Zed’s greeting here.</p></div>`
 }
 // A guide association and a test at a game call site are different evidence.
 // Keep alternatives separate. Never combine conditions from different calls.
 const byCue=new Map();
 for(const [scene,rows] of Object.entries(D.reactions)){
  for(const [k,[index,lead,note]] of Object.entries(rows)){
   if(!byCue.has(k))byCue.set(k,[]);
   byCue.get(k).push({scene:+scene,index,lead,note})
  }
 }
 function situation(k,n=0){
  const list=byCue.get(k)||[];
  const data=list.find(t=>t.scene===+n)||list.find(t=>t.note)||list[0];
  const why=encounters.reason(k,n);
  if(why&&!data?.note)return why;
  if(!data)return '';
  if(data.note)return data.note;
  const {scene,index}=data;
  if(index<0)return '';
  if(scene>82)return scenes[scene].intro;
  const a=scenes[scene].actions[index];
  return a?.title||cards[scene-1][3][index]?.[0]||''
 }
 function hint(condition){
  let s=condition.replace(/ · (?:Guardian \d+|Provost|Archivist|healer|home|companion|bedroom|later scenes|early scenes)(?= [=≠<>≤≥])/g,'');
  let v;
  if((v=s.match(/^Selected = (.+)/)))return v[1]==='empty hand'?'Empty hands':'Select '+v[1];
  if((v=s.match(/^Stance = (Calm|Dark)$/)))return v[1]+' stance';
  if((v=s.match(/^Arkhan form = (Uniform|Undressed|Infected|Advanced)$/)))return ({Uniform:'In uniform',Undressed:'Undressed',Infected:'Infected Arkhan',Advanced:'Advanced infection'})[v[1]];
  if((v=s.match(/^(.+?) ([=≠]) dead$/)))return v[1]+(v[2]==='='?' is dead':' is alive');
  if((v=s.match(/^Target (.+?) ≠ 0$/)))return 'Target '+v[1];
  if((v=s.match(/^Pact knowledge = ([01])$/)))return v[1]==='1'?'Pact known':'Pact unknown';
  if((v=s.match(/^After contamination = ([01])$/)))return v[1]==='1'?'After infection':'Before infection';
  if((v=s.match(/^Hospital alert = ([01])$/)))return v[1]==='1'?'Hospital alarm raised':'No hospital alarm';
  if((v=s.match(/^Local variation = (\d+)$/)))return 'Reply variant '+v[1];
  if((v=s.match(/^(.+) = ([A-Za-z].+)$/))&&!v[2].startsWith('state '))return v[1]+' · '+v[2];
  return ''
 }
 function checks(k){
  const ids=dialogs[k]?.[1]||cin[k]?.[1]||[];
  const variants=uniq(ids.map(j=>ev[j][4]||'')).map(str=>uniq(str.split(' • ').map(hint).filter(Boolean)));
  const shared=(variants[0]||[]).filter(s=>variants.every(other=>other.includes(s)));
  const common=shared.filter(t=>!t.startsWith('Target ')||!shared.some(o=>o.startsWith(t.slice(7)+' is ')));
  const rank=s=>s.startsWith('Select ')?0:s.includes('stance')||s.includes(' is dead')?1:s.startsWith('Target ')||s.endsWith('is alive')?3:2;
  common.sort((a,b)=>rank(a)-rank(b));
  const alternatives=uniq(variants.map(row=>row.filter(t=>!shared.includes(t)).join(' · ')));
  return {count:ids.length,common,alternatives:alternatives.length>1&&alternatives.length<=3&&!alternatives.includes('')?alternatives:[]}
 }
 function trigger(k,n=0,compact=false){
  const why=situation(k,n),{count,common,alternatives}=checks(k);
  const known=common.slice(0,compact?3:6).join(' · ');
  const alt=alternatives.join('  /  ');
  const status=!count?'No matched script call. It may be unused.':!known&&!alt&&!why?'The script calls this line here. The exact trigger is unknown.':'';
  return `<div class="cueWhen">${playthrough.line(k)}${why?'<div class="cueReason">'+esc(why)+'</div>':''}${known?'<span class="cueTests">'+esc(known)+'</span>':''}${alt&&!compact?'<div class="cueAlternatives">Possible checks · '+esc(alt)+'</div>':''}${status?'<div class="cueUnknown">'+esc(status)+'</div>':''}</div>`
 }
 function speakerFor(k){
  const targets=uniq((dialogs[k]?.[1]||[]).map(j=>ev[j][2][2]).filter(x=>people[x]));
  return targets.length===1?Number(targets[0]):null
 }
  function filmCue(k,n){
  return `<div class="rowMovie">${trigger(k,n)}${btn((FILMS[k].available?'▶ ':'')+cinema.title(k)+' · '+cinema.duration(k),"cinema.play('"+k+"')",'xbtn inlineFilm')}</div>`
 }
 function leadLine(k,i){
  if(cin[k])return filmCue(k,i);
  const actor=speakerFor(k),[who,text]=sub(k);
  const speaker=actor!==null?personChip(actor):'<b>'+esc(who||'Voice')+'</b>';
  const when=trigger(k,i,true);
  return `<div class="leadQuote" data-cue="${k}">${when}<div class="reply">${speaker}<span class="spoken">${text&&APP.path?'“'+esc(text)+'”':esc(text||'Voice only')}</span>${voice.button(k)}</div></div>`
 }
 function moreLines(keys,i,primary=[]){
  if(!keys.length&&!primary.length)return '';
  const count=keys.length, label=count?'More reactions · '+count:'Script checks';
  return `<details class="extraCues"><summary>${label}</summary>${keys.map(k=>cin[k]?filmCue(k,i):voice.row(k,i)).join('')}${primary.length?'<div class="leadProof">'+primary.map(k=>pop('line',k,'Inspect '+k+' ↗','link sm')).join(' · ')+'</div>':''}</details>`
 }

 function actions(i){
  if(root(i)===2)return bedroom();
  const data=scenes[i].actions;
  const rows=cards[i-1][3].map(([title,body],j)=>{
   const a=data[j];
   const link=a.follow?btn(a.follow[1]+' →',jump(a.follow[0]),'consequenceLink'):'';
   const extra=i===60&&j===1?'<details class="otherItems"><summary>Other food and drink</summary><div class="itemTray">'+[13,34,64,36,56,77].map(k=>objectChip(['',k])).join('')+'</div></details>':'';
   const assigned=Object.keys(D.reactions[i]).filter(k=>D.reactions[i][k][0]===j).sort((a,b)=>D.reactions[i][a][3]-D.reactions[i][b][3]);
   const lead=i===60&&j===0?['L11D18A','L11D21B']:assigned.filter(k=>D.reactions[i][k][1]);
   const other=assigned.filter(k=>!lead.includes(k)&&!encounters.keys(i).includes(k));
   const seen=lead.map(speakerFor).filter(id=>id!==null).map(k=>atlas.canon(k));
   const peopleHere=a.actors.filter(k=>!seen.includes(atlas.canon(k)));
   const outcome=a.body||body;
   const reactions=lead.map(k=>leadLine(k,i)).join('');
   const rest=peopleHere.length?`<div class="who supporting"><span>${lead.length?'Also involved':'Involved'}</span>${peopleHere.map(personChip).join('')}</div>`:'';
   const risk=a.risk?'<span class="fatal">Game over risk</span> ':'';
   const more=moreLines(other,i,lead);
   const response=`${reactions}<p>${risk}${esc(outcome)}</p>${rest}${extra}${more}${link}`;
   return row(a.title||title,'',[],a.items,false,response,'response'+(j+1))
  });
  return `<div class="answers">${headings(i>82||[16,20,29,41,46,49,54,56,65,66].includes(i))}${rows.join('')}</div>`
 }

 function galleryRefs(n){
  const ids=idsFor(n),people=[],gear=[];
  for(const id of ids)for(const a of scenes[id].actions){
   people.push(...a.actors);gear.push(...a.items.map(p=>p[1]))
  }
  if(root(n)===2)gear.push(1);if(n===60)gear.push(13,34,64,36,56,77);
  return {people:uniq(people),gear:uniq(gear)}
 }
 function matches(type,key,n){
  const {people,gear}=galleryRefs(n);
  if(type==='person')return [...people,...GRAPH[n].actors].some(k=>k===+key||(bodyLabel(key)!=='Creature'&&atlas.canon(k)===atlas.canon(+key)));
  if(type==='item')return gear.includes(+key)||GRAPH[n].items.includes(+key);
  if(type==='room')return cards[n-1][1].includes(+key);
  return type==='line'&&(cards[n-1][4].includes(key)||encounters.keys(root(n)).includes(key))
 }
 function inspectRow(button,type,key){
  const row=button.closest('.answer');
  const idx=row?[...main.querySelectorAll('.answer')].indexOf(row):-1;
  openNote(type,key,idx>=0?idx:undefined)
 }
 function inContext(type,key){
  if(!['item','person','room','line'].includes(type))return '';
  const ns=uniq(cards.flatMap((c,j)=>matches(type,key,j+1)?[root(j+1)]:[])).sort((a,b)=>all.indexOf(a)-all.indexOf(b));
  if(!ns.length)return '';
  const here=view==='explorer'&&ns.includes(root(activeScene))?root(activeScene):0;
  let description='';
  if(here===2){
   const selected=stack.at(-1)?.[3];
   if(type==='item')description=+key===1?'This is Kalhi’s disguise for the platform later in the game. Zed checks Arkhan’s clothing, item 25.':'Wear this in the bedroom for Zed’s dressed greeting. You can step outside first to hear his other line.';
   if(type==='person'){
    if(selected===3||+key===26)description='A repeat armed attack can make Kalhi call for help. Phedoria can then shoot Arkhan without another attack.';
    else if(+key===12)description=selected===1?'Kalhi scolds Arkhan if he steps outside undressed and returns.':'Kalhi’s reminders change when Arkhan dresses and when Zed calls from outside.';
    else description=selected===1?'Zed notices the missing uniform in the corridor. Return to the bedroom for Kalhi’s reaction.':'Zed greets Arkhan normally once he is dressed in the Guardian uniform.';
   }
  }else if(here&&(type==='item'||type==='person')){
   const a=scenes[here].actions,selected=stack.at(-1)?.[3];
   const relevant=selected??a.findIndex(v=>type==='item'?v.items.some(p=>p[1]===+key):v.actors.includes(+key));
   if(a[relevant])description=a[relevant].body||cards[here-1][3][relevant][1]
  }
  const other=ns.filter(n=>n!==here);
  return (here?`<div class="returnHere"><button onclick="closePanel()">${icon('left')} Back to ${esc(name(here))}</button>${description?'<p>'+esc(description)+'</p>':''}</div>`:'')+
   (other.length?`<details class="cross"><summary>${here?'Other scenes':'Where this comes up'} · ${other.length}</summary>${other.map(n=>btn((chapterFor(n)<7?'Ch. '+chapterFor(n)+' · ':'')+name(n),jump(n),'chip mini')).join(' ')}</details>`:'')
 }
 function connections(i){
  const group=idsFor(i),edges=uniq(group.flatMap(edgesFor)).filter(([a,b])=>!(group.includes(a)&&group.includes(b)));
  const rel=edges.filter(e=>e[2]==='r'),before=edges.filter(e=>e[2]!=='r'&&group.includes(e[1])),after=edges.filter(e=>e[2]!=='r'&&group.includes(e[0]));
  const locations=uniq(group.flatMap(n=>GRAPH[n].actors)),gear=uniq(group.flatMap(n=>GRAPH[n].items));
  const shown=galleryRefs(i);
  const related=locations.filter(p=>!shown.people.some(k=>atlas.canon(k)===atlas.canon(p))).map(personChip).join('')+gear.filter(k=>!shown.gear.includes(k)).map(k=>objectChip(['',k])).join('');
  const list=[['Earlier events',before],['Later events',after],['Related scenes',rel]].filter(([,links])=>links.length).map(([label,links])=>`<h4>${label}</h4>${links.map(e=>{
   const n=group.includes(e[0])?e[1]:e[0];
   return `<button class="sceneWire" onclick="${jump(n)}"><b>${esc(name(n))} ${icon('arrow')}</b><span>${esc(e[3])}</span></button>`
  }).join('')}`).join('');
  const tools=`<div class="readerTools"><button class="xbtn" onclick="go('brain',${i})">${icon('brain')} Brain map</button><button class="xbtn" onclick="tracePanel(${i})">${icon('trace')} Trace path</button>${atlas.mapping[i]?`<button class="xbtn" onclick="go('fx',${i})">${icon('fx')} Simulate consequences</button>`:''}</div>`;
  return fold('How this connects',list+(related?'<h4>Also mentioned in this scene</h4><div class="who">'+related+'</div>':'')+tools,edges.length+' links')
 }
 // Keep the 17 longer comparisons available without presenting them as another menu of actions.
 function comparisons(i){
  const choices=D.forks.filter(f=>f.scenes.includes(i)||f.choices.some(c=>c.scene===i));
  return choices.map(f=>{
   if(root(i)===2)return '';
   const body=f.choices.map(o=>`<section class="followCase"><h4>${esc(o.title)} ${o.danger?'<span class="fatal">Game over risk</span>':''}</h4><p>${esc(o.note)}</p>
    ${o.items.length?'<div class="itemTray">'+o.items.map(k=>objectChip(['',k])).join('')+'</div>':''}
    <details><summary>Dialogue &amp; evidence</summary>${atlas.proof(o.keys)}</details></section>`).join('');
   return fold('Compare outcomes · '+esc(f.title),'<p>'+esc(f.hint)+'</p>'+body)
  }).join('')
 }
 function references(i){
  const group=idsFor(i);
  const combat=encounters.keys(root(i));
  const keys=uniq([...combat,...group.flatMap(n=>Object.keys(D.reactions[n])),...D.forks.flatMap(f=>f.choices.filter(o=>group.includes(o.scene)).flatMap(o=>o.keys))]);
  const bedroomShown=['L02D03A','L02D02A','L01D17A','L01D03',...combat];
  const remaining=keys.filter(k=>!combat.includes(k)&&(root(i)===2?!bedroomShown.includes(k):!(D.reactions[i]?.[k]?.[0]>=0)));
  const films=remaining.filter(k=>cin[k]),normal=remaining.filter(k=>!cin[k]);
  const sources=uniq(group.flatMap(n=>cards[n-1][5]));
  const cue=k=>dialogs[k]?voice.row(k,i):cin[k]?filmCue(k,i):atlas.proof([k]);
  const documents='<div class="sourceKey">'+keys.map(k=>dialogs[k]||cin[k]?pop('line',k,k,'token'):atlas.proof([k])).join(' ')+'</div>';
  const script=group.map(n=>`<details class="sourceScene"><summary>${esc(shortName(n))} · Guide ${num(n)}</summary>${cards[n-1][3].map(([t,d])=>'<p><b>'+esc(t)+'</b> '+esc(d)+'</p>').join('')}</details>`).join('');
  const notes=Object.entries(D.journey).flatMap(([ch,v])=>v[2].filter(l=>l[3].some(n=>group.includes(n))).map(([k,t,d])=>`<div class="xfootnote">${k==='F'?'<span class="fatal">Game over</span> ':''}<strong>${esc(t)}</strong><p>${esc(d)}</p><button onclick="go('journey',${ch})">Chapter ${ch} ${icon('arrow')}</button></div>`)).join('');
  return comparisons(i)+connections(i)+fold(remaining.length?'Other dialogue, films &amp; sources':'Sources &amp; script references',films.concat(normal).map(cue).join('')+documents+script+sources.map(anchor).join(' · '),remaining.length?remaining.length+' more':keys.length+' references','scriptCues')+
   fold('Chapter notes',notes)
 }
 function index(i){
  const ch=chapterFor(i),selected=root(i);
  const groups=phases.filter(p=>p.chapter===ch);
  const list=groups.map(p=>`<section><h4 class="micro">${esc(p.label)}</h4>${p.rows.map(n=>{
   const isStory=n>=83;
   return `<button class="indexScene" data-scene="${n}" onclick="${jump(n)}" ${n===selected?'aria-current="step"':''}><i></i><span>${esc(name(n))}</span>${isStory?'<small>'+(n<95?'Story':'Shared')+'</small>':''}</button>`
  }).join('')}</section>`).join('');
  const selector=`<select id="sceneChapter" aria-label="Browse chapters" onchange="paths.chapter(+this.value)">${[1,2,3,4,5,6,7].map(n=>`<option value="${n}" ${n===ch?'selected':''}>${n<7?'Ch. '+num(n)+' · '+esc(chapter[n]):'Across chapters'}</option>`).join('')}</select>`;
  const mobile=`<select id="sceneEntry" aria-label="Scene in this chapter" onchange="go('explorer',+this.value)">${groups.flatMap(p=>p.rows).map(n=>`<option value="${n}" ${n===selected?'selected':''}>${esc(name(n))}</option>`).join('')}</select>`;
  return `<aside class="bookIndex">${selector}${mobile}<div class="indexScroll">${list}</div>
   ${ch<7?`<button class="bookGuide" onclick="go('journey',${ch})">${icon('journey')} Full chapter guide ${icon('arrow')}</button>`:''}
  </aside>`
 }
 function render(i,option){
  const n=root(i);
  const loc=uniq(idsFor(i).flatMap(k=>cards[k-1][1])).filter(k=>+k!==99),pos=all.indexOf(n),prev=all[pos-1],next=all[pos+1];
  const placesRow=loc.map(r=>`<button onclick="openNote('room',${r})">${esc(places[r])}</button>`).join('<i>·</i>');
  const nextBtn=next&&n!==82?`<button class="nextScene" onclick="${jump(next)}"><span>Next in guide</span>${esc(name(next))} ${icon('arrow')}</button>`:'';
  main.innerHTML=`<div class="desk reader" id="explorer">${index(i)}
   <section class="encounter">
    <div class="encounterHead">
     <div class="where">${icon('rooms')}${placesRow||'Across chapters'}</div>
     <button id="saveMark" onclick="bookmark(${i})" title="Bookmark this scene" aria-label="Bookmark scene" aria-pressed="${marked.has(i)}">${icon('marks')}</button>
     <h1>${esc(name(i))}</h1>
     <p>${esc(i===83?'Kalhi wakes up in Arkhan’s quarters. Zed calls from outside and calls again if you wait. You can step out before the knock.':scenes[n].intro)}</p>
    </div>
    <div class="runBar" data-progress-bar="${n}"></div>
    ${actions(i)}${encounters.panels(String(n))}
    <div data-progress-facts="${n}"></div>
    <div class="readerFoot">
     ${prev&&n!==95?`<button class="prevScene" onclick="${jump(prev)}">${icon('left')} ${esc(name(prev))}</button>`:''}
     ${nextBtn}
    </div>
    <div class="further">${references(i)}</div>
   </section>
  </div>`;
  const scroller=main.querySelector('.indexScroll'),selected=scroller.querySelector('[aria-current]');
  if(selected)scroller.scrollTop=Math.max(0,selected.offsetTop-scroller.clientHeight*.38);
  const target=i===1?'bed':i===3?'attack':i===2&&option?(option===1?'undressed':'dressed'):option?'response'+option:'';
  if(target)$(target)?.classList.add('emphasis')
 }
 function byChapter(ch){
  const p=phases.find(p=>p.chapter===ch)||phases[0];
  go('explorer',p.rows[0])
 }
 function resume(){
  if(view==='explorer'){document.body.classList.remove('drawer');scrollTo(0,0);return}
  const chapterId=view==='journey'?journey.snapshot()[0]:view==='routes'?current[1]:null;
  if(chapterId&&chapterId!==chapterFor(activeScene)){byChapter(chapterId);return}
  if(trail.at(-1)?.args[0]==='explorer'){travel(-1);return}
  if(lastPath){go(...lastPath.args);restore(lastPath)}
  else go('explorer',activeScene)
 }
 // Scene lists elsewhere use the same titles, character names and artwork.
 function catalogText(i){
  const n=i+1,{people:cast,gear}=galleryRefs(n);
  return [cardText(i),scenes[n].intro,name(n),...cast.map(actorName),...gear.map(k=>itemName(k)+' '+obj[k])].join(' ')
 }
 function catalogEntry(i){
  const n=i+1,info=scenes[n],who=uniq(info.actions.flatMap(a=>a.actors)),items=uniq(info.actions.flatMap(a=>a.items.map(p=>p[1])));
  const line=({1:'Wait by the bed to hear Kalhi’s changing reminders.',2:'Zed greets you differently depending on whether you get dressed first.',3:'Attacking Kalhi can bring Phedoria into the bedroom.'})[n]||info.intro;
  return `<button class="catalogEntry" onclick="${jump(n)}"><span><strong>${esc(shortName(n))}</strong><span>${esc(line)}</span></span><span class="castPreview">${who.slice(0,3).map(k=>atlas.photo(k,30)).join('')}${items.slice(0,2).map(k=>gallery.thumb('item',k,true)).join('')}</span>${icon('right')}</button><div class="paperScene">${entry(i)}</div>`
 }
 function compareList(){
  const grouped=phases.slice(0,12).map((phase,j)=>{
   const list=D.forks.filter(f=>f.phase===j+1);
   if(!list.length)return '';
   return `<section class="forkGroup"><h3>${esc(D.epochs[j][2])}</h3><p>${esc(D.overview[j].summary)}</p>
    ${list.map(f=>fold(esc(f.title),f.choices.map(o=>`<div class="branchSummary"><button onclick="go('explorer',${o.scene},${o.response})">${esc(o.title)} ${icon('arrow')}</button>${o.danger?'<span class="fatal">Game over risk</span>':''}<p>${esc(o.note)}</p><details><summary>Dialogue &amp; items</summary><div class="itemTray">${o.items.map(k=>objectChip(['',k])).join('')}</div>${atlas.proof(o.keys)}</details></div>`).join(''))).join('')}</section>`
  }).join('');
  return `<details class="extendedRoutes"><summary>Compare the 17 major decisions</summary>${grouped}</details>`
 }

 function check(){
  const indexIds=all.flatMap(idsFor);
  if(indexIds.length!==cards.length||new Set(indexIds).size!==cards.length)throw Error('guide coverage');
  for(const n of indexIds){
   const data=scenes[n];
   for(const k of uniq([...cards[n-1][4],...Object.keys(D.reactions[n])])){
    const record=D.reactions[n][k];
    if(!record||record[0]>=data.actions.length||(!cin[k]&&!dialogs[k]))throw Error('cue '+n+' '+k)
   }
   if(data.actions.length!==cards[n-1][3].length)throw Error('scene '+n);
   for(const a of data.actions)if((a.follow&&!cards[a.follow[0]-1])||a.actors.some(k=>!people[k])||a.items.some(([t,k])=>!obj[k]||!role[t]))throw Error('missing reference '+n)
  }
  if(!main.querySelector('#undressed')?.textContent.includes(sub('L02D02A')[1])||(APP.models&&!main.querySelector('#dressed de-model')))throw Error('missing uniform response')
 }
 return {render,check,trigger,speakerName:k=>{const actor=speakerFor(k);return actor===null?'':actorName(actor)},catalogText,catalogEntry,compareList,hasItems:n=>scenes[n].actions.some(a=>a.items.length),inspectRow,chapter:byChapter,chapterFor,resume,name,inContext,openPhase:i=>go('explorer',order[i][0])}
})();
